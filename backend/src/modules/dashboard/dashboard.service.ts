import type { Dashboard, Month } from '@udhaar/contracts';
import type { Scope } from '../../middleware/shop.js';
import { listCustomers } from '../customers/customer.service.js';
import { history } from '../ledger/history.service.js';

export async function trends({ db, shop }: Scope) {
  // Aggregate into numeric to support shop turnover larger than a single bigint entry.
  const { rows } = await db.query<Month & { todayCreditPaise: string; todayPaymentPaise: string }>(
    `
    with calendar as (
      select timezone,(now() at time zone timezone)::date today,
        date_trunc('month',now() at time zone timezone) current_start
      from khata.shops where id=$1
    ), activity as (
      select (e.occurred_at at time zone c.timezone)::date as day,e.type,e.amount_paise
      from khata.ledger_entries e cross join calendar c
      where e.shop_id=$1 and e.type<>'REVERSAL'
        and e.occurred_at>=((c.current_start-interval '5 months') at time zone c.timezone)
        and not exists(select from khata.ledger_entries r where r.shop_id=$1 and r.reverses_entry_id=e.id)
    )
    select to_char(m,'YYYY-MM') as month,
      coalesce(sum(amount_paise) filter(where type='CREDIT'),0) "creditPaise",
      coalesce(sum(amount_paise) filter(where type='PAYMENT'),0) "paymentPaise",
      coalesce(sum(amount_paise) filter(where type='CREDIT' and day=today),0) "todayCreditPaise",
      coalesce(sum(amount_paise) filter(where type='PAYMENT' and day=today),0) "todayPaymentPaise"
    from calendar cross join lateral generate_series(current_start-interval '5 months',current_start,interval '1 month') m
    left join activity on day>=m and day<m+interval '1 month'
    group by m order by m`,
    [shop],
  );
  const current = rows[5];
  return {
    trends: rows.map(({ month, creditPaise, paymentPaise }) => ({ month, creditPaise, paymentPaise })),
    monthlyCreditPaise: current.creditPaise,
    monthlyPaymentPaise: current.paymentPaise,
    todayCreditPaise: current.todayCreditPaise,
    todayPaymentPaise: current.todayPaymentPaise,
  };
}
export const top = (ctx: Scope) =>
  listCustomers(ctx, { sort: 'balance', limit: '5', balance: 'outstanding' });
export const overdue = (ctx: Scope, query: object) =>
  listCustomers(ctx, { ...query, sort: 'overdue', balance: 'overdue' });
export const recent = (ctx: Scope, query: object) => history(ctx, { limit: '10', ...query });

export async function dashboardSummary(ctx: Scope): Promise<Dashboard> {
  const totals = (
    await ctx.db.query(
      `select count(*)::int "totalCustomers",
    count(*) filter(where c.archived_at is null)::int "activeCustomers",
    count(*) filter(where balance_paise>0)::int "outstandingCustomers",
    count(*) filter(where overdue_paise>0)::int "overdueCustomers",
    count(*) filter(where balance_paise<0)::int "reconciliationCustomers",
    coalesce(sum(balance_paise) filter(where balance_paise>0),0) "outstandingPaise",
    coalesce(sum(overdue_paise),0) "overduePaise"
    from khata.customers c join khata.customer_balances b on (b.shop_id,b.customer_id)=(c.shop_id,c.id)
    left join khata.overdue_customers o on (o.shop_id,o.customer_id)=(c.shop_id,c.id)
    where c.shop_id=$1`,
      [ctx.shop],
    )
  ).rows[0];
  return {
    ...totals,
    ...(await trends(ctx)),
    topCustomers: (await top(ctx)).items,
    overdue: (await overdue(ctx, { limit: '4' })).items,
    recentTransactions: (await recent(ctx, {})).items,
  };
}
