-- The transaction ledger. Cash, holdings and returns are always worked out from it.

create type public.transaction_type as enum
  ('BUY', 'SELL', 'DEPOSIT', 'WITHDRAWAL', 'DIVIDEND', 'FEE', 'FX_CONVERSION');

alter table public.accounts add constraint accounts_id_user_id_key unique (id, user_id);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  account_id uuid not null,
  type public.transaction_type not null,
  trade_date date not null,
  -- The currency of the price or amount; for a conversion, the currency paid.
  currency public.currency not null,
  symbol text check (symbol ~ '^[A-Z][A-Z0-9.]{0,9}$'),
  shares numeric(18, 6) check (shares > 0),
  price numeric(18, 6) check (price >= 0),
  fees numeric(18, 2) not null default 0 check (fees >= 0),
  -- For a dividend, the gross amount before tax.
  amount numeric(18, 2) check (amount > 0),
  tax_withheld numeric(18, 2) not null default 0 check (tax_withheld >= 0),
  -- What a currency conversion paid out.
  to_currency public.currency,
  to_amount numeric(18, 2) check (to_amount > 0),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- A transaction can only be in an account of the same user, and goes with it.
  foreign key (account_id, user_id) references public.accounts (id, user_id) on delete cascade,

  -- Each type has exactly the fields it needs.
  constraint transactions_trade_fields check (
    case when type in ('BUY', 'SELL')
      then shares is not null and price is not null and amount is null
      else shares is null and price is null and amount is not null and fees = 0
    end
  ),
  constraint transactions_symbol_field check ((symbol is not null) = (type in ('BUY', 'SELL', 'DIVIDEND'))),
  constraint transactions_tax_field check (tax_withheld = 0 or (type = 'DIVIDEND' and tax_withheld <= amount)),
  constraint transactions_conversion_fields check (
    case when type = 'FX_CONVERSION'
      then to_currency is not null and to_amount is not null and to_currency <> currency
      else to_currency is null and to_amount is null
    end
  )
);

create index transactions_replay_idx on public.transactions (user_id, trade_date, created_at, id);
create index transactions_account_owner_idx on public.transactions (account_id, user_id);

create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

alter table public.transactions enable row level security;

create policy "Users manage their own transactions" on public.transactions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.transactions from anon, authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
