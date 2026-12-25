// /world/product: what you sell. Six products from the first cup to the big dream, the price, and what makes people love it.
import { useState } from 'react'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { BASKET, GOODS, LOCAL, SCARCE, isScarce } from '../../../../web-backend/src/world/economy.js'
import { CITY, around, calm, clock, doubled, levelCost, lineOpen, live, most, nextDouble, rates, upgradeOpen } from '../../../../web-backend/src/world/engine.js'
import { LINES, PRICES, UPGRADES } from '../../../../web-backend/src/world/numbers.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { Workshop } from '../art/rooms'
import { cheering } from '../Pictures'
import { lower, num, pct, small } from '../format'
import { sound } from '../sound'
import { upDoes, upIcon } from '../steps'
import { S, play, useWorld } from '../store'
import { Bar, Buy, Card, Icon, Money, Say, Scene, Seg, Stars, Tile, Why } from '../ui'

export const STEPS = [[1, '×1'], [10, '×10'], ['double', 'To ×2'], ['max', 'Max']]
export const howMany = (s, kind, i, step) => (step === 'max' ? most(s, kind, i) : step === 'double' ? Math.max(1, (nextDouble(s[kind][i]) || s[kind][i] + 1) - s[kind][i]) : step)
export const Doubling = ({ n }) => { // the way to the level at which the output doubles
  const to = nextDouble(n), from = [0, 25, 50, 100, 200, 300, 400, 500, 600].filter((d) => d <= n).at(-1)
  return to ? <span className="flex items-center gap-2"><Bar k={(n - from) / (to - from)} thin className="flex-1" /><span className="tnum shrink-0 text-[0.75rem] text-muted">×2 at {to}</span></span> : null
}
function Room() {
  const make = (W, H) => new Workshop(W, H)
  const draw = (R, g, t, dt) => {
    const s = S.game, r = live(s), B = BUSINESSES[s.biz]
    R.redo({ hue: s.hue, hour: clock(s.t).hour, lines: B.lines.map((l, i) => ({ icon: l.icon, on: s.line[i] > 0, open: lineOpen(s, i) })) })
    R.frame(g, t, dt, { lines: r.lines.map((l) => l && { pace: Math.min(1, 0.2 + Math.log10(1 + l.sold / 20) / 4), full: l.full }), cheer: cheering() })
  }
  return <Scene make={make} draw={draw} low={148} label="Your workshop: one station for each product" />
}
function Line({ s, i, step }) {
  const L = BUSINESSES[s.biz].lines[i], open = lineOpen(s, i), n = s.line[i], r = calm(s).lines[i], count = howMany(s, 'line', i, step)
  if (!open) return (
    <li className="w-box flex items-center gap-3 px-3 py-3" data-spot={`line-${i}`}>
      <Tile icon={L.icon} dark /><div className="min-w-0 flex-1"><p className="font-display leading-tight text-soft">{L.name}{L.what && <Why name={L.name} what={L.what} />}</p><p className="text-[0.8125rem] text-muted">{LINES[i].from > s.stage ? `Opens with ${STAGES[LINES[i].from].name}` : `Sell ${lower(BUSINESSES[s.biz].lines[i - 1].name)} first`}</p></div><Icon name="lock" className="mr-1 text-muted" />
    </li>
  )
  return (
    <li className="w-box flex items-center gap-2.5 px-2.5 py-2.5" data-spot={`line-${i}`}>
      <Tile icon={L.icon} hue={s.hue} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2"><span className="flex min-w-0 items-baseline font-display leading-tight"><span className="truncate">{L.name}</span>{L.what && <Why name={L.name} what={L.what} />}</span>{n > 0 && <span className="tnum shrink-0 text-[0.8125rem] text-muted">Lv {n}{doubled(n) > 1 && <b className="font-medium text-gold"> ×{doubled(n)}</b>}</span>}</p>
        {n ? <>
          <div className="my-1.5"><Doubling n={n} /></div>
          <p className="tnum flex flex-wrap items-center gap-x-3 text-[0.8125rem]"><span className="text-go" title="Revenue in an hour">+{num(r.rev)}</span><span className="text-soft" title="COGS in an hour">−{num(r.rev - r.gross)}</span><span className={r.full > 0.94 ? 'text-alert' : 'text-muted'}>{pct(r.full)} busy</span></p>
        </> : <p className="tnum text-[0.8125rem] text-muted"><Say>{`Sells for §${num(L.price[0])}, costs §${num(L.price[1])} a ${L.one}`}</Say></p>}
      </div>
      <Buy cost={levelCost(s, 'line', i, count)} label={n ? `+${count} level${count === 1 ? '' : 's'}` : 'Start selling'} onBuy={() => play('line', i, count)} />
    </li>
  )
}
function Basket({ s }) { // what the COGS are made of, and what each part costs today
  const env = around(s), r = calm(s), k = Math.round((r.goods - 1) * 100)
  return (
    <Card title="What goes into it" term="commodities" right={<span className={`tnum text-sm ${k > 0 ? 'text-alert' : k < 0 ? 'text-go' : 'text-soft'}`}>{k ? `${k > 0 ? '+' : '−'}${Math.abs(k)}% today` : 'As usual today'}</span>}>
      <ul className="space-y-2.5">
        {Object.entries(BASKET[s.biz]).map(([id, part]) => {
          const G = GOODS.find((g) => g.id === id), far = isScarce(env, id, s.city), p = Math.round((env.goods[id] * (far ? SCARCE : 1) - 1) * 100)
          return (
            <li key={id} className="flex items-center gap-2.5 text-sm">
              <Icon name={G.icon} className="text-muted" />
              <span className="min-w-0 flex-1">{G.name}<span className="block text-[0.8125rem] text-muted">{part}% of your COGS{LOCAL[id] && (far ? `, nobody makes it in ${CITY[s.city].name}` : `, made in ${CITY[s.city].name}`)}</span></span>
              <span className={`tnum shrink-0 ${p > 0 ? 'text-alert' : p < 0 ? 'text-go' : 'text-muted'}`}>{p ? `${p > 0 ? '+' : '−'}${Math.abs(p)}%` : 'As usual'}</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
function Pricing({ s }) {
  const L = BUSINESSES[s.biz].lines[0], r = calm(s).lines[0]
  return (
    <Card title="Price" term="pricing" spot="price" right={<span className="tnum text-sm text-soft"><Money n={r.rev / r.units} /> a {L.one}</span>}>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Pricing strategy">
        {PRICES.map((p, k) => {
          const now = k === s.price, net = rates({ ...s, price: k }, 1, false).net - calm(s).net
          return (
            <button key={p.name} type="button" aria-pressed={now} onClick={() => { if (play('price', k)) sound('buy') }} className={`w-box px-1.5 py-2.5 text-center transition-colors ${now ? 'on' : 'hover:bg-raised'}`}>
              <span className="block font-display text-[0.9375rem] leading-tight">{p.name}</span>
              <span className="block text-[0.75rem] text-muted">{k === 2 ? 'As others' : `${p.is > 0 ? '+' : '−'}${Math.round(Math.abs(p.is) * 100)}% price`}</span>
              <span className={`tnum block text-[0.75rem] ${now ? 'text-go' : net > 0 ? 'text-go' : 'text-muted'}`}>{now ? 'Yours now' : <Money n={net} plus />}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-2.5 text-[0.8125rem] text-muted">The number shows what an hour would bring compared with now. A lower price fills an empty shop, a higher one empties a full one.</p>
    </Card>
  )
}
function Rating({ s }) {
  const r = calm(s), B = BUSINESSES[s.biz], open = UPGRADES.map((_, k) => k).filter((k) => upgradeOpen(s, k)).slice(0, 4)
  return (
    <Card title="Rating" term="rating" spot="rating" right={<span className="flex items-center gap-2"><span className="tnum font-display text-lg">{r.star.toFixed(1)}</span><Stars n={r.star} /></span>}>
      <p className="mb-3 flex flex-wrap gap-x-4 text-sm text-soft"><span>{pct(r.back)} come back<Why term="repeat" /></span><span className="tnum">{s.ups.length} of {UPGRADES.length} improvements made</span></p>
      <ul className="space-y-3">
        {open.map((k) => (
          <li key={k} className="flex items-center gap-2.5"><Tile icon={upIcon(s.biz, k)} hue={s.hue} /><div className="min-w-0 flex-1"><p className="font-display leading-tight">{B.ups[k][0]}</p><p className="text-[0.8125rem] leading-snug text-muted">{B.ups[k][1]}</p><p className="text-[0.8125rem] text-go">{upDoes(s.biz, k)}</p></div><Buy cost={UPGRADES[k].cost} label="Improve" onBuy={() => play('up', k)} done="double" /></li>
        ))}
        {!open.length && <li className="text-sm text-muted">Every improvement is made. Nobody does it better.</li>}
      </ul>
    </Card>
  )
}
export default function Product() {
  const s = useWorld().game, [step, setStep] = useState(1), r = calm(s)
  return (
    <>
      <Room />
      <main className="w-page">
        <div className="flex items-center justify-between gap-3"><h1 className="font-display text-xl">{BUSINESSES[s.biz].kind}<Why name={BUSINESSES[s.biz].name} what={BUSINESSES[s.biz].what} /></h1>{s.line[0] > 4 && <Seg label="How many levels at once" value={step} onChange={setStep} options={STEPS} className="max-w-64 flex-1" />}</div>
        <p className="flex items-center gap-x-3 px-1 text-[0.8125rem] text-muted"><span><span className="text-go">+</span> revenue<Why term="revenue" /></span><span><span className="text-soft">−</span> COGS<Why term="cogs" /></span><span>in an hour</span></p>
        <ul className="space-y-2">{LINES.map((_, i) => <Line key={i} s={s} i={i} step={step} />)}</ul>
        <p className="flex flex-wrap items-center justify-center gap-x-5 text-[0.8125rem] text-muted"><span>Average order <span className="tnum text-soft"><Say>{`§${small(r.basket)}`}</Say></span><Why term="basket" /></span><span>Gross margin <span className="tnum text-soft">{pct(r.gross / Math.max(1, r.rev))}</span><Why term="margin" /></span></p>
        {s.stage > 0 && <Pricing s={s} />}
        <Rating s={s} />
        {s.stage > 0 && <Basket s={s} />}
      </main>
    </>
  )
}
