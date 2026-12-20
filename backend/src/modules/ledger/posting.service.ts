import { createHash } from 'node:crypto';
import { posting, reversal, requestKey, maxPaise, type Receipt } from '@udhaar/contracts';
import { Failure, found, owner, type Scope } from '../../middleware/shop.js';
import { balanceOf, lockCustomer } from '../customers/customer.service.js';

export const receipt = `e.id,e.shop_id "shopId",e.customer_id "customerId",e.type,
  e.amount_paise "amountPaise",e.note,e.due_date::text "dueDate",e.occurred_at "occurredAt",
  e.created_by "createdBy",e.created_at "createdAt",e.reverses_entry_id "reversesEntryId",
  e.limit_warning "limitWarning"`;

export function nextBalance(balance: bigint, change: bigint) {
  if (balance < 0n) throw new Failure(409, 'RECONCILIATION_REQUIRED');
  const next = balance + change;
  if (next < 0n) throw new Failure(409, 'INSUFFICIENT_BALANCE');
  if (next > maxPaise) throw new Failure(409, 'BALANCE_OVERFLOW');
  return next;
}

export async function post(
  ctx: Scope,
  id: string,
  body: unknown,
  rawKey: unknown,
  reverse = false,
): Promise<Receipt> {
  const { actor, db, shop } = ctx;
  if (reverse) owner(ctx);
  const key = requestKey.parse(rawKey);
  const input = reverse ? { type: 'REVERSAL' as const, ...reversal.parse(body) } : posting.parse(body);
  // Zod emits fields in schema order. Include actor and route target in the fingerprint.
  const hash = createHash('sha256')
    .update(JSON.stringify([actor, id, input]))
    .digest('hex');
  await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))', [shop + ':' + key]);
  const prior = (
    await db.query<Receipt & { request_hash: string }>(
      `select ${receipt},request_hash
    from khata.ledger_entries e where shop_id=$1 and idempotency_key=$2`,
      [shop, key],
    )
  ).rows[0];
  if (prior) {
    const { request_hash, ...saved } = prior;
    if (hash !== request_hash) throw new Failure(409, 'IDEMPOTENCY_CONFLICT');
    return saved;
  }
  const target = reverse
    ? found(
        (
          await db.query(
            `select customer_id,amount_paise,type from khata.ledger_entries
    where shop_id=$1 and id=$2`,
            [shop, id],
          )
        ).rows[0],
      )
    : null;
  if (target?.type === 'REVERSAL') throw new Failure(409, 'INVALID_REVERSAL');
  const customerId = target?.customer_id ?? id;
  const customer = await lockCustomer(ctx, customerId);
  if (customer.archived_at) throw new Failure(409, 'CUSTOMER_ARCHIVED');
  if (
    reverse &&
    (
      await db.query(
        `select id from khata.ledger_entries where shop_id=$1
    and reverses_entry_id=$2`,
        [shop, id],
      )
    ).rowCount
  )
    throw new Failure(409, 'ALREADY_REVERSED');

  // Fresh statement after the lock sees the last committed payment under READ COMMITTED.
  const amount = input.type === 'REVERSAL' ? target.amount_paise : input.amountPaise;
  const increases = input.type === 'CREDIT' || target?.type === 'PAYMENT';
  const after = nextBalance(
    await balanceOf(ctx, customerId),
    increases ? BigInt(amount) : -BigInt(amount),
  );
  const warning = customer.credit_limit_paise !== null && after > BigInt(customer.credit_limit_paise);
  const values = [
    shop,
    customerId,
    input.type,
    amount,
    actor,
    key,
    hash,
    warning,
    input.type === 'CREDIT' ? input.dueDate : null,
    reverse ? id : null,
    input.type === 'REVERSAL' ? input.reason : input.note,
    input.type === 'REVERSAL' ? null : input.occurredAt,
  ];
  // The AFTER trigger recomputes allocations and audits before this transaction commits.
  const result = await db.query<Receipt>(
    `insert into khata.ledger_entries as e
    (shop_id,customer_id,type,amount_paise,created_by,idempotency_key,request_hash,limit_warning,
     due_date,reverses_entry_id,note,occurred_at)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,coalesce($12::timestamptz,clock_timestamp()))
    returning ${receipt}`,
    values,
  );
  return result.rows[0];
}
