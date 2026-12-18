/** Ανάγνωση και εγγραφή στη βάση για το Discord (με το service role: χωρίς RLS, μόνο μέσα στη function). */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { addDays, orangeMembers, type RehearsalView, type Role, weekStart } from './render.ts'

export type Db = SupabaseClient

export function db(): Db {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
}

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message)
  return data
}

export async function members(sb: Db) {
  return check(
    await sb.from('member').select('id, name, discord_user_id').eq('active', true).order('name'),
  ) as { id: string; name: string; discord_user_id: string | null }[]
}

/** Οι πρόβες μιας εβδομάδας, με δηλώσεις, σημαιάκια και τα «πορτοκαλί» μέλη. */
export async function week(sb: Db, anyDate: string) {
  const from = weekStart(anyDate)
  const to = addDays(from, 6)
  const rows = check(
    await sb
      .from('rehearsal')
      .select(
        'id, date, starts_at, cleaning_at, cancelled, notes, participation(member_id, role, status), cleaning(member_id, status), rehearsal_tag(tag(label))',
      )
      .gte('date', from)
      .lte('date', to)
      .order('date'),
  ) as {
    id: string
    date: string
    starts_at: string
    cleaning_at: string
    cancelled: boolean
    notes: string | null
    participation: { member_id: string; role: Role; status: 'yes' | 'no' }[]
    cleaning: { member_id: string; status: 'yes' | 'maybe' | 'no' }[]
    rehearsal_tag: { tag: { label: string } | null }[]
  }[]
  const rehearsals: RehearsalView[] = rows.map((r) => ({
    id: r.id,
    date: r.date,
    startsAt: r.starts_at,
    cleaningAt: r.cleaning_at,
    cancelled: r.cancelled,
    notes: r.notes,
    tags: r.rehearsal_tag.flatMap((t) => (t.tag ? [t.tag.label] : [])),
    participations: r.participation.map((p) => ({ memberId: p.member_id, role: p.role, status: p.status })),
    cleaning: r.cleaning.map((c) => ({ memberId: c.member_id, status: c.status })),
  }))
  const oneDay = check(await sb.from('one_day_week').select('member_id').eq('week_start', from)) as {
    member_id: string
  }[]
  return {
    rehearsals,
    orange: orangeMembers(
      rehearsals,
      oneDay.map((o) => o.member_id),
    ),
  }
}

export async function rehearsalDate(sb: Db, id: string): Promise<string | null> {
  const row = check(await sb.from('rehearsal').select('date').eq('id', id).maybeSingle()) as {
    date: string
  } | null
  return row?.date ?? null
}

export async function lettuce(sb: Db, id: string) {
  return check(
    await sb.from('lettuce').select('name, url, deadline, archived, for_everyone').eq('id', id).maybeSingle(),
  ) as { name: string; url: string; deadline: string; archived: boolean; for_everyone: boolean } | null
}

/** Η τελευταία πρόβα που έγινε πριν από μια μέρα, και πόσες σελίδες πρακτικά έχει. */
export async function previousRehearsal(sb: Db, before: string) {
  const row = check(
    await sb
      .from('rehearsal')
      .select('id, date, minutes_photo(count)')
      .lt('date', before)
      .eq('cancelled', false)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ) as { id: string; date: string; minutes_photo: { count: number }[] } | null
  return row && { id: row.id, date: row.date, pages: row.minutes_photo[0]?.count ?? 0 }
}

/** Μία σελίδα πρακτικών και η ημερομηνία της πρόβας της. */
export async function minutesPhoto(sb: Db, id: string) {
  const row = check(
    await sb.from('minutes_photo').select('rehearsal_id, rehearsal(date)').eq('id', id).maybeSingle(),
  ) as { rehearsal_id: string; rehearsal: { date: string } | null } | null
  return row?.rehearsal ? { rehearsalId: row.rehearsal_id, date: row.rehearsal.date } : null
}

/** Οι σελίδες πρακτικών μιας πρόβας που δεν έχουν σταλεί ακόμα στο Discord, με τη σειρά που ανέβηκαν. */
export async function unpostedMinutes(sb: Db, rehearsalId: string) {
  const photos = check(
    await sb
      .from('minutes_photo')
      .select('id, path, created_at')
      .eq('rehearsal_id', rehearsalId)
      .order('created_at'),
  ) as { id: string; path: string; created_at: string }[]
  if (!photos.length) return []
  const posted = check(
    await sb
      .from('discord_post')
      .select('ref')
      .eq('kind', 'minutes-photo')
      .in(
        'ref',
        photos.map((p) => p.id),
      ),
  ) as { ref: string }[]
  const done = new Set(posted.map((p) => p.ref))
  return photos
    .filter((p) => !done.has(p.id))
    .map((p) => ({ id: p.id, path: p.path, createdAt: p.created_at }))
}

/** Το αρχείο μιας σελίδας από το Storage. */
export async function minutesFile(sb: Db, path: string) {
  const blob = check(await sb.storage.from('minutes').download(path)) as Blob
  return { name: path.split('/').pop() ?? 'praktika.jpg', blob }
}

export async function memberByDiscord(sb: Db, discordUserId: string) {
  return check(
    await sb
      .from('member')
      .select('id, name')
      .eq('discord_user_id', discordUserId)
      .eq('active', true)
      .maybeSingle(),
  ) as { id: string; name: string } | null
}

/** Συνδέει λογαριασμό Discord με μέλος (και τον βγάζει από όποιο άλλο μέλος ήταν). */
export async function linkDiscord(sb: Db, memberId: string, discordUserId: string) {
  check(await sb.from('member').update({ discord_user_id: null }).eq('discord_user_id', discordUserId))
  const row = check(
    await sb
      .from('member')
      .update({ discord_user_id: discordUserId })
      .eq('id', memberId)
      .select('name')
      .maybeSingle(),
  ) as { name: string } | null
  return row?.name ?? null
}

export async function setParticipation(sb: Db, rehearsalId: string, memberId: string, role: Role | null) {
  if (role === null) {
    const changed = check(
      await sb
        .from('participation')
        .update({ status: 'no', comment: null })
        .eq('rehearsal_id', rehearsalId)
        .eq('member_id', memberId)
        .select('member_id'),
    ) as unknown[]
    // Πρώτη δήλωση και είναι «Όχι»: γράφεται, ώστε να μην ξαναρωτάμε.
    if (!changed.length)
      check(
        await sb
          .from('participation')
          .insert({ rehearsal_id: rehearsalId, member_id: memberId, role: 'actor', status: 'no' }),
      )
    return
  }
  check(
    await sb
      .from('participation')
      .upsert({ rehearsal_id: rehearsalId, member_id: memberId, role, status: 'yes' }),
  )
}

export async function setCleaning(
  sb: Db,
  rehearsalId: string,
  memberId: string,
  status: 'yes' | 'maybe' | 'no',
) {
  if (status === 'no') {
    const changed = check(
      await sb
        .from('cleaning')
        .update({ status: 'no', comment: null })
        .eq('rehearsal_id', rehearsalId)
        .eq('member_id', memberId)
        .select('member_id'),
    ) as unknown[]
    if (!changed.length)
      check(await sb.from('cleaning').insert({ rehearsal_id: rehearsalId, member_id: memberId, status }))
    return
  }
  check(await sb.from('cleaning').upsert({ rehearsal_id: rehearsalId, member_id: memberId, status }))
}

/** Κρατά ότι κάτι στάλθηκε. `false` = είχε ήδη σταλεί. */
export async function claimPost(sb: Db, kind: string, ref: string): Promise<boolean> {
  const rows = check(
    await sb
      .from('discord_post')
      .upsert({ kind, ref }, { onConflict: 'kind,ref', ignoreDuplicates: true })
      .select('kind'),
  ) as unknown[]
  return rows.length > 0
}

export async function releasePost(sb: Db, kind: string, ref: string) {
  await sb.from('discord_post').delete().eq('kind', kind).eq('ref', ref)
}
