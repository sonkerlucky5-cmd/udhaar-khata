import { customersQuery, customerInput, customerPatch, uuid, type Customer } from '@udhaar/contracts';
import { z } from 'zod';
import {
  type Scope,
  Failure,
  found,
  owner,
  cursor,
  paginate,
  timeCursor,
} from '../../middleware/shop.js';

const projection = `select c.id,c.shop_id "shopId",c.name,c.phone,c.address,c.notes,
  c.credit_limit_paise "creditLimitPaise",c.created_by "createdBy",c.created_at "createdAt",
  c.updated_at "updatedAt",c.archived_at "archivedAt",b.balance_paise "outstandingPaise",
  b.balance_paise<0 "reconciliationRequired",coalesce(o.overdue_paise,0) "overduePaise",
  o.oldest_due::text "earliestOverdueDate",
  coalesce((now() at time zone s.timezone)::date-o.oldest_due,0) "daysOverdue"`;
const source = `from khata.customers c join khata.shops s on s.id=c.shop_id
  join khata.customer_balances b on (b.shop_id,b.customer_id)=(c.shop_id,c.id)
  left join khata.overdue_customers o on (o.shop_id,o.customer_id)=(c.shop_id,c.id)
  where c.shop_id=$1`;

export async function profile({ db, shop }: Scope, id: string) {
  return found(
    (await db.query<Customer>(projection + ' ' + source + ' and c.id=$2', [shop, id])).rows[0],
  );
}
const sorting = {
  name: [
    'lower(c.name)',
    'text',
    'asc',
    z
      .string()
      .max(300)
      .refine((v) => !v.includes('\0')),
  ],
  newest: ['c.created_at', 'timestamptz', 'desc', timeCursor],
  balance: ['b.balance_paise', 'numeric', 'desc', z.string().regex(/^-?\d{1,19}$/)],
  overdue: ['coalesce(o.overdue_paise,0)', 'numeric', 'desc', z.string().regex(/^\d{1,19}$/)],
} as const;

export async function listCustomers({ db, shop }: Scope, query: unknown) {
  const { sort, status, balance, q, limit, cursor: token } = customersQuery.parse(query);
  const [key, cast, dir, schema] = sorting[sort];
  const [value, id] = cursor(token, sort, schema);
  const digits = q.replace(/\D/g, '').replace(/^0(?=\d{10}$)/, '');
  const filter = {
    all: 'true',
    outstanding: 'b.balance_paise>0',
    settled: 'b.balance_paise=0',
    advance: 'b.balance_paise<0',
    overdue: 'o.overdue_paise>0',
  }[balance];
  const keyText =
    sort === 'newest'
      ? `to_char(c.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
      : `(${key})::text`;
  // Only allowlisted column expressions, casts and directions are interpolated.
  const result = await db.query<Customer & { sort_key: string }>(
    `${projection},${keyText} sort_key ${source}
    and ($2='all' or (c.archived_at is null)=($2='active')) and ${filter}
    and (strpos(lower(c.name),lower($3))>0 or ($4<>'' and strpos(c.phone,$4)>0))
    and ($5::${cast} is null or (${key},c.id) ${dir === 'asc' ? '>' : '<'} ($5::${cast},$6::uuid))
    order by ${key} ${dir},c.id ${dir} limit $7`,
    [shop, status, q, digits, value, id, limit + 1],
  );
  return paginate<Customer>(result.rows, limit, sort);
}

export async function lockCustomer({ db, shop }: Scope, id: string) {
  const customer = found(
    (
      await db.query(
        `select id,name,phone,archived_at,credit_limit_paise
    from khata.customers where shop_id=$1 and id=$2 for update`,
        [shop, id],
      )
    ).rows[0],
  );
  return customer;
}
export async function balanceOf({ db, shop }: Scope, id: string): Promise<bigint> {
  const row = found(
    (
      await db.query(
        'select balance_paise from khata.customer_balances where shop_id=$1 and customer_id=$2',
        [shop, id],
      )
    ).rows[0],
  );
  return BigInt(row.balance_paise);
}

export async function saveCustomer(ctx: Scope, input: unknown, customerId?: string) {
  const { db, shop } = ctx;
  const id = customerId ? uuid.parse(customerId) : null;
  const data = id ? customerPatch.parse(input) : customerInput.parse(input);
  if (data.creditLimitPaise !== undefined) owner(ctx);
  // Serialize duplicate checks even for customers without a phone.
  await db.query('select pg_advisory_xact_lock(hashtextextended($1,1))', [shop]);
  const previous = id ? await lockCustomer(ctx, id) : null;
  if (previous?.archived_at) throw new Failure(409, 'CUSTOMER_ARCHIVED');
  const name = data.name ?? previous?.name;
  const phone = data.phone === undefined ? (previous?.phone ?? null) : data.phone;
  if (!data.confirmDuplicate && (name !== previous?.name || phone !== previous?.phone)) {
    const matches = await db.query(
      `select id from khata.customers where shop_id=$1
      and id is distinct from $2 and (phone=$3 or lower(trim(name))=lower($4)) limit 1`,
      [shop, id, phone === previous?.phone ? null : phone, name === previous?.name ? null : name],
    );
    if (matches.rowCount) throw new Failure(409, 'POSSIBLE_DUPLICATE');
  }
  const fields = {
    name: data.name,
    phone: data.phone,
    address: data.address,
    notes: data.notes,
    credit_limit_paise: data.creditLimitPaise,
  };
  const pairs = Object.entries(fields).filter(([, v]) => v !== undefined);
  const names = pairs.map(([k]) => k);
  const params = pairs.map((_, i) => '$' + (i + 2));
  const args = [shop, ...pairs.map(([, v]) => v || null)];
  if (id) args.push(id);
  const sql = id
    ? `update khata.customers set ${names.map((k, i) => k + '=' + params[i]).join(',')}
         where shop_id=$1 and id=$${args.length} returning id`
    : `insert into khata.customers(shop_id,${names.join(',')}) values($1,${params.join(',')}) returning id`;
  return profile(ctx, found((await db.query(sql, args)).rows[0]).id);
}

export async function archive(ctx: Scope, id: string, restore: boolean) {
  owner(ctx);
  const row = await lockCustomer(ctx, id);
  if (Boolean(row.archived_at) !== restore) throw new Failure(409, 'INVALID_ARCHIVE_STATE');
  if ((await balanceOf(ctx, id)) !== 0n) throw new Failure(409, 'BALANCE_NOT_ZERO');
  await ctx.db.query(
    `update khata.customers set archived_at=case when $3 then null else now() end
    where shop_id=$1 and id=$2`,
    [ctx.shop, id, restore],
  );
  return profile(ctx, id);
}
