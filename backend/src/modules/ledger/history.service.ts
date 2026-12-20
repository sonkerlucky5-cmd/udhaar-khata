import { z } from 'zod';
import { ledgerQuery, type Entry, type EntryDetail, type Statement } from '@udhaar/contracts';
import { cursor, found, paginate, timeCursor, type Scope } from '../../middleware/shop.js';
import { receipt } from './posting.service.js';

const historySql = `select ${receipt},c.name "customerName",r.id "reversedByEntryId",
  r.created_by "reversedBy",r.occurred_at "reversedAt",
  (e.occurred_at at time zone s.timezone)::date::text "localDate",
  case when e.type='CREDIT' and r.id is null then e.amount_paise-a.paid end "remainingPaise",
  case when r.id is null and e.amount_paise>a.paid then
    greatest(0,(now() at time zone s.timezone)::date-e.due_date) else 0 end "daysOverdue",
  to_char(e.occurred_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') sort_key
  from khata.ledger_entries e join khata.customers c on (c.shop_id,c.id)=(e.shop_id,e.customer_id)
  join khata.shops s on s.id=e.shop_id
  left join khata.ledger_entries r on r.shop_id=e.shop_id and r.reverses_entry_id=e.id
  cross join lateral (select coalesce(sum(amount_paise),0) paid from khata.payment_allocations
    where shop_id=e.shop_id and credit_id=e.id) a
  where e.shop_id=$1`;

export async function detail({ db, shop }: Scope, id: string): Promise<EntryDetail> {
  const row = found(
    (await db.query<Entry & { sort_key: string }>(historySql + ' and e.id=$2', [shop, id])).rows[0],
  );
  const { sort_key, ...entry } = row;
  const allocations = await db.query(
    `select credit_id "creditId",payment_id "paymentId",amount_paise "amountPaise"
    from khata.payment_allocations where shop_id=$1 and (payment_id=$2 or credit_id=$2)
    order by credit_id,payment_id`,
    [shop, id],
  );
  return { ...entry, allocations: allocations.rows };
}

export async function history({ db, shop }: Scope, query: unknown, customer: string | null = null) {
  const { limit, cursor: token, from, to, q, type } = ledgerQuery.parse(query);
  if (customer)
    found(
      (await db.query('select id from khata.customers where shop_id=$1 and id=$2', [shop, customer]))
        .rows[0],
    );
  const [time, id] = cursor(token, 'ledger', timeCursor);
  const result = await db.query<Entry & { sort_key: string }>(
    historySql +
      `
    and ($2::uuid is null or e.customer_id=$2)
    and ($3::date is null or e.occurred_at>=($3::date::timestamp at time zone s.timezone))
    and ($4::date is null or e.occurred_at<(($4::date+1)::timestamp at time zone s.timezone))
    and ($5::text is null or e.type=$5)
    and (strpos(lower(c.name),lower($6))>0 or strpos(lower(e.note),lower($6))>0)
    and ($7::timestamptz is null or (e.occurred_at,e.id)<($7,$8::uuid))
    order by e.occurred_at desc,e.id desc limit $9`,
    [shop, customer, from, to, type, q, time, id, limit + 1],
  );
  return paginate<Entry>(result.rows, limit, 'ledger');
}

export async function statement(ctx: Scope, customer: string, query: unknown): Promise<Statement> {
  const { from, to } = ledgerQuery.parse(query);
  // Statements must cover the entire period, regardless of page size.
  z.object({ q: z.undefined(), type: z.undefined() }).passthrough().parse(query);
  const page = await history(ctx, query, customer);
  const totals = (
    await ctx.db.query(
      `with effective as (
    select e.type,e.amount_paise,(e.occurred_at at time zone s.timezone)::date as day
    from khata.ledger_entries e join khata.shops s on e.shop_id=s.id
    where e.shop_id=$1 and e.customer_id=$2 and e.type<>'REVERSAL'
      and not exists(select from khata.ledger_entries r where r.shop_id=$1 and r.reverses_entry_id=e.id)
  ) select
    coalesce(sum(case type when 'CREDIT' then amount_paise else -amount_paise end)
      filter(where day<$3::date),0) "openingPaise",
    coalesce(sum(amount_paise) filter(where type='CREDIT' and ($3 is null or day>=$3)),0) "creditPaise",
    coalesce(sum(amount_paise) filter(where type='PAYMENT' and ($3 is null or day>=$3)),0) "paymentPaise",
    coalesce(sum(case type when 'CREDIT' then amount_paise else -amount_paise end),0) "closingPaise"
    from effective where $4::date is null or day<=$4`,
      [ctx.shop, customer, from, to],
    )
  ).rows[0];
  return { ...page, ...totals };
}
