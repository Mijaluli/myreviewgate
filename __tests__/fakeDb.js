// A tiny in-memory stand-in for the Supabase client: enough of select/insert/upsert/update/delete/eq/range for route tests.
export function fakeDb(tables = {}) {
  const db = { tables, rpcs: [] }
  db.from = name => query(db, name)
  db.rpc = async (fn, args) => { db.rpcs.push([fn, args]); return { error: null } }
  return db
}

function query(db, name) {
  const rows = () => (db.tables[name] ??= [])
  const filters = []
  let op = 'select', payload = null, range = null, onConflict = 'id'
  const match = r => filters.every(f => f(r))
  const run = () => {
    if (op === 'insert') {
      const added = [].concat(payload).map(r => ({ id: r.id ?? `${name}-${rows().length + 1}`, ...r }))
      rows().push(...added)
      return { data: added, error: null }
    }
    if (op === 'upsert') {
      const keys = onConflict.split(',')
      for (const r of [].concat(payload)) {
        const hit = rows().find(x => keys.every(k => x[k] === r[k]))
        hit ? Object.assign(hit, r) : rows().push({ id: r.id ?? `${name}-${rows().length + 1}`, ...r })
      }
      return { data: null, error: null }
    }
    if (op === 'update') { const hit = rows().filter(match); hit.forEach(r => Object.assign(r, payload)); return { data: hit, error: null } }
    if (op === 'delete') { db.tables[name] = rows().filter(r => !match(r)); return { data: null, error: null } }
    let out = rows().filter(match)
    if (range) out = out.slice(range[0], range[1] + 1)
    return { data: out, error: null }
  }
  const q = {
    select: () => { if (op === 'select') op = 'select'; return q },
    insert: p => { op = 'insert'; payload = p; return q },
    upsert: (p, o) => { op = 'upsert'; payload = p; onConflict = o?.onConflict ?? 'id'; return q },
    update: p => { op = 'update'; payload = p; return q },
    delete: () => { op = 'delete'; return q },
    eq: (k, v) => { filters.push(r => r[k] === v); return q },
    is: (k, v) => { filters.push(r => (r[k] ?? null) === v); return q },
    lt: (k, v) => { filters.push(r => r[k] < v); return q },
    in: (k, v) => { filters.push(r => v.includes(r[k])); return q },
    not: (k, op, v) => { filters.push(r => !(op === 'is' ? (r[k] ?? null) === v : r[k] === v)); return q },
    limit: () => q,
    order: () => q,
    range: (a, b) => { range = [a, b]; return q },
    single: async () => { const { data } = run(); return data?.length ? { data: data[0], error: null } : { data: null, error: { message: 'no rows' } } },
    maybeSingle: async () => { const { data } = run(); return { data: data?.[0] ?? null, error: null } },
    then: (res, rej) => Promise.resolve(run()).then(res, rej),
  }
  return q
}
