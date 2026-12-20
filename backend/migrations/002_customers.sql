create table customers (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), name text not null check(trim(name)<>''),
 phone text, archived_at timestamptz, unique(shop_id,id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
