import { createClient } from '@supabase/supabase-js'
import { sendBadGoogleReviewEmail } from '@/lib/email'
import { draftPendingReviews } from '@/lib/draft'
import { whatsappReady, alertPeople, sendReviewAlert } from '@/lib/whatsapp'

export const svc = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  // Next caches fetch() on the server even under force-dynamic; database reads must always be live.
  { global: { fetch: (url, opts = {}) => fetch(url, { ...opts, cache: 'no-store' }) } }
)

const STAR = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 }

// Google sends some texts as "(Translated by Google) <translation> (Original) <text>"; keep only what the person wrote.
export function originalText(text) {
  if (!text) return text ?? null
  const orig = text.split('(Original)')
  if (orig.length > 1) return orig[1].split('(Translated by Google)')[0].trim()
  return text.split('(Translated by Google)')[0].trim()
}
// Google's API policy allows keeping its content for at most 30 days.
const RETENTION_MS = 30 * 86_400_000
// Alert only on reviews written in the last 3 days, never on a location's first sync.
const ALERT_WINDOW_MS = 3 * 86_400_000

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

// Every location in every account the user manages, as { path: 'accounts/a/locations/l', title, street, city, phone, website }.
export async function listAllLocations(token) {
  const out = []
  let accPage = null
  do {
    const acc = await gget(`https://mybusinessaccountmanagement.googleapis.com/v1/accounts${accPage ? `?pageToken=${accPage}` : ''}`, token)
    for (const account of acc.accounts ?? []) {
      let locPage = null
      do {
        const loc = await gget(
          `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,storefrontAddress,phoneNumbers,websiteUri,metadata&pageSize=100${locPage ? `&pageToken=${locPage}` : ''}`,
          token)
        for (const l of loc.locations ?? []) {
          // Business Information API v1 returns l.name as the full resource path
          // "accounts/{a}/locations/{l}" — use it directly; do NOT prefix with account.name.
          const path = l.name.startsWith('accounts/') ? l.name : `${account.name}/${l.name}`
          out.push({
            path, title: l.title,
            street: l.storefrontAddress?.addressLines?.[0] ?? null, city: l.storefrontAddress?.locality ?? null,
            phone: l.phoneNumbers?.primaryPhone ?? null, website: l.websiteUri ?? null,
            newReviewUri: l.metadata?.newReviewUri ?? null,
          })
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
  const { data: store } = await db.from('stores').select('type, name, owner_email, status, user_id').eq('id', storeId).single()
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
  const whatsappDue = [] // { branchId, title, reviews }: sent after drafting, so each message carries its draft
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
          // Google's phone fills an empty one; a phone the owner typed stays.
          if (loc.phone) await db.from('locations').update({ phone: loc.phone }).eq('id', branchByPath[loc.path]).is('phone', null)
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
          comment: originalText(r.comment),
          published_at: r.createTime ?? null,
          owner_reply: originalText(r.reviewReply?.comment),
          owner_reply_at: r.reviewReply?.updateTime ?? null,
          synced_at: now,
        }))
        const alerts = await newBadReviews(db, storeId, loc.path, rows)
        if (rows.length) {
          const { error } = await db.from('google_reviews').upsert(rows, { onConflict: 'store_id,google_review_id' })
          if (error) throw error
        }
        synced += rows.length
        // Google returned this location's full list, so anything it didn't return was deleted there.
        const { error: delErr } = await db.from('google_reviews').delete()
          .eq('store_id', storeId).eq('google_location_name', loc.path).lt('synced_at', now)
        if (delErr) throw delErr
        if (alerts.length) {
          await alertBadReviews(db, store, branchByPath[loc.path], loc.title, alerts)
          whatsappDue.push({ branchId: branchByPath[loc.path], title: loc.title, reviews: alerts })
        }
      } catch (e) {
        failed.push({ location: loc.title ?? loc.path, error: e.message })
      }
    }
  }))

  // Rows from before the store connected Google Business (no location) come back above under Google Business ids;
  // once every location synced, the old copies would only show each review twice.
  if (locations.length && !failed.length) {
    const { error } = await db.from('google_reviews').delete().eq('store_id', storeId).is('google_location_name', null)
    if (error) console.error('old review rows not removed', storeId, error)
  }

  // Always purge: a location that keeps failing must not keep its reviews past 30 days.
  await db.from('google_reviews').delete().eq('store_id', storeId)
    .lt('synced_at', new Date(Date.now() - RETENTION_MS).toISOString())

  // Google's own figures; we don't compute or combine ratings ourselves.
  if (single) {
    await db.from('stores').update({ google_rating: single.average, google_review_count: single.total }).eq('id', storeId)
  }

  // AI replies wait ready for new reviews; a failed draft never fails the sync.
  // Only approved stores: a signup waiting for approval must not run up the AI bill.
  const drafts = store?.status === 'approved' ? await draftPendingReviews(storeId, store.name) : { skipped: 'store not approved' }
  const whatsapp = await whatsappBadReviews(db, storeId, store, whatsappDue)
  return { synced, locations: locations.length, failed, drafts, whatsapp }
}

// Reviews of 1-3 stars, written lately, that we have not stored before.
async function newBadReviews(db, storeId, locationPath, rows) {
  const cutoff = Date.now() - ALERT_WINDOW_MS
  const bad = rows.filter(r => r.rating && r.rating <= 3 && !r.owner_reply && new Date(r.published_at) >= cutoff)
  if (!bad.length) return []
  // First sync of this location: everything looks new, so alerting would flood the owner.
  const { count: stored } = await db.from('google_reviews').select('*', { count: 'exact', head: true })
    .eq('store_id', storeId).eq('google_location_name', locationPath)
  if (!stored) return []
  const { data: known } = await db.from('google_reviews').select('google_review_id')
    .eq('store_id', storeId).in('google_review_id', bad.map(r => r.google_review_id))
  const seen = new Set((known ?? []).map(k => k.google_review_id))
  return bad.filter(r => !seen.has(r.google_review_id))
}

// Emails the owner and the branch's managers; a failed email never fails the sync.
async function alertBadReviews(db, store, branchId, locationTitle, reviews) {
  const to = [store?.owner_email]
  if (branchId) {
    const { data: managers } = await db.from('profiles').select('email').eq('role', 'branch_manager').eq('location_id', branchId)
    to.push(...(managers ?? []).map(m => m.email))
  }
  const recipients = [...new Set(to.filter(Boolean))]
  if (!recipients.length) return
  for (const r of reviews) {
    await sendBadGoogleReviewEmail({ to: recipients, storeName: store.name, branchName: locationTitle, rating: r.rating, comment: r.comment, author: r.author_name })
  }
}

// WhatsApps each new bad review, with its AI draft, to the owner and the branch's managers who turned alerts on.
export async function whatsappBadReviews(db, storeId, store, due) {
  if (!due.length) return { sent: 0, failed: 0 }
  if (!whatsappReady()) return { skipped: 'WhatsApp not configured', due: due.reduce((n, d) => n + d.reviews.length, 0) }
  let sent = 0, failed = 0
  for (const { branchId, title, reviews } of due) {
    const numbers = [...new Set((await alertPeople(db, store.user_id, branchId)).map(p => p.number))]
    if (!numbers.length) continue
    const { data: rows } = await db.from('google_reviews').select('id, google_review_id, ai_draft')
      .eq('store_id', storeId).in('google_review_id', reviews.map(r => r.google_review_id))
    const byGoogleId = Object.fromEntries((rows ?? []).map(r => [r.google_review_id, r]))
    for (const r of reviews) {
      const row = byGoogleId[r.google_review_id]
      if (!row) { failed += numbers.length; console.error('whatsapp alert: review row missing', storeId, r.google_review_id); continue }
      for (const to of numbers) {
        try {
          await sendReviewAlert(to, { branch: title, rating: r.rating, author: r.author_name, comment: r.comment, draft: row.ai_draft, reviewId: row.id })
          sent++
        } catch (e) {
          failed++
          console.error('whatsapp alert failed', storeId, row.id, e.message)
        }
      }
    }
  }
  return { sent, failed }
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

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
const time = s => {
  const m = /^([01]\d|2[0-4]):([0-5]\d)$/.exec(s ?? '')
  if (!m || (m[1] === '24' && m[2] !== '00')) throw new Error(`שעה לא תקינה: ${s}`)
  return { hours: Number(m[1]), minutes: Number(m[2]) }
}
const date = s => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '')
  if (!m) throw new Error(`תאריך לא תקין: ${s}`)
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
}

// The Business Profile fields to change and their update mask, from the bulk form; throws on bad input.
// hours: [{ day, open, close }] replaces the whole week (a day not listed is closed); close <= open runs past midnight.
// specialHours: [{ date, closed } | { date, open, close }] replaces all special hours.
export function googleLocationPatch({ hours, specialHours, phone, website }) {
  const body = {}, mask = []
  if (hours) {
    // An empty list would wipe the branch's hours on Google.
    if (!hours.length) throw new Error('סמנו לפחות יום פתוח אחד')
    body.regularHours = { periods: hours.map(h => {
      const i = DAYS.indexOf(h.day)
      if (i < 0) throw new Error(`יום לא תקין: ${h.day}`)
      const open = time(h.open), close = time(h.close)
      const overnight = close.hours * 60 + close.minutes <= open.hours * 60 + open.minutes
      return { openDay: h.day, openTime: open, closeDay: overnight ? DAYS[(i + 1) % 7] : h.day, closeTime: close }
    }) }
    mask.push('regularHours')
  }
  if (specialHours) {
    if (!specialHours.length) throw new Error('חסר תאריך בשעות המיוחדות')
    body.specialHours = { specialHourPeriods: specialHours.map(s => s.closed
      ? { startDate: date(s.date), closed: true }
      : { startDate: date(s.date), openTime: time(s.open), closeTime: time(s.close) }) }
    mask.push('specialHours')
  }
  if (phone !== undefined) {
    if (!/^\+?[\d\s()-]{6,20}$/.test(phone)) throw new Error('מספר טלפון לא תקין')
    body.phoneNumbers = { primaryPhone: phone }
    mask.push('phoneNumbers')
  }
  if (website !== undefined) {
    if (!/^https?:\/\/\S+$/.test(website)) throw new Error('כתובת אתר לא תקינה')
    body.websiteUri = website
    mask.push('websiteUri')
  }
  if (!mask.length) throw new Error('לא נבחר שום שינוי')
  return { body, mask: mask.join(',') }
}

// Changes a location's details on Google Business Profile; validateOnly asks Google to check the change without saving it.
export async function patchLocation(tokenRow, locationPath, { body, mask }, validateOnly = false) {
  const token = await getValidToken(tokenRow)
  const name = locationPath.slice(locationPath.indexOf('locations/'))
  // Google takes the phone numbers only as a whole; keep the branch's other numbers as they are.
  if (body.phoneNumbers) {
    const current = await gget(`https://mybusinessbusinessinformation.googleapis.com/v1/${name}?readMask=phoneNumbers`, token)
    body = { ...body, phoneNumbers: { ...body.phoneNumbers, additionalPhones: current.phoneNumbers?.additionalPhones ?? [] } }
  }
  const res = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${name}?updateMask=${encodeURIComponent(mask)}${validateOnly ? '&validateOnly=true' : ''}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (data.error?.code === 401) throw reconnectError(`Google: ${data.error.message}`)
  if (data.error) throw new Error(`Google: ${data.error.message}`)
  return data
}
