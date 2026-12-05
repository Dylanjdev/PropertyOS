create table if not exists public.renter_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  legal_name text not null default '',
  phone text not null default '',
  current_address text not null default '',
  employer text not null default '',
  employment_status text not null default '',
  monthly_income numeric(12, 2) check (monthly_income is null or monthly_income >= 0),
  household_size integer check (household_size is null or household_size > 0),
  pets text not null default '',
  additional_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rental_applications (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.rental_listings(id) on delete cascade,
  property_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  applicant_user_id uuid not null references auth.users(id) on delete cascade,
  application_data jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in (
    'draft', 'submitted', 'under_review', 'approved', 'declined', 'withdrawn',
    'lease_offered', 'lease_accepted', 'lease_declined'
  )),
  terms_accepted boolean not null default false,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, applicant_user_id)
);

create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.rental_applications(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  from_status text,
  to_status text,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.leases (
  id uuid primary key default gen_random_uuid(),
  application_id uuid unique references public.rental_applications(id) on delete set null,
  listing_id uuid references public.rental_listings(id) on delete set null,
  property_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete restrict,
  tenant_name text not null default '',
  tenant_email text not null default '',
  unit_label text not null default '',
  start_date date not null,
  end_date date not null,
  monthly_rent numeric(12, 2) not null check (monthly_rent >= 0),
  security_deposit numeric(12, 2) not null default 0 check (security_deposit >= 0),
  terms text not null default '',
  status text not null default 'offered' check (status in ('offered', 'active', 'declined', 'cancelled', 'ended')),
  offered_at timestamptz not null default now(),
  responded_at timestamptz,
  accepted_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date)
);

create table if not exists public.lease_parties (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  display_name text not null default '',
  email text not null default '',
  party_type text not null default 'primary_tenant' check (party_type in ('primary_tenant', 'co_tenant', 'guarantor', 'occupant')),
  status text not null default 'active' check (status in ('invited', 'active', 'removed')),
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lease_id, user_id)
);

create table if not exists public.tenant_invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null,
  property_title text not null,
  tenant_name text not null,
  tenant_email text not null,
  unit_label text not null default '',
  start_date date not null,
  end_date date not null,
  monthly_rent numeric(12, 2) not null check (monthly_rent >= 0),
  security_deposit numeric(12, 2) not null default 0 check (security_deposit >= 0),
  terms text not null default '',
  invite_hash text not null unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  accepted_by uuid references auth.users(id) on delete set null,
  lease_id uuid references public.leases(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '30 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date)
);

create table if not exists public.lease_events (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  from_status text,
  to_status text,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists rental_applications_owner_status_idx on public.rental_applications (owner_id, status, submitted_at desc);
create index if not exists rental_applications_applicant_idx on public.rental_applications (applicant_user_id, updated_at desc);
create index if not exists rental_applications_listing_idx on public.rental_applications (listing_id);
create index if not exists application_events_application_idx on public.application_events (application_id, created_at);
create index if not exists leases_owner_status_idx on public.leases (owner_id, status, start_date);
create index if not exists leases_listing_idx on public.leases (listing_id);
create unique index if not exists leases_one_open_offer_per_listing_idx
on public.leases (listing_id)
where listing_id is not null and status in ('offered', 'active');
create index if not exists lease_parties_user_idx on public.lease_parties (user_id, status);
create index if not exists lease_parties_owner_idx on public.lease_parties (owner_id, status);
create index if not exists tenant_invitations_owner_idx on public.tenant_invitations (owner_id, status, created_at desc);
create index if not exists lease_events_lease_idx on public.lease_events (lease_id, created_at);

drop trigger if exists renter_profiles_set_updated_at on public.renter_profiles;
create trigger renter_profiles_set_updated_at before update on public.renter_profiles
for each row execute function public.set_updated_at();

drop trigger if exists rental_applications_set_updated_at on public.rental_applications;
create trigger rental_applications_set_updated_at before update on public.rental_applications
for each row execute function public.set_updated_at();

drop trigger if exists leases_set_updated_at on public.leases;
create trigger leases_set_updated_at before update on public.leases
for each row execute function public.set_updated_at();

drop trigger if exists lease_parties_set_updated_at on public.lease_parties;
create trigger lease_parties_set_updated_at before update on public.lease_parties
for each row execute function public.set_updated_at();

drop trigger if exists tenant_invitations_set_updated_at on public.tenant_invitations;
create trigger tenant_invitations_set_updated_at before update on public.tenant_invitations
for each row execute function public.set_updated_at();

create or replace function public.sync_application_listing_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_listing public.rental_listings;
begin
  select * into source_listing
  from public.rental_listings
  where id = new.listing_id;

  if source_listing.id is null then
    raise exception 'Rental listing not found.';
  end if;

  new.owner_id := source_listing.owner_id;
  new.property_id := source_listing.property_id;
  return new;
end;
$$;

drop trigger if exists rental_applications_sync_listing on public.rental_applications;
create trigger rental_applications_sync_listing
before insert or update of listing_id on public.rental_applications
for each row execute function public.sync_application_listing_owner();

create or replace function public.protect_application_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.listing_id is distinct from old.listing_id
    or new.property_id is distinct from old.property_id
    or new.owner_id is distinct from old.owner_id
    or new.applicant_user_id is distinct from old.applicant_user_id then
    raise exception 'Application ownership and listing cannot be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists rental_applications_protect_identity on public.rental_applications;
create trigger rental_applications_protect_identity
before update on public.rental_applications
for each row execute function public.protect_application_identity();

create or replace function public.audit_application_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.application_events (application_id, actor_id, event_type, to_status)
    values (new.id, (select auth.uid()), 'application_created', new.status);
  elsif old.status is distinct from new.status then
    insert into public.application_events (application_id, actor_id, event_type, from_status, to_status)
    values (new.id, (select auth.uid()), 'status_changed', old.status, new.status);
  end if;
  return new;
end;
$$;

drop trigger if exists rental_applications_audit_status on public.rental_applications;
create trigger rental_applications_audit_status
after insert or update of status on public.rental_applications
for each row execute function public.audit_application_status();

create or replace function public.audit_lease_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.lease_events (lease_id, actor_id, event_type, to_status)
    values (new.id, (select auth.uid()), 'lease_created', new.status);
  elsif old.status is distinct from new.status then
    insert into public.lease_events (lease_id, actor_id, event_type, from_status, to_status)
    values (new.id, (select auth.uid()), 'status_changed', old.status, new.status);
  end if;
  return new;
end;
$$;

drop trigger if exists leases_audit_status on public.leases;
create trigger leases_audit_status
after insert or update of status on public.leases
for each row execute function public.audit_lease_status();

alter table public.renter_profiles enable row level security;
alter table public.rental_applications enable row level security;
alter table public.application_events enable row level security;
alter table public.leases enable row level security;
alter table public.lease_parties enable row level security;
alter table public.tenant_invitations enable row level security;
alter table public.lease_events enable row level security;

revoke all on table public.renter_profiles from anon, authenticated;
revoke all on table public.rental_applications from anon, authenticated;
revoke all on table public.application_events from anon, authenticated;
revoke all on table public.leases from anon, authenticated;
revoke all on table public.lease_parties from anon, authenticated;
revoke all on table public.tenant_invitations from anon, authenticated;
revoke all on table public.lease_events from anon, authenticated;

grant select, insert, update on table public.renter_profiles to authenticated;
grant select, insert, update on table public.rental_applications to authenticated;
grant select on table public.application_events to authenticated;
grant select on table public.leases to authenticated;
grant select on table public.lease_parties to authenticated;
grant select on table public.tenant_invitations to authenticated;
grant select on table public.lease_events to authenticated;

create policy "Renters manage their own reusable profile"
on public.renter_profiles for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Application participants can read applications"
on public.rental_applications for select to authenticated
using ((select auth.uid()) = applicant_user_id or (select auth.uid()) = owner_id);

create policy "Renters create their own application drafts"
on public.rental_applications for insert to authenticated
with check (
  (select auth.uid()) = applicant_user_id
  and status = 'draft'
  and exists (
    select 1 from public.rental_listings listing
    where listing.id = listing_id and listing.status = 'Published'
  )
);

create policy "Renters edit only reusable application drafts"
on public.rental_applications for update to authenticated
using (
  (select auth.uid()) = applicant_user_id
  and status in ('draft', 'withdrawn', 'declined', 'lease_declined')
)
with check (
  (select auth.uid()) = applicant_user_id
  and status = 'draft'
  and exists (
    select 1 from public.rental_listings listing
    where listing.id = listing_id and listing.status = 'Published'
  )
);

create policy "Application participants can read history"
on public.application_events for select to authenticated
using (exists (
  select 1 from public.rental_applications application
  where application.id = application_id
    and ((select auth.uid()) = application.applicant_user_id or (select auth.uid()) = application.owner_id)
));

create policy "Lease participants can read leases"
on public.leases for select to authenticated
using (
  (select auth.uid()) = owner_id
  or exists (
    select 1 from public.rental_applications application
    where application.id = application_id and application.applicant_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.lease_parties party
    where party.lease_id = id and party.user_id = (select auth.uid())
  )
);

create policy "Lease participants can read parties"
on public.lease_parties for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = user_id);

create policy "Owners and accepters can read tenant invitations"
on public.tenant_invitations for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = accepted_by);

create policy "Lease participants can read lease history"
on public.lease_events for select to authenticated
using (exists (
  select 1 from public.leases lease
  where lease.id = lease_id
    and (
      lease.owner_id = (select auth.uid())
      or exists (
        select 1 from public.lease_parties party
        where party.lease_id = lease.id and party.user_id = (select auth.uid())
      )
      or exists (
        select 1 from public.rental_applications application
        where application.id = lease.application_id and application.applicant_user_id = (select auth.uid())
      )
    )
));

create or replace function public.submit_rental_application(p_application_id uuid)
returns public.rental_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  application public.rental_applications;
begin
  select * into application from public.rental_applications where id = p_application_id for update;
  if application.id is null or application.applicant_user_id <> (select auth.uid()) then
    raise exception 'Application not found.';
  end if;
  if application.status <> 'draft' then
    raise exception 'Only draft applications can be submitted.';
  end if;
  if not application.terms_accepted
    or coalesce(application.application_data ->> 'full_name', '') = ''
    or coalesce(application.application_data ->> 'phone', '') = ''
    or coalesce(application.application_data ->> 'email', '') = ''
    or coalesce(application.application_data ->> 'move_in_date', '') = ''
    or coalesce(application.application_data ->> 'monthly_income', '') = '' then
    raise exception 'Complete the required application fields and consent before submitting.';
  end if;
  if not exists (
    select 1 from public.rental_listings listing
    where listing.id = application.listing_id and listing.status = 'Published'
  ) then
    raise exception 'This rental is no longer accepting applications.';
  end if;

  update public.rental_applications
  set status = 'submitted', submitted_at = now(), reviewed_at = null, decided_at = null
  where id = p_application_id
  returning * into application;
  return application;
end;
$$;

create or replace function public.withdraw_rental_application(p_application_id uuid)
returns public.rental_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  application public.rental_applications;
begin
  select * into application from public.rental_applications where id = p_application_id for update;
  if application.id is null or application.applicant_user_id <> (select auth.uid()) then
    raise exception 'Application not found.';
  end if;
  if application.status not in ('submitted', 'under_review', 'approved') then
    raise exception 'This application cannot be withdrawn.';
  end if;
  update public.rental_applications set status = 'withdrawn' where id = p_application_id returning * into application;
  return application;
end;
$$;

create or replace function public.review_rental_application(p_application_id uuid, p_status text, p_note text default '')
returns public.rental_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  application public.rental_applications;
begin
  select * into application from public.rental_applications where id = p_application_id for update;
  if application.id is null or application.owner_id <> (select auth.uid()) then
    raise exception 'Application not found.';
  end if;
  if p_status not in ('under_review', 'approved', 'declined') then
    raise exception 'Invalid review decision.';
  end if;
  if application.status not in ('submitted', 'under_review', 'approved') then
    raise exception 'This application is not available for review.';
  end if;

  update public.rental_applications
  set status = p_status,
      reviewed_at = coalesce(reviewed_at, now()),
      decided_at = case when p_status in ('approved', 'declined') then now() else null end
  where id = p_application_id
  returning * into application;

  if coalesce(trim(p_note), '') <> '' then
    insert into public.application_events (application_id, actor_id, event_type, from_status, to_status, note)
    values (application.id, (select auth.uid()), 'review_note', application.status, application.status, trim(p_note));
  end if;
  return application;
end;
$$;

create or replace function public.create_lease_offer(
  p_application_id uuid,
  p_start_date date,
  p_end_date date,
  p_monthly_rent numeric,
  p_security_deposit numeric default 0,
  p_unit_label text default '',
  p_terms text default ''
)
returns public.leases
language plpgsql
security definer
set search_path = ''
as $$
declare
  application public.rental_applications;
  lease public.leases;
begin
  select * into application from public.rental_applications where id = p_application_id for update;
  if application.id is null or application.owner_id <> (select auth.uid()) then
    raise exception 'Application not found.';
  end if;
  if application.status <> 'approved' then
    raise exception 'Approve the application before offering a lease.';
  end if;
  if p_end_date <= p_start_date or p_monthly_rent < 0 or p_security_deposit < 0 then
    raise exception 'Enter valid lease dates and amounts.';
  end if;
  if exists (select 1 from public.leases existing where existing.listing_id = application.listing_id and existing.status in ('offered', 'active')) then
    raise exception 'This listing already has an open lease offer or active lease.';
  end if;

  insert into public.leases (
    application_id, listing_id, property_id, owner_id, tenant_name, tenant_email,
    unit_label, start_date, end_date, monthly_rent, security_deposit, terms, status
  ) values (
    application.id, application.listing_id, application.property_id, application.owner_id,
    coalesce(application.application_data ->> 'full_name', ''),
    coalesce(application.application_data ->> 'email', ''),
    coalesce(p_unit_label, ''), p_start_date, p_end_date, p_monthly_rent,
    coalesce(p_security_deposit, 0), coalesce(p_terms, ''), 'offered'
  ) returning * into lease;

  update public.rental_applications set status = 'lease_offered' where id = application.id;
  return lease;
end;
$$;

create or replace function public.respond_to_lease_offer(p_lease_id uuid, p_response text)
returns public.leases
language plpgsql
security definer
set search_path = ''
as $$
declare
  lease public.leases;
  application public.rental_applications;
  applicant_email text;
begin
  select * into lease from public.leases where id = p_lease_id for update;
  select * into application from public.rental_applications where id = lease.application_id for update;
  if lease.id is null or application.applicant_user_id <> (select auth.uid()) then
    raise exception 'Lease offer not found.';
  end if;
  if lease.status <> 'offered' then
    raise exception 'This lease offer has already been answered.';
  end if;
  if p_response not in ('accept', 'decline') then
    raise exception 'Choose accept or decline.';
  end if;

  if p_response = 'decline' then
    update public.leases set status = 'declined', responded_at = now() where id = lease.id returning * into lease;
    update public.rental_applications set status = 'lease_declined' where id = application.id;
    return lease;
  end if;

  if exists (
    select 1 from public.leases existing
    where existing.listing_id = lease.listing_id and existing.status = 'active' and existing.id <> lease.id
  ) then
    raise exception 'This rental already has an active lease.';
  end if;

  applicant_email := coalesce(application.application_data ->> 'email', (select auth.jwt() ->> 'email'));
  update public.leases
  set status = 'active', responded_at = now(), accepted_at = now()
  where id = lease.id
  returning * into lease;

  insert into public.lease_parties (lease_id, owner_id, user_id, display_name, email, party_type, status)
  values (
    lease.id, lease.owner_id, application.applicant_user_id,
    coalesce(application.application_data ->> 'full_name', ''), applicant_email,
    'primary_tenant', 'active'
  ) on conflict (lease_id, user_id) do update set status = 'active';

  update public.rental_applications set status = 'lease_accepted' where id = application.id;
  update public.rental_listings set status = 'Draft' where id = lease.listing_id;
  update public.rental_applications
  set status = 'declined', decided_at = now()
  where listing_id = lease.listing_id
    and id <> application.id
    and status in ('submitted', 'under_review', 'approved');
  return lease;
end;
$$;

create or replace function public.end_lease(p_lease_id uuid)
returns public.leases
language plpgsql
security definer
set search_path = ''
as $$
declare
  lease public.leases;
begin
  select * into lease from public.leases where id = p_lease_id for update;
  if lease.id is null or lease.owner_id <> (select auth.uid()) then
    raise exception 'Lease not found.';
  end if;
  if lease.status <> 'active' then
    raise exception 'Only active leases can be ended.';
  end if;
  update public.leases set status = 'ended', ended_at = now() where id = lease.id returning * into lease;
  update public.lease_parties set status = 'removed' where lease_id = lease.id;
  return lease;
end;
$$;

create or replace function public.create_tenant_invitation(
  p_property_id uuid,
  p_property_title text,
  p_tenant_name text,
  p_tenant_email text,
  p_start_date date,
  p_end_date date,
  p_monthly_rent numeric,
  p_security_deposit numeric default 0,
  p_unit_label text default '',
  p_terms text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw_code text := replace(gen_random_uuid()::text, '-', '');
  invitation public.tenant_invitations;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required.'; end if;
  if coalesce(trim(p_property_title), '') = '' or coalesce(trim(p_tenant_name), '') = '' or coalesce(trim(p_tenant_email), '') = '' then
    raise exception 'Property, tenant name, and email are required.';
  end if;
  if p_end_date <= p_start_date or p_monthly_rent < 0 or p_security_deposit < 0 then
    raise exception 'Enter valid lease dates and amounts.';
  end if;

  insert into public.tenant_invitations (
    owner_id, property_id, property_title, tenant_name, tenant_email, unit_label,
    start_date, end_date, monthly_rent, security_deposit, terms, invite_hash
  ) values (
    (select auth.uid()), p_property_id, trim(p_property_title), trim(p_tenant_name), lower(trim(p_tenant_email)),
    coalesce(trim(p_unit_label), ''), p_start_date, p_end_date, p_monthly_rent,
    coalesce(p_security_deposit, 0), coalesce(p_terms, ''), encode(extensions.digest(raw_code, 'sha256'), 'hex')
  ) returning * into invitation;

  return jsonb_build_object('invitation_id', invitation.id, 'invite_code', raw_code, 'expires_at', invitation.expires_at);
end;
$$;

create or replace function public.lookup_tenant_invitation(p_invite_code text)
returns table (
  invitation_id uuid,
  property_title text,
  tenant_name text,
  tenant_email text,
  unit_label text,
  start_date date,
  end_date date,
  monthly_rent numeric,
  security_deposit numeric,
  terms text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  select invitation.id, invitation.property_title, invitation.tenant_name, invitation.tenant_email,
    invitation.unit_label, invitation.start_date, invitation.end_date, invitation.monthly_rent,
    invitation.security_deposit, invitation.terms, invitation.expires_at
  from public.tenant_invitations invitation
  where invitation.invite_hash = encode(extensions.digest(trim(p_invite_code), 'sha256'), 'hex')
    and invitation.status = 'pending'
    and invitation.expires_at > now()
    and lower(invitation.tenant_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''));
end;
$$;

create or replace function public.accept_tenant_invitation(p_invite_code text)
returns public.leases
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.tenant_invitations;
  lease public.leases;
begin
  select * into invitation
  from public.tenant_invitations
  where invite_hash = encode(extensions.digest(trim(p_invite_code), 'sha256'), 'hex')
  for update;

  if invitation.id is null or invitation.status <> 'pending' or invitation.expires_at <= now() then
    raise exception 'Invitation not found or expired.';
  end if;
  if lower(invitation.tenant_email) <> lower(coalesce((select auth.jwt() ->> 'email'), '')) then
    raise exception 'This invitation belongs to a different email address.';
  end if;

  insert into public.leases (
    property_id, owner_id, tenant_name, tenant_email, unit_label, start_date, end_date,
    monthly_rent, security_deposit, terms, status, responded_at, accepted_at
  ) values (
    invitation.property_id, invitation.owner_id, invitation.tenant_name, invitation.tenant_email,
    invitation.unit_label, invitation.start_date, invitation.end_date, invitation.monthly_rent,
    invitation.security_deposit, invitation.terms, 'active', now(), now()
  ) returning * into lease;

  insert into public.lease_parties (lease_id, owner_id, user_id, display_name, email, party_type, status)
  values (lease.id, lease.owner_id, (select auth.uid()), invitation.tenant_name, invitation.tenant_email, 'primary_tenant', 'active');

  update public.tenant_invitations
  set status = 'accepted', accepted_by = (select auth.uid()), lease_id = lease.id, accepted_at = now()
  where id = invitation.id;
  return lease;
end;
$$;

create or replace function public.revoke_tenant_invitation(p_invitation_id uuid)
returns public.tenant_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.tenant_invitations;
begin
  select * into invitation from public.tenant_invitations where id = p_invitation_id for update;
  if invitation.id is null or invitation.owner_id <> (select auth.uid()) then
    raise exception 'Invitation not found.';
  end if;
  if invitation.status <> 'pending' then
    raise exception 'Only pending invitations can be revoked.';
  end if;
  update public.tenant_invitations set status = 'revoked' where id = invitation.id returning * into invitation;
  return invitation;
end;
$$;

revoke execute on function public.submit_rental_application(uuid) from public, anon;
revoke execute on function public.withdraw_rental_application(uuid) from public, anon;
revoke execute on function public.review_rental_application(uuid, text, text) from public, anon;
revoke execute on function public.create_lease_offer(uuid, date, date, numeric, numeric, text, text) from public, anon;
revoke execute on function public.respond_to_lease_offer(uuid, text) from public, anon;
revoke execute on function public.end_lease(uuid) from public, anon;
revoke execute on function public.create_tenant_invitation(uuid, text, text, text, date, date, numeric, numeric, text, text) from public, anon;
revoke execute on function public.lookup_tenant_invitation(text) from public, anon;
revoke execute on function public.accept_tenant_invitation(text) from public, anon;
revoke execute on function public.revoke_tenant_invitation(uuid) from public, anon;

grant execute on function public.submit_rental_application(uuid) to authenticated;
grant execute on function public.withdraw_rental_application(uuid) to authenticated;
grant execute on function public.review_rental_application(uuid, text, text) to authenticated;
grant execute on function public.create_lease_offer(uuid, date, date, numeric, numeric, text, text) to authenticated;
grant execute on function public.respond_to_lease_offer(uuid, text) to authenticated;
grant execute on function public.end_lease(uuid) to authenticated;
grant execute on function public.create_tenant_invitation(uuid, text, text, text, date, date, numeric, numeric, text, text) to authenticated;
grant execute on function public.lookup_tenant_invitation(text) to authenticated;
grant execute on function public.accept_tenant_invitation(text) to authenticated;
grant execute on function public.revoke_tenant_invitation(uuid) to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['rental_applications', 'application_events', 'leases', 'lease_parties', 'tenant_invitations', 'lease_events']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;
