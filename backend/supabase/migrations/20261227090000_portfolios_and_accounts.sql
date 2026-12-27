-- Portfolios and the broker accounts inside them. Each row belongs to one user.

create type public.currency as enum ('USD', 'ILS');

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name),
  unique (id, user_id)
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  portfolio_id uuid not null,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  currency public.currency not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (portfolio_id, name),
  -- An account can only be in a portfolio of the same user.
  foreign key (portfolio_id, user_id) references public.portfolios (id, user_id)
);

create index accounts_user_id_idx on public.accounts (user_id);
create index accounts_portfolio_owner_idx on public.accounts (portfolio_id, user_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger portfolios_updated_at before update on public.portfolios
  for each row execute function public.set_updated_at();
create trigger accounts_updated_at before update on public.accounts
  for each row execute function public.set_updated_at();

-- Users reach only their own rows. Visitors who are not signed in reach none.
alter table public.portfolios enable row level security;
alter table public.accounts enable row level security;

create policy "Users manage their own portfolios" on public.portfolios
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their own accounts" on public.accounts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.portfolios, public.accounts from anon, authenticated;
grant select, insert, update, delete on public.portfolios, public.accounts to authenticated;
