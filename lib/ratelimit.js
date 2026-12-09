// Per-instance memory: each serverless instance counts on its own, which still stops a single client hammering a form.
const hits = new Map()

export function rateLimited(request, key, max, windowMs) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const id = `${key}:${ip}`
  const now = Date.now()
  const recent = (hits.get(id) ?? []).filter(t => now - t < windowMs)
  recent.push(now)
  hits.set(id, recent)
  if (hits.size > 10_000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k)
  return recent.length > max
}
