/**
 * Υλοποίηση με Supabase (κανονική λειτουργία).
 * Οι κανόνες που πρέπει να ισχύουν πάντα (όριο εμψυχωτών, ιστορικό) τους επιβάλλει η βάση.
 */
import { createClient, type PostgrestError } from '@supabase/supabase-js'
import { addDays, parseISO } from 'date-fns'
import { INITIAL_THEME, parseTheme } from '../../domain/theme'
import type { MinutesEntry, MinutesPhoto, RehearsalBundle } from '../../domain/types'
import { toIso, weekStartOf } from '../../domain/week'
import { RepositoryError, type Repository } from '../repository'
import type { Database } from './database.types'

export interface SupabaseOptions {
  url: string
  anonKey: string
  /** Το email του κοινού λογαριασμού. Ο κωδικός ομάδας είναι ο κωδικός του. */
  groupEmail: string
}

const MINUTES_BUCKET = 'minutes'
const SIGNED_URL_SECONDS = 60 * 60

function fail(error: PostgrestError | Error | null): void {
  if (!error) return
  if (error.message.includes('facilitation_full')) {
    throw new RepositoryError('facilitation_full', 'Η εμψύχωση έχει ήδη 2 άτομα.')
  }
  throw new RepositoryError('unknown', error.message)
}

export function createSupabaseRepository({ url, anonKey, groupEmail }: SupabaseOptions): Repository {
  const sb = createClient<Database>(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'roka.auth' },
  })

  return {
    async isSignedIn() {
      const { data } = await sb.auth.getSession()
      return data.session !== null
    },
    async signIn(groupCode) {
      const { error } = await sb.auth.signInWithPassword({ email: groupEmail, password: groupCode.trim() })
      if (error) throw new RepositoryError('wrong_code', 'Λάθος κωδικός ομάδας.')
    },
    async signOut() {
      await sb.auth.signOut()
    },

    async listMembers() {
      const { data, error } = await sb.from('member').select('*').eq('active', true).order('name')
      fail(error)
      return (data ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        phone: m.phone,
        isCoordinator: m.is_coordinator,
        canCancelRehearsals: m.is_coordinator || m.can_cancel_rehearsals,
        canArchiveLettuces: m.is_coordinator || m.can_archive_lettuces,
        active: m.active,
      }))
    },

    async listRehearsals(from, to) {
      const { data, error } = await sb
        .from('rehearsal')
        .select('*, participation(*), cleaning(*), rehearsal_tag(tag(id, label))')
        .gte('date', from)
        .lte('date', to)
        .order('date')
      fail(error)
      return (data ?? []).map<RehearsalBundle>((r) => ({
        rehearsal: {
          id: r.id,
          date: r.date,
          startsAt: r.starts_at.slice(0, 5),
          cleaningAt: r.cleaning_at.slice(0, 5),
          cancelled: r.cancelled,
        },
        participations: r.participation.map((p) => ({
          rehearsalId: p.rehearsal_id,
          memberId: p.member_id,
          role: p.role,
          status: p.status,
          comment: p.comment,
          updatedAt: p.updated_at,
        })),
        cleaning: r.cleaning.map((c) => ({
          rehearsalId: c.rehearsal_id,
          memberId: c.member_id,
          status: c.status,
          comment: c.comment,
          updatedAt: c.updated_at,
        })),
        tags: r.rehearsal_tag.flatMap((rt) => (rt.tag ? [{ id: rt.tag.id, label: rt.tag.label }] : [])),
      }))
    },

    async listOneDayWeeks(from, to) {
      const { data, error } = await sb
        .from('one_day_week')
        .select('member_id, week_start')
        .gte('week_start', weekStartOf(from))
        .lte('week_start', to)
      fail(error)
      return (data ?? []).map((o) => ({ memberId: o.member_id, weekStart: o.week_start }))
    },

    async listTags() {
      const { data, error } = await sb.from('tag').select('id, label').order('label')
      fail(error)
      return data ?? []
    },

    async listLettuces() {
      const { data, error } = await sb
        .from('lettuce')
        .select('*, lettuce_done(member_id)')
        .eq('archived', false)
        .gte('deadline', toIso(new Date()))
        .order('deadline')
      fail(error)
      return (data ?? []).map((l) => ({
        id: l.id,
        name: l.name,
        url: l.url,
        deadline: l.deadline,
        createdBy: l.created_by,
        forEveryone: l.for_everyone,
        doneBy: l.lettuce_done.map((d) => d.member_id),
      }))
    },

    async listMinutes() {
      const { data, error } = await sb.from('minutes_photo').select('rehearsal_id, rehearsal!inner(date)')
      fail(error)
      const byRehearsal = new Map<string, MinutesEntry>()
      for (const row of data ?? []) {
        const entry = byRehearsal.get(row.rehearsal_id)
        if (entry) entry.pages += 1
        else
          byRehearsal.set(row.rehearsal_id, {
            rehearsalId: row.rehearsal_id,
            rehearsalDate: row.rehearsal.date,
            pages: 1,
          })
      }
      return [...byRehearsal.values()].sort((a, b) => b.rehearsalDate.localeCompare(a.rehearsalDate))
    },

    async minutesPhotos(rehearsalId) {
      const { data: rows, error } = await sb
        .from('minutes_photo')
        .select('*')
        .eq('rehearsal_id', rehearsalId)
        .order('created_at')
      fail(error)
      const paths = (rows ?? []).map((p) => p.path)
      const { data: signed, error: e2 } = paths.length
        ? await sb.storage.from(MINUTES_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS)
        : { data: [], error: null }
      fail(e2)
      return (rows ?? []).map<MinutesPhoto>((p, i) => ({
        id: p.id,
        rehearsalId: p.rehearsal_id,
        url: signed?.[i]?.signedUrl ?? '',
        text: p.text,
        uploadedBy: p.uploaded_by,
        createdAt: p.created_at,
      }))
    },

    async listChanges(from, to) {
      const end = toIso(addDays(parseISO(to), 1))
      const { data, error } = await sb
        .from('change_log')
        .select('*')
        .gte('at', from)
        .lt('at', end)
        .order('at', { ascending: false })
        .limit(500)
      fail(error)
      return (data ?? []).map((c) => ({
        id: String(c.id),
        at: c.at,
        memberId: c.member_id,
        rehearsalId: c.rehearsal_id,
        entity: c.entity,
        oldValue: c.old_value,
        newValue: c.new_value,
        comment: c.comment,
      }))
    },

    async setRehearsalCancelled({ rehearsalId, cancelled }) {
      const { error } = await sb.from('rehearsal').update({ cancelled }).eq('id', rehearsalId)
      fail(error)
    },

    async setParticipation({ rehearsalId, memberId, role }) {
      if (role === null) {
        const { error } = await sb
          .from('participation')
          .update({ status: 'no', comment: null })
          .eq('rehearsal_id', rehearsalId)
          .eq('member_id', memberId)
        return fail(error)
      }
      const { error } = await sb
        .from('participation')
        .upsert({ rehearsal_id: rehearsalId, member_id: memberId, role, status: 'yes' })
      fail(error)
    },

    async setParticipationComment({ rehearsalId, memberId, comment }) {
      const { error } = await sb
        .from('participation')
        .update({ comment: comment?.trim() || null })
        .eq('rehearsal_id', rehearsalId)
        .eq('member_id', memberId)
      fail(error)
    },

    async setCleaning({ rehearsalId, memberId, status }) {
      if (status === 'no') {
        const { error } = await sb
          .from('cleaning')
          .update({ status: 'no', comment: null })
          .eq('rehearsal_id', rehearsalId)
          .eq('member_id', memberId)
        return fail(error)
      }
      const { error } = await sb
        .from('cleaning')
        .upsert({ rehearsal_id: rehearsalId, member_id: memberId, status })
      fail(error)
    },

    async setCleaningComment({ rehearsalId, memberId, comment }) {
      const { error } = await sb
        .from('cleaning')
        .update({ comment: comment?.trim() || null })
        .eq('rehearsal_id', rehearsalId)
        .eq('member_id', memberId)
      fail(error)
    },

    async setOneDayWeek({ memberId, weekStart, value }) {
      const { error } = value
        ? await sb.from('one_day_week').upsert({ member_id: memberId, week_start: weekStart })
        : await sb.from('one_day_week').delete().eq('member_id', memberId).eq('week_start', weekStart)
      fail(error)
    },

    async bulkParticipation({ memberId, rehearsalIds }) {
      const { data, error } = await sb.rpc('bulk_participation', {
        p_member: memberId,
        p_rehearsals: rehearsalIds,
      })
      fail(error)
      return data ?? 0
    },

    async addRehearsalTag({ rehearsalId, label, memberId }) {
      const { error } = await sb.rpc('add_rehearsal_tag', {
        p_rehearsal: rehearsalId,
        p_label: label,
        p_member: memberId,
      })
      fail(error)
    },

    async removeRehearsalTag({ rehearsalId, tagId }) {
      const { error } = await sb
        .from('rehearsal_tag')
        .delete()
        .eq('rehearsal_id', rehearsalId)
        .eq('tag_id', tagId)
      fail(error)
    },

    async addLettuce({ name, url, deadline, forEveryone, memberId }) {
      const { error } = await sb.from('lettuce').insert({
        name: name.trim(),
        url: url.trim(),
        deadline,
        for_everyone: forEveryone,
        created_by: memberId,
      })
      fail(error)
    },

    async setLettuceDone({ lettuceId, memberId, done }) {
      const { error } = done
        ? await sb.from('lettuce_done').upsert({ lettuce_id: lettuceId, member_id: memberId })
        : await sb.from('lettuce_done').delete().eq('lettuce_id', lettuceId).eq('member_id', memberId)
      fail(error)
    },

    async archiveLettuce(lettuceId) {
      const { error } = await sb.from('lettuce').update({ archived: true }).eq('id', lettuceId)
      fail(error)
    },

    async uploadMinutes({ rehearsalId, file, memberId, text }) {
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
      const path = `${rehearsalId}/${crypto.randomUUID()}.${ext}`
      const { error: upErr } = await sb.storage
        .from(MINUTES_BUCKET)
        .upload(path, file, { contentType: file.type || 'image/jpeg' })
      fail(upErr)
      const { error } = await sb
        .from('minutes_photo')
        .insert({ rehearsal_id: rehearsalId, path, text: text?.trim() || null, uploaded_by: memberId })
      fail(error)
    },

    async deleteMinutesPhoto(photoId) {
      const { data, error } = await sb.from('minutes_photo').delete().eq('id', photoId).select('path')
      fail(error)
      // Το αρχείο σβήνεται μετά την εγγραφή: αν αποτύχει, μένει απλώς ένα αόρατο αρχείο στο bucket.
      const paths = (data ?? []).map((p) => p.path)
      if (paths.length) {
        const { error: e2 } = await sb.storage.from(MINUTES_BUCKET).remove(paths)
        fail(e2)
      }
    },

    async getTheme() {
      const { data, error } = await sb.from('app_settings').select('theme').eq('id', 1).maybeSingle()
      // Αν δεν έχει τρέξει ακόμα το migration του θέματος, η εφαρμογή δουλεύει με τα αρχικά χρώματα.
      if (error?.code === '42P01' || error?.code === 'PGRST205') return INITIAL_THEME
      fail(error)
      return parseTheme(data?.theme)
    },

    async saveTheme({ theme, memberId }) {
      const { error } = await sb
        .from('app_settings')
        .upsert({ id: 1, theme, updated_by: memberId, updated_at: new Date().toISOString() })
      fail(error)
    },

    subscribe(onChange) {
      const channel = sb
        .channel('roka-changes')
        .on('postgres_changes', { event: '*', schema: 'public' }, () => onChange())
        .subscribe()
      return () => {
        void sb.removeChannel(channel)
      }
    },
  }
}
