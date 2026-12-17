/**
 * Η κάρτα μιας πρόβας: σημαιάκια, Εμψύχωση, Ηθοποιά (με το σύνολο), Καθαριότητα.
 * Δεξιά σε κάθε ενότητα, ένα στρογγυλό βέλος: «μπαίνω εδώ». Πατημένο ξανά → «Όχι».
 */
import { useState } from 'react'
import { config } from '../../config'
import { useSetParticipation } from '../../data/hooks'
import {
  actorsSummary,
  canJoinFacilitation,
  facilitationSummary,
  missingText,
  roleOf,
  type ActorsSummary,
} from '../../domain/rules'
import type { Member, RehearsalBundle, Role } from '../../domain/types'
import { DAY_LABEL, dayKeyOf, formatLongDate } from '../../domain/week'
import { Badge, RailButton, type Tone } from '../../ui/components'
import { errorMessage, useToast } from '../../ui/toast'
import { CancelRehearsal } from './CancelRehearsal'
import { CleaningBox } from './CleaningBox'
import { Flags } from './FlagEditor'
import { orangeChecker, pillVariant, type WeekModel } from './model'
import { NameGroup, type NameEntry } from './NameGroup'

/** Το label των ηθοποιών στον Μήνα: με τον αριθμό, γιατί εκεί δεν φαίνεται αλλού. */
export function actorsBadge(s: ActorsSummary): { tone: Tone; text: string } {
  if (s.level === 'ok') return { tone: 'ok', text: `${s.count} ηθοποιά ✓` }
  if (s.level === 'maybe') return { tone: 'maybe', text: `${s.count} με τους πορτοκαλί` }
  return { tone: 'warn', text: missingText(s.missing) }
}

/** Το label στην κάρτα: ο αριθμός είναι ήδη στον τίτλο, οπότε λέει μόνο τι χρειάζεται για να γίνει πρόβα. */
export function actorsNeed(
  s: ActorsSummary,
  minActors: number = config.minActors,
): { tone: Tone; text: string } {
  if (s.level === 'ok') return { tone: 'ok', text: 'Γίνεται ✓' }
  if (s.level === 'maybe') {
    const n = minActors - s.certain
    return { tone: 'maybe', text: n === 1 ? 'Χρειάζεται 1 πορτοκαλί' : `Χρειάζονται ${n} πορτοκαλί` }
  }
  return { tone: 'warn', text: missingText(s.missing) }
}

/** Κουμπί που ανοίγει όσα άτομα δεν έχουν πει Ναι σε αυτή την πρόβα· πατάς όνομα → κλήση/μήνυμα. */
function NotYes({
  bundle,
  meId,
  members,
}: {
  bundle: RehearsalBundle
  meId: string
  members: Map<string, Member>
}) {
  const [open, setOpen] = useState(false)
  const said = new Set(bundle.participations.filter((p) => p.status === 'yes').map((p) => p.memberId))
  const rest = [...members.values()]
    .filter((m) => m.active && m.id !== meId && !said.has(m.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'el'))
  if (rest.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="self-start text-[13px] font-bold text-ink-2 underline decoration-dotted"
      >
        {open ? 'Κρύψε' : 'Δες'} όσα δεν έχουν πει Ναι ({rest.length})
      </button>
      {open && (
        <NameGroup
          kind="participation"
          rehearsalId={bundle.rehearsal.id}
          rows={[{ entries: rest.map((m) => ({ memberId: m.id, comment: null })) }]}
          meId={meId}
          members={members}
          variantOf={() => 'normal'}
        />
      )}
    </div>
  )
}

export function RehearsalCard({
  bundle,
  week,
  meId,
  members,
}: {
  bundle: RehearsalBundle
  week: WeekModel
  meId: string
  members: Map<string, Member>
}) {
  const { rehearsal } = bundle
  const setParticipation = useSetParticipation()
  const toast = useToast()

  const myRole = roleOf(bundle, meId)
  const facilitation = facilitationSummary(bundle)
  const actors = actorsSummary(bundle, week.bundles, week.oneDay)
  const badge = actorsNeed(actors)
  const isOrange = orangeChecker(week)
  const variantOf = (id: string) => pillVariant(id, meId, isOrange(id))
  const day = dayKeyOf(rehearsal.date)

  const entries = (role: Role): NameEntry[] =>
    bundle.participations
      .filter((p) => p.role === role && p.status === 'yes')
      .map((p) => ({ memberId: p.memberId, comment: p.comment }))
  const facilitators = entries('facilitator')
  const actorEntries = entries('actor')
  const anyOrange = [...facilitators, ...actorEntries].some((e) => isOrange(e.memberId))

  function toggle(role: Role) {
    setParticipation.mutate(
      { rehearsalId: rehearsal.id, memberId: meId, role: myRole === role ? null : role },
      { onError: (e) => toast(errorMessage(e)) },
    )
  }

  const title = `${day ? DAY_LABEL[day] + ' ' : ''}${formatLongDate(rehearsal.date)}`

  const cancelControl = members.get(meId)?.canCancelRehearsals && (
    <CancelRehearsal rehearsalId={rehearsal.id} cancelled={rehearsal.cancelled} dateLabel={title} />
  )

  if (rehearsal.cancelled) {
    return (
      <article
        aria-label={`Πρόβα ${title}`}
        className="flex flex-col gap-2 rounded-3xl border border-line bg-white p-4"
      >
        <p className="m-0 font-semibold text-warn">Δεν θα γίνει πρόβα αυτή τη μέρα.</p>
        {cancelControl}
      </article>
    )
  }

  return (
    <article
      aria-label={`Πρόβα ${title}`}
      className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 shadow-sm"
    >
      <Flags rehearsalId={rehearsal.id} tags={bundle.tags} canEdit={myRole === 'facilitator'} meId={meId} />

      <section className="grid grid-cols-[1fr_auto] gap-3 border-t border-line-2 pt-3 first:border-t-0 first:pt-0">
        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-[15px] font-extrabold">Εμψύχωση</h3>
          <NameGroup
            kind="participation"
            rehearsalId={rehearsal.id}
            rows={[{ entries: facilitators }]}
            meId={meId}
            members={members}
            variantOf={variantOf}
            after={facilitation.empty && <span className="text-sm text-muted">Κανένα άτομο ακόμα</span>}
          />
        </div>
        <RailButton
          joined={myRole === 'facilitator'}
          caption="Εμψύχωση"
          label={myRole === 'facilitator' ? 'Βγαίνω από την εμψύχωση' : 'Μπαίνω στην εμψύχωση'}
          disabled={setParticipation.isPending || !canJoinFacilitation(bundle, meId)}
          onClick={() => toggle('facilitator')}
        />
      </section>

      <section className="grid grid-cols-[1fr_auto] gap-3 border-t border-line-2 pt-3 first:border-t-0 first:pt-0">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-[15px] font-extrabold">Ηθοποιά — {actors.count}</h3>
            <Badge tone={badge.tone}>{badge.text}</Badge>
          </div>
          <NameGroup
            kind="participation"
            rehearsalId={rehearsal.id}
            rows={[{ entries: actorEntries }]}
            meId={meId}
            members={members}
            variantOf={variantOf}
            after={
              actorEntries.length === 0 && <span className="text-sm text-muted">Κανένα άτομο ακόμα</span>
            }
          />
          {anyOrange && (
            <p className="m-0 flex items-center gap-1.5 text-[13px] text-orange-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-orange" aria-hidden="true" />
              πορτοκαλί: είπε Ναι και στις δύο, αλλά θα έρθει μόνο στη μία
            </p>
          )}
          <NotYes bundle={bundle} meId={meId} members={members} />
        </div>
        <RailButton
          joined={myRole === 'actor'}
          caption="Ηθοποιό"
          label={myRole === 'actor' ? 'Δεν έρχομαι ως ηθοποιό' : 'Έρχομαι ως ηθοποιό'}
          disabled={setParticipation.isPending}
          onClick={() => toggle('actor')}
        />
      </section>

      <CleaningBox bundle={bundle} meId={meId} members={members} variantOf={variantOf} />
      {cancelControl}
    </article>
  )
}
