// startsy world: other people's startups. One line in a list, a deal with one of them step by step, and what has just happened to them.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { canPromote, dealOf } from '../../../web-backend/src/world/businesses.js'
import { CITY } from '../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../web-backend/src/world/path.js'
import { api } from '../lib/api'
import { change } from './effects'
import { num } from './format'
import { pathOf } from './map'
import { sound } from './sound'
import { brief } from './steps'
import { Btn, Money, Seg, Sheet, Tag, Tile, Why } from './ui'

export const DEALS = 2 // the stage deals open with

export const byWhom = (c) => (c.game ? 'Run by the game' : c.by ? `by ${c.by}` : STAGES[c.stage].name)
export const Row = ({ c, place, me, more = byWhom(c) }) => ( // place: its number in a ranking
  <li className={`w-item ${c.id === me ? '-mx-3 bg-go/10 px-3' : ''}`}>
    <Link to={pathOf(c)} onClick={() => sound('open')} className="flex min-w-0 flex-1 items-center gap-3 self-stretch">
      {place && <span className={`tnum w-5 shrink-0 text-center font-display ${place === 1 ? 'text-gold' : 'text-muted'}`}>{place}</span>}
      <Tile biz={c.biz} hue={c.hue} dark={c.game} />
      <span className="min-w-0 flex-1"><span className="block truncate font-display leading-tight">{c.name}</span><span className="mt-0.5 block truncate text-[0.8125rem] text-muted">{more}</span></span>
      <Money n={c.value} className="shrink-0 text-[0.9375rem] font-medium" />
    </Link>
  </li>
)

// ---- a deal -----------------------------------------------------------------------------------------------------------------------------------------
const WAYS = [['buy', 'Buy'], ['sell', 'Sell'], ['promo', 'Advertise']]
const SAY = { buy: 'They supply you: what goes into your product costs less.', sell: 'You supply them, and win customers with it.', promo: 'You show each other to your customers.' }
const ways = (s, c) => WAYS.filter(([w]) => w !== 'promo' || canPromote(s.biz, c.biz))
export const matching = (s, c) => ways(s, c).find(([w]) => dealOf(w, s.biz, c.biz).fits)?.[0] // the kind of deal in which one makes exactly what the other needs
export function Deal({ c, s, toast, onClose }) { // choose the kind, see what both get, ask. The other founder has two days to sign it
  const [way, setWay] = useState(() => matching(s, c) || 'buy'), [asked, setAsked] = useState(false), d = dealOf(way, s.biz, c.biz)
  const ask = async () => { setAsked(true); sound('open'); try { await api('/world/deal', { method: 'POST', body: { id: c.id, kind: way } }); toast('shake', `Asked. ${c.name} has two days to sign.`); onClose() } catch (e) { toast('close', e.message); setAsked(false) } }
  return (
    <Sheet title={`A deal with ${c.name}`} icon={<Tile biz={c.biz} hue={c.hue} size={48} />} sub={`${brief(c.biz)}, ${CITY[c.city].name}`} onClose={onClose}>
      <Seg label="What kind of deal" value={way} onChange={setWay} options={ways(s, c)} />
      <p className="text-soft">{SAY[way]}<Why term={d.fits ? 'synergy' : 'goodwill'} /></p>
      <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="mb-1.5 text-muted">You get</dt><dd><Tag>{change(...d.mine)}</Tag></dd></div><div><dt className="mb-1.5 text-muted">They get</dt><dd><Tag>{change(...d.theirs)}</Tag></dd></div></dl>
      <p className="tnum text-sm text-muted">Lasts {d.days} days{d.fits && <span className="text-gold">, a perfect match</span>}</p>
      <Btn className="w-full" snd="" disabled={asked} data-cta="world_deal" onClick={ask}>{asked ? 'Asked' : 'Ask'}</Btn>
    </Sheet>
  )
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
