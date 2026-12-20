alter table shop_invitations add column cancelled_at timestamptz;
create unique index pending_email on shop_invitations(shop_id,lower(email))
 where accepted_at is null and cancelled_at is null;

-- Discovery and onboarding cannot depend on an already selected shop.
create function my_shops() returns table(id uuid,name text,role text)
 language sql stable security definer set search_path=pg_catalog,khata,pg_temp as $$
 select s.id,s.name,m.role from shops s join shop_members m on s.id=m.shop_id
 where m.active and m.user_id=actor() order by s.name,s.id $$;

create function onboard(label text) returns uuid language plpgsql security definer
 set search_path=pg_catalog,khata,pg_temp as $$
declare s uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended(actor()::text,0));
 if exists(select from shop_members where user_id=actor() and role='OWNER' and active)
 then raise unique_violation; end if;
 insert into shops(name) values(label) returning id into s;
 insert into shop_members(shop_id,user_id,role) values(s,actor(),'OWNER');
 insert into audit_logs(shop_id,actor_id,action,entity_id) values(s,actor(),'SHOP_CREATED',s);
 return s;
end $$;

create function accept_invite(digest text) returns uuid language plpgsql security definer
 set search_path=pg_catalog,khata,pg_temp as $$
declare i shop_invitations; s uuid;
begin
 select shop_id into s from shop_invitations where token_hash=digest;
 perform from shops where id=s for update;
 update shop_invitations set accepted_at=clock_timestamp()
 where token_hash=digest and accepted_at is null and cancelled_at is null and expires_at>clock_timestamp()
 and lower(email)=(select lower(email) from auth.users where id=actor() and email_confirmed_at is not null)
 returning * into i;
 if not found then raise insufficient_privilege; end if;
 insert into shop_members(shop_id,user_id,role) values(i.shop_id,actor(),'STAFF')
 on conflict(shop_id,user_id) do update set active=true,role='STAFF' where not shop_members.active;
 if not found then raise unique_violation; end if;
 insert into audit_logs(shop_id,actor_id,action,entity_id) values(s,actor(),'INVITE_ACCEPTED',i.id);
 return s;
end $$;

create function manage(s uuid,op text,target uuid,val text,digest text,hours int)
 returns uuid language plpgsql security definer set search_path=pg_catalog,khata,pg_temp as $$
declare result uuid;
begin
 perform from shops where id=s for update;
 if member_role(s) is distinct from 'OWNER' then raise insufficient_privilege; end if;
 case op
 when 'SHOP_UPDATED' then
 update shops set name=val where id=s returning id into result;
 when 'INVITED' then
 if exists(select from shop_members m join auth.users u on u.id=m.user_id
 where m.shop_id=s and m.active and lower(u.email)=val) then raise unique_violation; end if;
 update shop_invitations set cancelled_at=now() where shop_id=s and email=val
 and expires_at<=now() and cancelled_at is null and accepted_at is null;
 insert into shop_invitations(shop_id,email,token_hash,expires_at)
 values(s,val,digest,now()+make_interval(hours=>hours)) returning id into result;
 when 'CANCELLED' then
 update shop_invitations set cancelled_at=now() where shop_id=s and id=target
 and accepted_at is null and cancelled_at is null returning id into result;
 when 'ROLE_CHANGED','REVOKED' then
 update shop_members set active=op<>'REVOKED',role=case when op='REVOKED' then role else val end
 where id=target and shop_id=s and active returning id into result;
 if not exists(select from shop_members where shop_id=s and active and role='OWNER')
 then raise check_violation; end if;
 else raise insufficient_privilege;
 end case;
 if result is null then raise no_data_found; end if;
 insert into audit_logs(shop_id,actor_id,action,entity_id) values(s,actor(),op,result);
 return result;
end $$;
revoke all on function my_shops(),onboard(text),accept_invite(text),manage(uuid,text,uuid,text,text,int) from public;
grant execute on function my_shops(),onboard(text),accept_invite(text),manage(uuid,text,uuid,text,text,int) to udhaar_app;
revoke select on shop_invitations from udhaar_app;
grant select(id,shop_id,email,expires_at,accepted_at,cancelled_at,created_at) on shop_invitations to udhaar_app;
