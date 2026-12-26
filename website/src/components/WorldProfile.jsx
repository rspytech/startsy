// startsy world on a profile: the startup this member runs or works in, as a small model that stands out of its card, with the way to it.
// Whoever has none yet is invited, or opens one if it is their own profile.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown } from 'lucide-react'
import { api } from '../lib/api'
import { tierOf } from '../world/art/town'
import { Model, Money } from '../world/light'

export default function WorldProfile({ world: w, user, isMe }) {
  const [invited, setInvited] = useState('')
  const invite = async () => {
    setInvited('Invited')
    try { await api('/world/invite', { method: 'POST', body: { id: user.id } }) } catch (e) { setInvited(e.message) }
  }
  return (
    <section aria-label="startsy world" className="relative mt-7 min-h-40 overflow-x-clip rounded-2xl border border-line-strong bg-surface p-4 text-ink [clip-path:inset(-4rem_0_0_round_1rem)]">
      <div aria-hidden="true" className="absolute -right-9 bottom-0 w-[220px] sm:right-3"><Model me={w ? { tier: tierOf(w.stage), hue: w.hue, icon: w.icon, name: w.name } : { tier: 0, hue: 0, icon: 'chai', name: 'Your startup' }} city={w?.city || 'pune'} height={216} /></div>
      <div className="relative w-[calc(100%-9.5rem)] sm:w-[calc(100%-14rem)]">
        <p className="text-xs text-muted">In startsy world</p>
        {w ? (
          <>
            <p className="mt-0.5 break-words font-display text-lg leading-tight">{w.name}</p>
            {w.job && <p className="text-sm text-soft">{w.job}</p>}
            <p className="text-sm text-muted">{w.what} in {w.where}</p>
            <p className="tnum mt-2 text-sm text-soft">{w.step}, worth <Money n={w.value} /></p>
            {w.first && <p className="mt-1 flex items-center gap-1.5 text-sm text-gold"><Crown size={15} className="shrink-0" aria-hidden="true" />Number one in {w.where}</p>}
            <Link to={isMe ? '/world' : `/world/s/${w.at || user.username}`} data-cta="world_visit" className="btn btn-quiet mt-3 bg-surface">{isMe ? 'Open' : 'Visit'}</Link>
          </>
        ) : (
          <>
            <p className="mt-0.5 font-display text-lg leading-tight">No startup yet</p>
            <p className="mt-1 text-sm text-muted">{isMe ? 'Start with a cart and grow it into a company. It shows here.' : 'Invite them. Once they open one, you both get a head start.'}</p>
            {isMe ? <Link to="/world" data-cta="world_home" className="btn btn-go mt-3">Open one</Link>
              : invited && invited !== 'Invited' ? <p role="status" className="mt-3 text-sm text-soft">{invited}</p>
                : <button type="button" data-cta="world_invite" className="btn btn-quiet mt-3 bg-surface" disabled={!!invited} onClick={invite}>{invited || 'Invite'}</button>}
          </>
        )}
      </div>
    </section>
  )
}
