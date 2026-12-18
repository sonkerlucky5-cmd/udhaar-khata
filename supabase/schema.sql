-- Supabase SQL Editor mein poora paste karke Run karo.
create table public.shops (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Meri Dukaan',
  phone text,
  created_at timestamptz not null default now()
);
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  type text not null check (type in ('credit', 'payment')),
  amount_paise bigint not null check (amount_paise > 0),
  note text,
  created_at timestamptz not null default now()
);
create index on public.customers (shop_id);
create index on public.transactions (customer_id);

-- Row Level Security: har dukandaar sirf apna data dekhe
alter table public.shops enable row level security;
alter table public.customers enable row level security;
alter table public.transactions enable row level security;

create policy "own shop" on public.shops for all
  using (id = auth.uid()) with check (id = auth.uid());
create policy "own customers" on public.customers for all
  using (shop_id = auth.uid()) with check (shop_id = auth.uid());
create policy "own transactions" on public.transactions for all
  using (shop_id = auth.uid())
  with check (shop_id = auth.uid() and exists (
    select 1 from public.customers c where c.id = customer_id and c.shop_id = auth.uid()));

-- Signup pe shop row apne aap ban jaye
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.shops (id, name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'shop_name', ''), 'Meri Dukaan'));
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Balance = credit ka sum - payment ka sum (RLS ke saath chalta hai)
create view public.customer_balances with (security_invoker = true) as
select c.id, c.shop_id, c.name, c.phone,
  coalesce(sum(case when t.type = 'credit' then t.amount_paise else -t.amount_paise end), 0)::bigint as balance_paise
from public.customers c
left join public.transactions t on t.customer_id = c.id
group by c.id;

-- Migration 1: customer transaction due dates for overdue tracking
alter table public.transactions add column if not exists due_date date;
create index if not exists transactions_customer_due_date_idx on public.transactions (customer_id, due_date);
