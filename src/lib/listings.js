import { requireSupabase } from './supabase.js'

const listingColumns = 'id, owner_id, property_id, owner_name, title, location, price, bedrooms, bathrooms, square_feet, description, image_path, status, published_at, created_at, updated_at'

function listingError(error) {
  if (error?.code === 'PGRST205' || /rental_listings/i.test(error?.message || '')) {
    return new Error('The public rental listings table is not ready. Apply the included Supabase migration, then refresh.')
  }

  return new Error(error?.message || 'PropertyOS could not load rental listings.')
}

export async function loadPublicListings() {
  const client = requireSupabase()
  const { data, error } = await client
    .from('rental_listings')
    .select(listingColumns)
    .eq('status', 'Published')
    .order('published_at', { ascending: false, nullsFirst: false })

  if (error) throw listingError(error)
  return data || []
}

export async function loadOwnerListings(userId) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('rental_listings')
    .select(listingColumns)
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false })

  if (error) throw listingError(error)
  return data || []
}

export async function saveRentalListing(userId, ownerName, listing) {
  const client = requireSupabase()
  const payload = {
    id: listing.id,
    owner_id: userId,
    property_id: listing.property_id,
    owner_name: ownerName,
    title: listing.title,
    location: listing.location,
    price: Number(listing.price),
    bedrooms: Number(listing.bedrooms),
    bathrooms: Number(listing.bathrooms),
    square_feet: listing.square_feet ? Number(listing.square_feet) : null,
    description: listing.description,
    image_path: listing.image_path || null,
    status: listing.status,
    published_at: listing.status === 'Published' ? listing.published_at || new Date().toISOString() : null,
  }
  const { data, error } = await client
    .from('rental_listings')
    .upsert(payload, { onConflict: 'id' })
    .select(listingColumns)
    .single()

  if (error) throw listingError(error)
  return data
}

export async function deleteRentalListing(id) {
  const client = requireSupabase()
  const { error } = await client.from('rental_listings').delete().eq('id', id)
  if (error) throw listingError(error)
}

export async function updatePropertyListingImage(propertyId, imagePath) {
  const client = requireSupabase()
  const { error } = await client
    .from('rental_listings')
    .update({ image_path: imagePath || null })
    .eq('property_id', propertyId)

  if (error) throw listingError(error)
}

export async function deletePropertyListings(propertyId) {
  const client = requireSupabase()
  const { error } = await client.from('rental_listings').delete().eq('property_id', propertyId)
  if (error) throw listingError(error)
}
