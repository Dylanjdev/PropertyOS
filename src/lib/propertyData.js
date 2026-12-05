import { requireSupabase } from './supabase.js'

const propertyImagesBucket = 'property-images'
const imageExtensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

function databaseMessage(error) {
  if (error?.code === 'PGRST205' || /propertyos_state/i.test(error?.message || '')) {
    return 'The PropertyOS database tables are not ready. Apply the included Supabase migration, then refresh.'
  }

  return error?.message || 'PropertyOS could not reach Supabase.'
}

export async function loadOrCreateWorkspace(userId, initialState) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('propertyos_state')
    .select('records, maintenance, rent_state')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw new Error(databaseMessage(error))
  if (data) return data

  const { data: created, error: createError } = await client
    .from('propertyos_state')
    .upsert({
      user_id: userId,
      records: initialState.records,
      maintenance: initialState.maintenance,
      rent_state: initialState.rentState,
    }, { onConflict: 'user_id' })
    .select('records, maintenance, rent_state')
    .single()

  if (createError) throw new Error(databaseMessage(createError))
  return created
}

export async function saveWorkspace(userId, patch) {
  const client = requireSupabase()
  const { error } = await client
    .from('propertyos_state')
    .update(patch)
    .eq('user_id', userId)

  if (error) throw new Error(databaseMessage(error))
}

export function getPropertyImageUrl(path) {
  if (!path) return ''
  const client = requireSupabase()
  return client.storage.from(propertyImagesBucket).getPublicUrl(path).data.publicUrl
}

export async function uploadPropertyImage(userId, propertyId, file) {
  const extension = imageExtensions[file.type]
  if (!extension) throw new Error('Choose a JPG, PNG, WebP, or GIF image.')
  if (file.size > 6 * 1024 * 1024) throw new Error('Property photos must be 6 MB or smaller.')

  const client = requireSupabase()
  const path = `${userId}/${propertyId}/${crypto.randomUUID()}.${extension}`
  const { error } = await client.storage
    .from(propertyImagesBucket)
    .upload(path, file, { cacheControl: '3600', contentType: file.type, upsert: false })

  if (error) throw new Error(error.message)
  return path
}

export async function removePropertyImage(path) {
  if (!path) return
  const client = requireSupabase()
  const { error } = await client.storage.from(propertyImagesBucket).remove([path])
  if (error) throw new Error(error.message)
}

