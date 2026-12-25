// startsy world: one city as a card. Who lives there, how well a business suits them, who builds there and what nobody makes there yet.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CITIES, MINDS } from '../../../web-backend/src/world/cities.js'
import { CALAMITY, LOCAL, MANY, REGIONS, SCARCE, isIn, isScarce, regionOf } from '../../../web-backend/src/world/economy.js'
import { CITY, matchOf } from '../../../web-backend/src/world/engine.js'
import { lower, pct } from './format'
import { Row } from './Startups'
import { Icon, Tile, Why } from './ui'

export const MIND = ['#f4c64f', '#8fd0ea', '#e4605e', '#dcdfde'] // one colour for each kind of customer, always with their name
const MAKES = { paper: 'packaging', power: 'power', fuel: 'freight', net: 'payments' }
export const suits = (biz, id) => { const m = matchOf(biz, id); return m >= 1.04 ? ['They love it', 'text-go'] : m >= 0.985 ? ['They like it', 'text-soft'] : ['Hard to win', 'text-alert'] }
export const Mix = ({ mix }) => ( // which kinds of customers live there
  <div>
    <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">{mix.map((v, k) => <span key={k} style={{ flex: `${v} 0 0`, background: MIND[k] }} />)}</div>
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[0.8125rem]">{mix.map((v, k) => <li key={k} className="flex items-center gap-1.5 text-muted"><i className="size-2 shrink-0 rounded-full" style={{ background: MIND[k] }} />{MINDS[k].name}<span className="tnum ml-auto text-soft">{pct(v / 100)}</span></li>)}</ul>
  </div>
)
export const Cities = ({ value, onChange, more = () => '' }) => ( // every city in a list, for whoever can't use the map. more: what stands behind the name
  <label className="w-box flex items-center gap-3 px-3 py-2.5"><Icon name="search" size={18} className="text-muted" /><span className="sr-only">Go to a city</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-9 min-w-0 flex-1 bg-transparent text-soft"><option value="" disabled>Go to a city</option>
      {REGIONS.map((r) => <optgroup key={r.id} label={r.name[0].toUpperCase() + r.name.slice(1)}>{CITIES.filter((c) => regionOf[c.id] === r.id).map((c) => <option key={c.id} value={c.id}>{c.name}{more(c.id)}</option>)}</optgroup>)}
    </select>
  </label>
)
// there: { n, top } from map.js; env: how the world is at the moment, or null while nobody knows; children: what can be done here
export default function City({ id, biz, there = { n: 0, top: [] }, env, me, onClose, children }) {
  const c = CITY[id], [word, tone] = suits(biz, id), missing = env ? Object.keys(LOCAL).filter((g) => isScarce(env, g, id)) : []
  return (
    <section className="w-box space-y-3.5 px-3 py-3" aria-live="polite">
      <header className="flex items-start gap-3"><Tile icon="pin" /><div className="min-w-0 flex-1"><h2 className="font-display text-xl leading-tight">{c.name}</h2><p className="text-[0.8125rem] text-muted">{c.state}</p></div>{onClose && <button type="button" onClick={onClose} aria-label="Back to all of India" className="-m-2 grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><Icon name="close" size={18} /></button>}</header>
      <p className="text-soft">{c.who}</p>
      {env?.now.filter((x) => x.kind === 'calamity' && isIn(x.at, id)).map((x) => <p key={x.id} className={`flex items-center gap-2.5 text-sm ${CALAMITY[x.what].good ? 'text-gold' : 'text-alert'}`}><Icon name={CALAMITY[x.what].icon} size={18} />{x.title || CALAMITY[x.what].name} at the moment</p>)}
      <Mix mix={c.mix} />
      <p className="flex items-baseline justify-between gap-3 border-t border-line pt-3 text-sm"><span className="text-muted">What they say about {lower(BUSINESSES[biz].name)}<Why term="segments" /></span><span className={`shrink-0 font-display text-base ${tone}`}>{word}</span></p>
      {env?.many[id]?.includes(biz) && <p className="text-[0.8125rem] text-soft">{MANY} or more founders do the same here, so a new customer costs more than elsewhere.</p>}
      {missing.length > 0 && <p className="text-[0.8125rem] text-soft">Nobody here makes {missing.map((g) => MAKES[g]).join(', ').replace(/, ([^,]*)$/, ' or $1')} yet. A business that needs it pays {Math.round((SCARCE - 1) * 100)}% more, and whoever opens it is welcome.<Why term="commodities" /></p>}
      {there.top.length > 0 && <div className="border-t border-line pt-2"><p className="mb-1 text-[0.8125rem] text-muted">{there.n === 1 ? 'One startup is here' : `${there.n} startups are here, the biggest first`}</p>{there.top.slice(0, 3).map((x, i) => <Row key={x.id} c={x} place={i + 1} me={me} />)}</div>}
      {children}
    </section>
  )
}
