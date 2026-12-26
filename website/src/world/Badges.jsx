// startsy world: the badges of a founder. Each one makes everything 1% better for good, also in the next startup.
import { useState } from 'react'
import { goalOf } from '../../../web-backend/src/world/engine.js'
import { BADGES } from '../../../web-backend/src/world/path.js'
import { num } from './format'
import { sound } from './sound'
import { useWorld } from './store'
import { Bar, Icon, Say, Sheet } from './ui'

export default function Badges({ onClose }) {
  const s = useWorld().game, [on, setOn] = useState(() => (BADGES.find((x) => !s.me.badges.includes(x.id)) || BADGES[0]).id), b = BADGES.find((x) => x.id === on), g = goalOf(s, b), have = s.me.badges.includes(b.id)
  return (
    <Sheet title="Badges" sub={`${s.me.badges.length} of ${BADGES.length}. Each one makes everything 1% better, for good.`} onClose={onClose}>
      <div className="min-h-[4.5rem]"><p className="flex items-baseline justify-between gap-3"><span className="font-display">{b.name}</span><span className={`tnum text-[0.8125rem] ${have ? 'text-gold' : 'text-muted'}`}>{have ? 'Earned' : `${num(g.have)} of ${num(g.need)}`}</span></p><p className="text-sm text-soft"><Say>{b.say}</Say></p>{!have && <Bar k={g.have / g.need} colour="#f0bf45" thin className="mt-2" />}</div>
      <ul className="grid grid-cols-6 gap-2 sm:grid-cols-8">
        {BADGES.map((x) => { const got = s.me.badges.includes(x.id); return <li key={x.id}><button type="button" aria-pressed={on === x.id} onClick={() => { sound('open'); setOn(x.id) }} aria-label={`${x.name}${got ? ', earned' : ''}`} className={`grid aspect-square w-full place-items-center rounded-xl border transition-colors ${on === x.id ? 'border-ink' : got ? 'border-gold/50' : 'border-line'} ${got ? 'bg-gold/10 text-gold' : 'text-muted'}`}><Icon name={x.icon} size={20} /></button></li> })}
      </ul>
    </Sheet>
  )
}
