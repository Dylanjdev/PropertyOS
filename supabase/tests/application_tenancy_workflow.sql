begin;

insert into auth.users (
  id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, is_sso_user, is_anonymous
) values
  ('00000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'owner-workflow-test@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Owner Test","role":"owner"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'renter-workflow-test@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Renter Test","role":"renter"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000013', 'authenticated', 'authenticated', 'other-workflow-test@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Other Test","role":"renter"}', now(), now(), false, false);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011","email":"owner-workflow-test@example.com","role":"authenticated"}', true);

insert into public.rental_listings (
  id, owner_id, property_id, owner_name, title, location, price,
  bedrooms, bathrooms, square_feet, description, status, published_at
) values (
  '00000000-0000-4000-8000-000000000021',
  '00000000-0000-4000-8000-000000000011',
  '00000000-0000-4000-8000-000000000031',
  'Owner Test', 'Workflow Test Rental', '123 Test Street', 1800,
  2, 1, 900, 'Transaction-scoped workflow test.', 'Published', now()
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012","email":"renter-workflow-test@example.com","role":"authenticated"}', true);

insert into public.rental_applications (
  id, listing_id, applicant_user_id, application_data, terms_accepted
) values (
  '00000000-0000-4000-8000-000000000041',
  '00000000-0000-4000-8000-000000000021',
  '00000000-0000-4000-8000-000000000012',
  '{"full_name":"Renter Test","email":"renter-workflow-test@example.com","phone":"555-0100","move_in_date":"2027-01-01","monthly_income":"6000"}',
  true
);

select 1 / case when count(*) = 1 then 1 else 0 end as renter_can_read_own_draft
from public.rental_applications where id = '00000000-0000-4000-8000-000000000041';

select public.submit_rental_application('00000000-0000-4000-8000-000000000041');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000013', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000013","email":"other-workflow-test@example.com","role":"authenticated"}', true);

select 1 / case when count(*) = 0 then 1 else 0 end as unrelated_user_is_blocked
from public.rental_applications where id = '00000000-0000-4000-8000-000000000041';

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011","email":"owner-workflow-test@example.com","role":"authenticated"}', true);

select 1 / case when count(*) = 1 then 1 else 0 end as owner_can_read_submitted_application
from public.rental_applications
where id = '00000000-0000-4000-8000-000000000041' and status = 'submitted';

select public.review_rental_application('00000000-0000-4000-8000-000000000041', 'under_review', 'Test review');
select public.review_rental_application('00000000-0000-4000-8000-000000000041', 'approved', 'Test approval');
select public.create_lease_offer(
  '00000000-0000-4000-8000-000000000041',
  '2027-01-01', '2027-12-31', 1800, 1800, 'Unit A', 'Workflow test lease terms.'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012","email":"renter-workflow-test@example.com","role":"authenticated"}', true);

select public.respond_to_lease_offer(
  (select id from public.leases where application_id = '00000000-0000-4000-8000-000000000041'),
  'accept'
);

select 1 / case when count(*) = 1 then 1 else 0 end as renter_can_read_active_lease
from public.leases where application_id = '00000000-0000-4000-8000-000000000041' and status = 'active';

select 1 / case when count(*) = 1 then 1 else 0 end as renter_is_connected_as_lease_party
from public.lease_parties
where user_id = '00000000-0000-4000-8000-000000000012' and status = 'active';

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011","email":"owner-workflow-test@example.com","role":"authenticated"}', true);

select 1 / case when count(*) = 1 then 1 else 0 end as owner_sees_connected_tenant
from public.lease_parties
where owner_id = '00000000-0000-4000-8000-000000000011' and status = 'active';

create temporary table workflow_invitation_result as
select public.create_tenant_invitation(
  '00000000-0000-4000-8000-000000000032',
  'Invited Tenant Property',
  'Renter Test',
  'renter-workflow-test@example.com',
  '2028-01-01', '2028-12-31', 2100, 2100, 'Unit B', 'Invitation workflow test terms.'
) as payload;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012","email":"renter-workflow-test@example.com","role":"authenticated"}', true);

select 1 / case when count(*) = 1 then 1 else 0 end as invited_renter_can_preview_terms
from public.lookup_tenant_invitation((select payload ->> 'invite_code' from workflow_invitation_result));

select public.accept_tenant_invitation((select payload ->> 'invite_code' from workflow_invitation_result));

select 1 / case when count(*) = 2 then 1 else 0 end as invitation_creates_second_connected_lease
from public.lease_parties
where user_id = '00000000-0000-4000-8000-000000000012' and status = 'active';

reset role;
rollback;
