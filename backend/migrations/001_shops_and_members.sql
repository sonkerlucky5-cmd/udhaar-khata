create role udhaar_app login nobypassrls;
create table shops (id uuid primary key default gen_random_uuid(), name text not null check(trim(name)<>''), phone text,
 timezone text not null default 'Asia/Kolkata', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table shop_members (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), user_id uuid not null references auth.users(id),
 role text not null check(role in ('OWNER','STAFF')), active boolean not null default true,
 unique(shop_id,user_id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table shop_invitations (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), email text not null, token_hash text unique not null,
 expires_at timestamptz not null, accepted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create function touch() returns trigger language plpgsql as $$
begin new.updated_at=clock_timestamp(); return new; end $$;
