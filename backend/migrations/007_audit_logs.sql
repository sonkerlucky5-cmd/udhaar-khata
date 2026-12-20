create table audit_logs (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), actor_id uuid not null, action text not null, entity_id uuid not null,
 foreign key(shop_id,actor_id) references shop_members(shop_id,user_id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create trigger immutable before update or delete on audit_logs for each row execute function immutable_row();
