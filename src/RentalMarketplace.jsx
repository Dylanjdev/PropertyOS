import { useMemo, useState } from 'react'
import { getPropertyImageUrl } from './lib/propertyData.js'
import './RentalMarketplace.css'

const rentalMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function MarketplaceIcon({ name, size = 20 }) {
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>,
    building: <><path d="M4 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M8 8h6M8 12h6M8 16h6M2 21h20"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
  }
  return <svg {...props}>{paths[name]}</svg>
}

function ListingPhoto({ listing, large = false }) {
  const url = listing.image_path ? getPropertyImageUrl(listing.image_path) : ''
  return <div className={large ? 'market-photo large' : 'market-photo'}>{url ? <img src={url} alt={listing.title} /> : <span><MarketplaceIcon name="building" size={large ? 42 : 32}/><small>Property photo coming soon</small></span>}</div>
}

export default function RentalMarketplace({ listings = [], loading = false, error = '', onAction }) {
  const [query, setQuery] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [selected, setSelected] = useState(null)

  const visibleListings = useMemo(() => listings.filter((listing) => {
    const text = `${listing.title} ${listing.location}`.toLowerCase()
    const matchesQuery = text.includes(query.trim().toLowerCase())
    const matchesPrice = !maxPrice || Number(listing.price) <= Number(maxPrice)
    const matchesBedrooms = !bedrooms || Number(listing.bedrooms) >= Number(bedrooms)
    return matchesQuery && matchesPrice && matchesBedrooms
  }), [bedrooms, listings, maxPrice, query])

  const runAction = (action, listing) => onAction?.(action, listing)

  return <div className="rental-marketplace">
    <section className="market-filter-bar" aria-label="Rental filters">
      <label className="market-search"><MarketplaceIcon name="search" size={19}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="City, neighborhood, or address" aria-label="Search rental listings" /></label>
      <label><span>Price</span><select value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)}><option value="">Any price</option><option value="1500">Up to $1,500</option><option value="2000">Up to $2,000</option><option value="2500">Up to $2,500</option><option value="3000">Up to $3,000</option><option value="4000">Up to $4,000</option></select></label>
      <label><span>Beds</span><select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)}><option value="">Any beds</option><option value="1">1+ beds</option><option value="2">2+ beds</option><option value="3">3+ beds</option><option value="4">4+ beds</option></select></label>
      <button type="button" onClick={() => { setQuery(''); setMaxPrice(''); setBedrooms('') }}>Clear</button>
    </section>

    <div className="market-results-heading"><div><h2>Homes for rent</h2><p>{loading ? 'Loading available rentals…' : `${visibleListings.length} ${visibleListings.length === 1 ? 'home' : 'homes'} available`}</p></div></div>

    {error && <div className="market-state error"><h3>Listings could not load</h3><p>{error}</p></div>}
    {!error && loading && <div className="market-skeleton-grid">{[0, 1, 2].map((item) => <i key={item}/>)}</div>}
    {!error && !loading && visibleListings.length === 0 && <div className="market-state"><span><MarketplaceIcon name="building" size={32}/></span><h3>No published rentals yet</h3><p>{listings.length ? 'Try clearing or widening your filters.' : 'Published properties will appear here automatically.'}</p></div>}

    {!error && !loading && visibleListings.length > 0 && <section className="market-grid">{visibleListings.map((listing) => <article className="market-card" key={listing.id}>
      <button className="market-card-main" type="button" onClick={() => setSelected(listing)} aria-label={`View ${listing.title}`}><ListingPhoto listing={listing}/><span className="market-card-copy"><strong>{rentalMoney.format(listing.price)}<small>/month</small></strong><b>{listing.title}</b><span><MarketplaceIcon name="pin" size={14}/>{listing.location}</span><em><i>{listing.bedrooms} bd</i><i>{Number(listing.bathrooms)} ba</i>{listing.square_feet && <i>{Number(listing.square_feet).toLocaleString()} sq ft</i>}</em></span></button>
      <button className="market-save" type="button" onClick={() => runAction('favorite', listing)} aria-label={`Save ${listing.title}`}><MarketplaceIcon name="heart" size={20}/></button>
    </article>)}</section>}

    {selected && <div className="market-detail-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><article className="market-detail" role="dialog" aria-modal="true" aria-labelledby="market-detail-title"><button className="market-detail-close" type="button" onClick={() => setSelected(null)} aria-label="Close listing"><MarketplaceIcon name="close" size={20}/></button><ListingPhoto listing={selected} large/><div className="market-detail-copy"><span className="market-detail-price">{rentalMoney.format(selected.price)} <small>/ month</small></span><h2 id="market-detail-title">{selected.title}</h2><p className="market-detail-location"><MarketplaceIcon name="pin" size={16}/>{selected.location}</p><div className="market-detail-facts"><span><b>{selected.bedrooms}</b> bedrooms</span><span><b>{Number(selected.bathrooms)}</b> bathrooms</span>{selected.square_feet && <span><b>{Number(selected.square_feet).toLocaleString()}</b> sq ft</span>}</div><div className="market-description"><h3>About this home</h3><p>{selected.description || 'Contact the property owner for more details about this rental.'}</p></div><p className="market-listed-by">Listed by {selected.owner_name || 'Property owner'}</p><div className="market-detail-actions"><button type="button" onClick={() => runAction('contact', selected)}>Contact owner</button><button type="button" onClick={() => runAction('tour', selected)}>Request a tour</button><button className="primary" type="button" onClick={() => runAction('application', selected)}>Apply now</button></div></div></article></div>}
  </div>
}
