// The top 3 of the levels game (/search), at the top of the Community feed: a small podium that rises once when the
// page opens (2nd, 1st, 3rd from left to right; number one gets a gold crown). Founders and Builders each have their own.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { levelTone } from './RoleTag'
import { Avatar, useLoad } from './ui'

const ROLE = { founder: 'Founders', builder: 'Builders' }
// rank -> where it stands, how tall its block is, how big the photo is, and when it arrives
const SPOT = {
  1: { order: 'order-2', block: 'h-16', size: 52, d: 240, medal: 'text-gold' },
  2: { order: 'order-1', block: 'h-11', size: 40, d: 120, medal: 'text-[#cfd4d8]' },
  3: { order: 'order-3', block: 'h-8', size: 40, d: 0, medal: 'text-[#d9a273]' },
}

export default function Leaders() {
  const { user } = useAuth()
  const list = useLoad('/play/leaders')
  const [picked, setPicked] = useState(null)
  const d = list.data
  const tracks = ['founder', 'builder'].filter((t) => d?.[t]?.length)
  if (!tracks.length) return null
  const mine = user.roles?.length === 1 ? user.roles[0] : 'founder'
  const t = tracks.includes(picked) ? picked : tracks.includes(mine) ? mine : tracks[0]
  return (
    <section aria-labelledby="leaders-title" className="border-b border-line px-4 pb-0 pt-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="leaders-title" className="font-display text-lg text-ink">Top {ROLE[t].toLowerCase()} in the game</h2>
        <Link to="/search" data-cta="leaders_play" className="btn btn-quiet !min-h-9 shrink-0 px-4 text-sm">Play</Link>
      </div>
      {tracks.length > 1 && (
        <div className="mt-2 flex gap-1.5" role="group" aria-label="Which top 3">
          {tracks.map((x) => <button key={x} className="chip !min-h-8" aria-pressed={x === t} onClick={() => setPicked(x)}>{ROLE[x]}</button>)}
        </div>
      )}
      <ol key={t} className="mx-auto mt-3 grid max-w-sm grid-cols-3 items-end gap-2">
        {d[t].map((r) => {
          const s = SPOT[r.rank]
          return (
            <li key={r.rank} className={`flex min-w-0 flex-col items-center ${s.order}`}>
              <Link to={`/u/${r.user.username}`} className="drop-in flex min-w-0 max-w-full flex-col items-center" style={{ '--d': `${s.d + 320}ms` }}>
                {r.rank === 1 && <Crown size={18} className="crown-pop mb-1 text-gold" style={{ '--d': '760ms' }} aria-hidden="true" />}
                <span className={`rounded-full ${r.rank === 1 ? 'ring-2 ring-gold ring-offset-2 ring-offset-night' : ''}`}><Avatar user={r.user} size={s.size} /></span>
                <span className="mt-1.5 max-w-full truncate text-sm text-ink">{r.user.name || r.user.username}</span>
                <span className="tnum text-xs text-muted"><span className={`font-medium ${levelTone(r.level) || 'text-soft'}`}>L{r.level}</span> · {r.xp} pts</span>
              </Link>
              <span className={`podium-up mt-2 grid w-full place-items-center rounded-t-lg border border-b-0 border-line-strong bg-raised ${s.block}`} style={{ '--d': `${s.d}ms` }}>
                <span className={`tnum text-lg font-medium ${s.medal}`}><span className="sr-only">Number </span>{r.rank}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
