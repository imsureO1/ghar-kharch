-- Ghar Kharcha · one-time Supabase setup. Paste everything into SQL Editor → Run. Safe to run again.
create table if not exists public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null, name text, person text,
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), decided_at timestamptz, decided_by uuid
);
create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'approved') $$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'approved' and role = 'admin') $$;
create or replace function public.members_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  new.email := coalesce((select email from auth.users where id = auth.uid()), new.email);
  if not exists (select 1 from public.members where role = 'admin' and status = 'approved') then
    new.role := 'admin'; new.status := 'approved'; new.decided_at := now();
  else
    new.role := 'member'; new.status := 'pending'; new.decided_at := null; new.decided_by := null;
  end if;
  return new;
end $$;
drop trigger if exists members_before_insert on public.members;
create trigger members_before_insert before insert on public.members for each row execute function public.members_before_insert();
create or replace function public.members_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := old.user_id; new.email := old.email; new.created_at := old.created_at;
  if public.is_admin() then
    if new.status is distinct from old.status then new.decided_at := now(); new.decided_by := auth.uid(); end if;
    if old.role = 'admin' and (new.role <> 'admin' or new.status <> 'approved')
       and not exists (select 1 from public.members where role = 'admin' and status = 'approved' and user_id <> old.user_id) then
      new.role := 'admin'; new.status := 'approved';
    end if;
  else
    new.role := old.role; new.status := old.status; new.decided_at := old.decided_at; new.decided_by := old.decided_by;
  end if;
  return new;
end $$;
drop trigger if exists members_before_update on public.members;
create trigger members_before_update before update on public.members for each row execute function public.members_before_update();
alter table public.members enable row level security;
drop policy if exists members_select on public.members;
create policy members_select on public.members for select to authenticated using (user_id = auth.uid() or public.is_approved());
drop policy if exists members_insert on public.members;
create policy members_insert on public.members for insert to authenticated with check (true);
drop policy if exists members_update on public.members;
create policy members_update on public.members for update to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists members_delete on public.members;
create policy members_delete on public.members for delete to authenticated using (public.is_admin() and user_id <> auth.uid());

create table if not exists public.expenses (
  id text primary key, amt numeric not null default 0, cat text, d date, mode text, note text, text text,
  who text, by_person text, by_user uuid default auth.uid(), ts bigint,
  deleted boolean not null default false, updated_at timestamptz not null default now()
);
create index if not exists expenses_updated on public.expenses (updated_at);
create or replace function public.touch_updated() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists expenses_touch on public.expenses;
create trigger expenses_touch before insert or update on public.expenses for each row execute function public.touch_updated();
alter table public.expenses enable row level security;
drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses for select to authenticated using (public.is_approved());
drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses for insert to authenticated with check (public.is_approved());
drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses for update to authenticated using (public.is_approved()) with check (public.is_approved());

create table if not exists public.config (
  id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
drop trigger if exists config_touch on public.config;
create trigger config_touch before insert or update on public.config for each row execute function public.touch_updated();
alter table public.config enable row level security;
drop policy if exists config_select on public.config;
create policy config_select on public.config for select to authenticated using (public.is_approved());
drop policy if exists config_insert on public.config;
create policy config_insert on public.config for insert to authenticated with check (public.is_approved());
drop policy if exists config_update on public.config;
create policy config_update on public.config for update to authenticated using (public.is_approved()) with check (public.is_approved());

-- Who may reach the tables through the app's API at all (new Supabase projects no longer allow this by default).
-- Signed-in people only; the row rules above still decide which rows each of them can see or change.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.members to authenticated;
grant select, insert, update on public.expenses to authenticated;
grant select, insert, update on public.config to authenticated;
grant execute on function public.is_approved() to authenticated;
grant execute on function public.is_admin() to authenticated;
revoke all on public.members, public.expenses, public.config from anon;

do $$ begin
  begin alter publication supabase_realtime add table public.expenses; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.config;   exception when duplicate_object then null; end;
end $$;
