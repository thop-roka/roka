import { describe, expect, it } from 'vitest'
import {
  actorsSummary,
  bulkTargets,
  canJoinFacilitation,
  cleaningSummary,
  facilitationSummary,
  isOrange,
  missingText,
  roleOf,
  type WeekBundles,
} from './rules'
import type { Cleaning, Participation, RehearsalBundle, Role } from './types'

let clock = 0
const t = () => new Date(Date.UTC(2027, 0, 1, 0, 0, clock++)).toISOString()

function bundle(
  id: string,
  opts: {
    actors?: string[]
    facilitators?: string[]
    no?: string[]
    cleanYes?: string[]
    cleanMaybe?: string[]
    cancelled?: boolean
  } = {},
): RehearsalBundle {
  const p = (memberId: string, role: Role, status: 'yes' | 'no' = 'yes'): Participation => ({
    rehearsalId: id,
    memberId,
    role,
    status,
    comment: null,
    updatedAt: t(),
  })
  const c = (memberId: string, status: 'yes' | 'maybe'): Cleaning => ({
    rehearsalId: id,
    memberId,
    status,
    comment: null,
    updatedAt: t(),
  })
  return {
    rehearsal: {
      id,
      date: '2027-01-12',
      startsAt: '20:00',
      cleaningAt: '19:30',
      cancelled: !!opts.cancelled,
    },
    participations: [
      ...(opts.facilitators ?? []).map((m) => p(m, 'facilitator')),
      ...(opts.actors ?? []).map((m) => p(m, 'actor')),
      ...(opts.no ?? []).map((m) => p(m, 'actor', 'no')),
    ],
    cleaning: [
      ...(opts.cleanYes ?? []).map((m) => c(m, 'yes')),
      ...(opts.cleanMaybe ?? []).map((m) => c(m, 'maybe')),
    ],
    tags: [],
  }
}

const names = (n: number, prefix = 'm') => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`)

describe('isOrange', () => {
  it('is orange only with "one day" declared AND yes on both rehearsals', () => {
    const week: WeekBundles = {
      tue: bundle('t', { actors: ['anna'] }),
      thu: bundle('h', { facilitators: ['anna'] }),
    }
    expect(isOrange('anna', week, new Set(['anna']))).toBe(true)
  })

  it('is not orange when the member said yes to only one rehearsal', () => {
    const week: WeekBundles = { tue: bundle('t', { actors: ['anna'] }), thu: bundle('h') }
    expect(isOrange('anna', week, new Set(['anna']))).toBe(false)
  })

  it('is not orange without the "one day" declaration', () => {
    const week: WeekBundles = {
      tue: bundle('t', { actors: ['anna'] }),
      thu: bundle('h', { actors: ['anna'] }),
    }
    expect(isOrange('anna', week, new Set())).toBe(false)
  })

  it('ignores "no" declarations', () => {
    const week: WeekBundles = { tue: bundle('t', { actors: ['anna'] }), thu: bundle('h', { no: ['anna'] }) }
    expect(isOrange('anna', week, new Set(['anna']))).toBe(false)
  })
})

describe('actorsSummary', () => {
  it('is ok with 10 certain actors; facilitators do not count', () => {
    const tue = bundle('t', { actors: names(10), facilitators: ['f1', 'f2'] })
    const s = actorsSummary(tue, { tue }, new Set())
    expect(s).toMatchObject({ count: 10, certain: 10, uncertain: 0, level: 'ok', missing: 0 })
  })

  it('is short with 9 actors even with 2 facilitators', () => {
    const tue = bundle('t', { actors: names(9), facilitators: ['f1', 'f2'] })
    expect(actorsSummary(tue, { tue }, new Set())).toMatchObject({ level: 'short', missing: 1 })
  })

  it('is "maybe" when only the orange members bring it to 10', () => {
    const tue = bundle('t', { actors: names(11) })
    const thu = bundle('h', { actors: ['m1', 'm2'] })
    const s = actorsSummary(tue, { tue, thu }, new Set(['m1', 'm2']))
    expect(s).toMatchObject({ count: 11, certain: 9, uncertain: 2, level: 'maybe' })
  })

  it('uses the configured minimum', () => {
    const tue = bundle('t', { actors: names(3) })
    expect(actorsSummary(tue, { tue }, new Set(), 3).level).toBe('ok')
  })
})

describe('cleaningSummary', () => {
  it('needs 2 yes; maybe does not count', () => {
    const b = bundle('t', { cleanYes: ['a'], cleanMaybe: ['b', 'c'] })
    expect(cleaningSummary(b)).toEqual({ yes: ['a'], maybe: ['b', 'c'], covered: false, missing: 1 })
  })

  it('is covered with 2 yes', () => {
    expect(cleaningSummary(bundle('t', { cleanYes: ['a', 'b'] })).covered).toBe(true)
  })
})

describe('facilitation', () => {
  it('is full at 2 and blocks a third member', () => {
    const b = bundle('t', { facilitators: ['a', 'b'] })
    expect(facilitationSummary(b)).toMatchObject({ full: true, freeSlots: 0 })
    expect(canJoinFacilitation(b, 'c')).toBe(false)
    expect(canJoinFacilitation(b, 'a')).toBe(true)
  })

  it('reports an empty facilitation', () => {
    expect(facilitationSummary(bundle('t'))).toMatchObject({ empty: true, freeSlots: 2 })
  })
})

describe('roleOf / bulkTargets', () => {
  it('returns the yes role only', () => {
    const b = bundle('t', { facilitators: ['a'], no: ['b'] })
    expect(roleOf(b, 'a')).toBe('facilitator')
    expect(roleOf(b, 'b')).toBeNull()
  })

  it('bulk targets skip rehearsals already declared and cancelled ones', () => {
    const list = [
      bundle('r1', { actors: ['me'] }),
      bundle('r2', { facilitators: ['me'] }),
      bundle('r3', { no: ['me'] }),
      bundle('r4'),
      bundle('r5', { cancelled: true }),
    ]
    expect(bulkTargets(list, 'me')).toEqual(['r3', 'r4'])
  })
})

describe('missingText', () => {
  it('uses singular for one', () => {
    expect(missingText(1)).toBe('Λείπει 1')
    expect(missingText(3)).toBe('Λείπουν 3')
  })
})
