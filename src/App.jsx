import { useEffect, useState } from 'react'
import logo from './assets/Logo.jpeg'
import Dashboard from './Dashboard.jsx'
import './App.css'

const ownerFeatures = [
  { icon: 'building', title: 'Properties & units', text: 'Keep every door, detail, and document organized in one calm workspace.' },
  { icon: 'wallet', title: 'Rent & expenses', text: 'See what is paid, what is due, and where your property money is going.' },
  { icon: 'people', title: 'Tenants & leases', text: 'Manage renter details, lease dates, and important records without the spreadsheets.' },
  { icon: 'tools', title: 'Maintenance', text: 'Receive requests, assign the work, and keep everyone updated through resolution.' },
  { icon: 'megaphone', title: 'Vacancy marketing', text: 'Publish available rentals and keep listing details consistent from one place.' },
  { icon: 'application', title: 'Applications', text: 'Collect prospective renter information and review every application in a clear queue.' },
]

const renterFeatures = [
  { icon: 'search', title: 'Search your way', text: 'Explore available rentals and narrow the list by location, price, and bedrooms.' },
  { icon: 'photo', title: 'See the whole place', text: 'Browse photos, amenities, costs, and the details that matter before you visit.' },
  { icon: 'calendar', title: 'Request a tour', text: 'Send a tour request to the property owner without chasing down contact details.' },
  { icon: 'message', title: 'Stay connected', text: 'Ask questions and keep conversations with property owners together.' },
  { icon: 'application', title: 'Apply online', text: 'Submit a rental application when you find the right place.' },
  { icon: 'heart', title: 'Save favorites', text: 'Keep a shortlist of the homes you love so it is easy to compare and decide.' },
]

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    building: <><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10M8 7h4M8 11h4M8 15h4M3 21h18"/></>,
    wallet: <><path d="M4 6.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3h12v4"/><path d="M15 12h5"/></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    tools: <><path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 9.6 6 7.3 3.7a4 4 0 0 0 5 5L20.6 17a2 2 0 1 1-2.8 2.8l-8.3-8.3"/><path d="m5.2 13.4-3 3a2 2 0 0 0 2.8 2.8l3-3"/></>,
    megaphone: <><path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.4 13 21H7l-1.5-6"/></>,
    application: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    photo: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 15-4.5-4.5L7 20"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h5"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    close: <><path d="M6 6l12 12M18 6 6 18"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></>,
    bed: <><path d="M3 18v-7M21 18v-5a2 2 0 0 0-2-2H9v7M3 15h18M7 11V8H4a1 1 0 0 0-1 1v2"/></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

function Wordmark() {
  return <a className="wordmark" href="#top" aria-label="PropertyOS home"><span className="brand-crop"><img src={logo} alt="" /></span></a>
}

function Navbar({ onAuth }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Wordmark />
        <button className="mobile-menu" type="button" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} size={24} /></button>
        <nav className={open ? 'nav-links nav-open' : 'nav-links'} aria-label="Main navigation">
          <a href="#owners" onClick={close}>For owners</a><a href="#renters" onClick={close}>For renters</a><a href="#how-it-works" onClick={close}>How it works</a>
          <div className="nav-actions"><button className="button button-ghost-light" type="button" onClick={() => { onAuth('login'); close() }}>Log in</button><button className="button button-primary" type="button" onClick={() => { onAuth('signup'); close() }}>Get started</button></div>
        </nav>
      </div>
    </header>
  )
}

function DashboardPreview({ onAuth }) {
  return (
    <div className="preview-wrap" aria-label="Example PropertyOS owner dashboard">
      <div className="preview-glow" />
      <div className="dashboard-window">
        <div className="window-top"><div className="mini-brand"><span className="mini-home" /> <b>Property<span>OS</span></b></div><div className="window-tools"><span /><span /></div></div>
        <div className="dashboard-body">
          <aside className="dash-sidebar"><span className="side-active"><Icon name="building" size={15} /> Overview</span><span><Icon name="wallet" size={15} /> Finances</span><span><Icon name="people" size={15} /> Tenants</span><span><Icon name="tools" size={15} /> Maintenance</span></aside>
          <div className="dash-content">
            <div className="dash-heading"><div><small>SAMPLE WORKSPACE</small><h3>Good morning, Alex</h3></div><button type="button" onClick={() => onAuth('signup', 'owner')}>+ Add property</button></div>
            <div className="stat-grid"><div className="stat-card"><span>Rent collected</span><strong>$18,420</strong><small><i className="good" /> This month</small></div><div className="stat-card"><span>Occupancy</span><strong>94%</strong><small><i className="good" /> 17 of 18 units</small></div><div className="stat-card"><span>Open requests</span><strong>3</strong><small><i className="warn" /> 1 needs review</small></div></div>
            <div className="dash-lower">
              <div className="rent-chart"><div className="card-title"><span>Rent overview</span><small>Last 6 months</small></div><div className="chart-area"><svg viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70 C35 66, 55 53, 79 58 S125 33, 151 42 S196 22, 222 28 S267 8, 300 13" /></svg></div><div className="chart-labels"><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span></div></div>
              <div className="activity-card"><div className="card-title"><span>Recent activity</span></div><div className="activity"><i className="activity-icon"><Icon name="check" size={13} /></i><p><b>Rent payment received</b><small>Unit 204 · 8 min ago</small></p></div><div className="activity"><i className="activity-icon alt"><Icon name="tools" size={13} /></i><p><b>Maintenance updated</b><small>Unit 106 · 1 hr ago</small></p></div><div className="activity"><i className="activity-icon blue"><Icon name="application" size={13} /></i><p><b>New application</b><small>Park Avenue · 3 hrs ago</small></p></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Hero({ onAuth }) {
  return (
    <section className="hero-section" id="top">
      <Navbar onAuth={onAuth} /><div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
      <div className="hero-shell">
        <div className="hero-copy"><div className="eyebrow"><span /> Property management, reimagined</div><h1>Every property.<br /><em>One clear view.</em></h1><p>PropertyOS brings owners and renters together—from the first search to rent day, maintenance, and everything after.</p><div className="hero-actions"><button className="button button-primary button-large" type="button" onClick={() => onAuth('signup', 'owner')}>Start as an owner</button><a className="button button-outline button-large" href="#renters">I’m looking to rent</a></div><div className="hero-note"><span><Icon name="check" size={14} /> Free to explore</span><span><Icon name="check" size={14} /> Set up in minutes</span></div></div>
        <DashboardPreview onAuth={onAuth} />
      </div>
      <div className="trust-strip"><span>ONE SIMPLE SYSTEM FOR</span><div><b>Independent owners</b><i /><b>Growing portfolios</b><i /><b>People finding home</b></div></div>
    </section>
  )
}

function OwnerSection({ onAuth }) {
  return (
    <section className="owner-section section" id="owners"><div className="section-shell">
      <div className="section-heading split-heading"><div><div className="section-tag">FOR PROPERTY OWNERS</div><h2>Run your rentals.<br /><em>Not more software.</em></h2></div><div><p>Replace disconnected tools with one home for your portfolio, people, and day-to-day work.</p><button className="text-link" type="button" onClick={() => onAuth('signup', 'owner')}>Create an owner account</button></div></div>
      <div className="owner-grid">{ownerFeatures.map((feature) => <article className="feature-card" key={feature.title}><div className="feature-icon"><Icon name={feature.icon} size={22} /></div><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      <div className="workflow-panel" id="how-it-works"><div className="workflow-copy"><div className="section-tag light">YOUR DAY, CONNECTED</div><h2>From vacancy to move-in, nothing gets lost.</h2><p>PropertyOS keeps each step in context, so a listing can become an application, a lease, and a long-term tenant relationship.</p></div><div className="workflow-steps"><div><span><Icon name="megaphone" size={20} /></span><p><b>Publish a vacancy</b><small>Share the property details</small></p></div><div><span><Icon name="message" size={20} /></span><p><b>Connect with renters</b><small>Answer questions and tours</small></p></div><div><span><Icon name="application" size={20} /></span><p><b>Review applications</b><small>Keep every applicant organized</small></p></div><div><span><Icon name="people" size={20} /></span><p><b>Welcome a tenant</b><small>Manage the lease from there</small></p></div></div></div>
    </div></section>
  )
}

function RenterSection({ onAuth }) {
  const [saved, setSaved] = useState(false)
  return (
    <section className="renter-section section" id="renters"><div className="section-shell renter-shell">
      <div className="renter-visual"><div className="listing-card"><div className="listing-photo"><div className="building-art"><span className="sun" /><span className="tower tower-a" /><span className="tower tower-b" /><span className="tree tree-a" /><span className="tree tree-b" /></div><button className={saved ? 'save-button saved' : 'save-button'} type="button" aria-label={saved ? 'Remove from favorites' : 'Save to favorites'} onClick={() => setSaved(!saved)}><Icon name="heart" size={20} /></button><span className="photo-count"><Icon name="photo" size={14} /> 12</span></div><div className="listing-info"><div><span className="available">Available now</span><strong>$2,450 <small>/ month</small></strong></div><h3>The Monroe</h3><p><Icon name="pin" size={15} /> River North · Chicago, IL</p><div className="listing-meta"><span><Icon name="bed" size={17} /> 2 beds</span><span>2 baths</span><span>1,120 sq ft</span></div></div></div><div className="tour-pop"><span><Icon name="calendar" size={18} /></span><p><b>Tour requested</b><small>Saturday at 11:30 AM</small></p><i><Icon name="check" size={14} /></i></div></div>
      <div className="renter-copy"><div className="section-tag">FOR RENTERS</div><h2>Find the right place.<br /><em>Feel at home sooner.</em></h2><p className="lead">Search, compare, tour, and apply—all with less back-and-forth and more clarity.</p><div className="renter-list">{renterFeatures.map((feature) => <div key={feature.title}><span><Icon name={feature.icon} size={19} /></span><p><b>{feature.title}</b><small>{feature.text}</small></p></div>)}</div><button className="button button-dark button-large" type="button" onClick={() => onAuth('signup', 'renter')}>Join as a renter</button></div>
    </div></section>
  )
}

function ClosingCta({ onAuth }) {
  return <section className="closing-section"><div className="closing-card"><div className="closing-mark"><span /><span /><span /></div><div className="section-tag light">WELCOME TO PROPERTYOS</div><h2>One place for the whole rental journey.</h2><p>Whether you manage the property or are searching for home, start with a clearer way forward.</p><div className="closing-actions"><button className="button button-primary button-large" type="button" onClick={() => onAuth('signup')}>Create your account</button><button className="button button-outline button-large" type="button" onClick={() => onAuth('login')}>Log in</button></div></div></section>
}

function Footer({ onAuth }) {
  return <footer className="site-footer"><div className="footer-shell"><div className="footer-brand"><Wordmark /><p>A simpler home for renting and property management.</p></div><div className="footer-links"><div><b>Platform</b><a href="#owners">For owners</a><a href="#renters">For renters</a><a href="#how-it-works">How it works</a></div><div><b>Account</b><button onClick={() => onAuth('login')}>Log in</button><button onClick={() => onAuth('signup')}>Sign up</button></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} PropertyOS</span><span>Built for better rentals.</span></div></footer>
}

function AuthModal({ mode, initialRole, onClose, onModeChange, onComplete }) {
  const [role, setRole] = useState(initialRole || 'owner')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey); document.body.classList.add('modal-open')
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open') }
  }, [onClose])
  const submit = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget); const nextErrors = {}
    const email = String(form.get('email') || '').trim(); const password = String(form.get('password') || ''); const name = String(form.get('name') || '').trim()
    if (mode === 'signup' && !name) nextErrors.name = 'Please enter your name.'
    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = 'Enter a valid email address.'
    if (password.length < 6) nextErrors.password = 'Use at least 6 characters.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) onComplete({ mode, email, name, role })
  }
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="modal-close" type="button" aria-label="Close" onClick={onClose}><Icon name="close" size={22} /></button><div className="modal-brand"><span className="modal-house" /> Property<span>OS</span></div>
      <div className="auth-tabs" role="tablist"><button className={mode === 'login' ? 'active' : ''} type="button" onClick={() => onModeChange('login')}>Log in</button><button className={mode === 'signup' ? 'active' : ''} type="button" onClick={() => onModeChange('signup')}>Sign up</button></div>
      <div className="auth-copy"><h2 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p>{mode === 'login' ? 'Choose a workspace and log in.' : 'Choose how you plan to use PropertyOS.'}</p></div>
      <div className="role-picker"><button className={role === 'owner' ? 'active' : ''} type="button" onClick={() => setRole('owner')}><Icon name="building" size={19} /><span><b>Property owner</b><small>Manage my rentals</small></span></button><button className={role === 'renter' ? 'active' : ''} type="button" onClick={() => setRole('renter')}><Icon name="search" size={19} /><span><b>Renter</b><small>Find a home</small></span></button></div>
      <form className="auth-form" onSubmit={submit} noValidate>{mode === 'signup' && <label>Full name<input name="name" type="text" autoComplete="name" placeholder="Your name" autoFocus />{errors.name && <small className="field-error">{errors.name}</small>}</label>}<label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" autoFocus={mode === 'login'} />{errors.email && <small className="field-error">{errors.email}</small>}</label><label>Password<div className="password-field"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}><Icon name="eye" size={18} /></button></div>{errors.password && <small className="field-error">{errors.password}</small>}</label>{mode === 'login' && <button className="forgot-link" type="button" onClick={() => alert('Password recovery will be connected when Supabase is added.')}>Forgot password?</button>}<button className="button button-primary auth-submit" type="submit">{mode === 'login' ? 'Log in' : 'Create account'}</button></form>
      <p className="demo-note">Demo mode · No information is sent or stored yet.</p>
    </div></div>
  )
}

function Toast({ message, onClose }) {
  useEffect(() => { const timer = setTimeout(onClose, 5000); return () => clearTimeout(timer) }, [onClose])
  return <div className="toast" role="status"><span><Icon name="check" size={17} /></span><p><b>{message.title}</b><small>{message.text}</small></p><button type="button" aria-label="Dismiss" onClick={onClose}><Icon name="close" size={17} /></button></div>
}

function App() {
  const [auth, setAuth] = useState(null); const [toast, setToast] = useState(null); const [dashboard, setDashboard] = useState(null)
  const openAuth = (mode, role = null) => setAuth({ mode, role })
  const completeAuth = ({ name, email, role }) => { setAuth(null); setDashboard({ role, name, email }); window.scrollTo(0, 0) }
  const leaveDashboard = (message = null) => { setDashboard(null); window.scrollTo(0, 0); if (message) setToast(message) }
  if (dashboard) return <Dashboard role={dashboard.role} onHome={() => leaveDashboard()} onLogout={() => leaveDashboard({ title: 'You’re logged out.', text: 'The demo session has ended.' })} onSwitch={(role) => setDashboard((current) => ({ ...current, role }))} />
  return <><Hero onAuth={openAuth} /><main><OwnerSection onAuth={openAuth} /><RenterSection onAuth={openAuth} /><ClosingCta onAuth={openAuth} /></main><Footer onAuth={openAuth} />{auth && <AuthModal mode={auth.mode} initialRole={auth.role} onClose={() => setAuth(null)} onModeChange={(mode) => setAuth((current) => ({ ...current, mode }))} onComplete={completeAuth} />}{toast && <Toast message={toast} onClose={() => setToast(null)} />}</>
}

export default App
