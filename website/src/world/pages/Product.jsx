// /world/product: what you sell, what you ask for it (/price), and what people say about it (/quality).
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { BASKET, GOODS, LOCAL, SCARCE, isScarce } from '../../../../web-backend/src/world/economy.js'
import { CITY, advice, around, calm, clock, doubled, gainOf, levelCost, live, most, nextDouble, rates, resale, upgradeOpen } from '../../../../web-backend/src/world/engine.js'
import { PRICES, UPGRADES } from '../../../../web-backend/src/world/numbers.js'
import { Workshop } from '../art/rooms'
import { cheering } from '../Pictures'
import { num, pct, real, small } from '../format'
import { sound } from '../sound'
import { upDoes, upIcon } from '../steps'
import { S, can, play, useWorld } from '../store'
import { Bar, Btn, Buy, Figures, Fold, Icon, Item, Money, Part, Scene, Seg, Sheet, Stars, Tag, Tile, Why } from '../ui'

// How many levels one tap buys. Marketing has the same.
export const STEPS = [[1, '×1'], [10, '×10'], ['double', 'To ×2'], ['max', 'Max']]
export const howMany = (s, kind, i, step) => (step === 'max' ? most(s, kind, i) : step === 'double' ? Math.max(1, (nextDouble(s[kind][i]) || s[kind][i] + 1) - s[kind][i]) : step)
export function Much({ step, setStep }) { // every tap on it takes the next one
  const at = STEPS.findIndex(([v]) => v === step)
  return <Btn tone="quiet" className="tiny" aria-label={`Buy ${STEPS[at][1]} at once. Change`} onClick={() => setStep(STEPS[(at + 1) % STEPS.length][0])}>Buy <span className="tnum">{STEPS[at][1]}</span><Icon name="choose" size={14} className="text-muted" /></Btn>
}
export function Doubling({ n, words }) { // the way to the level at which the output doubles
  const to = nextDouble(n), from = [0, 25, 50, 100, 200, 300, 400, 500, 600].filter((d) => d <= n).at(-1)
  return to && <span className="block"><Bar k={(n - from) / (to - from)} thin />{words && <span className="tnum mt-1.5 flex justify-between text-[0.8125rem] text-muted"><span>Doubles at level {to}</span><span>{to - n} to go</span></span>}</span>
}
export function Levels({ s, kind, i, step, setStep, name, start }) { // in the window of a product or a channel: how many, for how much, and how soon it pays back
  const n = s[kind][i], count = howMany(s, kind, i, step), cost = levelCost(s, kind, i, count), gain = gainOf(s, (x) => { x[kind][i] += count })
  return (
    <>
      {n > 4 && <Seg label="How many levels at once" value={step} onChange={setStep} options={STEPS} />}
      <Buy best className="wide" name={name} cost={cost} label={n ? `+${count} level${count === 1 ? '' : 's'}` : start} onBuy={() => play(kind, i, count)} />
      {gain > 0 && <p className="text-center text-[0.8125rem] text-muted">Pays back in {real((cost / gain) * 60)}</p>}
    </>
  )
}
function Room() {
  const make = (W, H) => new Workshop(W, H)
  const draw = (R, g, t, dt) => {
    const s = S.game, r = live(s), B = BUSINESSES[s.biz]
    R.redo({ hue: s.hue, hour: clock(s.t).hour, lines: B.lines.map((l, i) => ({ icon: l.icon, on: s.line[i] > 0, open: true })) })
    R.frame(g, t, dt, { lines: r.lines.map((l) => l && { pace: Math.min(1, 0.2 + Math.log10(1 + l.sold / 20) / 4), full: l.full }), cheer: cheering() })
  }
  return <Scene make={make} draw={draw} low={148} label="Your workshop: one station for each product" />
}

// ---- products -------------------------------------------------------------------------------------------------------------------------------------
function One({ s, i, onClose, ...much }) {
  const L = BUSINESSES[s.biz].lines[i], n = s.line[i], r = calm(s).lines[i]
  return (
    <Sheet title={L.name} icon={<Tile icon={L.icon} hue={s.hue} size={48} />} sub={n ? `Level ${n}${doubled(n) > 1 ? `, output ×${doubled(n)}` : ''}` : `Sells for §${num(L.price[0])}, costs §${num(L.price[1])} a ${L.one}`} onClose={onClose}>
      {L.what && <p className="text-soft">{L.what}</p>}
      {n > 0 && <Doubling n={n} words />}
      {n > 0 && <Figures list={[['Revenue', `§${num(r.rev)}`, 'revenue'], ['COGS', `§${num(r.rev - r.gross)}`, 'cogs'], ['In use', pct(r.full), 'capacity', r.full > 0.94 ? 'text-alert' : '']]} />}
      {r?.idle >= 1 && <p className="text-sm text-alert"><Money n={r.idle} /> an hour for empty places<Why term="capacity" /></p>}
      <Levels s={s} kind="line" i={i} name={L.name} start="Start selling" {...much} />
      {n > 1 && <div className="flex gap-2">{[1, 10].filter((k) => n > k).map((k) => <Btn key={k} tone="quiet" small className="flex-1" does="less" snd="buy" onClick={() => play('less', i, k)}>{k > 1 ? 'Sell ten' : 'Sell one level'}, <Money n={resale(s, i, k)} plus /></Btn>)}</div>}
    </Sheet>
  )
}
function Products({ s }) {
  const [step, setStep] = useState(1), [one, setOne] = useState(null), r = calm(s), B = BUSINESSES[s.biz], best = s.stage < 2 ? advice(s, s.cash).find((a) => a.do[0] === 'line')?.do[1] : undefined // after that everybody decides for themselves
  const all = B.lines.map((_, i) => i), next = s.line.indexOf(0), top = all.filter((i) => s.line[i] || i === next), rest = all.filter((i) => !top.includes(i))
  const row = (i) => {
    const L = B.lines[i], n = s.line[i], x = r.lines[i], count = howMany(s, 'line', i, step)
    return (
      <Item key={i} spot={`line-${i}`} icon={L.icon} hue={s.hue} dark={!n} name={L.name} onOpen={() => setOne(i)}
        sub={n ? <><span className="block">Level {n}, <span className={`whitespace-nowrap ${x.full > 0.94 ? 'text-alert' : ''}`}>{pct(x.full)} full</span></span><span className="mb-1.5 block">makes <Money n={x.gross} className="text-go" /> an hour</span>{x.idle >= 1 && <span className="mb-1.5 block text-alert"><Money n={x.idle} /> an hour for empty places</span>}<Doubling n={n} /></> : 'Not on sale yet'}
        right={<Buy name={L.name} label={n ? `+${count}` : 'Start'} cost={levelCost(s, 'line', i, count)} best={i === best} onBuy={() => play('line', i, count)} />} />
    )
  }
  return (
    <Part does="line">
      <header className="flex min-h-8 items-center justify-between gap-3 px-1"><h1 className="font-display text-lg">Products<Why term="capacity" /></h1>{s.line[0] > 4 && can('line') && <Much step={step} setStep={setStep} />}</header>
      <ul className="w-box w-list">{top.map(row)}</ul>
      {rest.length > 0 && <Fold name="All products" right={rest.length}><ul className="-my-3">{rest.map(row)}</ul></Fold>}
      {one !== null && <One s={s} i={one} step={step} setStep={setStep} onClose={() => setOne(null)} />}
    </Part>
  )
}

// ---- the price: choose, look what it would do, set it ------------------------------------------------------------------------------------------------------------
const more = (v, unit = '%') => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}${unit}`
const tone = (v) => (v > 0 ? 'text-go' : v < 0 ? 'text-alert' : '')
function Pricing({ s }) {
  const [k, setK] = useState(s.price), L = BUSINESSES[s.biz].lines[0], now = calm(s), then = k === s.price ? now : rates({ ...s, price: k }, 1, false), mine = k === s.price
  const net = then.net - now.net, want = Math.round((then.want / now.want - 1) * 100), star = Math.round((then.star - now.star) * 100) / 100
  return (
    <Part does="price">
      <section className="w-box space-y-3.5 px-3.5 py-3.5" data-spot="price">
        <header className="flex items-baseline justify-between gap-3"><h1 className="font-display text-lg leading-tight">{PRICES[k].name}<Why term="pricing" /></h1><span className="text-sm text-muted"><Money n={then.lines[0].rev / then.lines[0].units} className="text-lg font-medium text-ink" /> a {L.one}</span></header>
        <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Pricing strategy">
          {PRICES.map((p, i) => <button key={p.name} type="button" aria-pressed={i === k} aria-label={`${p.name}, ${p.is ? more(Math.round(p.is * 100)) : 'as others'}`} onClick={() => { sound('open'); setK(i) }} className={`w-box tnum relative min-h-11 text-center text-sm transition-colors ${i === k ? 'on' : 'text-soft hover:bg-raised'}`}>{p.is ? more(Math.round(p.is * 100)) : 'Usual'}</button>)}
        </div>
        {mine ? <p className="flex min-h-12 items-center justify-center gap-2 text-sm text-go"><Icon name="tick" size={18} />Your price now</p> : <Figures list={[['Profit', `${net < 0 ? '−' : '+'}§${num(Math.abs(net))}`, 'net', tone(net)], ['People', more(want), 'demand', tone(want)], ['Rating', more(star, ''), 'rating', tone(star)]]} />}
      </section>
      <Fold name="Per customer"><Figures list={[['Average order', `§${small(now.basket)}`, 'basket'], ['Gross margin', pct(now.gross / Math.max(1, now.rev)), 'margin']]} /></Fold>
      {!mine && can('price') && <div className="w-foot"><Btn className="flex-1" snd="buy" onClick={() => play('price', k)}>Set this price</Btn></div>}
    </Part>
  )
}

// ---- quality --------------------------------------------------------------------------------------------------------------------------------------
function Basket({ s, onClose }) { // what the COGS are made of, and what each part costs today
  const env = around(s)
  return (
    <Sheet title="What goes into it" sub="Today, compared with usual" onClose={onClose}>
      <ul className="-my-2">
        {Object.entries(BASKET[s.biz]).map(([id, part]) => { const G = GOODS.find((g) => g.id === id), far = isScarce(env, id, s.city), p = Math.round((env.goods[id] * (far ? SCARCE : 1) - 1) * 100); return <Item key={id} icon={G.icon} hue={s.hue} name={G.name} sub={`${part}% of your COGS${LOCAL[id] ? (far ? `, nobody makes it in ${CITY[s.city].name}` : `, made in ${CITY[s.city].name}`) : ''}`} right={<span className={`tnum shrink-0 ${p > 0 ? 'text-alert' : p < 0 ? 'text-go' : 'text-muted'}`}>{p ? more(p) : 'As usual'}</span>} /> })}
      </ul>
    </Sheet>
  )
}
function Quality({ s }) {
  const [basket, setBasket] = useState(false), r = calm(s), B = BUSINESSES[s.biz], open = UPGRADES.map((_, k) => k).filter((k) => upgradeOpen(s, k)).slice(0, 4), goods = Math.round((r.goods - 1) * 100)
  const up = (k, best) => <Item key={k} icon={upIcon(s.biz, k)} hue={s.hue} name={B.ups[k][0]} sub={<><span className="mb-1.5 block">{B.ups[k][1]}</span><Tag>{upDoes(s.biz, k)}</Tag></>} right={<Buy name={B.ups[k][0]} label="Improve" cost={UPGRADES[k].cost} best={best} onBuy={() => play('up', k)} done="double" />} />
  return (
    <Part does="up">
      <section className="w-box flex items-center gap-4 px-4 py-3.5" data-spot="rating"><span className="tnum font-display text-4xl leading-none">{r.star.toFixed(1)}</span><div><h1 className="leading-none"><Stars n={r.star} size={20} /><Why term="rating" /></h1><p className="mt-1.5 text-sm text-soft">{pct(r.back)} come back<Why term="repeat" /></p></div></section>
      {open.length ? <ul className="w-box w-list">{up(open[0], true)}</ul> : <p className="px-1 text-soft">Every improvement is made. Nobody does it better.</p>}
      {open.length > 1 && <Fold name="More improvements" right={`${s.ups.length} of ${UPGRADES.length} made`}><ul className="-my-3">{open.slice(1).map((k) => up(k))}</ul></Fold>}
      <ul className="w-box w-list"><Item icon={GOODS.find((g) => g.id === Object.keys(BASKET[s.biz])[0]).icon} hue={s.hue} name="What goes into it" onOpen={() => setBasket(true)} right={<><span className={`tnum text-sm ${tone(-goods)}`}>{goods ? more(goods) : 'As usual'}</span><Icon name="right" size={18} className="text-muted" /></>} /></ul>
      {basket && <Basket s={s} onClose={() => setBasket(false)} />}
    </Part>
  )
}
export default function Product() {
  const s = useWorld().game, { part } = useParams()
  return (
    <>
      <Room />
      <main className="w-page">{part === 'price' ? <Pricing s={s} /> : part === 'quality' ? <Quality s={s} /> : <Products s={s} />}</main>
    </>
  )
}
