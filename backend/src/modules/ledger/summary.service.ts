import type { Summary } from '@udhaar/contracts';
import type { Scope } from '../../middleware/shop.js';
import { profile } from '../customers/customer.service.js';

export async function summary(ctx: Scope, id: string): Promise<Summary> {
  const c = await profile(ctx, id);
  const row = (
    await ctx.db.query(
      `with effective as (
    select e.type,e.amount_paise,e.due_date,
      (now() at time zone s.timezone)::date-e.due_date as days,
      e.amount_paise-coalesce((select sum(amount_paise) from khata.payment_allocations
        where shop_id=e.shop_id and credit_id=e.id),0) remaining
    from khata.ledger_entries e join khata.shops s on s.id=e.shop_id
    where e.shop_id=$1 and e.customer_id=$2 and e.type<>'REVERSAL' and
      not exists(select from khata.ledger_entries r where r.shop_id=$1 and r.reverses_entry_id=e.id)
  ) select
    coalesce(sum(amount_paise) filter(where type='CREDIT'),0) "creditPaise",
    coalesce(sum(amount_paise) filter(where type='PAYMENT'),0) "paymentPaise",
    min(due_date) filter(where remaining>0)::text "earliestUnpaidDueDate",
    coalesce(sum(remaining) filter(where days<=0),0) "notYetDue",
    coalesce(sum(remaining) filter(where days between 1 and 7),0) "days1to7",
    coalesce(sum(remaining) filter(where days between 8 and 30),0) "days8to30",
    coalesce(sum(remaining) filter(where days between 31 and 60),0) "days31to60",
    coalesce(sum(remaining) filter(where days between 61 and 90),0) "days61to90",
    coalesce(sum(remaining) filter(where days>=91),0) "days91Plus",
    coalesce(sum(remaining) filter(where type='CREDIT' and days is null),0) undated
    from effective`,
      [ctx.shop, id],
    )
  ).rows[0];
  const { creditPaise, paymentPaise, earliestUnpaidDueDate, ...aging } = row;
  const { creditLimitPaise, outstandingPaise, overduePaise, daysOverdue, reconciliationRequired } = c;
  const used = BigInt(outstandingPaise);
  const limit = creditLimitPaise === null ? null : BigInt(creditLimitPaise);
  const bp = limit ? (used * 10000n + limit / 2n) / limit : null;
  return {
    customerId: id,
    creditPaise,
    paymentPaise,
    outstandingPaise,
    overduePaise,
    daysOverdue,
    earliestUnpaidDueDate,
    aging: aging as Summary['aging'],
    creditLimitPaise,
    reconciliationRequired,
    limitWarning: limit !== null && used > limit,
    availablePaise: limit === null ? null : String(used >= limit ? 0n : limit - used),
    utilizationPercent:
      bp === null ? null : String(bp / 100n) + '.' + String(bp % 100n).padStart(2, '0'),
  };
}
