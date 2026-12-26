// startsy world: who shares a city with you. Startups that do the same there split its customers, and the better one gets more of them
// (founder, 2026-12-26). One line for a city, and behind it everybody's part and why it is like that: the price, the rating, the
// marketing, the service. The rule is in web-backend/src/world/engine.js ("How a city is split").
import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { CITY, calm, reasons, shares } from '../../../web-backend/src/world/engine.js'
import { PRICES } from '../../../web-backend/src/world/numbers.js'
import { api } from '../lib/api'
import { many, pct } from './format'
import { pathOf } from './map'
import { Bar, Btn, Fold, Icon, Item, Sheet, Tile, Why } from './ui'

const GREY = ['#dcdfde', '#9a9f9e', '#6d7271', '#4a4f4e'] // the others, the strongest one the brightest
const REASONS = [ // what a customer notices, where it is changed, and how it reads
  ['price', 'Price', { page: 'product', spot: 'price' }, 'Change the price', (c) => PRICES[c.price].name],
  ['star', 'Rating', { page: 'product', spot: 'rating' }, 'Improve the rating', (c) => c.star.toFixed(1)],
  ['ads', 'Marketing', { page: 'marketing', spot: 'chan-0' }, 'Do more marketing', (c) => pct(c.ads)],
  ['serve', 'Served', { page: 'product', spot: 'line-0' }, 'Serve more people', (c) => pct(c.serve)],
]

export function Rival({ s, x, name = CITY[x.city].name, sub = `Against ${x.name}${x.n > 1 ? ` and ${x.n - 1} more` : ''}`, icon = 'pin' }) { // one city we share, and the window behind it
  const [open, setOpen] = useState(false)
  return (
    <>
      <Item icon={icon} hue={s.hue} name={name} sub={<><span className="mb-1.5 block truncate">{sub}</span><Bar k={x.share} thin /></>} onOpen={() => setOpen(true)} right={<span className={`tnum shrink-0 font-display text-xl ${x.first ? 'text-go' : ''}`}>{pct(x.share)}</span>} />
      {open && <Duel s={s} city={x.city} onClose={() => setOpen(false)} />}
    </>
  )
}
export function Competition({ s }) { // on Marketing, Customers: the cities where we could win the most first
  const list = shares(s).sort((a, b) => a.share - b.share), alone = s.at.filter((c) => !list.some((x) => x.city === c))
  if (s.stage < 2) return null // before that nobody competes with a startup
  return (
    <section className="w-box" data-spot="market">
      <header className="px-3.5 pt-3.5"><h2 className="font-display text-lg leading-tight">Competition<Why term="share" /></h2></header>
      <ul className="w-list">{list.slice(0, 3).map((x) => <Rival key={x.city} s={s} x={x} />)}{!list.length && <Item icon="crown" hue={1} name={alone.length > 1 ? 'No rival in any of your cities' : `The only one in ${CITY[s.city].name}`} sub="Every customer there is yours" />}</ul>
      {list.length > 3 && <Fold bare name="More cities" right={list.length - 3}><ul className="-my-3">{list.slice(3).map((x) => <Rival key={x.city} s={s} x={x} />)}</ul></Fold>}
    </section>
  )
}

function Duel({ s, city, onClose }) {
  const { show } = useOutletContext(), [list, setList] = useState(null), [error, setError] = useState(''), x = shares(s).find((c) => c.city === city)
  useEffect(() => { api(`/world/market?city=${city}`).then((r) => setList(r.list), (e) => setError(e.message)) }, [city])
  if (!x) return null
  const r = calm(s), me = { biz: s.biz, price: s.price, star: r.star, ads: r.ads / Math.max(1, r.gross), serve: r.served / r.want }, them = list?.[1], why = them && reasons(me, them, city)
  const all = (list || []).slice(1).map((c) => ({ ...c, part: (1 - x.share) * c.part })), rest = all.slice(3), others = rest.length > 1 ? [...all.slice(0, 3), { id: 'rest', name: `${rest.length} more`, part: rest.reduce((n, c) => n + c.part, 0) }] : all, go = (to) => { onClose(); show(to) }
  const weak = why && REASONS.filter(([k]) => why[k] < 0.97).sort((a, b) => why[a[0]] - why[b[0]])[0], tone = (v) => (v > 1.03 ? 'text-go' : v < 0.97 ? 'text-alert' : 'text-ink')
  return (
    <Sheet title={`Customers in ${CITY[city].name}`} icon={<Tile icon="people" hue={s.hue} size={48} />} sub={`${many(x.n + 1, 'startup')} like yours share them`} onClose={onClose}>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden="true"><i className="bg-go" style={{ flex: `${x.share} 0 4px` }} />{(others.length ? others : [{ id: 'all', part: 1 - x.share }]).map((c, i) => <i key={c.id} style={{ flex: `${c.part} 0 4px`, background: GREY[Math.min(i, 3)] }} />)}</div>
      <ul className="-my-1 text-sm">
        <li className="flex min-h-9 items-center gap-2.5"><i className="size-2 shrink-0 rounded-full bg-go" /><span className="min-w-0 flex-1 truncate">{s.name}</span><b className="tnum font-medium">{pct(x.share)}</b></li>
        {others.map((c, i) => { const In = c.biz ? Link : 'span'; return <li key={c.id}><In {...(c.biz && { to: pathOf(c) })} className="flex min-h-9 items-center gap-2.5 text-soft hover:text-ink"><i className="size-2 shrink-0 rounded-full" style={{ background: GREY[Math.min(i, 3)] }} /><span className="min-w-0 flex-1 truncate">{c.name}{c.game && <span className="text-muted">, run by the game</span>}</span><span className="tnum">{pct(c.part)}</span></In></li> })}
      </ul>
      {error ? <p className="text-sm text-alert">{error}</p> : !why ? <p className="min-h-44 text-sm text-muted">{list ? 'They have just closed.' : 'Looking at what they do.'}</p> : (
        <div className="pt-3">
          <p className="flex items-end gap-2 border-b border-line pb-1.5 text-[0.8125rem] text-muted"><span className="flex-1">What decides<Why term="share" /></span><span className="w-20 text-right">You</span><span className="w-20 truncate text-right">{them.name}</span><span className="w-4" /></p>
          <ul>{REASONS.map(([k, name, to, , of]) => <li key={k} className="border-b border-line"><button type="button" onClick={() => go(to)} className="tnum flex min-h-11 w-full items-center gap-2 text-left text-sm hover:text-go"><span className="flex-1">{name}</span><span className={`w-20 text-right font-medium ${tone(why[k])}`}>{of(me)}</span><span className="w-20 text-right text-soft">{of(them)}</span><Icon name="right" size={16} className="text-muted" /></button></li>)}</ul>
        </div>
      )}
      {why && !weak && <p className="flex items-center gap-2.5 text-sm text-gold"><Icon name="crown" size={18} />Nobody there is better than you</p>}
      {why && <Btn className="w-full" onClick={() => (weak ? go(weak[2]) : onClose())}>{weak ? weak[3] : 'Got it'}</Btn>}
    </Sheet>
  )
}
