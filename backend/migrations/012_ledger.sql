-- Historical creators may be unknown. New runtime inserts use the verified actor.
alter table customers
  add column address text,
  add column notes text,
  add column credit_limit_paise bigint check (credit_limit_paise >= 0),
  add column created_by uuid,
  add foreign key (shop_id, created_by) references shop_members(shop_id, user_id);
alter table customers alter column created_by set default actor();
grant insert(address,notes,credit_limit_paise), update(address,notes,credit_limit_paise)
  on customers to udhaar_app;

-- Normalize recognized local formats only, preserving unrecognized legacy contacts.
with phones as (
  select id,regexp_replace(phone,'[ ()-]','','g') as digits
  from customers where phone is not null
)
update customers c set phone='+91'||right(p.digits,10)
from phones p where c.id=p.id and p.digits ~ '^(0|[+]?91)?[0-9]{10}$'
and c.phone is distinct from '+91'||right(p.digits,10);
create index customers_phone on customers(shop_id,phone) where phone is not null;

create function customer_event() returns trigger language plpgsql security definer
set search_path=pg_catalog,khata,pg_temp as $$
declare event_name text;
begin
  if new.credit_limit_paise is distinct from old.credit_limit_paise
     and member_role(new.shop_id) is distinct from 'OWNER' then
    raise insufficient_privilege;
  end if;
  if actor() is null then return new; end if;
  if tg_op='INSERT' then event_name='CUSTOMER_CREATED';
  elsif new.archived_at is distinct from old.archived_at then
    event_name=case when new.archived_at is null then 'CUSTOMER_RESTORED' else 'CUSTOMER_ARCHIVED' end;
  else event_name='CUSTOMER_UPDATED';
  end if;
  insert into audit_logs(shop_id,actor_id,action,entity_id)
    values(new.shop_id,actor(),event_name,new.id);
  if new.credit_limit_paise is distinct from old.credit_limit_paise then
    insert into audit_logs(shop_id,actor_id,action,entity_id)
      values(new.shop_id,actor(),'CREDIT_LIMIT_CHANGED',new.id);
  end if;
  return new;
end $$;
-- Internal ledger locks only touch updated_at, and must not generate customer events.
create trigger customer_changes after insert or update of name,phone,address,notes,credit_limit_paise,archived_at
  on customers for each row execute function customer_event();
revoke all on function customer_event() from public;

alter table ledger_entries
  add column request_hash text,
  add column limit_warning boolean not null default false,
  add constraint reversal_reason check(type<>'REVERSAL' or coalesce(note,'') ~ '[^[:space:]]') not valid;
grant insert(request_hash,limit_warning) on ledger_entries to udhaar_app;

-- Both existing triggers use this function. Keep the lock and reversal checks from 009.
create or replace function post_entry() returns trigger language plpgsql security definer
set search_path=pg_catalog,khata,pg_temp as $$
begin
  if tg_when='BEFORE' then
    update customers set updated_at=now()
      where shop_id=new.shop_id and id=new.customer_id and archived_at is null;
    if not found then raise exception 'customer unavailable'; end if;
    if new.type='REVERSAL' and not exists (
      select from ledger_entries where id=new.reverses_entry_id
        and customer_id=new.customer_id and shop_id=new.shop_id
        and type<>'REVERSAL' and amount_paise=new.amount_paise
    ) then raise exception 'invalid reversal'; end if;
  else
    perform allocate(new.shop_id,new.customer_id);
    insert into audit_logs(shop_id,actor_id,action,entity_id)
      values(new.shop_id,new.created_by,case new.type
        when 'CREDIT' then 'CREDIT_RECORDED'
        when 'PAYMENT' then 'PAYMENT_RECORDED'
        else 'TRANSACTION_REVERSED' end,new.id);
  end if;
  return new;
end $$;
