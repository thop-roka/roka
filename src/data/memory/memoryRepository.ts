/**
 * Υλοποίηση στη μνήμη: για demo (`npm run dev:demo`) και για tests.
 * Ακολουθεί τους ίδιους κανόνες με τη βάση (π.χ. μέγιστο 2 εμψυχωτές, καταγραφή αλλαγών).
 * Τα δεδομένα χάνονται στο refresh.
 */
import { addDays, parseISO } from 'date-fns'
import { config } from '../../config'
import { cleanTagLabel, findTag } from '../../domain/tags'
import type { ChangeLogEntry, CleaningStatus, Role } from '../../domain/types'
import { toIso, weekStartOf } from '../../domain/week'
import { RepositoryError, type Repository } from '../repository'
import { demoSeed } from './seed'
import { emptyState, type MemoryState } from './state'

export { emptyState, generateRehearsals, type MemoryState } from './state'

export interface MemoryOptions {
  today?: Date
  /** Ο κωδικός ομάδας του demo. */
  groupCode?: string
  /** Ξεκίνα συνδεδεμένος (χρήσιμο στα tests). */
  signedIn?: boolean
  /** Άδεια κατάσταση αντί για τα δεδομένα του demo. */
  empty?: boolean
}

export const DEMO_GROUP_CODE = 'demo-roka'

let idCounter = 0
// Το «n» κρατά τα νέα ids χωριστά από του demo (t-1, l-1 …).
const newId = (prefix: string) => `${prefix}-n${++idCounter}`
const now = () => new Date().toISOString()

export function createMemoryRepository(options: MemoryOptions = {}): Repository & { state: MemoryState } {
  const today = options.today ?? new Date()
  const state: MemoryState = options.empty ? emptyState() : demoSeed(today)
  const code = options.groupCode ?? DEMO_GROUP_CODE
  let signedIn = options.signedIn ?? false
  const listeners = new Set<() => void>()

  const notify = () => listeners.forEach((fn) => fn())
  const log = (e: Omit<ChangeLogEntry, 'id' | 'at'>) =>
    state.changes.push({ id: newId('c'), at: now(), ...e })

  const guard = () => {
    if (!signedIn) throw new RepositoryError('not_signed_in', 'Χρειάζεται ο κωδικός ομάδας.')
  }

  const participationOf = (rehearsalId: string, memberId: string) =>
    state.participations.find((p) => p.rehearsalId === rehearsalId && p.memberId === memberId)
  const cleaningRow = (rehearsalId: string, memberId: string) =>
    state.cleaning.find((c) => c.rehearsalId === rehearsalId && c.memberId === memberId)

  const repo: Repository & { state: MemoryState } = {
    state,

    async isSignedIn() {
      return signedIn
    },
    async signIn(groupCode) {
      if (groupCode.trim() !== code) throw new RepositoryError('wrong_code', 'Λάθος κωδικός ομάδας.')
      signedIn = true
    },
    async signOut() {
      signedIn = false
    },

    async listMembers() {
      guard()
      return [...state.members].sort((a, b) => a.name.localeCompare(b.name, 'el'))
    },

    async listRehearsals(from, to) {
      guard()
      return state.rehearsals
        .filter((r) => r.date >= from && r.date <= to)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((rehearsal) => ({
          rehearsal,
          participations: state.participations.filter((p) => p.rehearsalId === rehearsal.id),
          cleaning: state.cleaning.filter((c) => c.rehearsalId === rehearsal.id),
          tags: state.rehearsalTags
            .filter((rt) => rt.rehearsalId === rehearsal.id)
            .map((rt) => state.tags.find((t) => t.id === rt.tagId)!)
            .filter(Boolean),
        }))
    },

    async listOneDayWeeks(from, to) {
      guard()
      return state.oneDay.filter((o) => o.weekStart >= weekStartOf(from) && o.weekStart <= to)
    },

    async listTags() {
      guard()
      return [...state.tags].sort((a, b) => a.label.localeCompare(b.label, 'el'))
    },

    async listLettuces() {
      guard()
      return state.lettuces
        .filter((l) => l.deadline >= toIso(today))
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .map((l) => ({
          ...l,
          doneBy: state.lettuceDone.filter((d) => d.lettuceId === l.id).map((d) => d.memberId),
        }))
    },

    async listMinutes() {
      guard()
      return state.rehearsals
        .map((r) => ({
          rehearsalId: r.id,
          rehearsalDate: r.date,
          pages: state.minutes.filter((m) => m.rehearsalId === r.id).length,
        }))
        .filter((e) => e.pages > 0)
        .sort((a, b) => b.rehearsalDate.localeCompare(a.rehearsalDate))
    },

    async minutesPhotos(rehearsalId) {
      guard()
      return state.minutes
        .filter((m) => m.rehearsalId === rehearsalId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    },

    async listChanges(from, to) {
      guard()
      const end = toIso(addDays(parseISO(to), 1))
      return state.changes.filter((c) => c.at >= from && c.at < end).sort((a, b) => b.at.localeCompare(a.at))
    },

    async setRehearsalCancelled({ rehearsalId, cancelled }) {
      guard()
      state.rehearsals = state.rehearsals.map((r) => (r.id === rehearsalId ? { ...r, cancelled } : r))
      notify()
    },

    async setParticipation({ rehearsalId, memberId, role }) {
      guard()
      const existing = participationOf(rehearsalId, memberId)
      if (role === 'facilitator') {
        const others = state.participations.filter(
          (p) =>
            p.rehearsalId === rehearsalId &&
            p.role === 'facilitator' &&
            p.status === 'yes' &&
            p.memberId !== memberId,
        )
        if (others.length >= config.maxFacilitators) {
          throw new RepositoryError('facilitation_full', 'Η εμψύχωση έχει ήδη 2 άτομα.')
        }
      }
      const oldValue = existing ? `${existing.role}:${existing.status}` : null
      if (role === null) {
        if (!existing) return
        Object.assign(existing, { status: 'no', comment: null, updatedAt: now() })
      } else if (existing) {
        // Το σχόλιο μένει όταν αλλάζει ο ρόλος («θα αργήσω» ισχύει όπως κι αν έρθει).
        Object.assign(existing, { role, status: 'yes', updatedAt: now() })
      } else {
        state.participations.push({
          rehearsalId,
          memberId,
          role,
          status: 'yes',
          comment: null,
          updatedAt: now(),
        })
      }
      const row = participationOf(rehearsalId, memberId)!
      log({
        memberId,
        rehearsalId,
        entity: 'participation',
        oldValue,
        newValue: `${row.role}:${row.status}`,
        comment: null,
      })
      notify()
    },

    async setParticipationComment({ rehearsalId, memberId, comment }) {
      guard()
      const row = participationOf(rehearsalId, memberId)
      if (!row) return
      row.comment = comment?.trim() || null
      row.updatedAt = now()
      log({
        memberId,
        rehearsalId,
        entity: 'participation',
        oldValue: `${row.role}:${row.status}`,
        newValue: `${row.role}:${row.status}`,
        comment: row.comment,
      })
      notify()
    },

    async setCleaning({ rehearsalId, memberId, status }) {
      guard()
      const row = cleaningRow(rehearsalId, memberId)
      const oldValue = row?.status ?? null
      if (row) Object.assign(row, { status, comment: status === 'no' ? null : row.comment, updatedAt: now() })
      else if (status !== 'no')
        state.cleaning.push({ rehearsalId, memberId, status, comment: null, updatedAt: now() })
      else return
      log({ memberId, rehearsalId, entity: 'cleaning', oldValue, newValue: status, comment: null })
      notify()
    },

    async setCleaningComment({ rehearsalId, memberId, comment }) {
      guard()
      const row = cleaningRow(rehearsalId, memberId)
      if (!row) return
      row.comment = comment?.trim() || null
      row.updatedAt = now()
      log({
        memberId,
        rehearsalId,
        entity: 'cleaning',
        oldValue: row.status,
        newValue: row.status,
        comment: row.comment,
      })
      notify()
    },

    async setOneDayWeek({ memberId, weekStart, value }) {
      guard()
      const i = state.oneDay.findIndex((o) => o.memberId === memberId && o.weekStart === weekStart)
      if (value && i < 0) state.oneDay.push({ memberId, weekStart })
      else if (!value && i >= 0) state.oneDay.splice(i, 1)
      else return
      log({
        memberId,
        rehearsalId: null,
        entity: 'one_day_week',
        oldValue: value ? null : weekStart,
        newValue: value ? weekStart : null,
        comment: null,
      })
      notify()
    },

    async bulkParticipation({ memberId, rehearsalIds }) {
      guard()
      let changed = 0
      for (const id of rehearsalIds) {
        const r = state.rehearsals.find((x) => x.id === id)
        const p = participationOf(id, memberId)
        if (!r || r.cancelled || p?.status === 'yes') continue
        await repo.setParticipation({ rehearsalId: id, memberId, role: 'actor' })
        changed++
      }
      return changed
    },

    async addRehearsalTag({ rehearsalId, label, memberId }) {
      guard()
      const clean = cleanTagLabel(label)
      if (!clean) return
      let tag = findTag(state.tags, clean)
      if (!tag) {
        tag = { id: newId('t'), label: clean }
        state.tags.push(tag)
      }
      if (!state.rehearsalTags.some((rt) => rt.rehearsalId === rehearsalId && rt.tagId === tag!.id)) {
        state.rehearsalTags.push({ rehearsalId, tagId: tag.id })
        log({ memberId, rehearsalId, entity: 'tag', oldValue: null, newValue: tag.label, comment: null })
        notify()
      }
    },

    async removeRehearsalTag({ rehearsalId, tagId }) {
      guard()
      state.rehearsalTags = state.rehearsalTags.filter(
        (rt) => !(rt.rehearsalId === rehearsalId && rt.tagId === tagId),
      )
      notify()
    },

    async addLettuce({ name, url, deadline, forEveryone, memberId }) {
      guard()
      state.lettuces.push({
        id: newId('l'),
        name: name.trim(),
        url: url.trim(),
        deadline,
        forEveryone,
        createdBy: memberId,
      })
      notify()
    },

    async setLettuceDone({ lettuceId, memberId, done }) {
      guard()
      state.lettuceDone = state.lettuceDone.filter(
        (d) => !(d.lettuceId === lettuceId && d.memberId === memberId),
      )
      if (done) state.lettuceDone.push({ lettuceId, memberId })
      notify()
    },

    async archiveLettuce(lettuceId) {
      guard()
      state.lettuces = state.lettuces.filter((l) => l.id !== lettuceId)
      notify()
    },

    async uploadMinutes({ rehearsalId, file, memberId, text }) {
      guard()
      const url = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : 'about:blank'
      state.minutes.push({
        id: newId('p'),
        rehearsalId,
        url,
        text: text ?? null,
        uploadedBy: memberId,
        createdAt: now(),
      })
      notify()
    },

    async deleteMinutesPhoto(photoId) {
      guard()
      state.minutes = state.minutes.filter((m) => m.id !== photoId)
      notify()
    },

    async getTheme() {
      guard()
      return state.theme
    },

    async saveTheme({ theme }) {
      guard()
      state.theme = theme
      notify()
    },

    subscribe(onChange) {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
  }
  return repo
}

export type MemoryRepository = ReturnType<typeof createMemoryRepository>
export type { CleaningStatus, Role }
