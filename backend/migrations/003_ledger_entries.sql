create table ledger_entries (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops(id), customer_id uuid not null, foreign key(shop_id,customer_id) references customers(shop_id,id),
 type text not null check(type in ('CREDIT','PAYMENT','REVERSAL')),
 amount_paise bigint not null check(amount_paise>0), due_date date check(type='CREDIT' or due_date is null),
 note text, occurred_at timestamptz not null default now(), created_by uuid not null,
 foreign key(shop_id,created_by) references shop_members(shop_id,user_id),
 idempotency_key text not null check(trim(idempotency_key)<>''), unique(shop_id,idempotency_key),
 unique(shop_id,customer_id,id), reverses_entry_id uuid unique,
 check((type='REVERSAL')=(reverses_entry_id is not null)),
 foreign key(shop_id,customer_id,reverses_entry_id) references ledger_entries(shop_id,customer_id,id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create function immutable_row() returns trigger language plpgsql as $$
begin raise exception 'immutable history'; end $$;
create trigger immutable before update or delete on ledger_entries for each row execute function immutable_row();
