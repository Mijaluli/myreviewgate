import { describe, it, expect } from 'vitest'
import { matchByAddress } from '@/lib/google'

const g = [
  { path: 'accounts/1/locations/a', street: 'החרושת 12', city: 'רעננה' },
  { path: 'accounts/1/locations/b', street: 'החרושת 120', city: 'רעננה' },
  { path: 'accounts/1/locations/c', street: 'דיזנגוף 193', city: 'תל אביב-יפו' },
  { path: 'accounts/1/locations/d', street: 'דיזנגוף 193', city: 'חולון' },
]

describe('matchByAddress', () => {
  it('matches the street as whole words, so 12 is not 120', () => {
    expect(matchByAddress('החרושת 120, רעננה', g)?.path).toBe('accounts/1/locations/b')
  })
  it('uses the city to break a tie between two branches on the same street', () => {
    expect(matchByAddress('דיזנגוף 193 תל אביב-יפו', g)?.path).toBe('accounts/1/locations/c')
  })
  it('returns null when it cannot tell', () => {
    expect(matchByAddress('דיזנגוף 193', g)).toBeNull()
    expect(matchByAddress('', g)).toBeNull()
  })
})
