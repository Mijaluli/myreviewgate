// Supabase returns at most 1000 rows per request; pages through a query built fresh by makeQuery() until it's done.
export async function allRows(makeQuery, pageSize = 1000) {
  const out = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await makeQuery().range(from, from + pageSize - 1)
    if (error) throw error
    out.push(...(data ?? []))
    if (!data || data.length < pageSize) return out
  }
}
