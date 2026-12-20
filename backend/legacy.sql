lock table public.shops, public.customers, public.transactions in share mode;
do $$
begin
 if exists(select from public.transactions t left join public.customers c on c.id=t.customer_id
 where c.shop_id is distinct from t.shop_id or t.amount_paise<=0 or t.type not in ('credit','payment'))
 then raise exception 'inconsistent legacy rows'; end if;
 if exists(select from (select sum(case type when 'credit' then amount_paise else -amount_paise end)
 over(partition by customer_id order by created_at,id) as running from public.transactions) q where running<0)
 then raise exception 'legacy advance requires review'; end if;
end $$;
insert into shops(id,name,phone,created_at) select id,name,phone,created_at from public.shops;
insert into shop_members(shop_id,user_id,role) select id,id,'OWNER' from shops;
insert into customers(id,shop_id,name,phone,created_at) select id,shop_id,name,phone,created_at from public.customers;
insert into ledger_entries(id,shop_id,customer_id,type,amount_paise,due_date,note,occurred_at,created_at,created_by,idempotency_key)
 select id,shop_id,customer_id,upper(type),amount_paise,(to_jsonb(t)->>'due_date')::date,note,created_at,created_at,shop_id,'legacy:'||id
 from public.transactions t;
select allocate(shop_id,id) from customers;
