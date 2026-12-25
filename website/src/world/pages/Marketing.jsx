// /world/marketing: how people hear of you. Who they are differs from city to city, so what works does too.
import { useState } from 'react'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { MINDS } from '../../../../web-backend/src/world/cities.js'
import { CROWDED, MANY, willOf } from '../../../../web-backend/src/world/economy.js'
import { CITY, MOVE, around, calm, clock, crowd, doubled, levelCost, live, rates } from '../../../../web-backend/src/world/engine.js'
import { CHANNELS } from '../../../../web-backend/src/world/numbers.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { MIND } from '../City'
import { Street } from '../art/rooms'
import { Person, cheer, cheering } from '../Pictures'
import { lower, num, pct, real, small } from '../format'
import { sound } from '../sound'
import { brief, chan } from '../steps'
import { S, play, useWorld } from '../store'
import { cacOf, ltvOf } from '../terms'
import { Btn, Buy, Card, Icon, Say, Scene, Seg, Sheet, Stat, Tile, Why } from '../ui'
import { Doubling, STEPS, howMany } from './Product'

function Room() {
  const draw = (R, g, t, dt) => {
    const s = S.game, r = live(s)
    R.redo({ hue: s.hue, hour: clock(s.t).hour, sign: BUSINESSES[s.biz].icon, chans: s.chan.map((n, j) => n > 0 && !s.off.includes(j)) })
    R.frame(g, t, dt, { minds: crowd(s).mix, pace: Math.min(1, r.paid / Math.max(1, r.come)), cheer: cheering() || s.boosts.some((b) => b[3] === 'move' && b[2] > s.t) })
  }
  return <Scene make={(W, H) => new Street(W, H)} draw={draw} low={148} label="Your marketing: what is in use is lit up" />
}
function Where({ r }) { // where the people of an average hour come from
  const back = r.want - r.come, parts = [['Pass by', r.come - r.paid, '#8d9392', 'footfall'], ['Marketing', r.paid, '#00de62', 'cac'], ['Come back', back, '#ffffff', 'repeat']]
  return (
    <Card title="Your customers" term="funnel" right={<span className="tnum shrink-0 text-sm text-soft">{num(r.want)} an hour</span>}>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">{parts.filter((p) => p[1] > 0).map(([n, v, c]) => <span key={n} style={{ flex: `${v / r.want} 0 4px`, background: c }} />)}</div>
      <ul className="mt-2 grid grid-cols-3 gap-2 text-[0.8125rem]">{parts.map(([n, v, c, term]) => <li key={n}><span className="flex items-center gap-1.5 text-muted"><i className="size-2 shrink-0 rounded-full" style={{ background: c }} />{n}<Why term={term} /></span><span className="tnum text-sm">{num(v)}</span></li>)}</ul>
    </Card>
  )
}
function People({ s, r }) { // customers by geography: who lives in each of your cities, and who of them buys
  const [at, setAt] = useState('all'), one = CITY[at], mix = one ? one.mix.map((v) => v / 100) : crowd(s).mix.map((v) => v / crowd(s).W), [open, setOpen] = useState(null), love = BUSINESSES[s.biz].love
  return (
    <Card title="Who lives there" term="segments">
      {s.at.length > 1 && <div className="-mx-1 mb-3 overflow-x-auto"><Seg label="City" value={at} onChange={setAt} options={[['all', 'All cities'], ...s.at.map((id) => [id, CITY[id].name])]} className="w-max min-w-full" /></div>}
      <div className="grid grid-cols-4 gap-1.5">
        {MINDS.map((m, k) => (
          <button key={m.id} type="button" onClick={() => { sound('open'); setOpen(k) }} className="w-box flex flex-col items-center px-1 pb-2 pt-3 text-center transition-colors hover:bg-raised">
            <Person id={k * 11 + 4} mind={k} />
            <span className="tnum mt-1.5 font-display text-lg leading-none">{pct(mix[k])}</span>
            <span className="mt-1 text-[0.75rem] leading-tight text-muted">{m.name}</span>
            <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true"><i className="block h-full origin-left rounded-full" style={{ background: MIND[k], transform: `scaleX(${mix[k]})` }} /></span>
          </button>
        ))}
      </div>
      <p className="mt-2.5 text-[0.8125rem] text-muted">{one ? one.who : s.at.length > 1 ? 'Every city decides in its own way. Pick one to see its people.' : `${CITY[s.city].name}: ${CITY[s.city].who}`}</p>
      {open !== null && (
        <Sheet title={MINDS[open].name} onClose={() => setOpen(null)}>
          <div className="flex items-center gap-4"><Person id={open * 11 + 4} mind={open} size={6} /><p className="text-soft">{MINDS[open].say}</p></div>
          <dl className="grid grid-cols-2 gap-2">
            <Stat name="Listen to" value={MINDS[open].likes} /><Stat name={`Like ${lower(brief(s.biz))}`} value={love[open] > 1.1 ? 'More than others' : love[open] < 0.9 ? 'Less than others' : 'As much as others'} /><Stat name="Live in your cities" value={pct(mix[open])} /><Stat name="Of those who come" value={pct(r.who[open])} />
          </dl>
          <Btn className="w-full" onClick={() => setOpen(null)}>Got it</Btn>
        </Sheet>
      )}
    </Card>
  )
}
function Channel({ s, r, j, step }) {
  const C = CHANNELS[j], [name, say, icon] = chan(j), n = s.chan[j], off = s.off.includes(j), count = howMany(s, 'chan', j, step)
  if (C.from > s.stage) return <li className="w-box flex items-center gap-3 px-3 py-3" data-spot={`chan-${j}`}><Tile icon={icon} dark /><div className="min-w-0 flex-1"><p className="font-display leading-tight text-soft">{name}</p><p className="text-[0.8125rem] text-muted">Opens with {STAGES[C.from].name}</p></div><Icon name="lock" className="mr-1 text-muted" /></li>
  const now = r.chans[j] || rates({ ...s, chan: s.chan.map((v, k) => (k === j ? Math.max(1, v) : v)), off: s.off.filter((x) => x !== j) }, 1, false).chans[j], times = ltvOf(r) / now.cac // what it would do, while it is off
  return (
    <li className={`w-box px-2.5 py-2.5 ${off ? 'opacity-75' : ''}`} data-spot={`chan-${j}`}>
      <div className="flex items-center gap-2.5">
        <Tile icon={icon} hue={s.hue} dark={off} />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-2"><span className="font-display leading-tight">{name}</span>{n > 0 && <span className="tnum shrink-0 text-[0.8125rem] text-muted">Lv {n}{doubled(n) > 1 && <b className="font-medium text-gold"> ×{doubled(n)}</b>}</span>}</p>
          {n > 0 ? <div className="mt-1.5"><Doubling n={n} /></div> : <p className="text-[0.8125rem] leading-snug text-muted">{say}</p>}
          {C.mind !== null && <p className="mt-1 flex items-center gap-1.5 text-[0.8125rem] text-soft"><i className="size-2 shrink-0 rounded-full" style={{ background: MIND[C.mind] }} />{MINDS[C.mind].name}</p>}
        </div>
        <Buy cost={levelCost(s, 'chan', j, count)} label={n ? `+${count} level${count === 1 ? '' : 's'}` : 'Start'} onBuy={() => play('chan', j, count)} />
      </div>
      <div className="mt-2 flex items-center gap-3 border-t border-line pt-2 text-[0.8125rem]">
        <span className={off || !n ? 'text-muted' : 'text-go'}>+{num(now.brings)} people</span>
        <span className="tnum text-soft"><Say>{`−§${num(now.cost)}`}</Say></span>
        <span className={`tnum ${times < 1 ? 'text-alert' : 'text-muted'}`}><Say>{`CAC §${small(now.cac)}`}</Say></span>
        {n > 0 && <button type="button" className="-my-2 ml-auto py-2 font-medium text-soft hover:text-ink" onClick={() => { sound('open'); play('pause', j) }}>{off ? 'Go on' : 'Pause'}</button>}
      </div>
    </li>
  )
}
function Move({ s }) { // the business's own big day
  const [name, say] = BUSINESSES[s.biz].move, wait = s.moveAt - s.t, on = s.boosts.find((b) => b[3] === 'move' && b[2] > s.t)
  if (s.stage < MOVE.from) return null
  return (
    <Card title={name} tone={on ? 'on' : ''} right={<span className="text-[0.8125rem] text-muted">Your own campaign</span>}>
      <div className="flex items-center gap-3"><Tile icon="horn" hue={s.hue} /><div className="min-w-0 flex-1"><p className="text-sm text-soft">{say}</p><p className="text-[0.8125rem] text-go">Customers ×{MOVE.mult} for {MOVE.lasts} s</p></div><Btn className="shrink-0" disabled={wait > 0} snd="" onClick={() => { if (play('move')) { sound('stage'); cheer() } }}>{on ? real(on[2] - s.t) : wait > 0 ? real(wait) : 'Start'}</Btn></div>
    </Card>
  )
}
function News({ s }) { // what nobody but the whole market decides
  const will = Math.round((willOf(around(s), s.biz, s.city) - 1) * 100), many = crowd(s).crowded > 1, at = CITY[s.city].name
  if (!will && !many) return null
  return (
    <ul className="w-box space-y-2 px-3 py-3 text-sm text-soft">
      {will !== 0 && <li className="flex items-start gap-2.5"><Icon name={will > 0 ? 'up' : 'down'} size={18} className={`mt-px ${will > 0 ? 'text-go' : 'text-alert'}`} />People in {at} buy {Math.abs(will)}% {will > 0 ? 'more' : 'less'} than usual at the moment.</li>}
      {many && <li className="flex items-start gap-2.5"><Icon name="people" size={18} className="mt-px text-alert" />{MANY} or more founders do the same in {at}, so every new customer costs {Math.round((CROWDED - 1) * 100)}% more. A smaller city is waiting.</li>}
    </ul>
  )
}
export default function Marketing() {
  const s = useWorld().game, r = calm(s), [step, setStep] = useState(1), cac = cacOf(r), ltv = ltvOf(r), ratio = cac ? ltv / cac : 0
  return (
    <>
      <Room />
      <main className="w-page">
        <Where r={r} />
        <News s={s} />
        <div className="grid grid-cols-3 gap-2">
          <Stat name="CAC" term="cac" value={cac ? `§${small(cac)}` : '–'} /><Stat name="LTV" term="ltv" value={`§${small(ltv)}`} /><Stat name="LTV : CAC" term="ratio" value={ratio ? `${small(ratio)} : 1` : '–'} tone={ratio >= 3 ? 'text-go' : ratio && ratio < 1 ? 'text-alert' : ''} />
        </div>
        <Move s={s} />
        <div className="flex items-center justify-between gap-3"><h1 className="font-display text-xl">Channels</h1>{s.chan.some((n) => n > 4) && <Seg label="How many levels at once" value={step} onChange={setStep} options={STEPS} className="max-w-64 flex-1" />}</div>
        <p className="flex items-center gap-x-3 px-1 text-[0.8125rem] text-muted"><span><span className="text-go">+</span> people</span><span><span className="text-soft">−</span> cost</span>in an hour</p>
        <ul className="space-y-2">{CHANNELS.map((_, j) => <Channel key={j} s={s} r={r} j={j} step={step} />)}</ul>
        <People s={s} r={r} />
      </main>
    </>
  )
}
