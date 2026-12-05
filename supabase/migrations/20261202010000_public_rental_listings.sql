create table if not exists public.rental_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null,
  owner_name text not null default '',
  title text not null,
  location text not null,
  price numeric(10, 2) not null check (price >= 0),
  bedrooms integer not null check (bedrooms >= 0),
  bathrooms numeric(3, 1) not null check (bathrooms >= 0),
  square_feet integer check (square_feet is null or square_feet > 0),
  description text not null default '',
  image_path text,
  status text not null default 'Draft' check (status in ('Draft', 'Published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, property_id)
);

drop trigger if exists rental_listings_set_updated_at on public.rental_listings;
create trigger rental_listings_set_updated_at
before update on public.rental_listings
for each row execute function public.set_updated_at();

create index if not exists rental_listings_owner_id_idx on public.rental_listings (owner_id);
create index if not exists rental_listings_status_published_at_idx on public.rental_listings (status, published_at desc);
create index if not exists rental_listings_price_idx on public.rental_listings (price);
create index if not exists rental_listings_bedrooms_idx on public.rental_listings (bedrooms);

alter table public.rental_listings enable row level security;

revoke all on table public.rental_listings from anon, authenticated;
grant select on table public.rental_listings to anon, authenticated;
grant insert, update, delete on table public.rental_listings to authenticated;

drop policy if exists "Anyone can read published rental listings" on public.rental_listings;
create policy "Anyone can read published rental listings"
on public.rental_listings for select
to anon, authenticated
using (status = 'Published');

drop policy if exists "Owners can read their rental listings" on public.rental_listings;
create policy "Owners can read their rental listings"
on public.rental_listings for select
to authenticated
using ((select auth.uid()) = owner_id);

drop policy if exists "Owners can create rental listings" on public.rental_listings;
create policy "Owners can create rental listings"
on public.rental_listings for insert
to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can update their rental listings" on public.rental_listings;
create policy "Owners can update their rental listings"
on public.rental_listings for update
to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete their rental listings" on public.rental_listings;
create policy "Owners can delete their rental listings"
on public.rental_listings for delete
to authenticated
using ((select auth.uid()) = owner_id);
