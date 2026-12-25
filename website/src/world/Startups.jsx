// startsy world: other people's startups. One line in a list, asking for a deal, and what has just happened to them.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CITY } from '../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../web-backend/src/world/path.js'
import { api } from '../lib/api'
import { num } from './format'
import { pathOf } from './map'
import { sound } from './sound'
import { Btn, Money, Tile } from './ui'

export const DEALS = 2 // the stage deals open with

export const byWhom = (c) => (c.game ? 'Run by the game' : c.by ? `by ${c.by}` : STAGES[c.stage].name)
export const Row = ({ c, place, me, more = byWhom(c) }) => ( // place: its number in a ranking
  <Link to={pathOf(c)} className={`flex items-center gap-2.5 rounded-2xl px-1.5 py-1.5 transition-colors hover:bg-raised ${c.id === me ? 'bg-go/10' : ''}`}>
    {place && <span className={`tnum w-6 shrink-0 text-center font-display ${place === 1 ? 'text-gold' : 'text-muted'}`}>{place}</span>}
    <Tile biz={c.biz} hue={c.hue} dark={c.game} />
    <span className="min-w-0 flex-1"><span className="block truncate font-display leading-tight">{c.name}</span><span className="block truncate text-[0.8125rem] text-muted">{more}</span></span>
    <Money n={c.value} className="shrink-0 font-display text-[0.9375rem]" />
  </Link>
)
export function Ask({ id, way, toast }) { // offers a deal; the other founder has two days to sign it
  const [state, setState] = useState('')
  const ask = async () => { setState('Asked'); sound('open'); try { await api('/world/deal', { method: 'POST', body: { id, kind: way } }) } catch (e) { toast('close', e.message); setState('') } }
  return <Btn small className="shrink-0" snd="" disabled={!!state} data-cta="world_deal" onClick={ask}>{state || 'Ask'}</Btn>
}
export function newsText({ kind, name, city, what }) {
  if (kind === 'open') return `${name} has opened in ${CITY[city].name}`
  if (kind === 'stage') return `${name} has reached ${STAGES[what].name}`
  if (kind === 'raise') return `${name} has raised §${num(what)}`
  if (kind === 'city') return `${name} is in ${CITY[what].name} now`
  if (kind === 'exit') return what.how === 'ipo' ? `${name} is on the S Exchange now` : `${name} has been sold for §${num(what.value)}`
  return `${name} is number one in ${CITY[what].name}`
}
export const newsIcon = { open: 'shop', stage: 'flag', raise: 'shake', city: 'pin', exit: 'bell', first: 'crown' }
export const latest = (...lists) => [...new Map(lists.flat().map((x) => [x.n, x])).values()].sort((a, b) => b.n - a.n) // the same news can come in two answers
