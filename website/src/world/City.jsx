// startsy world: one city as a card. How well a business suits it, and behind a tap who lives there, who builds there and what nobody makes there yet.
import { CITIES, MINDS } from '../../../web-backend/src/world/cities.js'
import { CALAMITY, LOCAL, REGIONS, SCARCE, isIn, isScarce, regionOf } from '../../../web-backend/src/world/economy.js'
import { CITY, matchOf } from '../../../web-backend/src/world/engine.js'
import { Link } from 'react-router-dom'
import { lower, many, pct } from './format'
import { Row } from './Startups'
import { brief } from './steps'
import { Fold, Icon, Tile, Why } from './ui'

export const MIND = ['#f4c64f', '#8fd0ea', '#e4605e', '#dcdfde'] // one colour for each kind of customer, always with their name
const MAKES = { paper: 'packaging', power: 'power', fuel: 'freight', net: 'payments' }
export const suits = (biz, id) => { const m = matchOf(biz, id); return m >= 1.04 ? ['They love it', 'text-go'] : m >= 0.985 ? ['They like it', 'text-soft'] : ['Hard to win', 'text-alert'] }
export const Mix = ({ mix }) => ( // which kinds of customers live there
  <div>
    <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">{mix.map((v, k) => <span key={k} style={{ flex: `${v} 0 0`, background: MIND[k] }} />)}</div>
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[0.8125rem]">{mix.map((v, k) => <li key={k} className="flex items-center gap-1.5 text-muted"><i className="size-2 shrink-0 rounded-full" style={{ background: MIND[k] }} />{MINDS[k].name}<span className="tnum ml-auto text-soft">{pct(v / 100)}</span></li>)}</ul>
  </div>
)
export const Cities = ({ value, onChange, more = () => '', className = '' }) => ( // every city in a list, for whoever can't use the map. more: what stands behind the name
  <label className={`w-pick ${className}`}><span className="sr-only">Go to a city</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}><option value="" disabled>Go to a city</option>
      {REGIONS.map((r) => <optgroup key={r.id} label={r.name[0].toUpperCase() + r.name.slice(1)}>{CITIES.filter((c) => regionOf[c.id] === r.id).map((c) => <option key={c.id} value={c.id}>{c.name}{more(c.id)}</option>)}</optgroup>)}
    </select><Icon name="open" size={16} />
  </label>
)
// there: { n, top, same } from map.js, here: we are one of them; env: how the world is at the moment, or null while nobody knows; action: the one button; ranks: with a way to the ranking
export default function City({ id, biz, there = { n: 0, top: [] }, here, env, me, onClose, action, ranks, children }) {
  const c = CITY[id], rivals = here ? 0 : there.same?.[biz], [word, tone] = suits(biz, id), missing = env ? Object.keys(LOCAL).filter((g) => isScarce(env, g, id)) : []
  return (
    <section className="w-box" aria-live="polite">
      <div className="flex items-center gap-3 py-2.5 pl-3 pr-2">
        <Tile icon="pin" />
        <div className="min-w-0 flex-1"><h2 className="truncate font-display text-lg leading-tight">{c.name}</h2><p className={`text-[0.8125rem] ${tone}`}>{word}<Why name={`${word}: ${lower(brief(biz))} in ${c.name}`} what={c.who} /></p></div>
        {action}
        {onClose && <button type="button" onClick={onClose} aria-label="Back to all of India" className="grid size-10 shrink-0 place-items-center text-muted hover:text-ink"><Icon name="close" size={18} /></button>}
      </div>
      {env?.now.filter((x) => x.kind === 'calamity' && isIn(x.at, id)).map((x) => <p key={x.id} className={`flex items-center gap-2.5 px-4 pb-3 text-sm ${CALAMITY[x.what].good ? 'text-gold' : 'text-alert'}`}><Icon name={CALAMITY[x.what].icon} size={18} />{x.title || CALAMITY[x.what].name}</p>)}
      {!here && there.same && <p className="flex items-center gap-2.5 px-4 pb-3 text-sm text-soft"><Icon name={rivals ? 'people' : 'crown'} size={18} className={rivals ? 'text-muted' : 'text-gold'} /><span>{rivals ? `${many(rivals, 'startup like yours is', 'startups like yours are')} here already` : 'Nobody does this here yet'}<Why term="share" /></span></p>}
      {children}
      <Fold bare name="Who lives here"><Mix mix={c.mix} /></Fold>
      <Fold bare name="Startups here" right={there.n}>
        {there.top.length > 0 && <ol className="-mt-2">{there.top.slice(0, 3).map((x, i) => <Row key={x.id} c={x} place={i + 1} me={me} />)}</ol>}
        {missing.length > 0 && <p className="pt-2 text-[0.8125rem] text-soft">Nobody here makes {missing.map((g) => MAKES[g]).join(', ').replace(/, ([^,]*)$/, ' or $1')} yet. Whoever needs it pays {Math.round((SCARCE - 1) * 100)}% more.<Why term="commodities" /></p>}
        {ranks && <Link to={`/world/ranks?of=city&city=${id}`} className="w-btn quiet small mt-3 !flex">See the ranking</Link>}
      </Fold>
    </section>
  )
}
