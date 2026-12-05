import { useCallback, useEffect, useRef, useState } from 'react'
import logo from './assets/Logo.jpeg'
import RentalMarketplace from './RentalMarketplace.jsx'
import { createInitialWorkspace, sectionContent } from './data/defaultState.js'
import { deletePropertyListings, deleteRentalListing, loadOwnerListings, loadPublicListings, saveRentalListing, updatePropertyListingImage } from './lib/listings.js'
import { getPropertyImageUrl, loadOrCreateWorkspace, removePropertyImage, saveWorkspace, uploadPropertyImage } from './lib/propertyData.js'
import {
  acceptTenantInvitation,
  createLeaseOffer,
  createTenantInvitation,
  deleteSharedMaintenanceRequest,
  deleteSharedRentCharge,
  endLease,
  loadApplicationEvents,
  loadConversations,
  loadMaintenanceRequests,
  loadOwnerApplications,
  loadOwnerInvitations,
  loadOwnerLeases,
  loadRentCharges,
  loadRentPayments,
  loadRenterApplications,
  loadRenterLeases,
  loadRenterProfile,
  lookupTenantInvitation,
  recordDemoRentPayment,
  respondToLeaseOffer,
  reviewApplication,
  revokeTenantInvitation,
  saveApplicationDraft,
  saveRenterProfile,
  saveSharedMaintenanceRequest,
  saveSharedRentCharge,
  sendConversationMessage,
  startListingConversation,
  startLeaseConversation,
  submitApplication,
  subscribeToWorkflow,
  updateSharedMaintenanceStatus,
  withdrawApplication,
} from './lib/tenancy.js'
import './Dashboard.css'

const ownerNav = [
  ['overview', 'home', 'Overview'],
  ['properties', 'building', 'Properties'],
  ['tenants', 'people', 'Tenants & leases'],
  ['finances', 'wallet', 'Rent & expenses'],
  ['maintenance', 'tools', 'Maintenance', '3'],
  ['listings', 'megaphone', 'Listings'],
  ['applications', 'file', 'Applications', '5'],
  ['messages', 'message', 'Messages', '2'],
]

const renterNav = [
  ['overview', 'home', 'Overview'],
  ['rent', 'wallet', 'Rent & payments'],
  ['maintenance', 'tools', 'Maintenance'],
  ['search', 'search', 'Find a rental'],
  ['favorites', 'heart', 'Saved homes', '4'],
  ['tours', 'calendar', 'Tour requests', '2'],
  ['applications', 'file', 'Applications'],
  ['messages', 'message', 'Messages', '1'],
  ['profile', 'user', 'Renter profile'],
]

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function formatDate(value) {
  if (!value) return 'Not set'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateLabel.format(date)
}

function workflowLabel(value = '') {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function listingFor(application) {
  return application?.rental_listings || {}
}

function firstName(name) {
  return name?.trim().split(/\s+/)[0] || 'there'
}

function initials(name) {
  return (name || 'PropertyOS user').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

function valuesOf(record) {
  return Array.isArray(record) ? record : record?.values || []
}

function listingActionUpdate(records, action, listing) {
  const targets = {
    favorite: { section: 'favorites', values: [listing.title, listing.location, 'Available now', `${money.format(listing.price)}/mo`], message: 'Rental saved to your favorites.' },
    tour: { section: 'tours', values: [listing.title, 'Choose a date', listing.owner_name || 'Property owner', 'Requested'], message: 'Tour request added to your dashboard.' },
    application: { section: 'applications', values: [listing.title, 'Just now', 'Application started', 'Draft'], message: 'Rental application started.' },
    contact: { section: 'messages', values: [listing.owner_name || 'Property owner', listing.title, 'Conversation started', 'Unread'], message: 'Conversation added to your messages.' },
  }
  const target = targets[action]
  if (!target) return { nextRecords: records, message: 'Listing opened.', changed: false }
  const existing = records.renter[target.section].some((record) => record.listingId === listing.id)
  if (existing) return { nextRecords: records, message: `This rental is already in your ${target.section}.`, changed: false }
  const record = { id: crypto.randomUUID(), listingId: listing.id, values: target.values }
  return {
    nextRecords: { ...records, renter: { ...records.renter, [target.section]: [record, ...records.renter[target.section]] } },
    message: target.message,
    changed: true,
  }
}

const todayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).format(new Date()).toUpperCase()

function DIcon({ name, size = 20 }) {
  const base = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    home: <><path d="m3 11 9-8 9 8"/><path d="M5 10v11h14V10M9 21v-7h6v7"/></>,
    building: <><path d="M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16M8 7h5M8 11h5M8 15h5M2 21h20"/></>,
    people: <><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/></>,
    wallet: <><path d="M3 6.5h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3h13v4"/><path d="M16 11h5v4h-5a2 2 0 0 1 0-4z"/></>,
    tools: <><path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 9.6 6 7.3 3.7a4 4 0 0 0 5 5L20 16.4a2.5 2.5 0 0 1-3.5 3.5l-7.7-7.7"/><path d="m5.5 13.5-3 3A2.1 2.1 0 0 0 5.5 19l3-3"/></>,
    megaphone: <><path d="m3 11 18-5v12L3 14zM11 16l2 5H7l-1.5-6"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6"/></>,
    switch: <><path d="M7 7h11l-3-3M17 17H6l3 3"/></>,
  }
  return <svg {...base}>{paths[name]}</svg>
}

function DashboardWordmark() {
  return <div className="db-wordmark"><img src={logo} alt="PropertyOS" /></div>
}

function Status({ children }) {
  const tone = /paid|current|published|complete|confirmed|approved|accepted|active|replied|done/i.test(children) ? 'green' : /attention|high|unread|review|late|overdue|new|offered/i.test(children) ? 'amber' : 'blue'
  return <span className={`db-status ${tone}`}>{children}</span>
}

function OwnerOverview({ action, name, records, maintenance, rentState, applications = [] }) {
  const ledger = rentState.ledger || []
  const expected = ledger.reduce((total, payment) => total + Number(payment.amount || 0), 0)
  const collected = ledger.filter((payment) => payment.status === 'Paid').reduce((total, payment) => total + Number(payment.amount || 0), 0)
  const percent = expected ? Math.round((collected / expected) * 100) : 0
  const properties = records.owner.properties || []
  const occupancy = properties.length ? Math.round(properties.reduce((total, property) => total + (Number.parseInt(valuesOf(property)[2], 10) || 0), 0) / properties.length) : 0
  const openRequests = maintenance.filter((request) => request.status !== 'Done')

  return (
    <div className="overview-stack">
      <section className="db-welcome"><div><span className="db-kicker">{todayLabel}</span><h1>Good morning, {firstName(name)}.</h1><p>Here’s what’s happening across your portfolio today.</p></div><button className="db-primary" onClick={() => action('Add property')}>Add property</button></section>
      <section className="db-stat-row">
        <article><span className="db-stat-icon cyan"><DIcon name="wallet" /></span><p>Rent collected</p><strong>{money.format(collected)}</strong><small><b>{percent}%</b> of {money.format(expected)} this month</small></article>
        <article><span className="db-stat-icon green"><DIcon name="building" /></span><p>Portfolio occupancy</p><strong>{occupancy}%</strong><small><b>{properties.length}</b> active properties</small></article>
        <article><span className="db-stat-icon amber"><DIcon name="tools" /></span><p>Open maintenance</p><strong>{openRequests.length}</strong><small><b>{openRequests.filter((request) => request.status === 'New').length}</b> requests need review</small></article>
        <article><span className="db-stat-icon purple"><DIcon name="file" /></span><p>Applications</p><strong>{applications.length}</strong><small>{applications.filter((application) => ['submitted', 'under_review'].includes(application.status)).length} need review</small></article>
      </section>
      <section className="db-overview-grid">
        <article className="db-card db-rent-card"><header><div><h2>Rent performance</h2><p>Collected across your portfolio</p></div><button onClick={() => action('Rent report')}>Current month</button></header>{ledger.length ? <><div className="db-chart-metrics"><strong>{money.format(collected)}</strong><span>{percent}% collected</span></div><div className="collection-progress" aria-label={`${percent}% of rent collected`}><i style={{ width: `${percent}%` }} /></div><div className="collection-breakdown"><span>{money.format(collected)} collected</span><span>{money.format(Math.max(expected - collected, 0))} remaining</span></div></> : <div className="card-empty tall">Add a rent entry to see collection progress.</div>}</article>
        <article className="db-card db-occupancy-card"><header><div><h2>Portfolio</h2><p>Occupancy by property</p></div></header><div className="donut-wrap"><div className="db-donut" style={{ background: `conic-gradient(#19c3cc 0 ${occupancy}%, #e6ecee ${occupancy}% 100%)` }}><span><b>{occupancy}%</b><small>occupied</small></span></div></div><div className="occupancy-list">{properties.slice(0, 3).map((property, index) => { const values = valuesOf(property); return <p key={property.id || values[0]}><i className={['dot-cyan', 'dot-blue', 'dot-green'][index]} /> {values[0]} <b>{values[2]}</b></p> })}{properties.length === 0 && <p className="overview-empty">Add a property to begin.</p>}</div></article>
      </section>
      <section className="db-bottom-grid">
        <article className="db-card db-table-card"><header><div><h2>Recent payments</h2><p>Latest rent activity</p></div><button onClick={() => action('View payments')}>View all</button></header><div className="mini-table"><div className="mini-tr head"><span>Tenant</span><span>Property</span><span>Amount</span><span>Status</span></div>{ledger.slice(0, 3).map((payment) => <div className="mini-tr" key={payment.id}><span><i className="avatar teal">{initials(payment.tenant)}</i>{payment.tenant}</span><span>{payment.unit}</span><b>{money.format(payment.amount)}</b><Status>{payment.status}</Status></div>)}{ledger.length === 0 && <div className="table-empty">No rent entries yet.</div>}</div></article>
        <article className="db-card db-tasks"><header><div><h2>Needs your attention</h2><p>{openRequests.length} open maintenance items</p></div></header>{openRequests.slice(0, 3).map((request) => <button key={request.id} onClick={() => action('Maintenance request')}><span className="task-icon amber"><DIcon name="tools" size={17}/></span><p><b>{request.title}</b><small>{request.location}</small></p><DIcon name="chevron" size={16}/></button>)}{openRequests.length === 0 && <div className="card-empty">No open maintenance requests.</div>}</article>
      </section>
    </div>
  )
}

function RenterOverview({ action, onPay, name, records, rentState, applications = [] }) {
  const hasRent = Boolean(rentState.current)
  const paid = rentState.current?.status === 'Paid'
  const favorites = records.renter.favorites || []
  const tours = records.renter.tours || []
  const currentTour = valuesOf(tours[0])
  const currentApplication = applications[0]
  const applicationProgress = { draft: 20, submitted: 40, under_review: 60, approved: 75, lease_offered: 88, lease_accepted: 100, declined: 100, withdrawn: 100, lease_declined: 100 }[currentApplication?.status] || 0

  return (
    <div className="overview-stack renter-overview">
      <section className="db-welcome"><div><span className="db-kicker">YOUR RENTAL HOME BASE</span><h1>Welcome back, {firstName(name)}.</h1><p>Keep your home search, tours, and applications moving.</p></div><button className="db-primary" onClick={() => action('Find a rental')}>Find a rental</button></section>
      <section className={paid ? 'rent-due-banner paid' : 'rent-due-banner'}><span className="rent-banner-icon"><DIcon name={paid ? 'check' : 'wallet'} size={22}/></span><div><small>{rentState.current?.period || 'RENT & PAYMENTS'}</small><strong>{hasRent ? paid ? 'Payment complete' : `${money.format(rentState.current.amount)} due` : 'No rent charge assigned'}</strong><p>{paid ? 'Saved as a fake payment in Supabase' : rentState.current?.unit || 'Your current rent will appear here.'}</p></div><button onClick={onPay} disabled={!hasRent || paid}>{paid ? 'Paid' : hasRent ? 'Pay rent' : 'No payment due'}</button></section>
      <form className="rental-search" onSubmit={(event) => { event.preventDefault(); action('Find a rental') }}><DIcon name="search" /><input aria-label="Search rentals" placeholder="Search by city, neighborhood, or address" /><button type="submit">Search homes</button></form>
      <section className="db-stat-row renter-stats"><article><span className="db-stat-icon cyan"><DIcon name="heart" /></span><p>Saved homes</p><strong>{favorites.length}</strong><small>Stored in your workspace</small></article><article><span className="db-stat-icon purple"><DIcon name="calendar" /></span><p>Upcoming tours</p><strong>{tours.length}</strong><small>{currentTour.length ? currentTour[1] : 'No tours yet'}</small></article><article><span className="db-stat-icon green"><DIcon name="file" /></span><p>Applications</p><strong>{applications.length}</strong><small>{currentApplication ? workflowLabel(currentApplication.status) : 'No applications yet'}</small></article></section>
      <section className="renter-main-grid">
        <article className="db-card upcoming-tour"><header><div><h2>Upcoming tour</h2><p>Your next property visit</p></div><Status>{currentTour[3] || 'Not scheduled'}</Status></header>{currentTour.length ? <><div className="tour-home-art"><span className="art-sun"/><span className="art-building one"/><span className="art-building two"/><span className="art-tree"/></div><div className="tour-details"><div><h3>{currentTour[0]}</h3><p><DIcon name="pin" size={15}/> {currentTour[2]}</p></div><strong>{currentTour[1]}</strong></div><div className="tour-actions"><button onClick={() => action('Message owner')}>Message owner</button><button className="solid" onClick={() => action('Tour details')}>View details</button></div></> : <div className="card-empty tall">No tour requests yet.</div>}</article>
        <article className="db-card application-progress"><header><div><h2>Application progress</h2><p>{listingFor(currentApplication).title || 'No active application'}</p></div><Status>{currentApplication ? workflowLabel(currentApplication.status) : 'Not started'}</Status></header><div className="progress-track"><i style={{width: `${applicationProgress}%`}} /></div><p className="progress-caption"><span>{currentApplication ? `Updated ${formatDate(currentApplication.updated_at)}` : 'Start an application when you are ready'}</span><b>{applicationProgress}%</b></p><button className="application-button" onClick={() => action('Application details')}>View applications</button></article>
      </section>
      <section className="db-card saved-homes"><header><div><h2>Saved homes</h2><p>Your latest favorites</p></div><button onClick={() => action('Saved homes')}>View all</button></header><div className="saved-home-grid">{favorites.slice(0, 3).map((home, index) => { const values = valuesOf(home); return <HomeCard key={home.id || `${values[0]}-${index}`} color={['blue', 'peach', 'green'][index]} title={values[0]} location={values[1]} price={values[3]?.replace('/mo', '') || ''} meta={values[2]} action={action}/> })}</div>{favorites.length === 0 && <div className="card-empty">No saved homes yet.</div>}</section>
    </div>
  )
}

function HomeCard({ color, title, location, price, meta, action }) {
  return <button className="home-card" onClick={() => action(title)}><span className={`home-art ${color}`}><i/><i/><i/></span><span className="home-card-copy"><small>AVAILABLE NOW</small><b>{title}</b><em><DIcon name="pin" size={13}/>{location}</em><span><strong>{price}<small>/mo</small></strong><i>{meta}</i></span></span></button>
}

function OwnerRentView({ action, charges, onAdd, onEdit }) {
  const expected = charges.reduce((total, charge) => total + Number(charge.amount || 0), 0)
  const collected = charges.filter((charge) => charge.status === 'Paid').reduce((total, charge) => total + Number(charge.amount || 0), 0)
  const pending = charges.filter((charge) => ['Due', 'Upcoming'].includes(charge.status)).reduce((total, charge) => total + Number(charge.amount || 0), 0)
  const pastDue = charges.filter((charge) => charge.status === 'Late').reduce((total, charge) => total + Number(charge.amount || 0), 0)
  const percent = expected ? Math.round((collected / expected) * 100) : 0
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">RENT ROLL</span><h1>Rent status</h1><p>See who has paid, what is pending, and what needs attention.</p></div><button className="db-primary" onClick={onAdd}>Add rent entry</button></section>
      <section className="rent-summary-grid"><article><small>Expected</small><strong>{money.format(expected)}</strong><span>{charges.length} shared charges</span></article><article><small>Collected</small><strong>{money.format(collected)}</strong><span className="positive">{percent}% received</span></article><article><small>Pending</small><strong>{money.format(pending)}</strong><span>Due and upcoming</span></article><article><small>Past due</small><strong>{money.format(pastDue)}</strong><span className="negative">{charges.filter((charge) => charge.status === 'Late').length} charges late</span></article></section>
      <section className="db-card rent-ledger"><header><div><h2>Tenant payment status</h2><p>Charges shared with connected renters</p></div><button onClick={() => action('Export rent roll')}>Export</button></header><div className="ledger-row ledger-head"><span>Tenant</span><span>Property</span><span>Due</span><span>Amount</span><span>Status</span><span /></div>{charges.map((charge) => <div className="ledger-row" key={charge.id}><span><i className="avatar teal">{initials(charge.tenant_name)}</i><b>{charge.tenant_name}</b></span><span>{charge.property_label}</span><span>{formatDate(charge.due_date)}</span><strong>{money.format(charge.amount)}</strong><Status>{charge.status}</Status><button onClick={() => onEdit(charge)}>Edit</button></div>)}{charges.length === 0 && <div className="table-empty">No rent charges yet. Create one for an active lease.</div>}</section>
    </div>
  )
}

function RenterRentView({ charges, payments, onPay, action }) {
  const current = charges.find((charge) => !['Paid', 'Waived'].includes(charge.status)) || charges[0] || null
  const hasRent = Boolean(current)
  const paid = current?.status === 'Paid'
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">RENT & PAYMENTS</span><h1>My rent</h1><p>Pay rent and keep a clear record of every payment.</p></div></section>
      <section className={paid ? 'renter-rent-hero paid' : 'renter-rent-hero'}><div><span className="rent-banner-icon"><DIcon name={paid ? 'check' : 'wallet'} size={24}/></span><p><small>{current?.period || 'RENT STATUS'}</small><strong>{hasRent ? paid ? 'Rent paid' : money.format(current.amount || 0) : 'No rent charge assigned'}</strong><span>{hasRent ? paid ? `Payment recorded ${formatDate(current.paid_at)}` : `Due ${formatDate(current.due_date)} · ${current.property_label}` : 'An owner charge for your active lease will appear here.'}</span></p></div><button className="db-primary" onClick={() => onPay(current)} disabled={!hasRent || paid}>{paid ? 'Payment complete' : hasRent ? 'Pay rent' : 'No payment due'}</button></section>
      <section className="rent-page-grid"><article className="db-card payment-method"><header><div><h2>Payment method</h2><p>Used for fake rent payments</p></div><button onClick={() => action('Edit payment method')}>Edit</button></header><div><span className="bank-icon">D</span><p><b>Demo checking account</b><small>No bank account is connected</small></p><Status>Demo</Status></div></article><article className="db-card autopay-card"><header><div><h2>Autopay</h2><p>Automatically pay on the 1st</p></div></header><div><span><DIcon name="calendar"/></span><p><b>Autopay is off</b><small>Available after real payments are connected.</small></p><button disabled>Set up</button></div></article></section>
      <section className="db-card rent-history"><header><div><h2>Payment history</h2><p>Your completed fake payments</p></div><button onClick={() => action('Download payment history')}>Download</button></header>{payments.map((payment) => <div key={payment.id}><span className="task-icon green"><DIcon name="check" size={16}/></span><p><b>Rent payment</b><small>{formatDate(payment.created_at)} · {payment.method}</small></p><strong>{money.format(payment.amount)}</strong><Status>Paid</Status></div>)}{payments.length === 0 && <div className="table-empty">No payments recorded yet.</div>}</section>
    </div>
  )
}

function MaintenanceView({ role, requests, onStatus, onReport, onEdit, onDelete }) {
  const openCount = requests.filter((request) => request.status !== 'Done').length
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">MAINTENANCE CENTER</span><h1>{role === 'owner' ? 'Maintenance requests' : 'My maintenance'}</h1><p>{role === 'owner' ? 'Review new issues and update renters as work moves forward.' : 'Report an issue and follow every update through completion.'}</p></div><button className="db-primary" onClick={onReport}>{role === 'owner' ? 'Add request' : 'Report an issue'}</button></section>
      <section className="maintenance-summary"><span><b>{openCount}</b> Open requests</span><span><b>{requests.filter((request) => request.status === 'New').length}</b> Need review</span><span><b>{requests.filter((request) => request.status === 'In progress').length}</b> In progress</span><span><b>{requests.filter((request) => request.status === 'Done').length}</b> Completed</span></section>
      <section className="maintenance-list">{requests.map((request) => <article className="db-card maintenance-ticket" key={request.id}><div className="ticket-main"><span className={`ticket-priority ${request.priority.toLowerCase()}`}><DIcon name="tools" size={20}/></span><div><div className="ticket-title"><h2>{request.title}</h2><Status>{request.status}</Status><span className="ticket-tools"><button onClick={() => onEdit(request)}>Edit</button><button onClick={() => onDelete(request.id)}>Delete</button></span></div><p><DIcon name="pin" size={14}/>{request.location}</p><small>{request.description}</small><div className="ticket-meta"><span>{request.category}</span><span>{request.priority} priority</span><span>Reported by {request.renter}</span><span>{request.submitted}</span></div></div></div>{role === 'owner' ? <div className="status-actions"><span>Update status</span>{['Seen', 'In progress', 'Done'].map((status) => <button key={status} className={request.status === status ? 'active' : ''} onClick={() => onStatus(request.id, status)}><DIcon name={status === 'Done' ? 'check' : status === 'In progress' ? 'clock' : 'eye'} size={15}/>{status}</button>)}</div> : <div className="renter-status-track"><span className={['Seen','In progress','Done'].includes(request.status) ? 'complete' : 'active'}><i><DIcon name="check" size={12}/></i>Submitted</span><span className={['In progress','Done'].includes(request.status) ? 'complete' : request.status === 'Seen' ? 'active' : ''}><i><DIcon name="check" size={12}/></i>Seen</span><span className={request.status === 'Done' ? 'complete' : request.status === 'In progress' ? 'active' : ''}><i><DIcon name="check" size={12}/></i>In progress</span><span className={request.status === 'Done' ? 'complete' : ''}><i><DIcon name="check" size={12}/></i>Done</span></div>}</article>)}{requests.length === 0 && <div className="db-card card-empty tall">No maintenance requests yet.</div>}</section>
    </div>
  )
}

function OwnerListingsView({ listings, properties, loading, error, onAdd, onEdit }) {
  const propertyCount = properties.length
  return <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">PUBLIC MARKETPLACE</span><h1>Rental listings</h1><p>Publish a property once and it will appear for renters and public visitors.</p></div><button className="db-primary" onClick={onAdd}>{propertyCount ? 'Create listing' : 'Add a property first'}</button></section>
    <section className="listing-summary"><article><small>Total listings</small><strong>{listings.length}</strong></article><article><small>Published</small><strong>{listings.filter((listing) => listing.status === 'Published').length}</strong></article><article><small>Drafts</small><strong>{listings.filter((listing) => listing.status === 'Draft').length}</strong></article></section>
    {error && <div className="db-card card-empty tall">{error}</div>}
    {!error && loading && <div className="db-card card-empty tall">Loading your listings…</div>}
    {!error && !loading && listings.length === 0 && <div className="db-card listing-empty"><span><DIcon name="megaphone" size={25}/></span><h2>No rental listings yet</h2><p>{propertyCount ? 'Create a listing, add the rental details, and publish it when it is ready.' : 'Add a property and its photo first, then return here to publish it.'}</p><button className="db-primary" onClick={onAdd}>{propertyCount ? 'Create listing' : 'Add property'}</button></div>}
    {!error && !loading && listings.length > 0 && <section className="owner-listing-grid">{listings.map((listing) => <button className="db-card owner-listing-card" key={listing.id} onClick={() => onEdit(listing)}><span className="owner-listing-photo">{listing.image_path ? <img src={getPropertyImageUrl(listing.image_path)} alt="" /> : <i><DIcon name="building" size={24}/></i>}<Status>{listing.status}</Status></span><span className="owner-listing-copy"><strong>{money.format(listing.price)}<small>/month</small></strong><b>{listing.title}</b><em><DIcon name="pin" size={14}/>{listing.location}</em><span>{listing.bedrooms} bd · {Number(listing.bathrooms)} ba{listing.square_feet ? ` · ${Number(listing.square_feet).toLocaleString()} sq ft` : ''}</span><small>Click to edit listing</small></span></button>)}</section>}
  </div>
}

function RenterListingsView({ listings, loading, error, onAction }) {
  return <div className="section-view renter-listings-view"><section className="db-welcome compact"><div><span className="db-kicker">PUBLIC RENTAL SEARCH</span><h1>Find a rental</h1><p>Search every published PropertyOS listing. Browsing is open to everyone.</p></div></section><RentalMarketplace listings={listings} loading={loading} error={error} onAction={onAction}/></div>
}

function OwnerApplicationsView({ applications, loading, error, onOpen }) {
  const submitted = applications.filter((application) => ['submitted', 'under_review'].includes(application.status)).length
  const approved = applications.filter((application) => ['approved', 'lease_offered', 'lease_accepted'].includes(application.status)).length
  return <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">SHARED APPLICATION QUEUE</span><h1>Applications</h1><p>Review submitted applications and move approved renters into a lease offer.</p></div></section><section className="listing-summary application-summary"><article><small>Total received</small><strong>{applications.length}</strong></article><article><small>Needs review</small><strong>{submitted}</strong></article><article><small>Approved or leased</small><strong>{approved}</strong></article></section>{error && <div className="db-card card-empty tall">{error}</div>}{!error && loading && <div className="db-card card-empty tall">Loading applications…</div>}{!error && !loading && applications.length === 0 && <div className="db-card workflow-empty"><span><DIcon name="file" size={25}/></span><h2>No submitted applications</h2><p>Applications will appear here as soon as a renter submits one for your published listing.</p></div>}{!error && !loading && applications.length > 0 && <section className="workflow-list">{applications.map((application) => { const data = application.application_data || {}; const listing = listingFor(application); return <button className="db-card workflow-row" key={application.id} onClick={() => onOpen(application)}><span className="workflow-avatar">{initials(data.full_name)}</span><span className="workflow-person"><b>{data.full_name || 'Applicant'}</b><small>{data.email || 'No email'} · {data.phone || 'No phone'}</small></span><span><small>Rental</small><b>{listing.title || 'Rental listing'}</b><em>{listing.location}</em></span><span><small>Submitted</small><b>{formatDate(application.submitted_at)}</b></span><Status>{workflowLabel(application.status)}</Status><DIcon name="chevron" size={16}/></button>})}</section>}</div>
}

function RenterApplicationsView({ applications, leases, loading, error, onEdit, onWithdraw, onLeaseResponse, onOpenInvite }) {
  const leaseFor = (applicationId) => leases.find((lease) => lease.application_id === applicationId)
  return <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">YOUR RENTAL JOURNEY</span><h1>Applications & leases</h1><p>Finish drafts, track owner decisions, and respond to lease offers.</p></div><button className="db-primary" onClick={onOpenInvite}>Accept an invite</button></section>{error && <div className="db-card card-empty tall">{error}</div>}{!error && loading && <div className="db-card card-empty tall">Loading applications…</div>}{!error && !loading && applications.length === 0 && leases.length === 0 && <div className="db-card workflow-empty"><span><DIcon name="file" size={25}/></span><h2>No applications yet</h2><p>Open a published rental and choose Apply now to begin. You can also accept an owner invitation.</p></div>}{applications.length > 0 && <section className="renter-application-grid">{applications.map((application) => { const listing = listingFor(application); const lease = leaseFor(application.id); const editable = ['draft', 'withdrawn', 'declined', 'lease_declined'].includes(application.status); return <article className="db-card renter-application-card" key={application.id}><header><div><h2>{listing.title || 'Rental application'}</h2><p>{listing.location || 'PropertyOS rental'}</p></div><Status>{workflowLabel(application.status)}</Status></header><div className="renter-application-body"><div><small>Last updated</small><b>{formatDate(application.updated_at)}</b></div>{application.submitted_at && <div><small>Submitted</small><b>{formatDate(application.submitted_at)}</b></div>}{lease && <div><small>Lease term</small><b>{formatDate(lease.start_date)} – {formatDate(lease.end_date)}</b></div>}{lease && <div><small>Monthly rent</small><b>{money.format(lease.monthly_rent)}</b></div>}</div>{lease?.status === 'offered' && <div className="lease-offer-banner"><span><DIcon name="file" size={19}/></span><p><b>Lease offer ready</b><small>Review the dates, rent, deposit, and terms before answering.</small></p></div>}<div className="workflow-actions">{editable && <button onClick={() => onEdit(application)}>Edit and submit</button>}{['submitted', 'under_review', 'approved'].includes(application.status) && <button className="danger-button" onClick={() => onWithdraw(application)}>Withdraw</button>}{lease?.status === 'offered' && <><button className="danger-button" onClick={() => onLeaseResponse(lease, 'decline')}>Decline offer</button><button className="db-primary" onClick={() => onLeaseResponse(lease, 'accept')}>Accept lease</button></>}</div></article>})}</section>}{leases.filter((lease) => !lease.application_id).length > 0 && <section className="direct-lease-section"><h2>Owner invitations</h2>{leases.filter((lease) => !lease.application_id).map((lease) => <article className="db-card direct-lease-card" key={lease.id}><span><DIcon name="check" size={20}/></span><p><b>{lease.tenant_name}</b><small>{formatDate(lease.start_date)} – {formatDate(lease.end_date)} · {money.format(lease.monthly_rent)}/month</small></p><Status>{workflowLabel(lease.status)}</Status></article>)}</section>}</div>
}

function OwnerTenantsView({ leases, invitations, properties, loading, error, onInvite, onEndLease, onRevoke }) {
  const activeLeases = leases.filter((lease) => lease.status === 'active')
  const offers = leases.filter((lease) => lease.status === 'offered')
  return <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">LEASE-CONNECTED TENANTS</span><h1>Tenants & leases</h1><p>Every tenant here is connected to an accepted lease and authenticated renter account.</p></div><button className="db-primary" onClick={onInvite}>{properties.length ? 'Invite tenant' : 'Add a property first'}</button></section><section className="listing-summary application-summary"><article><small>Active tenants</small><strong>{activeLeases.length}</strong></article><article><small>Open lease offers</small><strong>{offers.length}</strong></article><article><small>Pending invitations</small><strong>{invitations.filter((invitation) => invitation.status === 'pending').length}</strong></article></section>{error && <div className="db-card card-empty tall">{error}</div>}{!error && loading && <div className="db-card card-empty tall">Loading leases…</div>}{!error && !loading && leases.length === 0 && invitations.length === 0 && <div className="db-card workflow-empty"><span><DIcon name="people" size={25}/></span><h2>No connected tenants</h2><p>Approve an application and send a lease offer, or invite an existing tenant by email.</p></div>}{leases.length > 0 && <section className="tenant-lease-grid">{leases.map((lease) => { const listing = lease.rental_listings || {}; return <article className="db-card tenant-lease-card" key={lease.id}><header><div><h2>{lease.tenant_name || 'Tenant'}</h2><p>{lease.tenant_email}</p></div><Status>{workflowLabel(lease.status)}</Status></header><div><p><small>Property</small><b>{listing.title || lease.unit_label || 'Property'}</b><span>{listing.location || lease.unit_label}</span></p><p><small>Lease term</small><b>{formatDate(lease.start_date)} – {formatDate(lease.end_date)}</b><span>{money.format(lease.monthly_rent)}/month · {money.format(lease.security_deposit)} deposit</span></p></div>{lease.status === 'active' && <button className="lease-end-button" onClick={() => onEndLease(lease)}>End lease</button>}</article>})}</section>}{invitations.length > 0 && <section className="invitation-section"><h2>Tenant invitations</h2><div className="workflow-list">{invitations.map((invitation) => <article className="db-card invitation-row" key={invitation.id}><span className="workflow-avatar">{initials(invitation.tenant_name)}</span><p><b>{invitation.tenant_name}</b><small>{invitation.tenant_email} · {invitation.property_title}</small></p><span><small>Expires</small><b>{formatDate(invitation.expires_at)}</b></span><Status>{workflowLabel(invitation.status)}</Status>{invitation.status === 'pending' && <button onClick={() => onRevoke(invitation)}>Revoke</button>}</article>)}</div></section>}</div>
}

function RenterProfileView({ profile, email, loading, error, onSave }) {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true); setMessage('')
    try {
      await onSave({
        legal_name: form.get('legal_name'), phone: form.get('phone'), current_address: form.get('current_address'),
        employment_status: form.get('employment_status'), employer: form.get('employer'), monthly_income: form.get('monthly_income'),
        household_size: form.get('household_size'), pets: form.get('pets'), additional_notes: form.get('additional_notes'),
      })
      setMessage('Reusable renter profile saved.')
    } catch (saveError) { setMessage(saveError.message) } finally { setSaving(false) }
  }
  return <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">REUSABLE APPLICATION PROFILE</span><h1>Renter profile</h1><p>Keep common application details ready. Each submission still stores its own read-only snapshot.</p></div></section>{error && <div className="db-card card-empty tall">{error}</div>}{!error && loading && <div className="db-card card-empty tall">Loading profile…</div>}{!loading && <form className="db-card renter-profile-form" key={profile?.updated_at || 'empty'} onSubmit={submit}><div className="modal-field-row"><label>Legal name<input name="legal_name" required defaultValue={profile?.legal_name || ''} /></label><label>Account email<input readOnly value={email || ''} /></label></div><div className="modal-field-row"><label>Phone<input name="phone" type="tel" required defaultValue={profile?.phone || ''} /></label><label>Household size<input name="household_size" type="number" min="1" defaultValue={profile?.household_size || 1} /></label></div><label>Current address<input name="current_address" defaultValue={profile?.current_address || ''} /></label><div className="modal-field-row three"><label>Employment<select name="employment_status" defaultValue={profile?.employment_status || ''}><option value="">Choose one</option><option>Employed</option><option>Self-employed</option><option>Student</option><option>Retired</option><option>Other income</option></select></label><label>Employer<input name="employer" defaultValue={profile?.employer || ''} /></label><label>Monthly income<input name="monthly_income" type="number" min="0" defaultValue={profile?.monthly_income || ''} /></label></div><label>Pets<input name="pets" defaultValue={profile?.pets || ''} /></label><label>Reusable notes<textarea name="additional_notes" rows="4" defaultValue={profile?.additional_notes || ''} /></label><p className="profile-privacy-note"><DIcon name="eye" size={17}/><span><b>Private until you apply</b><small>Owners see only the snapshot included with an application you submit.</small></span></p>{message && <p className="profile-save-message">{message}</p>}<button className="db-primary" disabled={saving}>{saving ? 'Saving…' : 'Save renter profile'}</button></form>}</div>
}

function ApplicationModal({ listing, application, renterProfile, email, onClose, onSave }) {
  const data = application?.application_data || {}
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const intent = event.nativeEvent.submitter?.value || 'draft'
    const payload = {
      full_name: String(form.get('full_name') || '').trim(),
      email: String(form.get('email') || '').trim(),
      phone: String(form.get('phone') || '').trim(),
      current_address: String(form.get('current_address') || '').trim(),
      employment_status: String(form.get('employment_status') || '').trim(),
      employer: String(form.get('employer') || '').trim(),
      monthly_income: String(form.get('monthly_income') || '').trim(),
      household_size: String(form.get('household_size') || '').trim(),
      move_in_date: String(form.get('move_in_date') || '').trim(),
      household_members: String(form.get('household_members') || '').trim(),
      pets: String(form.get('pets') || '').trim(),
      additional_notes: String(form.get('additional_notes') || '').trim(),
    }
    const termsAccepted = form.get('terms_accepted') === 'on'
    setSaving(true); setError('')
    try { await onSave(payload, termsAccepted, intent === 'submit') } catch (saveError) { setError(saveError.message) } finally { setSaving(false) }
  }
  return <ModalShell title={application ? 'Complete rental application' : `Apply for ${listing.title}`} description="Your submitted answers become a read-only snapshot for the property owner." onClose={onClose}><form className="db-modal-form application-form" onSubmit={submit}><div className="application-property"><DIcon name="building" size={20}/><p><b>{listing.title}</b><small>{listing.location} · {money.format(listing.price)}/month</small></p></div><div className="modal-field-row"><label>Legal name<input name="full_name" required defaultValue={data.full_name || renterProfile?.legal_name || ''} /></label><label>Email<input name="email" type="email" required readOnly value={data.email || email || ''} /></label></div><div className="modal-field-row"><label>Phone<input name="phone" type="tel" required defaultValue={data.phone || renterProfile?.phone || ''} /></label><label>Preferred move-in<input name="move_in_date" type="date" required defaultValue={data.move_in_date || ''} /></label></div><label>Current address<input name="current_address" required defaultValue={data.current_address || renterProfile?.current_address || ''} /></label><div className="modal-field-row three"><label>Employment<select name="employment_status" required defaultValue={data.employment_status || renterProfile?.employment_status || ''}><option value="">Choose one</option><option>Employed</option><option>Self-employed</option><option>Student</option><option>Retired</option><option>Other income</option></select></label><label>Employer<input name="employer" defaultValue={data.employer || renterProfile?.employer || ''} /></label><label>Monthly income<input name="monthly_income" type="number" min="0" step="1" required defaultValue={data.monthly_income || renterProfile?.monthly_income || ''} /></label></div><div className="modal-field-row"><label>Household size<input name="household_size" type="number" min="1" step="1" required defaultValue={data.household_size || renterProfile?.household_size || 1} /></label><label>Pets<input name="pets" defaultValue={data.pets || renterProfile?.pets || ''} placeholder="None, or describe pets" /></label></div><label>Other occupants or co-applicants<textarea name="household_members" rows="3" defaultValue={data.household_members || ''} placeholder="Names, emails, and relationship. Do not enter SSNs or financial account numbers." /></label><label>Additional notes<textarea name="additional_notes" rows="3" defaultValue={data.additional_notes || renterProfile?.additional_notes || ''} placeholder="Anything the property owner should know" /></label><label className="application-consent"><input name="terms_accepted" type="checkbox" defaultChecked={application?.terms_accepted || false} /><span><b>I confirm this information is accurate.</b><small>I understand the property owner will review this application. PropertyOS does not request Social Security or bank account numbers.</small></span></label>{error && <p className="workflow-form-error">{error}</p>}<div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button type="submit" value="draft" disabled={saving}>{saving ? 'Saving…' : 'Save draft'}</button><button className="db-primary" type="submit" value="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit application'}</button></div></form></ModalShell>
}

function OwnerApplicationModal({ application, events, onClose, onReview, onOffer }) {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const data = application.application_data || {}
  const listing = listingFor(application)
  const decide = async (status) => { setSaving(true); try { await onReview(status, note); setNote('') } finally { setSaving(false) } }
  return <ModalShell title={data.full_name || 'Rental application'} description={`${listing.title || 'Rental listing'} · ${listing.location || ''}`} onClose={onClose}><div className="application-review"><div className="application-review-status"><Status>{workflowLabel(application.status)}</Status><span>Submitted {formatDate(application.submitted_at)}</span></div><section className="application-answer-grid"><p><small>Email</small><b>{data.email || '—'}</b></p><p><small>Phone</small><b>{data.phone || '—'}</b></p><p><small>Preferred move-in</small><b>{formatDate(data.move_in_date)}</b></p><p><small>Monthly income</small><b>{data.monthly_income ? money.format(data.monthly_income) : '—'}</b></p><p><small>Employment</small><b>{data.employment_status || '—'}</b><span>{data.employer}</span></p><p><small>Household</small><b>{data.household_size || '—'} people</b><span>{data.household_members}</span></p><p><small>Current address</small><b>{data.current_address || '—'}</b></p><p><small>Pets</small><b>{data.pets || 'None listed'}</b></p></section>{data.additional_notes && <div className="application-notes"><small>Applicant notes</small><p>{data.additional_notes}</p></div>}<section className="application-history"><h3>Activity</h3>{events.map((event) => <p key={event.id}><span/><b>{event.note || workflowLabel(event.to_status || event.event_type)}</b><small>{formatDate(event.created_at)}</small></p>)}</section>{['submitted', 'under_review', 'approved'].includes(application.status) && <div className="application-decision"><label>Private review note<textarea value={note} onChange={(event) => setNote(event.target.value)} rows="2" placeholder="Optional note saved to the activity log" /></label><div className="workflow-actions"><button disabled={saving} onClick={() => decide('under_review')}>Mark under review</button><button className="danger-button" disabled={saving} onClick={() => decide('declined')}>Decline</button><button className="db-primary" disabled={saving} onClick={() => decide('approved')}>Approve</button></div></div>}{application.status === 'approved' && <button className="db-primary send-lease-button" onClick={onOffer}>Create lease offer</button>}</div></ModalShell>
}

function LeaseOfferModal({ application, onClose, onSubmit }) {
  const listing = listingFor(application)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); setSaving(true); setError(''); try { await onSubmit({ start_date: form.get('start_date'), end_date: form.get('end_date'), monthly_rent: form.get('monthly_rent'), security_deposit: form.get('security_deposit'), unit_label: form.get('unit_label'), terms: form.get('terms') }) } catch (submitError) { setError(submitError.message) } finally { setSaving(false) } }
  return <ModalShell title="Create lease offer" description={`Send terms to ${application.application_data?.full_name || 'the approved applicant'}.`} onClose={onClose}><form className="db-modal-form" onSubmit={submit}><div className="application-property"><DIcon name="building" size={20}/><p><b>{listing.title}</b><small>{listing.location}</small></p></div><div className="modal-field-row"><label>Lease starts<input name="start_date" type="date" required /></label><label>Lease ends<input name="end_date" type="date" required /></label></div><div className="modal-field-row three"><label>Monthly rent<input name="monthly_rent" type="number" min="0" step="1" required defaultValue={listing.price || ''} /></label><label>Security deposit<input name="security_deposit" type="number" min="0" step="1" defaultValue={listing.price || 0} /></label><label>Unit<input name="unit_label" placeholder="Optional" /></label></div><label>Lease terms<textarea name="terms" rows="5" required placeholder="Payment due date, utilities, policies, and other lease terms" /></label>{error && <p className="workflow-form-error">{error}</p>}<div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit" disabled={saving}>{saving ? 'Sending…' : 'Send lease offer'}</button></div></form></ModalShell>
}

function TenantInviteModal({ properties, onClose, onSubmit }) {
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const submit = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const property = properties.find((item) => item.id === form.get('property_id')); setSaving(true); setError(''); try { const response = await onSubmit({ property_id: property.id, property_title: valuesOf(property)[0], tenant_name: form.get('tenant_name'), tenant_email: form.get('tenant_email'), start_date: form.get('start_date'), end_date: form.get('end_date'), monthly_rent: form.get('monthly_rent'), security_deposit: form.get('security_deposit'), unit_label: form.get('unit_label'), terms: form.get('terms') }); setResult(response) } catch (submitError) { setError(submitError.message) } finally { setSaving(false) } }
  if (result) return <ModalShell title="Invitation created" description="Share this one-time code with the tenant using a secure channel." onClose={onClose}><div className="invite-result"><small>Tenant invite code</small><strong>{result.invite_code}</strong><p>The tenant must log in with the invited email address, open Applications & leases, and enter this code before {formatDate(result.expires_at)}.</p><button className="db-primary" onClick={() => navigator.clipboard?.writeText(result.invite_code)}>Copy invite code</button></div></ModalShell>
  return <ModalShell title="Invite an existing tenant" description="The tenant must accept using a PropertyOS account with the same email address." onClose={onClose}><form className="db-modal-form" onSubmit={submit}><label>Property<select name="property_id" required>{properties.map((property) => <option key={property.id} value={property.id}>{valuesOf(property)[0]}</option>)}</select></label><div className="modal-field-row"><label>Tenant name<input name="tenant_name" required /></label><label>Tenant email<input name="tenant_email" type="email" required /></label></div><div className="modal-field-row"><label>Lease starts<input name="start_date" type="date" required /></label><label>Lease ends<input name="end_date" type="date" required /></label></div><div className="modal-field-row three"><label>Monthly rent<input name="monthly_rent" type="number" min="0" required /></label><label>Security deposit<input name="security_deposit" type="number" min="0" defaultValue="0" /></label><label>Unit<input name="unit_label" /></label></div><label>Lease terms<textarea name="terms" rows="4" required /></label>{error && <p className="workflow-form-error">{error}</p>}<div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create invitation'}</button></div></form></ModalShell>
}

function AcceptInviteModal({ onClose, onLookup, onAccept }) {
  const [code, setCode] = useState('')
  const [invitation, setInvitation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const lookup = async (event) => { event.preventDefault(); setLoading(true); setError(''); try { const result = await onLookup(code); if (!result) throw new Error('No active invitation matches this account and code.'); setInvitation(result) } catch (lookupError) { setError(lookupError.message) } finally { setLoading(false) } }
  const accept = async () => { setLoading(true); setError(''); try { await onAccept(code) } catch (acceptError) { setError(acceptError.message); setLoading(false) } }
  return <ModalShell title="Accept a tenant invitation" description="Invitation codes work only with the email address chosen by the property owner." onClose={onClose}>{!invitation ? <form className="db-modal-form" onSubmit={lookup}><label>Invitation code<input value={code} onChange={(event) => setCode(event.target.value)} required autoFocus placeholder="Enter the code you received" /></label>{error && <p className="workflow-form-error">{error}</p>}<div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" disabled={loading}>{loading ? 'Checking…' : 'Review invitation'}</button></div></form> : <div className="invite-review"><h3>{invitation.property_title}</h3><p>Invited as <b>{invitation.tenant_name}</b> ({invitation.tenant_email})</p><div><span><small>Lease term</small><b>{formatDate(invitation.start_date)} – {formatDate(invitation.end_date)}</b></span><span><small>Monthly rent</small><b>{money.format(invitation.monthly_rent)}</b></span><span><small>Deposit</small><b>{money.format(invitation.security_deposit)}</b></span></div><section><small>Terms</small><p>{invitation.terms}</p></section>{error && <p className="workflow-form-error">{error}</p>}<div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" disabled={loading} onClick={accept}>{loading ? 'Accepting…' : 'Accept lease and connect account'}</button></div></div>}</ModalShell>
}

function ListingModal({ listing, properties, onClose, onSave, onDelete }) {
  const firstProperty = properties.find((property) => property.id === listing?.property_id) || properties[0]
  const firstValues = valuesOf(firstProperty)
  const suggestedPrice = Number(String(firstValues[3] || '').replace(/[^0-9.]/g, '')) || ''
  const [form, setForm] = useState({
    property_id: listing?.property_id || firstProperty?.id || '',
    title: listing?.title || firstValues[0] || '',
    location: listing?.location || '',
    price: listing?.price || suggestedPrice,
    bedrooms: listing?.bedrooms ?? '',
    bathrooms: listing?.bathrooms ?? '',
    square_feet: listing?.square_feet || '',
    description: listing?.description || '',
    status: listing?.status || 'Draft',
  })
  const selectedProperty = properties.find((property) => property.id === form.property_id)
  const imagePath = selectedProperty?.imagePath || listing?.image_path || ''
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const chooseProperty = (propertyId) => {
    const property = properties.find((item) => item.id === propertyId)
    const propertyValues = valuesOf(property)
    update('property_id', propertyId)
    if (!listing) {
      setForm((current) => ({ ...current, property_id: propertyId, title: propertyValues[0] || '', price: Number(String(propertyValues[3] || '').replace(/[^0-9.]/g, '')) || '' }))
    }
  }
  const submit = (event) => {
    event.preventDefault()
    onSave({ ...form, id: listing?.id || crypto.randomUUID(), image_path: imagePath, published_at: listing?.published_at || null })
  }
  return <ModalShell title={listing ? 'Edit rental listing' : 'Create rental listing'} description="Only listings marked Published appear in the public marketplace." onClose={onClose}><form className="db-modal-form listing-form" onSubmit={submit}><label>Property<select required value={form.property_id} onChange={(event) => chooseProperty(event.target.value)}>{properties.map((property) => <option key={property.id} value={property.id}>{valuesOf(property)[0]}</option>)}</select></label>{imagePath && <img className="listing-form-photo" src={getPropertyImageUrl(imagePath)} alt="Selected property" />}<label>Listing title<input required value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Property or community name" /></label><label>Location<input required value={form.location} onChange={(event) => update('location', event.target.value)} placeholder="Street address, city, and state" /></label><div className="modal-field-row three"><label>Monthly rent<input required type="number" min="0" step="1" value={form.price} onChange={(event) => update('price', event.target.value)} placeholder="0" /></label><label>Bedrooms<input required type="number" min="0" step="1" value={form.bedrooms} onChange={(event) => update('bedrooms', event.target.value)} placeholder="0" /></label><label>Bathrooms<input required type="number" min="0" step="0.5" value={form.bathrooms} onChange={(event) => update('bathrooms', event.target.value)} placeholder="0" /></label></div><label>Square feet<input type="number" min="1" step="1" value={form.square_feet} onChange={(event) => update('square_feet', event.target.value)} placeholder="Optional" /></label><label>Description<textarea required rows="5" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Describe the home, amenities, and what makes it special." /></label><label>Status<select value={form.status} onChange={(event) => update('status', event.target.value)}><option>Draft</option><option>Published</option></select></label><div className="listing-publish-note"><DIcon name="eye" size={17}/><span><b>{form.status === 'Published' ? 'Visible to everyone' : 'Owner-only draft'}</b><small>{form.status === 'Published' ? 'This rental will appear publicly as soon as you save.' : 'Public visitors and renters cannot see this listing yet.'}</small></span></div><div className="modal-actions">{listing && <button className="danger-button" type="button" onClick={onDelete}>Delete</button>}<button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Save listing</button></div></form></ModalShell>
}

function ModalShell({ title, description, onClose, children }) {
  return <div className="db-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="db-modal" role="dialog" aria-modal="true"><header><div><h2>{title}</h2><p>{description}</p></div><button aria-label="Close" onClick={onClose}><DIcon name="close" size={19}/></button></header>{children}</section></div>
}

function RecordModal({ editor, onClose, onSave, onDelete }) {
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [removePhoto, setRemovePhoto] = useState(false)
  const existingPhoto = editor.record?.imagePath ? getPropertyImageUrl(editor.record.imagePath) : ''
  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])
  const submit = (event) => {
    event.preventDefault()
    onSave(editor.columns.map((_, index) => String(new FormData(event.currentTarget).get(`field-${index}`) || '').trim()), { photo, removePhoto })
  }
  const shownPhoto = photoPreview || (existingPhoto && !removePhoto ? existingPhoto : '')
  return <ModalShell title={editor.index === null ? editor.action : `Edit ${editor.values[0]}`} description="Changes are saved to your private Supabase workspace." onClose={onClose}><form className="db-modal-form" onSubmit={submit}>{editor.columns.map((column, index) => <label key={column}>{column}<input name={`field-${index}`} defaultValue={editor.values[index]} required placeholder={`Enter ${column.toLowerCase()}`} /></label>)}{editor.section === 'properties' && <label>Property photo<span className="photo-upload-field">{shownPhoto ? <img src={shownPhoto} alt="Property preview" /> : <span><DIcon name="building" size={24}/>{photo?.name || 'Choose a property photo'}</span>}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0] || null; setPhoto(file); setPhotoPreview(file ? URL.createObjectURL(file) : ''); setRemovePhoto(false) }} /></span><small className="upload-help">JPG, PNG, WebP, or GIF · maximum 6 MB</small>{existingPhoto && <button className="remove-photo" type="button" onClick={() => { setRemovePhoto(!removePhoto); setPhoto(null); setPhotoPreview('') }}>{removePhoto ? 'Keep current photo' : 'Remove current photo'}</button>}</label>}<div className="modal-actions">{editor.index !== null && <button className="danger-button" type="button" onClick={onDelete}>Delete</button>}<button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Save changes</button></div></form></ModalShell>
}

function MaintenanceModal({ role, request, onClose, onSubmit }) {
  const submit = (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); onSubmit({ title: form.get('title'), location: form.get('location'), category: form.get('category'), priority: form.get('priority'), description: form.get('description') }) }
  return <ModalShell title={request ? 'Edit maintenance issue' : 'Report a maintenance issue'} description={role === 'owner' ? 'Add or update an issue on behalf of a renter.' : 'Give the property owner enough detail to get started.'} onClose={onClose}><form className="db-modal-form" onSubmit={submit}><label>Issue title<input name="title" required defaultValue={request?.title || ''} placeholder="Describe the issue briefly" /></label><div className="modal-field-row"><label>Property or unit<input name="location" required defaultValue={request?.location || ''} placeholder="Property and unit" /></label><label>Category<select name="category" defaultValue={request?.category || 'Plumbing'}><option>Plumbing</option><option>Electrical</option><option>Heating</option><option>Appliance</option><option>Other</option></select></label></div><label>Description<textarea name="description" required rows="4" defaultValue={request?.description || ''} placeholder="Describe what is happening and when it started." /></label><label>Priority<select name="priority" defaultValue={request?.priority || 'Normal'}><option>Normal</option><option>High</option><option>Emergency</option></select></label><div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">{request ? 'Save changes' : 'Submit request'}</button></div></form></ModalShell>
}

function RentEntryModal({ entry, onClose, onSave, onDelete }) {
  const submit = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSave({
      id: entry?.id || crypto.randomUUID(),
      tenant: String(form.get('tenant')).trim(),
      unit: String(form.get('unit')).trim(),
      period: String(form.get('period')).trim(),
      due: String(form.get('due')).trim(),
      amount: Number(form.get('amount')),
      status: String(form.get('status')),
      paidAt: entry?.paidAt || null,
    })
  }
  return <ModalShell title={entry ? 'Edit rent entry' : 'Add rent entry'} description="This creates an editable fake rent charge. No real payment is processed." onClose={onClose}><form className="db-modal-form" onSubmit={submit}><label>Tenant<input name="tenant" required defaultValue={entry?.tenant || ''} placeholder="Tenant name" /></label><label>Property or unit<input name="unit" required defaultValue={entry?.unit || ''} placeholder="Property and unit" /></label><div className="modal-field-row"><label>Period<input name="period" required defaultValue={entry?.period || ''} placeholder="Month and year" /></label><label>Due date<input name="due" required defaultValue={entry?.due || ''} placeholder="Due date" /></label></div><div className="modal-field-row"><label>Amount<input name="amount" type="number" min="0" step="0.01" required defaultValue={entry?.amount || ''} placeholder="0.00" /></label><label>Status<select name="status" defaultValue={entry?.status || 'Due'}><option>Due</option><option>Pending</option><option>Paid</option><option>Late</option><option>Upcoming</option></select></label></div><div className="modal-actions">{entry && <button className="danger-button" type="button" onClick={onDelete}>Delete</button>}<button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Save rent entry</button></div></form></ModalShell>
}

function PaymentModal({ current, onClose, onPay }) {
  const amount = money.format(current.amount || 0)
  return <ModalShell title={`Pay ${current.period || 'rent'}`} description="Review the fake payment before submitting." onClose={onClose}><form className="payment-form" onSubmit={(event) => { event.preventDefault(); onPay() }}><div className="payment-total"><span>Payment amount</span><strong>{amount}</strong><small>{current.unit}</small></div><label>Pay from<span className="payment-account"><i>D</i><b>Demo checking account<small>No bank information is stored</small></b><DIcon name="check" size={17}/></span></label><div className="payment-breakdown"><p><span>Rent</span><b>{amount}</b></p><p><span>Processing fee</span><b>$0.00</b></p><p><strong>Total</strong><strong>{amount}</strong></p></div><p className="payment-demo-note">Fake payment only. No money moves and Stripe is not connected.</p><div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Record fake payment</button></div></form></ModalShell>
}

function SectionView({ data, action, onAdd, onEdit }) {
  const [query, setQuery] = useState('')
  const visibleRows = data.rows.filter((row) => valuesOf(row).some((cell) => String(cell).toLowerCase().includes(query.toLowerCase())))
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">SUPABASE WORKSPACE</span><h1>{data.title}</h1><p>{data.description}</p></div><button className="db-primary" onClick={onAdd}>{data.action}</button></section><section className="section-toolbar"><label><DIcon name="search" size={18}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${data.title.toLowerCase()}`} /></label><button onClick={() => { setQuery(''); action('Filter cleared') }}>Clear</button></section><section className={`db-card full-table ${data.section === 'properties' ? 'property-table' : ''}`}><div className="full-tr head">{data.columns.map((column) => <span key={column}>{column}</span>)}</div>{visibleRows.map((row) => { const index = data.rows.indexOf(row); const values = valuesOf(row); return <button className="full-tr" key={row.id || `${values[0]}-${index}`} onClick={() => onEdit(index)}>{values.map((cell, cellIndex) => cellIndex === 0 && data.section === 'properties' ? <span className="property-name-cell" key={`${cell}-${cellIndex}`}>{row.imagePath ? <img src={getPropertyImageUrl(row.imagePath)} alt="" /> : <i><DIcon name="building" size={16}/></i>}<b>{cell}</b></span> : cellIndex === values.length - 1 && !/[$+−]/.test(cell) ? <Status key={`${cell}-${cellIndex}`}>{cell}</Status> : <span key={`${cell}-${cellIndex}`}>{cell}</span>)}<DIcon name="chevron" size={15}/></button> })}{visibleRows.length === 0 && <div className="table-empty">{query ? 'No records match your search.' : `No ${data.title.toLowerCase()} yet. Use “${data.action}” to get started.`}</div>}</section></div>
  )
}

export default function Dashboard({ role, user, profile, initialSection = 'overview', pendingListingAction, onListingActionHandled, onHome, onLogout, onSwitch }) {
  const nav = role === 'owner' ? ownerNav : renterNav
  const [active, setActive] = useState(() => nav.some(([id]) => id === initialSection) ? initialSection : 'overview')
  const [sideOpen, setSideOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [records, setRecords] = useState(null)
  const [maintenance, setMaintenance] = useState(null)
  const [rentState, setRentState] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editor, setEditor] = useState(null)
  const [maintenanceModal, setMaintenanceModal] = useState(false)
  const [maintenanceEditor, setMaintenanceEditor] = useState(null)
  const [rentEditor, setRentEditor] = useState(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [ownerListings, setOwnerListings] = useState(null)
  const [publicListings, setPublicListings] = useState(null)
  const [listingError, setListingError] = useState('')
  const [listingEditor, setListingEditor] = useState(null)
  const [renterProfile, setRenterProfile] = useState(null)
  const [renterApplications, setRenterApplications] = useState(null)
  const [ownerApplications, setOwnerApplications] = useState(null)
  const [renterLeases, setRenterLeases] = useState(null)
  const [ownerLeases, setOwnerLeases] = useState(null)
  const [ownerInvitations, setOwnerInvitations] = useState(null)
  const [workflowError, setWorkflowError] = useState('')
  const [applicationEditor, setApplicationEditor] = useState(null)
  const [ownerApplicationOpen, setOwnerApplicationOpen] = useState(null)
  const [applicationEvents, setApplicationEvents] = useState([])
  const [leaseOfferApplication, setLeaseOfferApplication] = useState(null)
  const [tenantInviteOpen, setTenantInviteOpen] = useState(false)
  const [acceptInviteOpen, setAcceptInviteOpen] = useState(false)
  const handledListingAction = useRef(null)
  const name = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'PropertyOS user'

  useEffect(() => {
    let activeRequest = true

    loadOrCreateWorkspace(user.id, createInitialWorkspace())
      .then((workspace) => {
        if (!activeRequest) return
        setLoadError('')
        setRecords(workspace.records)
        setMaintenance(workspace.maintenance)
        setRentState(workspace.rent_state)
      })
      .catch((error) => activeRequest && setLoadError(error.message))

    return () => { activeRequest = false }
  }, [user.id, reloadKey])

  useEffect(() => {
    let activeRequest = true
    Promise.all([loadOwnerListings(user.id), loadPublicListings()])
      .then(([owned, published]) => {
        if (!activeRequest) return
        setOwnerListings(owned)
        setPublicListings(published)
        setListingError('')
      })
      .catch((error) => {
        if (!activeRequest) return
        setOwnerListings([])
        setPublicListings([])
        setListingError(error.message)
      })
    return () => { activeRequest = false }
  }, [user.id, reloadKey])

  const refreshWorkflow = useCallback(async () => {
    try {
      const [profileData, renterApplicationData, ownerApplicationData, renterLeaseData, ownerLeaseData, invitationData] = await Promise.all([
        loadRenterProfile(user.id),
        loadRenterApplications(user.id),
        loadOwnerApplications(user.id),
        loadRenterLeases(user.id),
        loadOwnerLeases(user.id),
        loadOwnerInvitations(user.id),
      ])
      setRenterProfile(profileData)
      setRenterApplications(renterApplicationData)
      setOwnerApplications(ownerApplicationData)
      setRenterLeases(renterLeaseData)
      setOwnerLeases(ownerLeaseData)
      setOwnerInvitations(invitationData)
      setWorkflowError('')
    } catch (error) {
      setWorkflowError(error.message)
      setRenterApplications([])
      setOwnerApplications([])
      setRenterLeases([])
      setOwnerLeases([])
      setOwnerInvitations([])
    }
  }, [user.id])

  useEffect(() => {
    let activeRequest = true
    Promise.resolve().then(() => activeRequest && refreshWorkflow())
    return () => { activeRequest = false }
  }, [refreshWorkflow])

  useEffect(() => subscribeToWorkflow(user.id, () => refreshWorkflow()), [refreshWorkflow, user.id])

  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(null), 3200) }
  const openEditor = (section, index = null) => {
    const data = sectionContent[role][section]
    const record = index === null ? null : records[role][section][index]
    const values = index === null ? data.columns.map(() => '') : [...valuesOf(record)]
    setEditor({ role, section, index, columns: data.columns, values, action: data.action, record, recordId: record?.id || crypto.randomUUID() })
  }
  const openListingEditor = (listing = null) => {
    const properties = records?.owner?.properties || []
    if (!properties.length) {
      setActive('properties')
      openEditor('properties')
      notify('Add a property before creating a public listing.')
      return
    }
    const available = listing
      ? properties.filter((property) => property.id === listing.property_id || !ownerListings?.some((item) => item.property_id === property.id))
      : properties.filter((property) => !ownerListings?.some((item) => item.property_id === property.id))
    if (!available.length) {
      notify('Every property already has a listing. Open one to edit it.')
      return
    }
    setListingEditor({ listing, properties: available })
  }
  const saveListingRecord = async (listing) => {
    const previousOwned = ownerListings
    const previousPublic = publicListings
    try {
      const saved = await saveRentalListing(user.id, name, listing)
      setOwnerListings((current) => [saved, ...(current || []).filter((item) => item.id !== saved.id)])
      setPublicListings((current) => saved.status === 'Published' ? [saved, ...(current || []).filter((item) => item.id !== saved.id)] : (current || []).filter((item) => item.id !== saved.id))
      setListingEditor(null)
      notify(saved.status === 'Published' ? 'Listing published. It is now visible to everyone.' : 'Listing saved as an owner-only draft.')
    } catch (error) {
      setOwnerListings(previousOwned)
      setPublicListings(previousPublic)
      notify(`Listing failed: ${error.message}`)
    }
  }
  const deleteListingRecord = async () => {
    const listing = listingEditor?.listing
    if (!listing || !window.confirm('Delete this rental listing?')) return
    const previousOwned = ownerListings
    const previousPublic = publicListings
    setOwnerListings((current) => (current || []).filter((item) => item.id !== listing.id))
    setPublicListings((current) => (current || []).filter((item) => item.id !== listing.id))
    setListingEditor(null)
    try {
      await deleteRentalListing(listing.id)
      notify('Rental listing deleted.')
    } catch (error) {
      setOwnerListings(previousOwned)
      setPublicListings(previousPublic)
      notify(`Delete failed: ${error.message}`)
    }
  }
  const openApplicationEditor = (listing, application = null) => {
    const existing = application || (renterApplications || []).find((item) => item.listing_id === listing.id)
    if (existing && !['draft', 'withdrawn', 'declined', 'lease_declined'].includes(existing.status)) {
      setActive('applications')
      notify(`This application is ${workflowLabel(existing.status).toLowerCase()}. Open Applications & leases to track it.`)
      return
    }
    setApplicationEditor({ listing, application: existing || null })
  }
  const saveApplicationRecord = async (applicationData, termsAccepted, shouldSubmit) => {
    const current = applicationEditor
    if (!current) return
    const profileData = {
      legal_name: applicationData.full_name,
      phone: applicationData.phone,
      current_address: applicationData.current_address,
      employer: applicationData.employer,
      employment_status: applicationData.employment_status,
      monthly_income: applicationData.monthly_income,
      household_size: applicationData.household_size,
      pets: applicationData.pets,
      additional_notes: applicationData.additional_notes,
    }
    await saveRenterProfile(user.id, profileData)
    const saved = await saveApplicationDraft(user.id, current.listing, applicationData, termsAccepted, current.application?.id)
    if (shouldSubmit) await submitApplication(saved.id)
    setApplicationEditor(null)
    setActive('applications')
    await refreshWorkflow()
    notify(shouldSubmit ? 'Application submitted to the property owner.' : 'Application draft saved privately.')
  }
  const openOwnerApplication = async (application) => {
    setOwnerApplicationOpen(application)
    try { setApplicationEvents(await loadApplicationEvents(application.id)) } catch (error) { notify(`History could not load: ${error.message}`) }
  }
  const reviewOwnerApplication = async (status, note) => {
    const reviewed = await reviewApplication(ownerApplicationOpen.id, status, note)
    const next = { ...ownerApplicationOpen, ...reviewed }
    setOwnerApplicationOpen(next)
    setApplicationEvents(await loadApplicationEvents(next.id))
    await refreshWorkflow()
    notify(`Application marked ${workflowLabel(status).toLowerCase()}.`)
  }
  const sendLeaseOffer = async (offer) => {
    await createLeaseOffer(leaseOfferApplication.id, offer)
    setLeaseOfferApplication(null)
    setOwnerApplicationOpen(null)
    await refreshWorkflow()
    notify('Lease offer sent to the applicant.')
  }
  const withdrawApplicationRecord = async (application) => {
    if (!window.confirm('Withdraw this rental application?')) return
    try {
      await withdrawApplication(application.id)
      await refreshWorkflow()
      notify('Application withdrawn.')
    } catch (error) { notify(`Withdrawal failed: ${error.message}`) }
  }
  const answerLeaseOffer = async (lease, response) => {
    if (!window.confirm(`${response === 'accept' ? 'Accept' : 'Decline'} this lease offer?`)) return
    try {
      await respondToLeaseOffer(lease.id, response)
      await refreshWorkflow()
      notify(response === 'accept' ? 'Lease accepted. You are now connected as the tenant.' : 'Lease offer declined.')
    } catch (error) { notify(`Lease response failed: ${error.message}`) }
  }
  const endLeaseRecord = async (lease) => {
    if (!window.confirm(`End the lease for ${lease.tenant_name}?`)) return
    try { await endLease(lease.id); await refreshWorkflow(); notify('Lease ended.') } catch (error) { notify(`Lease could not be ended: ${error.message}`) }
  }
  const createInvitationRecord = async (invitation) => {
    const result = await createTenantInvitation(invitation)
    await refreshWorkflow()
    return result
  }
  const revokeInvitationRecord = async (invitation) => {
    if (!window.confirm(`Revoke the invitation for ${invitation.tenant_name}?`)) return
    try { await revokeTenantInvitation(invitation.id); await refreshWorkflow(); notify('Tenant invitation revoked.') } catch (error) { notify(`Invitation could not be revoked: ${error.message}`) }
  }
  const acceptInvitationRecord = async (inviteCode) => {
    await acceptTenantInvitation(inviteCode)
    setAcceptInviteOpen(false)
    await refreshWorkflow()
    notify('Invitation accepted. Your renter account is connected to the lease.')
  }
  const saveRenterProfileRecord = async (profileData) => {
    const saved = await saveRenterProfile(user.id, profileData)
    setRenterProfile(saved)
    notify('Renter profile saved.')
  }
  const saveRecord = async (values, photoOptions = {}) => {
    const currentEditor = editor
    const previousRecords = records
    let imagePath = currentEditor.record?.imagePath || ''
    let uploadedPath = ''
    try {
      if (currentEditor.section === 'properties' && photoOptions.photo) {
        uploadedPath = await uploadPropertyImage(user.id, currentEditor.recordId, photoOptions.photo)
        imagePath = uploadedPath
      } else if (currentEditor.section === 'properties' && photoOptions.removePhoto) {
        imagePath = ''
      }

      const record = { id: currentEditor.recordId, values, ...(imagePath ? { imagePath } : {}) }
      const rows = [...records[currentEditor.role][currentEditor.section]]
      if (currentEditor.index === null) rows.unshift(record)
      else rows[currentEditor.index] = record
      const nextRecords = { ...records, [currentEditor.role]: { ...records[currentEditor.role], [currentEditor.section]: rows } }
      setRecords(nextRecords)
      await saveWorkspace(user.id, { records: nextRecords })
      let cleanupFailed = false
      let listingSyncFailed = false
      if (currentEditor.section === 'properties') {
        try {
          await updatePropertyListingImage(currentEditor.recordId, imagePath)
          setOwnerListings((current) => current?.map((listing) => listing.property_id === currentEditor.recordId ? { ...listing, image_path: imagePath || null } : listing) || current)
          setPublicListings((current) => current?.map((listing) => listing.property_id === currentEditor.recordId ? { ...listing, image_path: imagePath || null } : listing) || current)
        } catch {
          listingSyncFailed = true
        }
      }
      if (currentEditor.record?.imagePath && currentEditor.record.imagePath !== imagePath) {
        try {
          await removePropertyImage(currentEditor.record.imagePath)
        } catch {
          cleanupFailed = true
        }
      }
      setEditor(null)
      notify(listingSyncFailed ? 'Property saved, but its public listing photo could not be updated.' : cleanupFailed ? 'Changes saved, but the previous photo could not be removed.' : currentEditor.index === null ? 'The new record was saved.' : 'Your changes were saved.')
    } catch (error) {
      setRecords(previousRecords)
      if (uploadedPath) removePropertyImage(uploadedPath).catch(() => {})
      notify(`Save failed: ${error.message}`)
    }
  }
  const deleteRecord = async () => {
    if (!editor || !window.confirm('Delete this record? This cannot be undone.')) return
    const currentEditor = editor
    const previousRecords = records
    const rows = records[currentEditor.role][currentEditor.section].filter((_, index) => index !== currentEditor.index)
    const nextRecords = { ...records, [currentEditor.role]: { ...records[currentEditor.role], [currentEditor.section]: rows } }
    setRecords(nextRecords)
    setEditor(null)
    try {
      await saveWorkspace(user.id, { records: nextRecords })
      let cleanupFailed = false
      let listingCleanupFailed = false
      if (currentEditor.section === 'properties') {
        try {
          await deletePropertyListings(currentEditor.recordId)
          setOwnerListings((current) => current?.filter((listing) => listing.property_id !== currentEditor.recordId) || current)
          setPublicListings((current) => current?.filter((listing) => listing.property_id !== currentEditor.recordId) || current)
        } catch {
          listingCleanupFailed = true
        }
      }
      if (currentEditor.record?.imagePath) {
        try {
          await removePropertyImage(currentEditor.record.imagePath)
        } catch {
          cleanupFailed = true
        }
      }
      notify(listingCleanupFailed ? 'Property deleted, but its public listing could not be removed.' : cleanupFailed ? 'Record deleted, but its photo could not be removed.' : 'The record was deleted.')
    } catch (error) {
      setRecords(previousRecords)
      notify(`Delete failed: ${error.message}`)
    }
  }
  const showAction = (label) => {
    const destinations = { 'View payments': 'finances', 'Rent report': 'finances', 'Maintenance request': 'maintenance', 'Find a rental': 'search', 'Saved homes': 'favorites', 'Application details': 'applications' }
    if (label === 'Add property') return openEditor('properties')
    if (destinations[label]) return setActive(destinations[label])
    notify(`${label} opened. Editable records are saved to Supabase.`)
  }
  const updateMaintenance = async (id, status) => {
    const previous = maintenance
    const next = maintenance.map((request) => request.id === id ? { ...request, status } : request)
    setMaintenance(next)
    try {
      await saveWorkspace(user.id, { maintenance: next })
      notify(`Maintenance marked ${status.toLowerCase()}.`)
    } catch (error) {
      setMaintenance(previous)
      notify(`Update failed: ${error.message}`)
    }
  }
  const saveMaintenance = async (issue) => {
    const previous = maintenance
    const request = maintenanceEditor
      ? { ...maintenanceEditor, ...issue }
      : { ...issue, id: crypto.randomUUID(), renter: role === 'renter' ? name : 'Added by owner', submitted: 'Just now', status: 'New' }
    const next = maintenanceEditor ? maintenance.map((item) => item.id === request.id ? request : item) : [request, ...maintenance]
    setMaintenance(next)
    setMaintenanceModal(false)
    setMaintenanceEditor(null)
    try {
      await saveWorkspace(user.id, { maintenance: next })
      notify(maintenanceEditor ? 'Maintenance request updated.' : 'Maintenance request saved. It is visible in both dashboard previews.')
    } catch (error) {
      setMaintenance(previous)
      notify(`Request failed: ${error.message}`)
    }
  }
  const deleteMaintenance = async (id) => {
    if (!window.confirm('Delete this maintenance request?')) return
    const previous = maintenance
    const next = maintenance.filter((request) => request.id !== id)
    setMaintenance(next)
    try {
      await saveWorkspace(user.id, { maintenance: next })
      notify('Maintenance request deleted.')
    } catch (error) {
      setMaintenance(previous)
      notify(`Delete failed: ${error.message}`)
    }
  }
  const saveRentEntry = async (entry) => {
    const previous = rentState
    const ledger = rentEditor?.entry ? rentState.ledger.map((item) => item.id === entry.id ? entry : item) : [entry, ...rentState.ledger]
    const current = { ...entry, dueDate: entry.due }
    const next = { ...rentState, ledger, current }
    setRentState(next)
    setRentEditor(null)
    try {
      await saveWorkspace(user.id, { rent_state: next })
      notify('Rent entry saved. It is visible in the renter preview.')
    } catch (error) {
      setRentState(previous)
      notify(`Rent entry failed: ${error.message}`)
    }
  }
  const deleteRentEntry = async () => {
    if (!rentEditor?.entry || !window.confirm('Delete this rent entry?')) return
    const previous = rentState
    const ledger = rentState.ledger.filter((item) => item.id !== rentEditor.entry.id)
    const current = rentState.current?.id === rentEditor.entry.id ? null : rentState.current
    const next = { ...rentState, ledger, current }
    setRentState(next)
    setRentEditor(null)
    try {
      await saveWorkspace(user.id, { rent_state: next })
      notify('Rent entry deleted.')
    } catch (error) {
      setRentState(previous)
      notify(`Delete failed: ${error.message}`)
    }
  }
  const completePayment = async () => {
    if (rentState.current?.status === 'Paid') return
    const previous = rentState
    const paidAt = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())
    const current = { ...rentState.current, status: 'Paid', paidAt }
    const history = [{ id: crypto.randomUUID(), date: paidAt, amount: current.amount, label: `${current.period} rent`, method: 'Demo checking · no real account' }, ...(rentState.history || [])]
    const ledger = (rentState.ledger || []).map((payment) => payment.id === current.id ? { ...payment, status: 'Paid', paidAt } : payment)
    const next = { ...rentState, current, history, ledger }
    setRentState(next)
    setPaymentOpen(false)
    try {
      await saveWorkspace(user.id, { rent_state: next })
      notify('Fake rent payment saved. No money was moved.')
    } catch (error) {
      setRentState(previous)
      notify(`Payment could not be saved: ${error.message}`)
    }
  }
  const handleListingAction = async (action, listing) => {
    if (action === 'application') {
      openApplicationEditor(listing)
      return
    }
    const previous = records
    const result = listingActionUpdate(records, action, listing)
    if (!result.changed) {
      notify(result.message)
      return
    }
    setRecords(result.nextRecords)
    try {
      await saveWorkspace(user.id, { records: result.nextRecords })
      notify(result.message)
    } catch (error) {
      setRecords(previous)
      notify(`Action failed: ${error.message}`)
    }
  }

  useEffect(() => {
    if (!pendingListingAction || !records || handledListingAction.current === pendingListingAction.key) return
    if (pendingListingAction.action === 'application' && renterApplications === null) return
    handledListingAction.current = pendingListingAction.key
    let cancelled = false
    const applyPendingAction = async () => {
      await Promise.resolve()
      if (cancelled) return
      if (pendingListingAction.action === 'application') {
        const existing = (renterApplications || []).find((item) => item.listing_id === pendingListingAction.listing.id)
        onListingActionHandled?.()
        setActive('applications')
        if (existing && !['draft', 'withdrawn', 'declined', 'lease_declined'].includes(existing.status)) {
          notify(`This application is ${workflowLabel(existing.status).toLowerCase()}. Open Applications & leases to track it.`)
          return
        }
        setApplicationEditor({ listing: pendingListingAction.listing, application: existing || null })
        return
      }
      const result = listingActionUpdate(records, pendingListingAction.action, pendingListingAction.listing)
      onListingActionHandled?.()
      const destination = { favorite: 'favorites', tour: 'tours', application: 'applications', contact: 'messages' }
      setActive(destination[pendingListingAction.action] || 'search')
      if (!result.changed) {
        notify(result.message)
        return
      }
      const previous = records
      setRecords(result.nextRecords)
      try {
        await saveWorkspace(user.id, { records: result.nextRecords })
        if (!cancelled) notify(result.message)
      } catch (error) {
        if (cancelled) return
        setRecords(previous)
        notify(`Action failed: ${error.message}`)
      }
    }
    applyPendingAction()
    return () => { cancelled = true }
  }, [onListingActionHandled, pendingListingAction, records, renterApplications, user.id])

  const select = (id) => { setActive(id); setSideOpen(false) }
  const switchRole = () => { setActive('overview'); setProfileOpen(false); onSwitch(role === 'owner' ? 'renter' : 'owner') }

  if (loadError) {
    return <div className="dashboard-state"><DashboardWordmark/><h1>Supabase setup needed</h1><p>{loadError}</p><button className="db-primary" onClick={() => setReloadKey((key) => key + 1)}>Try again</button><button className="state-link" onClick={onLogout}>Log out</button></div>
  }

  if (!records || !maintenance || !rentState) {
    return <div className="dashboard-state"><DashboardWordmark/><span className="state-spinner"/><h1>Loading your workspace</h1><p>Syncing PropertyOS with Supabase…</p></div>
  }

  const badgeFor = (id) => {
    if (id === 'maintenance') return maintenance.filter((request) => request.status !== 'Done').length
    if (id === 'applications') return role === 'owner'
      ? ownerApplications?.filter((application) => ['submitted', 'under_review'].includes(application.status)).length || 0
      : renterApplications?.filter((application) => ['under_review', 'approved', 'lease_offered'].includes(application.status)).length || 0
    if (id === 'messages') return records[role].messages?.filter((message) => valuesOf(message)[3] === 'Unread').length || 0
    if (id === 'favorites') return records.renter.favorites?.length || 0
    if (id === 'tours') return records.renter.tours?.length || 0
    if (id === 'listings') return ownerListings?.filter((listing) => listing.status === 'Published').length || 0
    if (id === 'tenants') return ownerLeases?.filter((lease) => lease.status === 'active').length || 0
    return 0
  }
  const current = nav.find((item) => item[0] === active) || nav[0]
  let content
  if (active === 'overview') content = role === 'owner' ? <OwnerOverview action={showAction} name={name} records={records} maintenance={maintenance} rentState={rentState} applications={ownerApplications || []}/> : <RenterOverview action={showAction} onPay={() => setPaymentOpen(true)} name={name} records={records} rentState={rentState} applications={renterApplications || []}/>
  else if (role === 'owner' && active === 'finances') content = <OwnerRentView action={showAction} charges={rentState.ledger || []} onAdd={() => setRentEditor({ entry: null })} onEdit={(entry) => setRentEditor({ entry })}/>
  else if (role === 'renter' && active === 'rent') content = <RenterRentView charges={rentState.ledger || []} payments={rentState.history || []} onPay={() => setPaymentOpen(true)} action={showAction}/>
  else if (active === 'maintenance') content = <MaintenanceView role={role} requests={maintenance} onStatus={updateMaintenance} onReport={() => { setMaintenanceEditor(null); setMaintenanceModal(true) }} onEdit={(request) => { setMaintenanceEditor(request); setMaintenanceModal(true) }} onDelete={deleteMaintenance}/>
  else if (role === 'owner' && active === 'listings') content = <OwnerListingsView listings={ownerListings || []} properties={records.owner.properties || []} loading={ownerListings === null} error={listingError} onAdd={() => openListingEditor()} onEdit={openListingEditor}/>
  else if (role === 'renter' && active === 'search') content = <RenterListingsView listings={publicListings || []} loading={publicListings === null} error={listingError} onAction={handleListingAction}/>
  else if (role === 'owner' && active === 'applications') content = <OwnerApplicationsView applications={ownerApplications || []} loading={ownerApplications === null} error={workflowError} onOpen={openOwnerApplication}/>
  else if (role === 'renter' && active === 'applications') content = <RenterApplicationsView applications={renterApplications || []} leases={renterLeases || []} loading={renterApplications === null || renterLeases === null} error={workflowError} onEdit={(application) => openApplicationEditor(listingFor(application), application)} onWithdraw={withdrawApplicationRecord} onLeaseResponse={answerLeaseOffer} onOpenInvite={() => setAcceptInviteOpen(true)}/>
  else if (role === 'owner' && active === 'tenants') content = <OwnerTenantsView leases={ownerLeases || []} invitations={ownerInvitations || []} properties={records.owner.properties || []} loading={ownerLeases === null || ownerInvitations === null} error={workflowError} onInvite={() => records.owner.properties?.length ? setTenantInviteOpen(true) : openEditor('properties')} onEndLease={endLeaseRecord} onRevoke={revokeInvitationRecord}/>
  else if (role === 'renter' && active === 'profile') content = <RenterProfileView profile={renterProfile} email={user.email} loading={renterApplications === null} error={workflowError} onSave={saveRenterProfileRecord}/>
  else {
    const data = { ...sectionContent[role][active], section: active, rows: records[role][active] }
    content = <SectionView key={`${role}-${active}`} data={data} action={showAction} onAdd={() => openEditor(active)} onEdit={(index) => openEditor(active, index)}/>
  }
  return (
    <div className={`dashboard-app ${role}-dashboard`}>
      {sideOpen && <button className="db-side-backdrop" aria-label="Close navigation" onClick={() => setSideOpen(false)} />}
      <aside className={sideOpen ? 'db-sidebar open' : 'db-sidebar'}>
        <button className="db-logo-button" onClick={onHome} aria-label="Back to PropertyOS landing page"><DashboardWordmark/></button>
        <div className="workspace-label"><span>{initials(name)}</span><p><b>{role === 'owner' ? `${firstName(name)}’s portfolio` : `${firstName(name)}’s search`}</b><small>{role === 'owner' ? 'Owner workspace' : 'Renter workspace'}</small></p></div>
        <nav>{nav.map(([id, icon, label]) => { const badge = badgeFor(id); return <button key={id} className={active === id ? 'active' : ''} onClick={() => select(id)}><DIcon name={icon} size={19}/><span>{label}</span>{badge > 0 && <i>{badge}</i>}</button> })}</nav>
        <div className="sidebar-bottom"><button onClick={switchRole}><DIcon name="switch" size={18}/><span>Preview {role === 'owner' ? 'renter' : 'owner'} workspace</span></button><button onClick={onLogout}><DIcon name="logout" size={18}/><span>Log out</span></button></div>
      </aside>
      <div className="db-main">
        <header className="db-topbar"><div><button className="db-mobile-menu" onClick={() => setSideOpen(true)} aria-label="Open navigation"><DIcon name="menu" size={22}/></button><span className="mobile-db-logo"><DashboardWordmark/></span><div className="db-breadcrumb"><span>{role === 'owner' ? 'Owner portal' : 'Renter portal'}</span><DIcon name="chevron" size={13}/><b>{current[2]}</b></div></div><div className="db-top-actions"><div className="top-pop-wrap"><button className="icon-button" aria-label="Notifications" onClick={() => { setAlertsOpen(!alertsOpen); setProfileOpen(false) }}><DIcon name="bell" size={19}/><i /></button>{alertsOpen && <div className="db-popover notifications"><b>Notifications</b><p><span className="task-icon cyan"><DIcon name="message" size={15}/></span><small><b>Workspace synced</b>Your latest changes are stored in Supabase.</small></p><p><span className="task-icon amber"><DIcon name="calendar" size={15}/></span><small><b>Payments are fake</b>No real payment processor is connected.</small></p></div>}</div><div className="top-pop-wrap"><button className="profile-button" onClick={() => { setProfileOpen(!profileOpen); setAlertsOpen(false) }}><span>{initials(name)}</span><p><b>{name}</b><small>{role === 'owner' ? 'Property owner' : 'Renter'}</small></p></button>{profileOpen && <div className="db-popover profile-menu"><button onClick={onHome}>Back to website</button><button onClick={switchRole}>Preview other role</button><button onClick={onLogout}>Log out</button></div>}</div></div></header>
        <main className="db-content">{content}</main>
      </div>
      {editor && <RecordModal editor={editor} onClose={() => setEditor(null)} onSave={saveRecord} onDelete={deleteRecord}/>}
      {maintenanceModal && <MaintenanceModal role={role} request={maintenanceEditor} onClose={() => { setMaintenanceModal(false); setMaintenanceEditor(null) }} onSubmit={saveMaintenance}/>}
      {rentEditor && <RentEntryModal entry={rentEditor.entry} onClose={() => setRentEditor(null)} onSave={saveRentEntry} onDelete={deleteRentEntry}/>}
      {paymentOpen && rentState.current && <PaymentModal current={rentState.current} onClose={() => setPaymentOpen(false)} onPay={completePayment}/>}
      {listingEditor && <ListingModal listing={listingEditor.listing} properties={listingEditor.properties} onClose={() => setListingEditor(null)} onSave={saveListingRecord} onDelete={deleteListingRecord}/>}
      {applicationEditor && <ApplicationModal listing={applicationEditor.listing} application={applicationEditor.application} renterProfile={renterProfile} email={user.email} onClose={() => setApplicationEditor(null)} onSave={saveApplicationRecord}/>}
      {ownerApplicationOpen && <OwnerApplicationModal application={ownerApplicationOpen} events={applicationEvents} onClose={() => setOwnerApplicationOpen(null)} onReview={reviewOwnerApplication} onOffer={() => { setLeaseOfferApplication(ownerApplicationOpen); setOwnerApplicationOpen(null) }}/>}
      {leaseOfferApplication && <LeaseOfferModal application={leaseOfferApplication} onClose={() => setLeaseOfferApplication(null)} onSubmit={sendLeaseOffer}/>}
      {tenantInviteOpen && <TenantInviteModal properties={records.owner.properties || []} onClose={() => setTenantInviteOpen(false)} onSubmit={createInvitationRecord}/>}
      {acceptInviteOpen && <AcceptInviteModal onClose={() => setAcceptInviteOpen(false)} onLookup={lookupTenantInvitation} onAccept={acceptInvitationRecord}/>}
      {toast && <div className="db-toast"><span><DIcon name="check" size={16}/></span><p><b>PropertyOS</b><small>{toast}</small></p><button onClick={() => setToast(null)}><DIcon name="close" size={16}/></button></div>}
    </div>
  )
}
