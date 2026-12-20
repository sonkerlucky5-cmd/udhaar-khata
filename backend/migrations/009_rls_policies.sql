create function actor() returns uuid language sql stable as $$
 select nullif(current_setting('khata.actor',true),'')::uuid $$;
create function member_role(s uuid) returns text language sql stable security definer
 set search_path=pg_catalog,khata,pg_temp as $$
 select role from shop_members where shop_id=s and user_id=actor() and active
 and s=nullif(current_setting('khata.shop',true),'')::uuid $$;

do $$
declare t text;
begin
 foreach t in array array['shops','shop_members','shop_invitations','customers','ledger_entries',
 'payment_allocations','reminders','reminder_preferences','notifications','shop_settings','audit_logs','schema_migrations']
 loop
 execute format('alter table %I enable row level security',t);
 execute format('alter table %I force row level security',t);
 if t<>'schema_migrations' then
 execute format('create policy scoped on %I for select to udhaar_app using (khata.member_role(%I) %s)',t,
 case when t='shops' then 'id' else 'shop_id' end,
 case when t in ('shop_invitations','audit_logs','shop_members') then '= ''OWNER'''
 when t='notifications' then 'is not null and user_id=khata.actor()' else 'is not null' end);
 execute format('grant select on %I to udhaar_app',t);
 end if;
 if t not in ('ledger_entries','audit_logs') then
 execute format('create trigger touched before update on %I for each row execute function touch()',t);
 end if;
 end loop;
end $$;

create policy add_customer on customers for insert to udhaar_app with check(member_role(shop_id) is not null and archived_at is null);
create policy edit_customer on customers for update to udhaar_app using(member_role(shop_id) is not null);
create policy post on ledger_entries for insert to udhaar_app with check(
 created_by=actor() and member_role(shop_id) is not null and (type<>'REVERSAL' or member_role(shop_id)='OWNER'));
create policy settings on shop_settings for all to udhaar_app using(member_role(shop_id)='OWNER');
grant insert(shop_id,name,phone),update(name,phone,archived_at) on customers to udhaar_app;
grant insert(shop_id,customer_id,type,amount_paise,note,due_date,occurred_at,created_by,idempotency_key,reverses_entry_id)
 on ledger_entries to udhaar_app;
grant insert(shop_id,language),update(language) on shop_settings to udhaar_app;

create function post_entry() returns trigger language plpgsql security definer set search_path=pg_catalog,khata,pg_temp as $$
begin
 if tg_when='BEFORE' then
 update customers set updated_at=now() where shop_id=new.shop_id and id=new.customer_id and archived_at is null;
 if not found then raise exception 'customer unavailable'; end if;
 if new.type='REVERSAL' and not exists(select from ledger_entries where id=new.reverses_entry_id
 and customer_id=new.customer_id and shop_id=new.shop_id and type<>'REVERSAL' and amount_paise=new.amount_paise)
 then raise exception 'invalid reversal'; end if;
 else
 perform allocate(new.shop_id,new.customer_id);
 insert into audit_logs(shop_id,actor_id,action,entity_id) values(new.shop_id,new.created_by,new.type,new.id);
 end if;
 return new;
end $$;
create trigger lock_customer before insert on ledger_entries for each row execute function post_entry();
create trigger allocate_entry after insert on ledger_entries for each row execute function post_entry();

create function guard_archive() returns trigger language plpgsql security definer set search_path=pg_catalog,khata,pg_temp as $$
begin
 if member_role(old.shop_id) is distinct from 'OWNER' or
 (select coalesce(sum(case type when 'CREDIT' then amount_paise else -amount_paise end),0)
 from ledger_entries e where customer_id=old.id and type<>'REVERSAL'
 and not exists(select from ledger_entries r where r.reverses_entry_id=e.id))<>0
 then raise exception 'archive requires owner and zero balance'; end if;
 return new;
end $$;
create trigger archive before update of archived_at on customers for each row execute function guard_archive();
revoke all on all functions in schema khata from public;
grant usage on schema khata to udhaar_app;
grant execute on function actor(), member_role(uuid) to udhaar_app;
