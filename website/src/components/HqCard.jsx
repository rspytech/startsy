// The HQ cards on a profile (docs/hq/DESIGN.md): a solid dark card for a founder's startup, a smaller
// "Building at" card for each team a builder is on, and "Set up HQ" on a founder's own profile with no HQ yet.
// Visitors see the public part only (no goal, progress or open/review numbers; the server leaves them out).
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { api } from '../lib/api'
import { STAGES } from '../lib/format'
import { useLoad } from './ui'

export function HqLogo({ hq, size = 44 }) {
  const style = { width: size, height: size }
  if (hq.logoUrl) return <img src={hq.logoUrl} alt="" style={style} className="shrink-0 rounded-xl object-cover" />
  return <span aria-hidden="true" style={style} className="grid shrink-0 place-items-center rounded-xl bg-[#0A0A0A] ring-1 ring-inset ring-white/15 font-display text-xl text-[#1FD65C]">{hq.name.trim()[0]?.toUpperCase()}</span>
}

export function ProgressBar({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${done} of ${total} done this week`}
      className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-[#1FD65C] transition-[width] duration-300" style={{ width: `${pct}%` }} />
    </div>
  )
}

function Faces({ team }) {
  return (
    <ul className="flex -space-x-2">
      {team.slice(0, 5).map((m) => (
        <li key={m.id}>
          <Link to={`/u/${m.username}`} title={`${m.name || m.username}${m.title ? `, ${m.title}` : ''}`} className="block rounded-full ring-2 ring-surface">
            {m.avatarUrl
              ? <img src={m.avatarUrl} alt="" className="size-8 rounded-full object-cover" />
              : <span className="grid size-8 place-items-center rounded-full bg-raised text-xs font-medium text-ink">{(m.name || m.username)[0].toUpperCase()}</span>}
            <span className="sr-only">{m.name || m.username}{m.title ? `, ${m.title}` : ''}</span>
          </Link>
        </li>
      ))}
      {team.length > 5 && <li className="grid size-8 place-items-center rounded-full bg-raised text-xs font-medium text-ink ring-2 ring-surface">+{team.length - 5}</li>}
    </ul>
  )
}

function FounderCard({ card }) {
  const { hq, team, stats, viewer, shippedCount } = card
  const people = `${team.length} ${team.length === 1 ? 'person' : 'people'}`
  return (
    <section aria-label={`${hq.name} HQ`} className="mt-5 rounded-2xl border border-line-strong bg-surface p-4 text-ink sm:p-5">
      <div className="flex items-center gap-3">
        <HqLogo hq={hq} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight">{hq.name}</p>
          {hq.oneLiner && <p className="truncate text-sm text-muted">{hq.oneLiner}</p>}
        </div>
        {hq.stage && <span className="shrink-0 inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs font-medium leading-none text-soft">{STAGES[hq.stage]}</span>}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Faces team={team} />
        <p className="text-sm text-soft">{people} · Build Week {hq.week}</p>
      </div>
      {viewer === 'member' && stats && (
        <div className="mt-4">
          <p className="flex justify-between gap-3 text-sm"><span className="truncate">{hq.goal || 'No goal set for this week'}</span><span className="tnum shrink-0 text-muted">{stats.weekShipped}/{stats.weekTotal}</span></p>
          <div className="mt-1.5"><ProgressBar done={stats.weekShipped} total={stats.weekTotal} /></div>
        </div>
      )}
      <p className="tnum mt-4 text-sm text-soft">
        {viewer === 'member' && stats ? <><b className="text-ink">{stats.open}</b> open · <b className="text-ink">{stats.inReview}</b> in review · </> : null}
        <b className="text-ink">{shippedCount}</b> shipped
      </p>
      {viewer === 'member' && (
        <Link to={`/hq/${hq.id}`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1FD65C] px-5 font-display text-[#0A0A0A] hover:bg-[#19c152]">
          Open HQ <ArrowRight size={18} aria-hidden="true" />
        </Link>
      )}
    </section>
  )
}

function BuildingAt({ card }) {
  return (
    <section aria-label={`Building at ${card.hq.name}`} className="mt-3 flex items-center gap-3 rounded-2xl border border-line-strong bg-surface p-3 text-ink">
      <HqLogo hq={card.hq} size={40} />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted">Building at</p>
        <p className="truncate font-display">{card.hq.name}{card.title && <span className="font-sans text-sm text-muted"> · {card.title}</span>}</p>
      </div>
      {card.viewer === 'member' && <Link to={`/hq/${card.hq.id}`} className="shrink-0 rounded-full bg-[#1FD65C] px-4 py-2 font-display text-sm text-[#0A0A0A] hover:bg-[#19c152]">Open HQ</Link>}
    </section>
  )
}

function SetUp() {
  return (
    <section className="mt-5 rounded-2xl border border-[#1FD65C]/40 bg-surface p-4 sm:p-5">
      <p className="font-display text-lg text-ink">Run your startup from here.</p>
      <p className="mt-1 text-soft">Add your team, assign work, get a weekly report.</p>
      <Link to="/hq/new" className="btn btn-go mt-4">Set up HQ</Link>
    </section>
  )
}

export default function HqCards({ username, isMe, isFounder }) {
  const { data } = useLoad(() => api(`/users/${encodeURIComponent(username)}/hq`), [username])
  if (!data) return null
  const own = data.cards.find((c) => c.isOwner)
  const others = data.cards.filter((c) => !c.isOwner)
  return (
    <>
      {own ? <FounderCard card={own} /> : isMe && isFounder ? <SetUp /> : null}
      {others.map((c) => <BuildingAt key={c.hq.id} card={c} />)}
    </>
  )
}
