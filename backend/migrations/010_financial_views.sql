create view customer_balances with(security_invoker=true) as
 select c.shop_id,c.id customer_id,coalesce(sum(case e.type when 'CREDIT' then e.amount_paise else -e.amount_paise end),0)::bigint balance_paise
 from customers c left join ledger_entries e on e.customer_id=c.id and e.type<>'REVERSAL'
 and not exists(select from ledger_entries r where r.reverses_entry_id=e.id)
 group by c.shop_id,c.id;
create view overdue_customers with(security_invoker=true) as
 select e.shop_id,e.customer_id,min(due_date) oldest_due,sum(e.amount_paise-a.paid)::bigint overdue_paise
 from ledger_entries e join shops s on s.id=e.shop_id
 cross join lateral (select coalesce(sum(amount_paise),0) paid from payment_allocations where credit_id=e.id) a
 where e.type='CREDIT' and due_date<(now() at time zone s.timezone)::date and e.amount_paise>a.paid
 and not exists(select from ledger_entries r where r.reverses_entry_id=e.id)
 group by e.shop_id,e.customer_id;
create view shop_financial_summary with(security_invoker=true) as
 select s.id shop_id,coalesce(sum(b.balance_paise),0)::bigint outstanding_paise,coalesce(sum(o.overdue_paise),0)::bigint overdue_paise
 from shops s left join customer_balances b on b.shop_id=s.id left join overdue_customers o using(shop_id,customer_id) group by s.id;
create view monthly_financial_summary with(security_invoker=true) as
 select shop_id,date_trunc('month',occurred_at at time zone s.timezone)::date month_start,
 coalesce(sum(amount_paise) filter(where type='CREDIT'),0)::bigint credit_paise,
 coalesce(sum(amount_paise) filter(where type='PAYMENT'),0)::bigint payment_paise
 from ledger_entries e join shops s on s.id=e.shop_id where type<>'REVERSAL'
 and not exists(select from ledger_entries r where r.reverses_entry_id=e.id) group by 1,2;
grant select on customer_balances,overdue_customers,shop_financial_summary,monthly_financial_summary to udhaar_app;
