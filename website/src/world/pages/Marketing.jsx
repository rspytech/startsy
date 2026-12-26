// /world/marketing: how people hear of you, and who they are (/customers). That differs from city to city, so what works does too.
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { MINDS } from '../../../../web-backend/src/world/cities.js'
import { CROWDED, MANY, willOf } from '../../../../web-backend/src/world/economy.js'
import { CITY, MOVE, advice, around, calm, clock, crowd, doubled, levelCost, live, rates } from '../../../../web-backend/src/world/engine.js'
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
import { Btn, Buy, Figures, Fold, Icon, Item, Pick, Scene, Sheet, Tile, Why } from '../ui'
import { Doubling, Levels, Much, howMany } from './Product'

function Room() {
  const draw = (R, g, t, dt) => {
    const s = S.game, r = live(s)
    R.redo({ hue: s.hue, hour: clock(s.t).hour, sign: BUSINESSES[s.biz].icon, chans: s.chan.map((n, j) => n > 0 && !s.off.includes(j)) })
    R.frame(g, t, dt, { minds: crowd(s).mix, pace: Math.min(1, r.paid / Math.max(1, r.come)), cheer: cheering() || s.boosts.some((b) => b[3] === 'move' && b[2] > s.t) })
  }
  return <Scene make={(W, H) => new Street(W, H)} draw={draw} low={148} label="Your marketing: what is in use is lit up" />
}
const Mind = ({ k }) => <span className="inline-flex items-center gap-1.5"><i className="size-2 shrink-0 rounded-full" style={{ background: MIND[k] }} />{MINDS[k].name}</span>

// ---- channels ----------------------------------------------------------------------------------------------------------------------------------------
const wouldBe = (s, r, j) => r.chans[j] || rates({ ...s, chan: s.chan.map((v, k) => (k === j ? Math.max(1, v) : v)), off: s.off.filter((x) => x !== j) }, 1, false).chans[j] // what it would do, while it is off
function One({ s, j, onClose, ...much }) {
  const [name, say, icon] = chan(j), C = CHANNELS[j], r = calm(s), n = s.chan[j], off = s.off.includes(j), now = wouldBe(s, r, j), times = ltvOf(r) / now.cac
  return (
    <Sheet title={name} icon={<Tile icon={icon} hue={s.hue} size={48} dark={off} />} sub={n ? `Level ${n}${doubled(n) > 1 ? `, brings ×${doubled(n)}` : ''}${off ? ', paused' : ''}` : 'New'} onClose={onClose}>
      <p className="text-soft">{say}</p>
      {n > 0 && <Doubling n={n} words />}
      <Figures list={[['People', `+${num(now.brings)}`, 'demand'], ['Cost', `§${num(now.cost)}`, 'opex'], ['CAC', `§${small(now.cac)}`, 'cac', times < 1 ? 'text-alert' : '']]} />
      {C.mind !== null && <p className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">Speaks to</span><Mind k={C.mind} /></p>}
      <Levels s={s} kind="chan" i={j} name={name} start="Start" {...much} />
      {n > 0 && <Btn tone="quiet" className="w-full" onClick={() => play('pause', j)}>{off ? 'Go on' : 'Pause'}</Btn>}
    </Sheet>
  )
}
function Move({ s }) { // the business's own big day
  const [name] = BUSINESSES[s.biz].move, wait = s.moveAt - s.t, on = s.boosts.find((b) => b[3] === 'move' && b[2] > s.t)
  if (s.stage < MOVE.from) return null
  return (
    <ul className={`w-box w-list ${on ? 'on' : ''}`}>
      <Item icon="horn" hue={s.hue} name={name} sub={`Customers ×${MOVE.mult} for ${MOVE.lasts} s`} right={<Btn small tone={wait > 0 ? 'quiet' : ''} disabled={wait > 0} snd="" onClick={() => { if (play('move')) { sound('stage'); cheer() } }}>{on ? real(on[2] - s.t) : wait > 0 ? real(wait) : 'Start'}</Btn>} />
    </ul>
  )
}
function Channels({ s }) {
  const [step, setStep] = useState(1), [one, setOne] = useState(null), r = calm(s), open = CHANNELS.map((_, j) => j).filter((j) => CHANNELS[j].from <= s.stage), next = CHANNELS.findIndex((c) => c.from > s.stage)
  const best = s.stage >= MOVE.from && s.moveAt <= s.t ? -1 : advice(s, s.cash).find((a) => a.do[0] === 'chan')?.do[1] // while the campaign is ready, that is the one green button
  const [top] = useState(() => [...open].sort((a, b) => wouldBe(s, r, b).brings - wouldBe(s, r, a).brings).slice(0, 3).sort((a, b) => a - b)) // the three that bring the most; they keep their place while the page is open
  const row = (j) => {
    const [name, say, icon] = chan(j), n = s.chan[j], off = s.off.includes(j), count = howMany(s, 'chan', j, step)
    return (
      <Item key={j} spot={`chan-${j}`} icon={icon} hue={s.hue} dark={off} name={name} onOpen={() => setOne(j)}
        sub={n ? <><span className="mb-1.5 flex justify-between gap-2"><span>Level {n}</span><span className={off ? '' : 'text-go'}>{off ? 'Paused' : `+${num(r.chans[j].brings)}`}</span></span><Doubling n={n} /></> : say}
        right={<Buy name={name} label={n ? `+${count}` : 'Start'} cost={levelCost(s, 'chan', j, count)} best={j === best} onBuy={() => play('chan', j, count)} />} />
    )
  }
  const locked = next >= 0 && <Item spot={`chan-${next}`} icon="lock" dark name={chan(next)[0]} sub={`Opens with ${STAGES[CHANNELS[next].from].name}`} />, rest = open.filter((j) => !top.includes(j))
  return (
    <>
      <Move s={s} />
      <header className="flex min-h-8 items-center justify-between gap-3 px-1"><h1 className="text-sm text-muted">People an hour<Why term="demand" /></h1>{s.chan.some((n) => n > 4) && <Much step={step} setStep={setStep} />}</header>
      <ul className="w-box w-list">{top.map(row)}{!rest.length && locked}</ul>
      {rest.length > 0 && <Fold name="More channels" right={rest.length}><ul className="-my-3">{rest.map(row)}{locked}</ul></Fold>}
      {one !== null && <One s={s} j={one} step={step} setStep={setStep} onClose={() => setOne(null)} />}
    </>
  )
}

// ---- customers ---------------------------------------------------------------------------------------------------------------------------------------
function News({ s }) { // what nobody but the whole market decides
  const will = Math.round((willOf(around(s), s.biz, s.city) - 1) * 100), many = crowd(s).crowded > 1, at = CITY[s.city].name
  if (!will && !many) return null
  return (
    <ul className="w-box space-y-2 px-3.5 py-3 text-sm text-soft">
      {will !== 0 && <li className="flex items-start gap-2.5"><Icon name={will > 0 ? 'up' : 'down'} size={18} className={`mt-px ${will > 0 ? 'text-go' : 'text-alert'}`} />{at} buys {Math.abs(will)}% {will > 0 ? 'more' : 'less'} at the moment</li>}
      {many && <li className="flex items-start gap-2.5"><Icon name="people" size={18} className="mt-px text-alert" />{MANY} or more do the same in {at}: a new customer costs {Math.round((CROWDED - 1) * 100)}% more</li>}
    </ul>
  )
}
function From({ r }) { // where the people of an average hour come from
  const parts = [['Pass by', r.come - r.paid, '#8d9392', 'footfall'], ['Marketing', r.paid, '#00de62', 'cac'], ['Come back', r.want - r.come, '#ffffff', 'repeat']]
  return (
    <section className="w-box space-y-3 px-3.5 py-3.5">
      <header className="flex items-baseline justify-between gap-3"><h1 className="font-display text-lg leading-tight">Customers<Why term="funnel" /></h1><span className="tnum text-sm text-soft">{num(r.want)} an hour</span></header>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">{parts.filter((p) => p[1] > 0).map(([n, v, c]) => <span key={n} style={{ flex: `${v / r.want} 0 4px`, background: c }} />)}</div>
      <ul className="grid grid-cols-3 gap-2 text-[0.8125rem]">{parts.map(([n, v, c, term]) => <li key={n}><span className="flex items-center gap-1.5 whitespace-nowrap text-muted"><i className="size-2 shrink-0 rounded-full" style={{ background: c }} />{n}<Why term={term} /></span><span className="tnum text-base">{pct(v / r.want)}</span></li>)}</ul>
    </section>
  )
}
function Kind({ s, k, share, onClose }) {
  const love = BUSINESSES[s.biz].love[k], M = MINDS[k]
  return (
    <Sheet title={M.name} icon={<Person id={k * 11 + 4} mind={k} size={4} />} sub={`${pct(share)} of the people there`} onClose={onClose}>
      <p className="text-soft">{M.say}</p>
      <dl className="space-y-2.5 text-sm">{[['Listen to', M.likes], [`Like ${lower(brief(s.biz))}`, love > 1.1 ? 'More than others' : love < 0.9 ? 'Less than others' : 'As much as others'], ['Of your customers', pct(calm(s).who[k])]].map(([n, v]) => <div key={n} className="flex justify-between gap-4"><dt className="text-muted">{n}</dt><dd className="text-right">{v}</dd></div>)}</dl>
      <Btn className="w-full" onClick={onClose}>Got it</Btn>
    </Sheet>
  )
}
function People({ s }) { // customers by geography: who lives in each of your cities
  const [at, setAt] = useState('all'), [open, setOpen] = useState(null), C = crowd(s), one = CITY[at], mix = one ? one.mix.map((v) => v / 100) : C.mix.map((v) => v / C.W)
  return (
    <section className="w-box space-y-3.5 px-3.5 py-3.5">
      <header className="flex min-h-9 items-center justify-between gap-3"><h2 className="font-display text-lg leading-tight">Who they are<Why term="segments" /></h2>{s.at.length > 1 && <Pick label="City" value={at} onChange={setAt} options={[['all', 'All cities'], ...s.at.map((id) => [id, CITY[id].name])]} />}</header>
      <div className="grid grid-cols-4 gap-1.5">
        {MINDS.map((m, k) => (
          <button key={m.id} type="button" onClick={() => { sound('open'); setOpen(k) }} className="flex flex-col items-center rounded-xl px-1 pb-1.5 pt-2 text-center transition-colors hover:bg-raised">
            <Person id={k * 11 + 4} mind={k} />
            <span className="tnum mt-1.5 text-lg font-medium leading-none">{pct(mix[k])}</span>
            <span className="mt-1 text-[0.8125rem] leading-tight text-muted">{m.name}</span>
          </button>
        ))}
      </div>
      {open !== null && <Kind s={s} k={open} share={mix[open]} onClose={() => setOpen(null)} />}
    </section>
  )
}
function Customers({ s }) {
  const r = calm(s), cac = cacOf(r), ltv = ltvOf(r), ratio = cac ? ltv / cac : 0
  return (
    <>
      <News s={s} />
      <From r={r} />
      {cac > 0 && <Fold name={<span className="flex items-center gap-2"><i className={`size-2 rounded-full ${ratio >= 3 ? 'bg-go' : ratio < 1 ? 'bg-alert' : 'bg-gold'}`} />A customer brings {small(ratio)}× their cost</span>}><Figures list={[['CAC', `§${small(cac)}`, 'cac'], ['LTV', `§${small(ltv)}`, 'ltv'], ['LTV : CAC', `${small(ratio)}`, 'ratio']]} /></Fold>}
      <People s={s} />
    </>
  )
}
export default function Marketing() {
  const s = useWorld().game, { part } = useParams()
  return (
    <>
      <Room />
      <main className="w-page">{part === 'customers' ? <Customers s={s} /> : <Channels s={s} />}</main>
    </>
  )
}
