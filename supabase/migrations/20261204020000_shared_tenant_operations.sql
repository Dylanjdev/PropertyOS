create table if not exists public.maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete restrict,
  renter_id uuid not null references auth.users(id) on delete restrict,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  requester_name text not null default '',
  location text not null default '',
  title text not null,
  category text not null default 'Other',
  priority text not null default 'Normal' check (priority in ('Normal', 'High', 'Emergency')),
  description text not null,
  status text not null default 'New' check (status in ('New', 'Seen', 'In progress', 'Done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rent_charges (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete restrict,
  renter_id uuid not null references auth.users(id) on delete restrict,
  tenant_name text not null default '',
  property_label text not null default '',
  period text not null,
  due_date date not null,
  amount numeric(12, 2) not null check (amount >= 0),
  status text not null default 'Due' check (status in ('Due', 'Upcoming', 'Late', 'Paid', 'Waived')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rent_payments (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null unique references public.rent_charges(id) on delete restrict,
  lease_id uuid not null references public.leases(id) on delete restrict,
  owner_id uuid not null references auth.users(id) on delete restrict,
  renter_id uuid not null references auth.users(id) on delete restrict,
  amount numeric(12, 2) not null check (amount >= 0),
  method text not null default 'Demo checking account',
  processor text not null default 'demo',
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.rental_listings(id) on delete set null,
  application_id uuid references public.rental_applications(id) on delete set null,
  lease_id uuid references public.leases(id) on delete set null,
  owner_id uuid not null references auth.users(id) on delete restrict,
  renter_id uuid not null references auth.users(id) on delete restrict,
  subject text not null default '',
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (listing_id is not null or application_id is not null or lease_id is not null)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete restrict,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists maintenance_requests_owner_idx on public.maintenance_requests (owner_id, status, updated_at desc);
create index if not exists maintenance_requests_renter_idx on public.maintenance_requests (renter_id, status, updated_at desc);
create index if not exists rent_charges_owner_idx on public.rent_charges (owner_id, due_date desc);
create index if not exists rent_charges_renter_idx on public.rent_charges (renter_id, due_date desc);
create index if not exists rent_payments_owner_idx on public.rent_payments (owner_id, created_at desc);
create index if not exists rent_payments_renter_idx on public.rent_payments (renter_id, created_at desc);
create index if not exists conversations_owner_idx on public.conversations (owner_id, last_message_at desc);
create index if not exists conversations_renter_idx on public.conversations (renter_id, last_message_at desc);
create unique index if not exists conversations_listing_participants_idx on public.conversations (listing_id, owner_id, renter_id) where listing_id is not null;
create unique index if not exists conversations_lease_participants_idx on public.conversations (lease_id, owner_id, renter_id) where lease_id is not null;
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

drop trigger if exists maintenance_requests_set_updated_at on public.maintenance_requests;
create trigger maintenance_requests_set_updated_at before update on public.maintenance_requests
for each row execute function public.set_updated_at();

drop trigger if exists rent_charges_set_updated_at on public.rent_charges;
create trigger rent_charges_set_updated_at before update on public.rent_charges
for each row execute function public.set_updated_at();

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at before update on public.conversations
for each row execute function public.set_updated_at();

alter table public.maintenance_requests enable row level security;
alter table public.rent_charges enable row level security;
alter table public.rent_payments enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

revoke all on table public.maintenance_requests from anon, authenticated;
revoke all on table public.rent_charges from anon, authenticated;
revoke all on table public.rent_payments from anon, authenticated;
revoke all on table public.conversations from anon, authenticated;
revoke all on table public.messages from anon, authenticated;

grant select on table public.maintenance_requests to authenticated;
grant select on table public.rent_charges to authenticated;
grant select on table public.rent_payments to authenticated;
grant select on table public.conversations to authenticated;
grant select on table public.messages to authenticated;

create policy "Lease participants read maintenance requests"
on public.maintenance_requests for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = renter_id);

create policy "Lease participants read rent charges"
on public.rent_charges for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = renter_id);

create policy "Lease participants read rent payments"
on public.rent_payments for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = renter_id);

create policy "Conversation participants read conversations"
on public.conversations for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = renter_id);

create policy "Conversation participants read messages"
on public.messages for select to authenticated
using (exists (
  select 1 from public.conversations conversation
  where conversation.id = conversation_id
    and ((select auth.uid()) = conversation.owner_id or (select auth.uid()) = conversation.renter_id)
));

create or replace function public.save_maintenance_request(
  p_request_id uuid,
  p_lease_id uuid,
  p_title text,
  p_category text,
  p_priority text,
  p_description text
)
returns public.maintenance_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  lease public.leases;
  party public.lease_parties;
  request public.maintenance_requests;
  requester_name text;
begin
  select * into lease from public.leases where id = p_lease_id and status = 'active';
  select * into party from public.lease_parties
  where lease_id = p_lease_id and user_id = (select auth.uid()) and status = 'active'
  limit 1;
  if lease.id is null or (lease.owner_id <> (select auth.uid()) and party.id is null) then
    raise exception 'Active lease not found.';
  end if;
  if coalesce(trim(p_title), '') = '' or coalesce(trim(p_description), '') = '' then
    raise exception 'Issue title and description are required.';
  end if;
  if p_priority not in ('Normal', 'High', 'Emergency') then raise exception 'Invalid priority.'; end if;

  requester_name := case when lease.owner_id = (select auth.uid()) then 'Property owner' else coalesce(party.display_name, lease.tenant_name) end;
  if p_request_id is null then
    insert into public.maintenance_requests (
      lease_id, owner_id, renter_id, submitted_by, requester_name, location,
      title, category, priority, description, status
    ) values (
      lease.id, lease.owner_id, coalesce(party.user_id, (select user_id from public.lease_parties where lease_id = lease.id and party_type = 'primary_tenant' limit 1)),
      (select auth.uid()), requester_name,
      concat_ws(' · ', nullif(lease.unit_label, ''), nullif(lease.tenant_name, '')),
      trim(p_title), coalesce(nullif(trim(p_category), ''), 'Other'), p_priority, trim(p_description), 'New'
    ) returning * into request;
  else
    select * into request from public.maintenance_requests where id = p_request_id for update;
    if request.id is null or request.lease_id <> lease.id
      or ((select auth.uid()) not in (request.owner_id, request.submitted_by)) then
      raise exception 'Maintenance request not found.';
    end if;
    update public.maintenance_requests
    set title = trim(p_title), category = coalesce(nullif(trim(p_category), ''), 'Other'),
        priority = p_priority, description = trim(p_description)
    where id = request.id returning * into request;
  end if;
  return request;
end;
$$;

create or replace function public.update_maintenance_status(p_request_id uuid, p_status text)
returns public.maintenance_requests
language plpgsql
security definer
set search_path = ''
as $$
declare request public.maintenance_requests;
begin
  select * into request from public.maintenance_requests where id = p_request_id for update;
  if request.id is null or request.owner_id <> (select auth.uid()) then raise exception 'Maintenance request not found.'; end if;
  if p_status not in ('New', 'Seen', 'In progress', 'Done') then raise exception 'Invalid maintenance status.'; end if;
  update public.maintenance_requests set status = p_status where id = request.id returning * into request;
  return request;
end;
$$;

create or replace function public.delete_maintenance_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare request public.maintenance_requests;
begin
  select * into request from public.maintenance_requests where id = p_request_id for update;
  if request.id is null or ((select auth.uid()) not in (request.owner_id, request.submitted_by)) then
    raise exception 'Maintenance request not found.';
  end if;
  delete from public.maintenance_requests where id = request.id;
end;
$$;

create or replace function public.save_rent_charge(
  p_charge_id uuid,
  p_lease_id uuid,
  p_period text,
  p_due_date date,
  p_amount numeric,
  p_status text default 'Due'
)
returns public.rent_charges
language plpgsql
security definer
set search_path = ''
as $$
declare
  lease public.leases;
  party public.lease_parties;
  charge public.rent_charges;
  lease_label text;
begin
  select * into lease from public.leases where id = p_lease_id and owner_id = (select auth.uid()) and status = 'active';
  if lease.id is null then raise exception 'Active lease not found.'; end if;
  select * into party from public.lease_parties where lease_id = lease.id and party_type = 'primary_tenant' and status = 'active' limit 1;
  if party.id is null then raise exception 'This lease has no active primary tenant.'; end if;
  if coalesce(trim(p_period), '') = '' or p_amount < 0 then raise exception 'Period and a valid amount are required.'; end if;
  if p_status not in ('Due', 'Upcoming', 'Late', 'Paid', 'Waived') then raise exception 'Invalid charge status.'; end if;
  lease_label := concat_ws(' · ', nullif(lease.unit_label, ''), nullif(lease.tenant_name, ''));

  if p_charge_id is null then
    insert into public.rent_charges (
      lease_id, owner_id, renter_id, tenant_name, property_label, period, due_date, amount, status, paid_at
    ) values (
      lease.id, lease.owner_id, party.user_id, coalesce(party.display_name, lease.tenant_name), lease_label,
      trim(p_period), p_due_date, p_amount, p_status, case when p_status = 'Paid' then now() else null end
    ) returning * into charge;
  else
    select * into charge from public.rent_charges where id = p_charge_id for update;
    if charge.id is null or charge.owner_id <> (select auth.uid()) or exists (select 1 from public.rent_payments payment where payment.charge_id = charge.id) then
      raise exception 'Charge cannot be edited.';
    end if;
    update public.rent_charges
    set lease_id = lease.id, owner_id = lease.owner_id, renter_id = party.user_id,
        tenant_name = coalesce(party.display_name, lease.tenant_name), property_label = lease_label,
        period = trim(p_period), due_date = p_due_date, amount = p_amount, status = p_status,
        paid_at = case when p_status = 'Paid' then coalesce(paid_at, now()) else null end
    where id = charge.id returning * into charge;
  end if;
  return charge;
end;
$$;

create or replace function public.delete_rent_charge(p_charge_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.rent_charges where id = p_charge_id and owner_id = (select auth.uid())) then
    raise exception 'Charge not found.';
  end if;
  if exists (select 1 from public.rent_payments where charge_id = p_charge_id) then
    raise exception 'Paid charges cannot be deleted.';
  end if;
  delete from public.rent_charges where id = p_charge_id;
end;
$$;

create or replace function public.record_demo_rent_payment(p_charge_id uuid)
returns public.rent_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  charge public.rent_charges;
  payment public.rent_payments;
begin
  select * into charge from public.rent_charges where id = p_charge_id for update;
  if charge.id is null or charge.renter_id <> (select auth.uid()) then raise exception 'Rent charge not found.'; end if;
  if charge.status in ('Paid', 'Waived') then raise exception 'This charge does not have a payable balance.'; end if;
  insert into public.rent_payments (charge_id, lease_id, owner_id, renter_id, amount)
  values (charge.id, charge.lease_id, charge.owner_id, charge.renter_id, charge.amount)
  returning * into payment;
  update public.rent_charges set status = 'Paid', paid_at = now() where id = charge.id;
  return payment;
end;
$$;

create or replace function public.start_listing_conversation(p_listing_id uuid)
returns public.conversations
language plpgsql
security definer
set search_path = ''
as $$
declare
  listing public.rental_listings;
  conversation public.conversations;
begin
  select * into listing from public.rental_listings where id = p_listing_id and status = 'Published';
  if listing.id is null then raise exception 'Published listing not found.'; end if;
  if listing.owner_id = (select auth.uid()) then raise exception 'Owners cannot start renter conversations with their own listing.'; end if;
  insert into public.conversations (listing_id, owner_id, renter_id, subject)
  values (listing.id, listing.owner_id, (select auth.uid()), listing.title)
  on conflict (listing_id, owner_id, renter_id) where listing_id is not null
  do update set subject = excluded.subject
  returning * into conversation;
  return conversation;
end;
$$;

create or replace function public.start_lease_conversation(p_lease_id uuid)
returns public.conversations
language plpgsql
security definer
set search_path = ''
as $$
declare
  lease public.leases;
  party public.lease_parties;
  conversation public.conversations;
begin
  select * into lease from public.leases where id = p_lease_id and status = 'active';
  select * into party from public.lease_parties where lease_id = p_lease_id and party_type = 'primary_tenant' and status = 'active' limit 1;
  if lease.id is null or party.id is null or (select auth.uid()) not in (lease.owner_id, party.user_id) then
    raise exception 'Active lease not found.';
  end if;
  insert into public.conversations (lease_id, owner_id, renter_id, subject)
  values (lease.id, lease.owner_id, party.user_id, concat('Lease with ', lease.tenant_name))
  on conflict (lease_id, owner_id, renter_id) where lease_id is not null
  do update set subject = excluded.subject
  returning * into conversation;
  return conversation;
end;
$$;

create or replace function public.send_conversation_message(p_conversation_id uuid, p_body text)
returns public.messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  conversation public.conversations;
  message public.messages;
begin
  select * into conversation from public.conversations where id = p_conversation_id for update;
  if conversation.id is null or (select auth.uid()) not in (conversation.owner_id, conversation.renter_id) then
    raise exception 'Conversation not found.';
  end if;
  if char_length(trim(coalesce(p_body, ''))) not between 1 and 4000 then raise exception 'Message must be between 1 and 4,000 characters.'; end if;
  insert into public.messages (conversation_id, sender_id, body)
  values (conversation.id, (select auth.uid()), trim(p_body)) returning * into message;
  update public.conversations set last_message_at = now() where id = conversation.id;
  return message;
end;
$$;

revoke execute on function public.save_maintenance_request(uuid, uuid, text, text, text, text) from public, anon;
revoke execute on function public.update_maintenance_status(uuid, text) from public, anon;
revoke execute on function public.delete_maintenance_request(uuid) from public, anon;
revoke execute on function public.save_rent_charge(uuid, uuid, text, date, numeric, text) from public, anon;
revoke execute on function public.delete_rent_charge(uuid) from public, anon;
revoke execute on function public.record_demo_rent_payment(uuid) from public, anon;
revoke execute on function public.start_listing_conversation(uuid) from public, anon;
revoke execute on function public.start_lease_conversation(uuid) from public, anon;
revoke execute on function public.send_conversation_message(uuid, text) from public, anon;

grant execute on function public.save_maintenance_request(uuid, uuid, text, text, text, text) to authenticated;
grant execute on function public.update_maintenance_status(uuid, text) to authenticated;
grant execute on function public.delete_maintenance_request(uuid) to authenticated;
grant execute on function public.save_rent_charge(uuid, uuid, text, date, numeric, text) to authenticated;
grant execute on function public.delete_rent_charge(uuid) to authenticated;
grant execute on function public.record_demo_rent_payment(uuid) to authenticated;
grant execute on function public.start_listing_conversation(uuid) to authenticated;
grant execute on function public.start_lease_conversation(uuid) to authenticated;
grant execute on function public.send_conversation_message(uuid, text) to authenticated;

do $$
declare table_name text;
begin
  foreach table_name in array array['maintenance_requests', 'rent_charges', 'rent_payments', 'conversations', 'messages']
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
