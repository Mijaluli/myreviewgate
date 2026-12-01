import { createClient } from '@supabase/supabase-js'

export const svc = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const STAR = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 }
// Google's API policy allows keeping its content for at most 30 days.
const RETENTION_MS = 30 * 86_400_000

export async function getValidToken(tokenRow) {
  const isExpired = new Date(tokenRow.expires_at) <= new Date(Date.now() + 60_000)
  if (!isExpired) return tokenRow.access_token

  if (!tokenRow.refresh_token) throw reconnectError('No refresh token')

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: tokenRow.refresh_token,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  })
  const data = await res.json()
  if (!data.access_token) throw reconnectError(`Token refresh failed: ${data.error ?? res.status}`)

  const expiresAt = new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString()
  await svc().from('google_oauth_tokens').update({
    access_token: data.access_token,
    expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  }).eq('store_id', tokenRow.store_id)

  return data.access_token
}

async function gget(url, token) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  const data = await res.json()
  if (data.error?.code === 401) throw reconnectError(`Google: ${data.error.message}`)
  if (data.error) throw new Error(`Google: ${data.error.message}`)
  return data
}

// The owner revoked access or the refresh token expired: only connecting Google again fixes it.
function reconnectError(message) {
  return Object.assign(new Error(message), { reconnect: true })
}

// Every location in every account the user manages, as { path: 'accounts/a/locations/l', title, street, city }.
export async function listAllLocations(token) {
  const out = []
  let accPage = null
  do {
    const acc = await gget(`https://mybusinessaccountmanagement.googleapis.com/v1/accounts${accPage ? `?pageToken=${accPage}` : ''}`, token)
    for (const account of acc.accounts ?? []) {
      let locPage = null
      do {
        const loc = await gget(
          `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,storefrontAddress&pageSize=100${locPage ? `&pageToken=${locPage}` : ''}`,
          token)
        for (const l of loc.locations ?? []) {
          // Business Information API v1 returns l.name as the full resource path
          // "accounts/{a}/locations/{l}" — use it directly; do NOT prefix with account.name.
          const path = l.name.startsWith('accounts/') ? l.name : `${account.name}/${l.name}`
          out.push({ path, title: l.title, street: l.storefrontAddress?.addressLines?.[0] ?? null, city: l.storefrontAddress?.locality ?? null })
        }
        locPage = loc.nextPageToken ?? null
      } while (locPage)
    }
    accPage = acc.nextPageToken ?? null
  } while (accPage)
  return out
}

const words = s => ` ${(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `

// The one Google location whose street (and city, to break a tie) appears in the branch address; null when unsure.
export function matchByAddress(address, googleLocations) {
  const a = words(address)
  if (!a.trim()) return null
  let hits = googleLocations.filter(l => l.street && words(l.street).trim() && a.includes(words(l.street)))
  if (hits.length > 1) hits = hits.filter(l => l.city && a.includes(words(l.city)))
  return hits.length === 1 ? hits[0] : null
}

async function reviewsOf(location, token) {
  const reviews = []
  let page = null, average = null, total = null
  do {
    const d = await gget(`https://mybusiness.googleapis.com/v4/${location.path}/reviews?pageSize=50${page ? `&pageToken=${page}` : ''}`, token)
    reviews.push(...(d.reviews ?? []))
    average = d.averageRating ?? average
    total = d.totalReviewCount ?? total
    page = d.nextPageToken ?? null
  } while (page)
  return { reviews, average, total }
}

// Pulls reviews for every location of the store's Google account, then drops anything older than the retention window.
// shortcut: runs inside one request; a chain with many hundreds of locations needs a queued background job instead.
export async function syncStoreReviews(storeId, tokenRow) {
  const token = await getValidToken(tokenRow)
  const db = svc()
  const { data: store } = await db.from('stores').select('type').eq('id', storeId).single()
  let locations = await listAllLocations(token)
  // A single business syncs only the location picked after connecting; a chain syncs its whole account.
  if (store?.type !== 'chain' && tokenRow.google_location_name) {
    locations = locations.filter(l => l.path === tokenRow.google_location_name)
  }

  const { data: branches } = await db.from('locations').select('id, address, google_location_name').eq('store_id', storeId)
  const linked = new Set((branches ?? []).map(b => b.google_location_name).filter(Boolean))
  for (const b of branches ?? []) {
    if (b.google_location_name) continue
    const match = matchByAddress(b.address, locations.filter(l => !linked.has(l.path)))
    if (!match) continue
    await db.from('locations').update({ google_location_name: match.path }).eq('id', b.id)
    b.google_location_name = match.path
    linked.add(match.path)
  }
  const branchByPath = Object.fromEntries((branches ?? []).filter(b => b.google_location_name).map(b => [b.google_location_name, b.id]))

  const now = new Date().toISOString()
  const failed = []
  let synced = 0
  let single = null

  // 4 locations at a time keeps us well under Google's default 300 requests/minute.
  const queue = [...locations]
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length) {
      const loc = queue.shift()
      try {
        const { reviews, average, total } = await reviewsOf(loc, token)
        if (locations.length === 1) single = { average, total }
        // Google's own per-branch figures; a chain gets no combined number.
        if (branchByPath[loc.path]) {
          await db.from('locations').update({ google_rating: average, google_review_count: total }).eq('id', branchByPath[loc.path])
        }
        const rows = reviews.map(r => ({
          store_id: storeId,
          location_id: branchByPath[loc.path] ?? null,
          google_review_id: r.reviewId,
          google_location_name: loc.path,
          location_title: loc.title ?? null,
          author_name: r.reviewer?.displayName ?? 'אנונימי',
          author_photo: r.reviewer?.profilePhotoUrl ?? null,
          rating: STAR[r.starRating] ?? null,
          comment: r.comment ?? null,
          published_at: r.createTime ?? null,
          owner_reply: r.reviewReply?.comment ?? null,
          owner_reply_at: r.reviewReply?.updateTime ?? null,
          synced_at: now,
        }))
        if (rows.length) {
          const { error } = await db.from('google_reviews').upsert(rows, { onConflict: 'store_id,google_review_id' })
          if (error) throw error
        }
        synced += rows.length
        // Google returned this location's full list, so anything it didn't return was deleted there.
        const { error: delErr } = await db.from('google_reviews').delete()
          .eq('store_id', storeId).eq('google_location_name', loc.path).lt('synced_at', now)
        if (delErr) throw delErr
      } catch (e) {
        failed.push({ location: loc.title ?? loc.path, error: e.message })
      }
    }
  }))

  // Always purge: a location that keeps failing must not keep its reviews past 30 days.
  await db.from('google_reviews').delete().eq('store_id', storeId)
    .lt('synced_at', new Date(Date.now() - RETENTION_MS).toISOString())

  // Google's own figures; we don't compute or combine ratings ourselves.
  if (single) {
    await db.from('stores').update({ google_rating: single.average, google_review_count: single.total }).eq('id', storeId)
  }

  return { synced, locations: locations.length, failed }
}

// Posts (or replaces) the owner's reply on Google.
export async function putReply(tokenRow, locationPath, reviewId, comment) {
  const token = await getValidToken(tokenRow)
  const res = await fetch(`https://mybusiness.googleapis.com/v4/${locationPath}/reviews/${reviewId}/reply`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ comment }),
  })
  const data = await res.json()
  if (data.error) throw new Error(`Google: ${data.error.message}`)
  return data
}
