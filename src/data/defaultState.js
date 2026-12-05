export const sectionContent = {
  owner: {
    properties: { title: 'Properties', description: 'Manage every property and unit in your portfolio.', action: 'Add property', columns: ['Property', 'Units', 'Occupancy', 'Monthly rent'] },
    tenants: { title: 'Tenants & leases', description: 'Keep renter information and lease dates in one place.', action: 'Add tenant', columns: ['Tenant', 'Property', 'Lease ends', 'Status'] },
    finances: { title: 'Rent & expenses', description: 'Track payments, balances, and property expenses.', action: 'Add expense', columns: ['Transaction', 'Property', 'Date', 'Amount'] },
    listings: { title: 'Listings', description: 'Publish and manage your available rentals.', action: 'Create listing', columns: ['Listing', 'Price', 'Activity', 'Status'] },
    applications: { title: 'Applications', description: 'Review prospective renters in a clear queue.', action: 'Invite applicant', columns: ['Applicant', 'Property', 'Received', 'Status'] },
    messages: { title: 'Messages', description: 'Keep renter and applicant conversations together.', action: 'New message', columns: ['Conversation', 'Regarding', 'Last message', 'Status'] },
  },
  renter: {
    search: { title: 'Find a rental', description: 'Search available homes by location, price, and bedrooms.', action: 'Add rental', columns: ['Rental', 'Location', 'Details', 'Price'] },
    favorites: { title: 'Saved homes', description: 'Compare the rentals you want to remember.', action: 'Add favorite', columns: ['Rental', 'Location', 'Availability', 'Price'] },
    tours: { title: 'Tour requests', description: 'Manage upcoming and requested property tours.', action: 'Request a tour', columns: ['Rental', 'Date', 'Owner', 'Status'] },
    applications: { title: 'Applications', description: 'Follow your rental application progress.', action: 'Start application', columns: ['Rental', 'Submitted', 'Progress', 'Status'] },
    messages: { title: 'Messages', description: 'Keep conversations with property owners organized.', action: 'New message', columns: ['Property owner', 'Regarding', 'Last message', 'Status'] },
    profile: { title: 'Renter profile', description: 'Keep the information you use for rental applications ready.', action: 'Add profile section', columns: ['Profile section', 'Details', 'Updated', 'Status'] },
  },
}

export function createInitialWorkspace() {
  return {
    records: {
      owner: Object.fromEntries(Object.keys(sectionContent.owner).map((key) => [key, []])),
      renter: Object.fromEntries(Object.keys(sectionContent.renter).map((key) => [key, []])),
    },
    maintenance: [],
    rentState: { current: null, ledger: [], history: [] },
  }
}
