import { svc } from '@/lib/google'

// The store the signed-in user may act on: the owner gets the whole store, a branch manager only their branch.
export async function storeAccess(supabase, userId) {
  const { data: store } = await supabase.from('stores').select('id, name, status').eq('user_id', userId).maybeSingle()
  if (store) return { storeId: store.id, storeName: store.name, status: store.status, locationId: null }

  const { data: profile } = await supabase.from('profiles').select('role, location_id').eq('id', userId).maybeSingle()
  if (profile?.role !== 'branch_manager' || !profile.location_id) return null

  const { data: loc } = await svc().from('locations').select('store_id, stores(name, status)').eq('id', profile.location_id).maybeSingle()
  return loc ? { storeId: loc.store_id, storeName: loc.stores?.name ?? '', status: loc.stores?.status, locationId: profile.location_id } : null
}

// A review is in reach when it's the user's store and, for a branch manager, their branch.
export function canAct(access, row) {
  return !!row && row.store_id === access.storeId && (!access.locationId || row.location_id === access.locationId)
}

// Paid actions (AI drafts, publishing to Google) only for an active store.
export const isActive = (access) => access?.status === 'approved'
