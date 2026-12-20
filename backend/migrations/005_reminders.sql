create table reminders (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), customer_id uuid not null, foreign key(shop_id,customer_id) references customers(shop_id,id),
 status text not null check(status in ('LINK_CREATED','QUEUED','SENT','DELIVERED','FAILED')),
 channel text not null default 'WHATSAPP', provider_message_id text unique, created_by uuid not null,
 foreign key(shop_id,created_by) references shop_members(shop_id,user_id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table reminder_preferences (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), customer_id uuid not null, foreign key(shop_id,customer_id) references customers(shop_id,id),
 enabled boolean not null default false, unique(shop_id,customer_id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
