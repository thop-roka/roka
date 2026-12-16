/**
 * Η κάρτα μιας πρόβας: σημαιάκια, Εμψύχωση, Ηθοποιοί (με το σύνολο), Καθαριότητα.
 * Δεξιά σε κάθε ενότητα, ένα στρογγυλό βέλος: «μπαίνω εδώ». Πατημένο ξανά → «Όχι».
 */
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
import { CleaningBox } from './CleaningBox'
import { Flags } from './FlagEditor'
import { orangeChecker, pillVariant, type WeekModel } from './model'
import { NameGroup, type NameEntry } from './NameGroup'

export function actorsBadge(s: ActorsSummary): { tone: Tone; text: string } {
  if (s.level === 'ok') return { tone: 'ok', text: `${s.count} ηθοποιοί ✓` }
  if (s.level === 'maybe') return { tone: 'maybe', text: `${s.count} με τους πορτοκαλί` }
  return { tone: 'warn', text: missingText(s.missing) }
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
  const badge = actorsBadge(actors)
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

  if (rehearsal.cancelled) {
    return (
      <article className="rounded-3xl border border-line bg-white p-4">
        <h2 className="m-0 text-lg font-extrabold">{title}</h2>
        <p className="mt-2 font-semibold text-warn">Η πρόβα ακυρώθηκε.</p>
      </article>
    )
  }

  return (
    <article
      aria-label={`Πρόβα ${title}`}
      className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 shadow-sm"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-lg font-extrabold">{title}</h2>
        <span className="text-sm font-semibold text-muted">
          καθαριότητα {rehearsal.cleaningAt} · πρόβα {rehearsal.startsAt}
        </span>
      </header>

      <Flags rehearsalId={rehearsal.id} tags={bundle.tags} canEdit={myRole === 'facilitator'} meId={meId} />

      <section className="grid grid-cols-[1fr_auto] gap-3 border-t border-line-2 pt-3">
        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-[15px] font-extrabold">Εμψύχωση</h3>
          <NameGroup
            kind="participation"
            rehearsalId={rehearsal.id}
            rows={[{ entries: facilitators }]}
            meId={meId}
            members={members}
            variantOf={variantOf}
            after={
              facilitation.freeSlots > 0 && (
                <span className="text-sm text-muted">
                  {facilitation.empty ? 'Κανένα άτομο ακόμα' : `+${facilitation.freeSlots} ελεύθερη θέση`}
                </span>
              )
            }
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

      <section className="grid grid-cols-[1fr_auto] gap-3 border-t border-line-2 pt-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-[15px] font-extrabold">Ηθοποιοί — {actors.count}</h3>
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
          {actors.level !== 'ok' && (
            <p className="m-0 text-[13px] text-muted">
              Το πρόγραμμα εμψύχωσης γίνεται με {config.minActors}+ ηθοποιούς (χωρίς τους εμψυχωτές).
            </p>
          )}
          {anyOrange && (
            <p className="m-0 flex items-center gap-1.5 text-[13px] text-orange-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-orange" aria-hidden="true" />
              πορτοκαλί: είπε Ναι και στις δύο, αλλά θα έρθει μόνο στη μία
            </p>
          )}
        </div>
        <RailButton
          joined={myRole === 'actor'}
          caption="Ηθοποιός"
          label={myRole === 'actor' ? 'Δεν έρχομαι ως ηθοποιός' : 'Έρχομαι ως ηθοποιός'}
          disabled={setParticipation.isPending}
          onClick={() => toggle('actor')}
        />
      </section>

      <CleaningBox bundle={bundle} meId={meId} members={members} variantOf={variantOf} />
    </article>
  )
}
