import { svc } from '@/lib/google'

// The store the signed-in user may act on: the owner gets the whole store, a branch manager only their branch.
export async function storeAccess(supabase, userId) {
  const { data: store } = await supabase.from('stores').select('id, name').eq('user_id', userId).maybeSingle()
  if (store) return { storeId: store.id, storeName: store.name, locationId: null }

  const { data: profile } = await supabase.from('profiles').select('role, location_id').eq('id', userId).maybeSingle()
  if (profile?.role !== 'branch_manager' || !profile.location_id) return null

  const { data: loc } = await svc().from('locations').select('store_id, stores(name)').eq('id', profile.location_id).maybeSingle()
  return loc ? { storeId: loc.store_id, storeName: loc.stores?.name ?? '', locationId: profile.location_id } : null
}

// A review or feedback row is in reach when it's the user's store and, for a branch manager, their branch.
export function canAct(access, row) {
  return !!row && row.store_id === access.storeId && (!access.locationId || row.location_id === access.locationId)
}
