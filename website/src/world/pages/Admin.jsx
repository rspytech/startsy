// /world/admin: the company behind the business. The team, co-founders for it (/hire: Crew.jsx), the licences (/licences) and the office (/office).
import { useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import { AUTO_FROM, afterSwap, calm, clock, headDoes, levelCost, noticePay, personOf, searchCost, wageOf } from '../../../../web-backend/src/world/engine.js'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { DAY, OFFICE } from '../../../../web-backend/src/world/numbers.js'
import { PAPERS } from '../../../../web-backend/src/world/path.js'
import { Colleague, Hiring, Job, Real, called, part } from '../Crew'
import { PayCard } from '../Payout'
import { Person, cheering } from '../Pictures'
import { Office } from '../art/rooms'
import { num, pct, real } from '../format'
import { OFFICES, TEAM, chan, faceOf, nameOf, paperBy, paperName, paperWhat, upDoes } from '../steps'
import { sound } from '../sound'
import { S, can, play, useWorld } from '../store'
import { useSwitch } from '../Firms'
import { Bar, Btn, Buy, Figures, Fold, Icon, Item, Money, Part, Scene, Sheet, Switch, Tag, Tile, Why } from '../ui'

function Room() {
  const draw = (O, g, t, dt) => {
    const s = S.game
    O.redo({ hue: s.hue, hour: clock(s.t).hour, level: s.office, team: s.team, who: s.team.map((_, h) => faceOf(s, h)), papers: PAPERS.map((_, k) => { const p = s.papers.find((x) => x[0] === k); return p ? (p[1] <= s.t ? 2 : 1) : 0 }), badges: s.me.badges.length })
    O.frame(g, t, dt, { cheer: cheering() })
  }
  return <Scene make={(W, H) => new Office(W, H)} draw={draw} low={148} label="Your office with the team at their desks" />
}

// ---- the team --------------------------------------------------------------------------------------------------------------------------------
const VERDICT = ['A bad hire. They cost more than they bring.', 'Not great. Others do more for the same money.', 'Solid. Does what the job needs.', 'Good at the job.', 'A rare talent. Hold on to them.'] // by their craft, 1 to 5
const gains = (s, h) => { const [much, ...of] = TEAM[h][2](headDoes(s, h)).split(' '), what = of.join(' '); return [what[0].toUpperCase() + what.slice(1), much] } // what somebody brings: the word, how much
const Face = ({ s, h }) => <span className="w-tile" style={{ width: 44, height: 48 }}><Person id={faceOf(s, h)} apron={h ? null : undefined} /></span>
const Skill = ({ name, n }) => <li className="flex items-center justify-between gap-3 text-sm"><span className="text-soft">{name}</span><span role="img" aria-label={`${n} of 5`} className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`size-3 rounded-[3px] ${i <= n ? 'bg-ink' : 'bg-white/15'}`} />)}</span></li>
function Head({ s, h, fresh, onClose }) { // somebody who was hired. fresh: they have just come, and this is the first look at them
  const [sure, setSure] = useState(false), { toast } = useOutletContext(), level = s.team[h]
  if (!level) return null // gone, in another window or by a co-founder's hand
  const name = nameOf(s, h), title = TEAM[h][0], { skills } = personOf(s, h), [what, much] = gains(s, h), bought = (s.bought || []).filter((x) => x[0] === h && s.t - x[4] < DAY)
  if (sure) return (
    <Sheet title={`Let ${name} go?`} icon={<Face s={s} h={h} />} onClose={onClose}>
      <Figures list={[['Notice pay', `§${num(noticePay(s, h))}`, 'notice'], ['New search', `§${num(searchCost(s, h))}`, 'hiring'], ['Next level', `${afterSwap(level)}`]]} />
      <Btn tone="red" className="w-full" snd="" does="fire" onClick={() => { if (play('fire', h)) { sound('claim'); toast('person', `${name} has left.`); onClose() } else sound('no') }}>Let go</Btn>
      <Btn tone="quiet" className="w-full" onClick={onClose}>Keep</Btn>
    </Sheet>
  )
  return (
    <Sheet title={name} icon={<Face s={s} h={h} />} sub={`${title}, level ${level}`} onClose={onClose}>
      <p className="font-display text-lg leading-snug">{VERDICT[skills[0] - 1]}</p>
      <ul className="space-y-2.5">{[TEAM[h][4], 'Cool head', 'Learns fast'].map((x, i) => <Skill key={x} name={x} n={skills[i]} />)}</ul>
      <Figures list={[[what, much, '', 'text-go'], ['Salary an hour', `§${num(wageOf(s, h))}`, 'payroll']]} />
      {!fresh && h < 2 && level >= AUTO_FROM && <div className="flex min-h-11 items-center gap-3"><p className="min-w-0 flex-1"><span className="block font-display leading-tight">Buys by themselves<Why term="autopilot" /></span><span className="block text-[0.8125rem] text-muted">{h ? 'Marketing' : 'Product'} levels, for half of the profit at most</span></p>{can('auto', h) && <Switch on={s.auto[h] === 1} label={`${title} buys without asking`} onChange={(v) => play('auto', h, v ? 1 : 0)} />}</div>}
      {bought.length > 0 && <Fold name="Bought lately" right={<Money n={bought.reduce((n, x) => n + x[3], 0)} />}><ul className="space-y-2 text-sm">{bought.map(([, i, n, paid]) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0 truncate text-soft">{h ? chan(i)[0] : BUSINESSES[s.biz].lines[i].name}, {n} {n === 1 ? 'level' : 'levels'}</span><Money n={paid} /></li>)}</ul></Fold>}
      {fresh ? <Btn className="w-full" onClick={onClose}>Keep</Btn> : <Buy best className="wide" name={title} cost={levelCost(s, 'team', h)} label={`Train to level ${level + 1}`} onBuy={() => play('head', h, 1)} />}
      <Btn tone="quiet" className="w-full" does="fire" onClick={() => setSure(true)}>Let go</Btn>
    </Sheet>
  )
}
function Team({ s }) {
  const [one, setOne] = useState(null), [fresh, setFresh] = useState(false), pay = calm(s).pay, real = (h) => s.crew[h] && S.crew?.find((p) => p.h === h), p = one !== null && real(one)
  const search = (h) => { const r = play('head', h, 1); if (r) { setFresh(true); setOne(h) } return r }
  return (
    <Part does="head">
      {S.pay && <PayCard />}
      {S.seat >= 0 && <Job />}
      {!S.pay && <PayCard />}
      <header className="flex min-h-8 items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg">Team</h1>{pay > 0 && <span className="text-[0.8125rem] text-muted">Salaries <Money n={-pay} className="text-soft" /> an hour<Why term="payroll" /></span>}</header>
      <ul className="w-box w-list">
        {TEAM.map(([title, what], h) => {
          const level = s.team[h], p = real(h), cost = searchCost(s, h), look = () => { setFresh(false); setOne(h) }
          return level
            ? <Item key={h} spot={`head-${h}`} pic={p ? <Real p={p} /> : <Face s={s} h={h} />} name={title} onOpen={look} sub={p ? <><span className="block text-soft">{called(p)}, level {level}</span>Co-founder, owns {part(s.crew[h][2])}</> : `${nameOf(s, h)}, level ${level}`} right={p ? <Icon name="right" size={18} className="text-muted" /> : <span className="tnum shrink-0 text-right text-sm"><Money n={wageOf(s, h)} /><span className="block text-[0.75rem] text-muted">an hour</span></span>} />
            : <Item key={h} spot={`head-${h}`} pic={<span className="grid size-11 shrink-0 place-items-center rounded-xl border border-dashed border-line-strong text-muted"><Icon name="person" /></span>} name={title} sub={what} right={cost ? <Buy name={title} cost={cost} label="Hire" onBuy={() => search(h)} done="claim" /> : <Btn small does="head" snd="claim" onClick={() => search(h)}>Hire, free</Btn>} />
        })}
        {S.seat < 0 && <Item icon="people" hue={s.hue} name="Find a co-founder" sub="A real person runs a department with you, for a part of the company" to="/world/admin/hire" cta="world_hire" right={<Icon name="right" size={18} className="text-muted" />} />}
      </ul>
      {p ? <Colleague s={s} h={one} brings={gains(s, one)} onClose={() => setOne(null)} train={<Buy best className="wide" name={TEAM[one][0]} cost={levelCost(s, 'team', one)} label={`Train to level ${s.team[one] + 1}`} onBuy={() => play('head', one, 1)} />} />
        : one !== null && <Head s={s} h={one} fresh={fresh} onClose={() => setOne(null)} />}
    </Part>
  )
}

// ---- the licences ------------------------------------------------------------------------------------------------------------------------------
function Licences({ s }) {
  const at = (k) => s.papers.find((x) => x[0] === k)?.[1], all = PAPERS.map((_, k) => k), have = all.filter((k) => at(k) <= s.t), wait = all.filter((k) => at(k) > s.t), open = all.filter((k) => !at(k))
  const row = (k, right, more) => { const P = PAPERS[k], name = paperName(s.biz, k), does = upDoes(s.biz, P.does); return <Item key={k} spot={`paper-${k}`} icon="stamp" hue={s.hue} name={<>{name}<Why name={name} what={paperWhat(s.biz, k)} /></>} sub={<><span className="block">{P.needs && !at(k) ? P.needs : paperBy(s.biz, k)}</span>{more}{does && <span className="mt-1.5 block"><Tag>{does}</Tag></span>}</>} right={right} /> }
  return (
    <Part does="paper">
      <header className="flex min-h-8 items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg">Licences<Why term="licence" /></h1><span className="tnum text-[0.8125rem] text-muted">{have.length} of {PAPERS.length}</span></header>
      {(wait.length > 0 || open.length > 0) && (
        <ul className="w-box w-list">
          {wait.map((k) => row(k, <span className="tnum shrink-0 text-sm text-soft">{real(at(k) - s.t)}</span>, <Bar k={1 - (at(k) - s.t) / PAPERS[k].secs} thin className="mt-2" />))}
          {open.map((k, i) => row(k, <Buy name={paperName(s.biz, k)} cost={PAPERS[k].cost} label="Apply" best={!i} onBuy={() => play('paper', k)} />))}
        </ul>
      )}
      {have.length > 0 && <Fold name="Granted" right={have.length}><ul className="-my-3">{have.map((k) => row(k, <Icon name="tick" alt="Granted" className="text-go" />))}</ul></Fold>}
    </Part>
  )
}

// ---- the office: how long the team keeps going without you --------------------------------------------------------------------------------------------------------
function Place({ s }) {
  const O = OFFICE[s.office], N = OFFICE[s.office + 1]
  return (
    <Part does="office">
      <h1 className="px-1 font-display text-lg">{OFFICES[s.office]}<Why term="office" /></h1>
      <Figures list={[['Works without you', `${O.hours} real hours`], ['Speed', pct(O.pace)]]} />
      {N && <ul className="w-box w-list"><Item spot="office" icon="city" hue={s.hue} name={OFFICES[s.office + 1]} sub={<Tag>{`${N.hours} hours at ${pct(N.pace)}`}</Tag>} right={<Buy best name={OFFICES[s.office + 1]} cost={N.cost} label="Move in" onBuy={() => play('office')} done="double" />} /></ul>}
    </Part>
  )
}
// ---- several companies (founder, 2026-12-28: "a button of switching the company") --------------------------------------------------------------------
function Mine() {
  const { garage } = useWorld(), { toast } = useOutletContext(), [busy, go] = useSwitch(toast)
  return S.seat < 0 && garage.length > 0 && (
    <section><h1 className="mb-2 px-1 font-display text-lg">Your other companies</h1>
      <ul className="w-box w-list">{garage.map((x) => <Item key={x.id} pic={<Tile biz={x.biz} hue={x.hue} />} name={x.name} sub={<>Worth <Money n={x.value} />{x.crew && <span className="block">Your co-founders play on</span>}</>} right={<Btn small tone="quiet" className="shrink-0" disabled={busy} data-cta="world_switch" aria-label={`Switch to ${x.name}`} onClick={() => go(x)}>Switch</Btn>} />)}</ul>
    </section>
  )
}
export default function Admin() {
  const s = useWorld().game, { part } = useParams()
  return (
    <>
      <Room />
      <main className="w-page">{part === 'licences' ? <Licences s={s} /> : part === 'office' ? <Place s={s} /> : part === 'hire' && S.seat < 0 ? <Hiring s={s} /> : <><Mine /><Team s={s} /></>}</main>
    </>
  )
}
