-- Checks that two users never see or change each other's data. Any failure
-- stops the script with an error. Everything is rolled back at the end.
begin;

do $$
begin
  if exists (
    select 1 from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity
  ) then raise exception 'A table has no row-level security'; end if;
end $$;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b');

-- User A creates a portfolio with an account.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
insert into public.portfolios (id, name) values ('10000000-0000-0000-0000-00000000000a', 'Long-term');
insert into public.accounts (portfolio_id, name, currency)
  values ('10000000-0000-0000-0000-00000000000a', 'Main account', 'USD');

do $$
begin
  if (select count(*) from public.portfolios) <> 1 or (select count(*) from public.accounts) <> 1 then
    raise exception 'User A does not see their own rows';
  end if;
end $$;

-- User B sees nothing, changes nothing and cannot write in A's name.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

do $$
declare changed int;
begin
  if exists (select 1 from public.portfolios) or exists (select 1 from public.accounts) then
    raise exception 'User B sees rows of user A';
  end if;

  update public.portfolios set name = 'Taken';
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'User B changed a portfolio of user A'; end if;

  delete from public.accounts;
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'User B deleted an account of user A'; end if;

  begin
    insert into public.portfolios (user_id, name) values ('00000000-0000-0000-0000-00000000000a', 'Forged');
    raise exception 'User B created a portfolio for user A';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.accounts (portfolio_id, name, currency)
      values ('10000000-0000-0000-0000-00000000000a', 'Intruder', 'USD');
    raise exception 'User B added an account to a portfolio of user A';
  exception when foreign_key_violation then null;
  end;
end $$;

-- A visitor who is not signed in has no access at all.
set local role anon;
do $$
begin
  perform 1 from public.portfolios;
  raise exception 'A visitor can read portfolios';
exception when insufficient_privilege then null;
end $$;

rollback;
select 'Isolation checks passed' as result;
