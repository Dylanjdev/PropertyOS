import { requireSupabase } from './supabase.js'

const listingRelation = 'rental_listings(id, title, location, price, bedrooms, bathrooms, square_feet, image_path, status, owner_name)'
const applicationColumns = `id, listing_id, property_id, owner_id, applicant_user_id, application_data, status, terms_accepted, submitted_at, reviewed_at, decided_at, created_at, updated_at, ${listingRelation}`
const leaseColumns = 'id, application_id, listing_id, property_id, owner_id, tenant_name, tenant_email, unit_label, start_date, end_date, monthly_rent, security_deposit, terms, status, offered_at, responded_at, accepted_at, ended_at, created_at, updated_at, rental_applications(id, applicant_user_id, application_data, status), rental_listings(id, title, location, image_path), lease_parties(id, user_id, display_name, email, party_type, status)'

function workflowError(error, fallback = 'PropertyOS could not update the rental workflow.') {
  if (error?.code === 'PGRST205' || /rental_applications|renter_profiles|leases|tenant_invitations/i.test(error?.message || '')) {
    return new Error('The application and tenancy tables are not ready. Apply the included Supabase migration, then refresh.')
  }
  return new Error(error?.message || fallback)
}

function oneRow(data) {
  return Array.isArray(data) ? data[0] : data
}

export async function loadRenterProfile(userId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('renter_profiles')
    .select('user_id, legal_name, phone, current_address, employer, employment_status, monthly_income, household_size, pets, additional_notes, updated_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw workflowError(error)
  return data
}

export async function saveRenterProfile(userId, profile) {
  const client = requireSupabase()
  const payload = {
    user_id: userId,
    legal_name: profile.legal_name?.trim() || '',
    phone: profile.phone?.trim() || '',
    current_address: profile.current_address?.trim() || '',
    employer: profile.employer?.trim() || '',
    employment_status: profile.employment_status?.trim() || '',
    monthly_income: profile.monthly_income === '' || profile.monthly_income == null ? null : Number(profile.monthly_income),
    household_size: profile.household_size === '' || profile.household_size == null ? null : Number(profile.household_size),
    pets: profile.pets?.trim() || '',
    additional_notes: profile.additional_notes?.trim() || '',
  }
  const { data, error } = await client.from('renter_profiles').upsert(payload, { onConflict: 'user_id' }).select().single()
  if (error) throw workflowError(error)
  return data
}

export async function loadRenterApplications(userId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('rental_applications')
    .select(applicationColumns)
    .eq('applicant_user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function loadOwnerApplications(userId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('rental_applications')
    .select(applicationColumns)
    .eq('owner_id', userId)
    .neq('status', 'draft')
    .order('submitted_at', { ascending: false, nullsFirst: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function saveApplicationDraft(userId, listing, applicationData, termsAccepted, existingId = null) {
  const client = requireSupabase()
  const payload = {
    listing_id: listing.id,
    applicant_user_id: userId,
    application_data: applicationData,
    terms_accepted: Boolean(termsAccepted),
    status: 'draft',
  }
  let query
  if (existingId) query = client.from('rental_applications').update(payload).eq('id', existingId)
  else query = client.from('rental_applications').insert(payload)
  const { data, error } = await query.select(applicationColumns).single()
  if (error) throw workflowError(error)
  return data
}

export async function submitApplication(applicationId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('submit_rental_application', { p_application_id: applicationId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function withdrawApplication(applicationId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('withdraw_rental_application', { p_application_id: applicationId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function reviewApplication(applicationId, status, note = '') {
  const client = requireSupabase()
  const { data, error } = await client.rpc('review_rental_application', {
    p_application_id: applicationId,
    p_status: status,
    p_note: note,
  })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function loadApplicationEvents(applicationId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('application_events')
    .select('id, application_id, actor_id, event_type, from_status, to_status, note, created_at')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: true })
  if (error) throw workflowError(error)
  return data || []
}

export async function createLeaseOffer(applicationId, offer) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('create_lease_offer', {
    p_application_id: applicationId,
    p_start_date: offer.start_date,
    p_end_date: offer.end_date,
    p_monthly_rent: Number(offer.monthly_rent),
    p_security_deposit: Number(offer.security_deposit || 0),
    p_unit_label: offer.unit_label?.trim() || '',
    p_terms: offer.terms?.trim() || '',
  })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function respondToLeaseOffer(leaseId, response) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('respond_to_lease_offer', { p_lease_id: leaseId, p_response: response })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function loadOwnerLeases(userId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('leases')
    .select(leaseColumns)
    .eq('owner_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function loadRenterLeases(userId) {
  const client = requireSupabase()
  const { data: partyRows, error: partyError } = await client
    .from('lease_parties')
    .select('lease_id')
    .eq('user_id', userId)
  if (partyError) throw workflowError(partyError)

  const applicationRows = await loadRenterApplications(userId)
  const applicationIds = applicationRows.map((application) => application.id)
  const partyLeaseIds = (partyRows || []).map((party) => party.lease_id)
  const clientVisibleIds = [...new Set(partyLeaseIds)]

  let acceptedLeases = []
  if (clientVisibleIds.length) {
    const { data, error } = await client.from('leases').select(leaseColumns).in('id', clientVisibleIds)
    if (error) throw workflowError(error)
    acceptedLeases = data || []
  }

  let offeredLeases = []
  if (applicationIds.length) {
    const { data, error } = await client.from('leases').select(leaseColumns).in('application_id', applicationIds)
    if (error) throw workflowError(error)
    offeredLeases = data || []
  }

  return [...new Map([...acceptedLeases, ...offeredLeases].map((lease) => [lease.id, lease])).values()]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export async function endLease(leaseId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('end_lease', { p_lease_id: leaseId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function loadOwnerInvitations(userId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('tenant_invitations')
    .select('id, owner_id, property_id, property_title, tenant_name, tenant_email, unit_label, start_date, end_date, monthly_rent, security_deposit, terms, status, expires_at, accepted_at, created_at')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function createTenantInvitation(invitation) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('create_tenant_invitation', {
    p_property_id: invitation.property_id,
    p_property_title: invitation.property_title,
    p_tenant_name: invitation.tenant_name,
    p_tenant_email: invitation.tenant_email,
    p_start_date: invitation.start_date,
    p_end_date: invitation.end_date,
    p_monthly_rent: Number(invitation.monthly_rent),
    p_security_deposit: Number(invitation.security_deposit || 0),
    p_unit_label: invitation.unit_label || '',
    p_terms: invitation.terms || '',
  })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function lookupTenantInvitation(inviteCode) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('lookup_tenant_invitation', { p_invite_code: inviteCode.trim() })
  if (error) throw workflowError(error)
  return data?.[0] || null
}

export async function acceptTenantInvitation(inviteCode) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('accept_tenant_invitation', { p_invite_code: inviteCode.trim() })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function revokeTenantInvitation(invitationId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('revoke_tenant_invitation', { p_invitation_id: invitationId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function loadMaintenanceRequests() {
  const client = requireSupabase()
  const { data, error } = await client.from('maintenance_requests').select('*').order('updated_at', { ascending: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function saveSharedMaintenanceRequest(request) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('save_maintenance_request', {
    p_request_id: request.id || null,
    p_lease_id: request.lease_id,
    p_title: request.title,
    p_category: request.category,
    p_priority: request.priority,
    p_description: request.description,
  })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function updateSharedMaintenanceStatus(requestId, status) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('update_maintenance_status', { p_request_id: requestId, p_status: status })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function deleteSharedMaintenanceRequest(requestId) {
  const client = requireSupabase()
  const { error } = await client.rpc('delete_maintenance_request', { p_request_id: requestId })
  if (error) throw workflowError(error)
}

export async function loadRentCharges() {
  const client = requireSupabase()
  const { data, error } = await client.from('rent_charges').select('*').order('due_date', { ascending: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function loadRentPayments() {
  const client = requireSupabase()
  const { data, error } = await client.from('rent_payments').select('*').order('created_at', { ascending: false })
  if (error) throw workflowError(error)
  return data || []
}

export async function saveSharedRentCharge(charge) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('save_rent_charge', {
    p_charge_id: charge.id || null,
    p_lease_id: charge.lease_id,
    p_period: charge.period,
    p_due_date: charge.due_date,
    p_amount: Number(charge.amount),
    p_status: charge.status || 'Due',
  })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function deleteSharedRentCharge(chargeId) {
  const client = requireSupabase()
  const { error } = await client.rpc('delete_rent_charge', { p_charge_id: chargeId })
  if (error) throw workflowError(error)
}

export async function recordDemoRentPayment(chargeId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('record_demo_rent_payment', { p_charge_id: chargeId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function loadConversations() {
  const client = requireSupabase()
  const { data, error } = await client
    .from('conversations')
    .select('id, listing_id, application_id, lease_id, owner_id, renter_id, subject, last_message_at, created_at, rental_listings(id, title, location), leases(id, tenant_name, unit_label), messages(id, sender_id, body, read_at, created_at)')
    .order('last_message_at', { ascending: false, nullsFirst: false })
  if (error) throw workflowError(error)
  return (data || []).map((conversation) => ({
    ...conversation,
    messages: [...(conversation.messages || [])].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
  }))
}

export async function startListingConversation(listingId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('start_listing_conversation', { p_listing_id: listingId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function startLeaseConversation(leaseId) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('start_lease_conversation', { p_lease_id: leaseId })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export async function sendConversationMessage(conversationId, body) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('send_conversation_message', { p_conversation_id: conversationId, p_body: body })
  if (error) throw workflowError(error)
  return oneRow(data)
}

export function subscribeToWorkflow(userId, onChange) {
  const client = requireSupabase()
  const channel = client
    .channel(`propertyos-workflow-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rental_applications' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'leases' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lease_parties' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_invitations' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'maintenance_requests' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rent_charges' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rent_payments' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, onChange)
    .subscribe()
  return () => { client.removeChannel(channel) }
}
