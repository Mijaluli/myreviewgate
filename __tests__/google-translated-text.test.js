import { describe, it, expect } from 'vitest'
import { originalText } from '@/lib/google'

describe('originalText', () => {
  it('keeps what the reviewer wrote when Google adds a translation', () => {
    const he = 'הלכתי למכונה של הגלידה והיה כתוב 0 שקל'
    expect(originalText(`(Translated by Google) I went to the ice cream machine\n\n(Original)\n${he}`)).toBe(he)
    expect(originalText(`${he}\n\n(Translated by Google)\nI went to the ice cream machine`)).toBe(he)
  })
  it('leaves a plain text and an empty one alone', () => {
    expect(originalText('שירות מעולה')).toBe('שירות מעולה')
    expect(originalText(undefined)).toBe(null)
  })
})
