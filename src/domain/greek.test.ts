import { genitive } from './greek'

describe('genitive', () => {
  it.each([
    ['Λευτέρης', 'Λευτέρη'],
    ['Δημήτρης', 'Δημήτρη'],
    ['Σπύρος', 'Σπύρου'],
    ['Ηλίας', 'Ηλία'],
    ['Ζωή', 'Ζωή'],
  ])('%s → %s', (name, expected) => {
    expect(genitive(name)).toBe(expected)
  })
})
