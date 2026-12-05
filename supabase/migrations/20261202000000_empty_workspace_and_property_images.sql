-- Remove the prototype seed state so every account starts with an empty workspace.
update public.propertyos_state
set records = '{
  "owner": {
    "properties": [],
    "tenants": [],
    "finances": [],
    "listings": [],
    "applications": [],
    "messages": []
  },
  "renter": {
    "search": [],
    "favorites": [],
    "tours": [],
    "applications": [],
    "messages": [],
    "profile": []
  }
}'::jsonb,
    maintenance = '[]'::jsonb,
    rent_state = '{"current": null, "ledger": [], "history": []}'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can list their property images" on storage.objects;
create policy "Users can list their property images"
on storage.objects for select
to authenticated
using (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "Users can upload their property images" on storage.objects;
create policy "Users can upload their property images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "Users can update their property images" on storage.objects;
create policy "Users can update their property images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'property-images'
  and owner_id = (select auth.uid()::text)
)
with check (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "Users can delete their property images" on storage.objects;
create policy "Users can delete their property images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'property-images'
  and owner_id = (select auth.uid()::text)
);
