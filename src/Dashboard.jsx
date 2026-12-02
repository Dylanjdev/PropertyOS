import { useState } from 'react'
import logo from './assets/Logo.jpeg'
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

const sectionContent = {
  owner: {
    properties: { title: 'Properties', description: 'Manage every property and unit in your portfolio.', action: 'Add property', columns: ['Property', 'Units', 'Occupancy', 'Monthly rent'], rows: [['Park Avenue Apartments', '8 units', '100%', '$10,850'], ['The Monroe', '6 units', '83%', '$6,120'], ['Lakeside Duplex', '2 units', '100%', '$3,600']] },
    tenants: { title: 'Tenants & leases', description: 'Keep renter information and lease dates in one place.', action: 'Add tenant', columns: ['Tenant', 'Property', 'Lease ends', 'Status'], rows: [['Maya Thompson', 'Park Ave · 204', 'Mar 31, 2027', 'Current'], ['Jordan Lee', 'The Monroe · 3B', 'Jun 30, 2027', 'Current'], ['Noah Williams', 'Lakeside · A', 'Jan 31, 2027', 'Renew soon']] },
    finances: { title: 'Rent & expenses', description: 'Track payments, balances, and property expenses.', action: 'Add expense', columns: ['Transaction', 'Property', 'Date', 'Amount'], rows: [['Rent · Unit 204', 'Park Avenue', 'Dec 1, 2026', '+$1,850'], ['Plumbing repair', 'The Monroe', 'Nov 30, 2026', '−$245'], ['Rent · Unit A', 'Lakeside Duplex', 'Nov 29, 2026', '+$1,800']] },
    maintenance: { title: 'Maintenance', description: 'Review requests and keep repairs moving.', action: 'New request', columns: ['Request', 'Property', 'Priority', 'Status'], rows: [['Kitchen sink leak', 'The Monroe · 106', 'High', 'Assigned'], ['Hallway light', 'Park Avenue · 2F', 'Normal', 'New'], ['Heating inspection', 'Lakeside Duplex', 'Normal', 'Scheduled']] },
    listings: { title: 'Listings', description: 'Publish and manage your available rentals.', action: 'Create listing', columns: ['Listing', 'Price', 'Activity', 'Status'], rows: [['The Monroe · 4A', '$2,450/mo', '182 views', 'Published'], ['Park Avenue · 108', '$1,975/mo', '64 views', 'Draft'], ['Lakeside Duplex · B', '$1,850/mo', '91 views', 'Published']] },
    applications: { title: 'Applications', description: 'Review prospective renters in a clear queue.', action: 'Invite applicant', columns: ['Applicant', 'Property', 'Received', 'Status'], rows: [['Avery Martin', 'The Monroe · 4A', 'Today', 'Ready to review'], ['Sam Rivera', 'The Monroe · 4A', 'Yesterday', 'In progress'], ['Chris Green', 'Lakeside Duplex · B', 'Nov 29', 'Approved']] },
    messages: { title: 'Messages', description: 'Keep renter and applicant conversations together.', action: 'New message', columns: ['Conversation', 'Regarding', 'Last message', 'Status'], rows: [['Maya Thompson', 'Maintenance · Unit 204', '8 minutes ago', 'Unread'], ['Avery Martin', 'Tour request · Monroe 4A', '1 hour ago', 'Unread'], ['Jordan Lee', 'Lease renewal', 'Yesterday', 'Replied']] },
  },
  renter: {
    search: { title: 'Find a rental', description: 'Search available homes by location, price, and bedrooms.', action: 'Update search', columns: ['Rental', 'Location', 'Details', 'Price'], rows: [['The Monroe', 'River North, Chicago', '2 beds · 2 baths', '$2,450/mo'], ['The Edison', 'Lincoln Park, Chicago', '1 bed · 1 bath', '$1,925/mo'], ['Lakeside Commons', 'Evanston, IL', '2 beds · 1 bath', '$2,150/mo']] },
    favorites: { title: 'Saved homes', description: 'Compare the rentals you want to remember.', action: 'Find more homes', columns: ['Rental', 'Location', 'Availability', 'Price'], rows: [['The Monroe', 'River North, Chicago', 'Available now', '$2,450/mo'], ['The Edison', 'Lincoln Park, Chicago', 'Jan 1', '$1,925/mo'], ['Lakeside Commons', 'Evanston, IL', 'Available now', '$2,150/mo']] },
    tours: { title: 'Tour requests', description: 'Manage upcoming and requested property tours.', action: 'Request a tour', columns: ['Rental', 'Date', 'Owner', 'Status'], rows: [['The Monroe', 'Sat, Dec 5 · 11:30 AM', 'Alex Morgan', 'Confirmed'], ['The Edison', 'Tue, Dec 8 · 4:00 PM', 'Jamie Chen', 'Requested']] },
    applications: { title: 'Applications', description: 'Follow your rental application progress.', action: 'Start application', columns: ['Rental', 'Submitted', 'Progress', 'Status'], rows: [['The Monroe · 4A', 'Nov 30, 2026', '4 of 5 steps', 'In review'], ['Lakeside Commons · 12', 'Nov 22, 2026', 'Complete', 'Withdrawn']] },
    messages: { title: 'Messages', description: 'Keep conversations with property owners organized.', action: 'New message', columns: ['Property owner', 'Regarding', 'Last message', 'Status'], rows: [['Alex Morgan', 'The Monroe tour', '12 minutes ago', 'Unread'], ['Jamie Chen', 'The Edison', 'Yesterday', 'Replied']] },
    profile: { title: 'Renter profile', description: 'Keep the information you use for rental applications ready.', action: 'Edit profile', columns: ['Profile section', 'Details', 'Updated', 'Status'], rows: [['Personal information', 'Contact and identity', 'Today', 'Complete'], ['Employment & income', 'Current employer', 'Nov 28', 'Complete'], ['References', '2 references', 'Nov 28', 'Complete'], ['Documents', 'Proof of income', '—', 'Needs attention']] },
  },
}

const initialRecords = {
  owner: Object.fromEntries(Object.entries(sectionContent.owner).map(([key, value]) => [key, value.rows.map((row) => [...row])])),
  renter: Object.fromEntries(Object.entries(sectionContent.renter).map(([key, value]) => [key, value.rows.map((row) => [...row])])),
}

const startingMaintenance = [
  { id: 1, title: 'Kitchen sink leak', location: 'The Monroe · Unit 106', renter: 'Maya Thompson', submitted: 'Today · 9:42 AM', category: 'Plumbing', priority: 'High', description: 'Water is dripping steadily under the kitchen sink.', status: 'New' },
  { id: 2, title: 'Hallway light is out', location: 'Park Avenue · Unit 2F', renter: 'Jordan Lee', submitted: 'Yesterday · 4:18 PM', category: 'Electrical', priority: 'Normal', description: 'The light outside the apartment has stopped working.', status: 'Seen' },
  { id: 3, title: 'Heating inspection', location: 'Lakeside Duplex · Unit A', renter: 'Noah Williams', submitted: 'Nov 28 · 11:05 AM', category: 'Heating', priority: 'Normal', description: 'The heat makes a rattling sound when it starts.', status: 'In progress' },
]

const rentLedger = [
  { tenant: 'Maya Thompson', unit: 'Park Avenue · 204', due: 'Dec 1', amount: '$1,850', status: 'Paid' },
  { tenant: 'Jordan Lee', unit: 'The Monroe · 3B', due: 'Dec 1', amount: '$2,100', status: 'Paid' },
  { tenant: 'Noah Williams', unit: 'Lakeside · A', due: 'Dec 1', amount: '$1,800', status: 'Pending' },
  { tenant: 'Emma Davis', unit: 'Park Avenue · 108', due: 'Dec 1', amount: '$1,975', status: 'Late' },
  { tenant: 'Liam Walker', unit: 'The Monroe · 2A', due: 'Dec 3', amount: '$2,050', status: 'Upcoming' },
]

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
  const tone = /paid|current|published|complete|confirmed|approved|replied|done/i.test(children) ? 'green' : /attention|high|unread|review|late|overdue|new/i.test(children) ? 'amber' : 'blue'
  return <span className={`db-status ${tone}`}>{children}</span>
}

function OwnerOverview({ action }) {
  return (
    <div className="overview-stack">
      <section className="db-welcome"><div><span className="db-kicker">TUESDAY, DECEMBER 1</span><h1>Good morning, Alex.</h1><p>Here’s what’s happening across your portfolio today.</p></div><button className="db-primary" onClick={() => action('Add property')}>Add property</button></section>
      <section className="db-stat-row">
        <article><span className="db-stat-icon cyan"><DIcon name="wallet" /></span><p>Rent collected</p><strong>$18,420</strong><small><b>92%</b> of $20,020 this month</small></article>
        <article><span className="db-stat-icon green"><DIcon name="building" /></span><p>Portfolio occupancy</p><strong>94%</strong><small><b>17</b> of 18 units occupied</small></article>
        <article><span className="db-stat-icon amber"><DIcon name="tools" /></span><p>Open maintenance</p><strong>3</strong><small><b>1</b> request needs review</small></article>
        <article><span className="db-stat-icon purple"><DIcon name="file" /></span><p>New applications</p><strong>5</strong><small><b>2</b> ready to review</small></article>
      </section>
      <section className="db-overview-grid">
        <article className="db-card db-rent-card"><header><div><h2>Rent performance</h2><p>Collected across your portfolio</p></div><button onClick={() => action('Rent report')}>Last 6 months</button></header><div className="db-chart-metrics"><strong>$18,420</strong><span>+$1,240 from last month</span></div><div className="db-bar-chart">{[58,66,61,73,70,82,79,91,86,95,90,98].map((height, index) => <i key={index} style={{ height: `${height}%` }} className={index > 9 ? 'current' : ''} />)}</div><div className="db-chart-labels"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></article>
        <article className="db-card db-occupancy-card"><header><div><h2>Portfolio</h2><p>Occupancy by property</p></div></header><div className="donut-wrap"><div className="db-donut"><span><b>94%</b><small>occupied</small></span></div></div><div className="occupancy-list"><p><i className="dot-cyan" /> Park Avenue <b>8/8</b></p><p><i className="dot-blue" /> The Monroe <b>5/6</b></p><p><i className="dot-green" /> Lakeside Duplex <b>2/2</b></p></div></article>
      </section>
      <section className="db-bottom-grid">
        <article className="db-card db-table-card"><header><div><h2>Recent payments</h2><p>Latest rent activity</p></div><button onClick={() => action('View payments')}>View all</button></header><div className="mini-table"><div className="mini-tr head"><span>Tenant</span><span>Property</span><span>Amount</span><span>Status</span></div><div className="mini-tr"><span><i className="avatar teal">MT</i>Maya Thompson</span><span>Park Ave · 204</span><b>$1,850</b><Status>Paid</Status></div><div className="mini-tr"><span><i className="avatar navy">JL</i>Jordan Lee</span><span>Monroe · 3B</span><b>$2,100</b><Status>Paid</Status></div><div className="mini-tr"><span><i className="avatar gold">NW</i>Noah Williams</span><span>Lakeside · A</span><b>$1,800</b><Status>Pending</Status></div></div></article>
        <article className="db-card db-tasks"><header><div><h2>Needs your attention</h2><p>3 items to review</p></div></header><button onClick={() => action('Maintenance request')}><span className="task-icon amber"><DIcon name="tools" size={17}/></span><p><b>Kitchen sink leak</b><small>The Monroe · Unit 106</small></p><DIcon name="chevron" size={16}/></button><button onClick={() => action('Lease renewal')}><span className="task-icon cyan"><DIcon name="file" size={17}/></span><p><b>Lease renewal due</b><small>Park Avenue · Unit 310</small></p><DIcon name="chevron" size={16}/></button><button onClick={() => action('Application review')}><span className="task-icon purple"><DIcon name="user" size={17}/></span><p><b>Application ready</b><small>Avery Martin · Monroe 4A</small></p><DIcon name="chevron" size={16}/></button></article>
      </section>
    </div>
  )
}

function RenterOverview({ action, onPay, rentPaid }) {
  return (
    <div className="overview-stack renter-overview">
      <section className="db-welcome"><div><span className="db-kicker">YOUR RENTAL HOME BASE</span><h1>Welcome back, Taylor.</h1><p>Keep your home search, tours, and applications moving.</p></div><button className="db-primary" onClick={() => action('Find a rental')}>Find a rental</button></section>
      <section className={rentPaid ? 'rent-due-banner paid' : 'rent-due-banner'}><span className="rent-banner-icon"><DIcon name={rentPaid ? 'check' : 'wallet'} size={22}/></span><div><small>{rentPaid ? 'DECEMBER RENT' : 'RENT DUE DECEMBER 1'}</small><strong>{rentPaid ? 'Payment complete' : '$2,100.00 due'}</strong><p>{rentPaid ? 'Paid from checking •••• 4821' : 'The Monroe · Unit 3B'}</p></div><button onClick={onPay} disabled={rentPaid}>{rentPaid ? 'Paid' : 'Pay rent'}</button></section>
      <form className="rental-search" onSubmit={(event) => { event.preventDefault(); action('Rental search') }}><DIcon name="search" /><input aria-label="Search rentals" placeholder="Search by city, neighborhood, or address" /><button type="submit">Search homes</button></form>
      <section className="db-stat-row renter-stats"><article><span className="db-stat-icon cyan"><DIcon name="heart" /></span><p>Saved homes</p><strong>4</strong><small>2 new listings this week</small></article><article><span className="db-stat-icon purple"><DIcon name="calendar" /></span><p>Upcoming tours</p><strong>2</strong><small>Next tour is Saturday</small></article><article><span className="db-stat-icon green"><DIcon name="file" /></span><p>Applications</p><strong>1</strong><small>Currently in review</small></article></section>
      <section className="renter-main-grid">
        <article className="db-card upcoming-tour"><header><div><h2>Upcoming tour</h2><p>Your next property visit</p></div><Status>Confirmed</Status></header><div className="tour-home-art"><span className="art-sun"/><span className="art-building one"/><span className="art-building two"/><span className="art-tree"/></div><div className="tour-details"><div><h3>The Monroe</h3><p><DIcon name="pin" size={15}/> River North · Chicago, IL</p></div><strong>Sat, Dec 5<small>11:30 AM</small></strong></div><div className="tour-actions"><button onClick={() => action('Message owner')}>Message owner</button><button className="solid" onClick={() => action('Tour details')}>View details</button></div></article>
        <article className="db-card application-progress"><header><div><h2>Application progress</h2><p>The Monroe · Unit 4A</p></div><Status>In review</Status></header><div className="progress-track"><i style={{width: '80%'}} /></div><p className="progress-caption"><span>4 of 5 steps complete</span><b>80%</b></p><div className="progress-steps"><div className="done"><i><DIcon name="check" size={14}/></i><p><b>Application submitted</b><small>November 30</small></p></div><div className="done"><i><DIcon name="check" size={14}/></i><p><b>Documents received</b><small>December 1</small></p></div><div className="active"><i><DIcon name="clock" size={14}/></i><p><b>Owner review</b><small>Usually 1–3 days</small></p></div><div><i /><p><b>Decision</b><small>Waiting for review</small></p></div></div><button className="application-button" onClick={() => action('Application details')}>View application</button></article>
      </section>
      <section className="db-card saved-homes"><header><div><h2>Saved homes</h2><p>Your latest favorites</p></div><button onClick={() => action('Saved homes')}>View all</button></header><div className="saved-home-grid"><HomeCard color="blue" title="The Monroe" location="River North, Chicago" price="$2,450" meta="2 beds · 2 baths" action={action}/><HomeCard color="peach" title="The Edison" location="Lincoln Park, Chicago" price="$1,925" meta="1 bed · 1 bath" action={action}/><HomeCard color="green" title="Lakeside Commons" location="Evanston, IL" price="$2,150" meta="2 beds · 1 bath" action={action}/></div></section>
    </div>
  )
}

function HomeCard({ color, title, location, price, meta, action }) {
  return <button className="home-card" onClick={() => action(title)}><span className={`home-art ${color}`}><i/><i/><i/></span><span className="home-card-copy"><small>AVAILABLE NOW</small><b>{title}</b><em><DIcon name="pin" size={13}/>{location}</em><span><strong>{price}<small>/mo</small></strong><i>{meta}</i></span></span></button>
}

function OwnerRentView({ action }) {
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">DECEMBER RENT ROLL</span><h1>Rent status</h1><p>See who has paid, what is pending, and what needs attention.</p></div><button className="db-primary" onClick={() => action('Record payment')}>Record payment</button></section>
      <section className="rent-summary-grid"><article><small>Expected</small><strong>$20,020</strong><span>18 occupied units</span></article><article><small>Collected</small><strong>$18,420</strong><span className="positive">92% received</span></article><article><small>Pending</small><strong>$1,800</strong><span>1 payment processing</span></article><article><small>Past due</small><strong>$1,975</strong><span className="negative">1 tenant late</span></article></section>
      <section className="db-card rent-ledger"><header><div><h2>Tenant payment status</h2><p>Current month rent ledger</p></div><button onClick={() => action('Export rent roll')}>Export</button></header><div className="ledger-row ledger-head"><span>Tenant</span><span>Property</span><span>Due</span><span>Amount</span><span>Status</span><span /></div>{rentLedger.map((payment) => <div className="ledger-row" key={payment.tenant}><span><i className="avatar teal">{payment.tenant.split(' ').map((part) => part[0]).join('')}</i><b>{payment.tenant}</b></span><span>{payment.unit}</span><span>{payment.due}</span><strong>{payment.amount}</strong><Status>{payment.status}</Status><button onClick={() => action(payment.status === 'Late' ? `Send reminder to ${payment.tenant}` : `View ${payment.tenant} payment`)}>{payment.status === 'Late' ? 'Remind' : 'View'}</button></div>)}</section>
    </div>
  )
}

function RenterRentView({ paid, onPay, action }) {
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">RENT & PAYMENTS</span><h1>My rent</h1><p>Pay rent and keep a clear record of every payment.</p></div></section>
      <section className={paid ? 'renter-rent-hero paid' : 'renter-rent-hero'}><div><span className="rent-banner-icon"><DIcon name={paid ? 'check' : 'wallet'} size={24}/></span><p><small>DECEMBER 2026</small><strong>{paid ? 'Rent paid' : '$2,100.00'}</strong><span>{paid ? 'Payment received December 1, 2026' : 'Due December 1, 2026 · The Monroe, Unit 3B'}</span></p></div><button className="db-primary" onClick={onPay} disabled={paid}>{paid ? 'Payment complete' : 'Pay rent'}</button></section>
      <section className="rent-page-grid"><article className="db-card payment-method"><header><div><h2>Payment method</h2><p>Used for rent payments</p></div><button onClick={() => action('Edit payment method')}>Edit</button></header><div><span className="bank-icon">B</span><p><b>Checking account</b><small>First National · •••• 4821</small></p><Status>Verified</Status></div></article><article className="db-card autopay-card"><header><div><h2>Autopay</h2><p>Automatically pay on the 1st</p></div></header><div><span><DIcon name="calendar"/></span><p><b>Autopay is off</b><small>Turn it on after Stripe is connected.</small></p><button disabled>Set up</button></div></article></section>
      <section className="db-card rent-history"><header><div><h2>Payment history</h2><p>Your completed rent payments</p></div><button onClick={() => action('Download payment history')}>Download</button></header>{[[paid ? 'Dec 1, 2026' : 'Nov 1, 2026', '$2,100.00', paid ? 'December rent' : 'November rent'], ['Oct 1, 2026', '$2,100.00', 'October rent'], ['Sep 1, 2026', '$2,100.00', 'September rent']].map(([date, amount, label]) => <div key={date}><span className="task-icon green"><DIcon name="check" size={16}/></span><p><b>{label}</b><small>{date} · Checking •••• 4821</small></p><strong>{amount}</strong><Status>Paid</Status></div>)}</section>
    </div>
  )
}

function MaintenanceView({ role, requests, onStatus, onReport }) {
  const openCount = requests.filter((request) => request.status !== 'Done').length
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">MAINTENANCE CENTER</span><h1>{role === 'owner' ? 'Maintenance requests' : 'My maintenance'}</h1><p>{role === 'owner' ? 'Review new issues and update renters as work moves forward.' : 'Report an issue and follow every update through completion.'}</p></div><button className="db-primary" onClick={onReport}>{role === 'owner' ? 'Add request' : 'Report an issue'}</button></section>
      <section className="maintenance-summary"><span><b>{openCount}</b> Open requests</span><span><b>{requests.filter((request) => request.status === 'New').length}</b> Need review</span><span><b>{requests.filter((request) => request.status === 'In progress').length}</b> In progress</span><span><b>{requests.filter((request) => request.status === 'Done').length}</b> Completed</span></section>
      <section className="maintenance-list">{requests.map((request) => <article className="db-card maintenance-ticket" key={request.id}><div className="ticket-main"><span className={`ticket-priority ${request.priority.toLowerCase()}`}><DIcon name="tools" size={20}/></span><div><div className="ticket-title"><h2>{request.title}</h2><Status>{request.status}</Status></div><p><DIcon name="pin" size={14}/>{request.location}</p><small>{request.description}</small><div className="ticket-meta"><span>{request.category}</span><span>{request.priority} priority</span><span>Reported by {request.renter}</span><span>{request.submitted}</span></div></div></div>{role === 'owner' ? <div className="status-actions"><span>Update status</span>{['Seen', 'In progress', 'Done'].map((status) => <button key={status} className={request.status === status ? 'active' : ''} onClick={() => onStatus(request.id, status)}><DIcon name={status === 'Done' ? 'check' : status === 'In progress' ? 'clock' : 'eye'} size={15}/>{status}</button>)}</div> : <div className="renter-status-track"><span className={['Seen','In progress','Done'].includes(request.status) ? 'complete' : 'active'}><i><DIcon name="check" size={12}/></i>Submitted</span><span className={['In progress','Done'].includes(request.status) ? 'complete' : request.status === 'Seen' ? 'active' : ''}><i><DIcon name="check" size={12}/></i>Seen</span><span className={request.status === 'Done' ? 'complete' : request.status === 'In progress' ? 'active' : ''}><i><DIcon name="check" size={12}/></i>In progress</span><span className={request.status === 'Done' ? 'complete' : ''}><i><DIcon name="check" size={12}/></i>Done</span></div>}</article>)}</section>
    </div>
  )
}

function ModalShell({ title, description, onClose, children }) {
  return <div className="db-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="db-modal" role="dialog" aria-modal="true"><header><div><h2>{title}</h2><p>{description}</p></div><button aria-label="Close" onClick={onClose}><DIcon name="close" size={19}/></button></header>{children}</section></div>
}

function RecordModal({ editor, onClose, onSave }) {
  const submit = (event) => { event.preventDefault(); onSave(editor.columns.map((_, index) => String(new FormData(event.currentTarget).get(`field-${index}`) || '').trim())) }
  return <ModalShell title={editor.index === null ? editor.action : `Edit ${editor.values[0]}`} description="Changes are stored in this local demo session." onClose={onClose}><form className="db-modal-form" onSubmit={submit}>{editor.columns.map((column, index) => <label key={column}>{column}<input name={`field-${index}`} defaultValue={editor.values[index]} required placeholder={`Enter ${column.toLowerCase()}`} /></label>)}<div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Save changes</button></div></form></ModalShell>
}

function MaintenanceModal({ role, onClose, onSubmit }) {
  const submit = (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); onSubmit({ title: form.get('title'), location: form.get('location'), category: form.get('category'), priority: form.get('priority'), description: form.get('description') }) }
  return <ModalShell title="Report a maintenance issue" description={role === 'owner' ? 'Add an issue on behalf of a renter.' : 'Give the property owner enough detail to get started.'} onClose={onClose}><form className="db-modal-form" onSubmit={submit}><label>Issue title<input name="title" required placeholder="Example: Bathroom faucet is leaking" /></label><div className="modal-field-row"><label>Property or unit<input name="location" required defaultValue={role === 'renter' ? 'The Monroe · Unit 3B' : ''} /></label><label>Category<select name="category" defaultValue="Plumbing"><option>Plumbing</option><option>Electrical</option><option>Heating</option><option>Appliance</option><option>Other</option></select></label></div><label>Description<textarea name="description" required rows="4" placeholder="Describe what is happening and when it started." /></label><label>Priority<select name="priority" defaultValue="Normal"><option>Normal</option><option>High</option><option>Emergency</option></select></label><div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Submit request</button></div></form></ModalShell>
}

function PaymentModal({ onClose, onPay }) {
  return <ModalShell title="Pay December rent" description="Review the demo payment before submitting." onClose={onClose}><form className="payment-form" onSubmit={(event) => { event.preventDefault(); onPay() }}><div className="payment-total"><span>Payment amount</span><strong>$2,100.00</strong><small>The Monroe · Unit 3B</small></div><label>Pay from<span className="payment-account"><i>B</i><b>Checking account<small>First National · •••• 4821</small></b><DIcon name="check" size={17}/></span></label><div className="payment-breakdown"><p><span>Rent</span><b>$2,100.00</b></p><p><span>Processing fee</span><b>$0.00</b></p><p><strong>Total</strong><strong>$2,100.00</strong></p></div><p className="payment-demo-note">Demo payment only. Stripe will securely process this later.</p><div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button className="db-primary" type="submit">Pay $2,100.00</button></div></form></ModalShell>
}

function SectionView({ data, action, onAdd, onEdit }) {
  return (
    <div className="section-view"><section className="db-welcome compact"><div><span className="db-kicker">SAMPLE WORKSPACE</span><h1>{data.title}</h1><p>{data.description}</p></div><button className="db-primary" onClick={onAdd}>{data.action}</button></section><section className="section-toolbar"><label><DIcon name="search" size={18}/><input placeholder={`Search ${data.title.toLowerCase()}`} /></label><button onClick={() => action('Filter')}>Filter</button></section><section className="db-card full-table"><div className="full-tr head">{data.columns.map((column) => <span key={column}>{column}</span>)}</div>{data.rows.map((row, index) => <button className="full-tr" key={`${row[0]}-${index}`} onClick={() => onEdit(index)}>{row.map((cell, cellIndex) => cellIndex === row.length - 1 && !/[$+−]/.test(cell) ? <Status key={`${cell}-${cellIndex}`}>{cell}</Status> : <span key={`${cell}-${cellIndex}`}>{cell}</span>)}<DIcon name="chevron" size={15}/></button>)}</section></div>
  )
}

export default function Dashboard({ role, onHome, onLogout, onSwitch }) {
  const nav = role === 'owner' ? ownerNav : renterNav
  const [active, setActive] = useState('overview')
  const [sideOpen, setSideOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [records, setRecords] = useState(initialRecords)
  const [maintenance, setMaintenance] = useState(startingMaintenance)
  const [rentPaid, setRentPaid] = useState(false)
  const [editor, setEditor] = useState(null)
  const [maintenanceModal, setMaintenanceModal] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(null), 3200) }
  const openEditor = (section, index = null) => {
    const data = sectionContent[role][section]
    const values = index === null ? data.columns.map(() => '') : [...records[role][section][index]]
    setEditor({ role, section, index, columns: data.columns, values, action: data.action })
  }
  const saveRecord = (values) => {
    setRecords((currentRecords) => {
      const rows = [...currentRecords[editor.role][editor.section]]
      if (editor.index === null) rows.unshift(values)
      else rows[editor.index] = values
      return { ...currentRecords, [editor.role]: { ...currentRecords[editor.role], [editor.section]: rows } }
    })
    notify(editor.index === null ? 'The new record was added.' : 'Your changes were saved.')
    setEditor(null)
  }
  const showAction = (label) => {
    const destinations = { 'View payments': 'finances', 'Rent report': 'finances', 'Maintenance request': 'maintenance', 'Find a rental': 'search', 'Saved homes': 'favorites', 'Application details': 'applications' }
    if (label === 'Add property') return openEditor('properties')
    if (destinations[label]) return setActive(destinations[label])
    notify(`${label} is ready for backend connection.`)
  }
  const updateMaintenance = (id, status) => { setMaintenance((requests) => requests.map((request) => request.id === id ? { ...request, status } : request)); notify(`Maintenance marked ${status.toLowerCase()}.`) }
  const addMaintenance = (issue) => {
    setMaintenance((requests) => [{ ...issue, id: Date.now(), renter: role === 'renter' ? 'Taylor Smith' : 'Added by owner', submitted: 'Just now', status: 'New' }, ...requests])
    setMaintenanceModal(false); notify('Maintenance request submitted. It is now visible to both roles.')
  }
  const completePayment = () => { setRentPaid(true); setPaymentOpen(false); notify('Demo rent payment completed successfully.') }
  const select = (id) => { setActive(id); setSideOpen(false) }
  const switchRole = () => { setActive('overview'); setProfileOpen(false); onSwitch(role === 'owner' ? 'renter' : 'owner') }
  const current = nav.find((item) => item[0] === active) || nav[0]
  let content
  if (active === 'overview') content = role === 'owner' ? <OwnerOverview action={showAction}/> : <RenterOverview action={showAction} onPay={() => setPaymentOpen(true)} rentPaid={rentPaid}/>
  else if (role === 'owner' && active === 'finances') content = <OwnerRentView action={showAction}/>
  else if (role === 'renter' && active === 'rent') content = <RenterRentView paid={rentPaid} onPay={() => setPaymentOpen(true)} action={showAction}/>
  else if (active === 'maintenance') content = <MaintenanceView role={role} requests={maintenance} onStatus={updateMaintenance} onReport={() => setMaintenanceModal(true)}/>
  else {
    const data = { ...sectionContent[role][active], rows: records[role][active] }
    content = <SectionView data={data} action={showAction} onAdd={() => openEditor(active)} onEdit={(index) => openEditor(active, index)}/>
  }
  return (
    <div className={`dashboard-app ${role}-dashboard`}>
      {sideOpen && <button className="db-side-backdrop" aria-label="Close navigation" onClick={() => setSideOpen(false)} />}
      <aside className={sideOpen ? 'db-sidebar open' : 'db-sidebar'}>
        <button className="db-logo-button" onClick={onHome} aria-label="Back to PropertyOS landing page"><DashboardWordmark/></button>
        <div className="workspace-label"><span>{role === 'owner' ? 'AM' : 'TS'}</span><p><b>{role === 'owner' ? 'Alex’s portfolio' : 'Taylor’s search'}</b><small>{role === 'owner' ? 'Owner workspace' : 'Renter workspace'}</small></p></div>
        <nav>{nav.map(([id, icon, label, badge]) => <button key={id} className={active === id ? 'active' : ''} onClick={() => select(id)}><DIcon name={icon} size={19}/><span>{label}</span>{badge && <i>{badge}</i>}</button>)}</nav>
        <div className="sidebar-bottom"><button onClick={switchRole}><DIcon name="switch" size={18}/><span>View {role === 'owner' ? 'renter' : 'owner'} demo</span></button><button onClick={onLogout}><DIcon name="logout" size={18}/><span>Log out</span></button></div>
      </aside>
      <div className="db-main">
        <header className="db-topbar"><div><button className="db-mobile-menu" onClick={() => setSideOpen(true)} aria-label="Open navigation"><DIcon name="menu" size={22}/></button><span className="mobile-db-logo"><DashboardWordmark/></span><div className="db-breadcrumb"><span>{role === 'owner' ? 'Owner portal' : 'Renter portal'}</span><DIcon name="chevron" size={13}/><b>{current[2]}</b></div></div><div className="db-top-actions"><div className="top-pop-wrap"><button className="icon-button" aria-label="Notifications" onClick={() => { setAlertsOpen(!alertsOpen); setProfileOpen(false) }}><DIcon name="bell" size={19}/><i /></button>{alertsOpen && <div className="db-popover notifications"><b>Notifications</b><p><span className="task-icon cyan"><DIcon name="message" size={15}/></span><small><b>New message</b>{role === 'owner' ? 'Maya replied about maintenance.' : 'Alex confirmed your tour.'}</small></p><p><span className="task-icon amber"><DIcon name="calendar" size={15}/></span><small><b>Reminder</b>{role === 'owner' ? 'One lease renews next month.' : 'Tour Saturday at 11:30 AM.'}</small></p></div>}</div><div className="top-pop-wrap"><button className="profile-button" onClick={() => { setProfileOpen(!profileOpen); setAlertsOpen(false) }}><span>{role === 'owner' ? 'AM' : 'TS'}</span><p><b>{role === 'owner' ? 'Alex Morgan' : 'Taylor Smith'}</b><small>{role === 'owner' ? 'Property owner' : 'Renter'}</small></p></button>{profileOpen && <div className="db-popover profile-menu"><button onClick={onHome}>Back to website</button><button onClick={switchRole}>Switch demo role</button><button onClick={onLogout}>Log out</button></div>}</div></div></header>
        <main className="db-content">{content}</main>
      </div>
      {editor && <RecordModal editor={editor} onClose={() => setEditor(null)} onSave={saveRecord}/>} 
      {maintenanceModal && <MaintenanceModal role={role} onClose={() => setMaintenanceModal(false)} onSubmit={addMaintenance}/>} 
      {paymentOpen && <PaymentModal onClose={() => setPaymentOpen(false)} onPay={completePayment}/>} 
      {toast && <div className="db-toast"><span><DIcon name="check" size={16}/></span><p><b>Demo action</b><small>{toast}</small></p><button onClick={() => setToast(null)}><DIcon name="close" size={16}/></button></div>}
    </div>
  )
}
