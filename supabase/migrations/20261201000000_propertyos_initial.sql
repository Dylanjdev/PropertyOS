create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'renter' check (role in ('owner', 'renter')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.propertyos_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  records jsonb not null default '{}'::jsonb,
  maintenance jsonb not null default '[]'::jsonb,
  rent_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists propertyos_state_set_updated_at on public.propertyos_state;
create trigger propertyos_state_set_updated_at
before update on public.propertyos_state
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('owner', 'renter')
        then new.raw_user_meta_data ->> 'role'
      else 'renter'
    end
  )
  on conflict (id) do update
  set full_name = excluded.full_name,
      role = excluded.role;

  return new;
end;
$$;

drop trigger if exists propertyos_on_auth_user_created on auth.users;
create trigger propertyos_on_auth_user_created
after insert or update of raw_user_meta_data on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, role)
select
  id,
  coalesce(raw_user_meta_data ->> 'full_name', ''),
  case
    when raw_user_meta_data ->> 'role' in ('owner', 'renter')
      then raw_user_meta_data ->> 'role'
    else 'renter'
  end
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.propertyos_state enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.propertyos_state from anon, authenticated;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.propertyos_state to authenticated;

drop policy if exists "Users can read their profile" on public.profiles;
create policy "Users can read their profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "Users can read their workspace" on public.propertyos_state;
create policy "Users can read their workspace"
on public.propertyos_state for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their workspace" on public.propertyos_state;
create policy "Users can create their workspace"
on public.propertyos_state for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their workspace" on public.propertyos_state;
create policy "Users can update their workspace"
on public.propertyos_state for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their workspace" on public.propertyos_state;
create policy "Users can delete their workspace"
on public.propertyos_state for delete
to authenticated
using ((select auth.uid()) = user_id);

