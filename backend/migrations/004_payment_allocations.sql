create table payment_allocations (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), customer_id uuid not null, foreign key(shop_id,customer_id) references customers(shop_id,id),
 payment_id uuid not null, credit_id uuid not null, amount_paise bigint not null check(amount_paise>0),
 unique(payment_id,credit_id), check(payment_id<>credit_id),
 foreign key(shop_id,customer_id,payment_id) references ledger_entries(shop_id,customer_id,id),
 foreign key(shop_id,customer_id,credit_id) references ledger_entries(shop_id,customer_id,id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());

-- Derived FIFO intersections of cumulative credit and payment intervals.
create function allocate(s uuid,c uuid) returns void language plpgsql set search_path=pg_catalog,khata,pg_temp as $$
begin
 delete from payment_allocations where shop_id=s and customer_id=c;
 with effective as (
 select e.*,sum(amount_paise) over(partition by type order by due_date nulls last,occurred_at,id) as hi
 from ledger_entries e where shop_id=s and customer_id=c and type<>'REVERSAL'
 and not exists(select from ledger_entries r where r.reverses_entry_id=e.id)
 )
 insert into payment_allocations(shop_id,customer_id,payment_id,credit_id,amount_paise)
 select s,c,p.id,d.id,least(p.hi,d.hi)-greatest(p.hi-p.amount_paise,d.hi-d.amount_paise)
 from effective p join effective d on p.hi>d.hi-d.amount_paise and d.hi>p.hi-p.amount_paise
 where p.type='PAYMENT' and d.type='CREDIT';
 if exists(select from ledger_entries e where shop_id=s and customer_id=c and type='PAYMENT'
 and not exists(select from ledger_entries where reverses_entry_id=e.id)
 and amount_paise<>coalesce((select sum(a.amount_paise) from payment_allocations a where a.payment_id=e.id),0))
 then raise exception 'unallocated payment'; end if;
end $$;
