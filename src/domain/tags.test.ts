import { describe, expect, it } from 'vitest'
import { cleanTagLabel, findTag, tagKey, tagSuggestions } from './tags'

const all = [
  { id: '1', label: 'Κίνηση' },
  { id: '2', label: 'Νέα θεατρικά εργαλεία' },
  { id: '3', label: 'Φωνή' },
]

describe('tags', () => {
  it('compares without accents, case or extra spaces', () => {
    expect(tagKey('  ΚΙΝΗΣΗ ')).toBe(tagKey('κίνηση'))
    expect(findTag(all, 'κινηση')?.id).toBe('1')
    expect(findTag(all, 'Μάσκες')).toBeUndefined()
  })

  it('cleans labels before saving', () => {
    expect(cleanTagLabel('  Νέα   εργαλεία ')).toBe('Νέα εργαλεία')
  })

  it('suggests only tags the rehearsal does not have, filtered by query', () => {
    expect(tagSuggestions(all, [{ id: '1', label: 'Κίνηση' }]).map((t) => t.id)).toEqual(['2', '3'])
    expect(tagSuggestions(all, [], 'φων').map((t) => t.id)).toEqual(['3'])
  })
})
