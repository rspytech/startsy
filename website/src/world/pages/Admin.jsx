// /world/admin: the company behind the business. The team, real builders for it (/hire: Crew.jsx), the licences (/licences) and the office (/office).
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BUSINESSES, FAVOURITE, LAYERS } from '../../../../web-backend/src/world/businesses.js'
import { ISSUES } from '../../../../web-backend/src/world/economy.js'
import { AUTO_FROM, FRESHER, LATE, REAL, TRAINED, TRAITS, advice, applicants, calm, clock, guard, levelCost, swapCost, wage } from '../../../../web-backend/src/world/engine.js'
import { HEADS, OFFICE } from '../../../../web-backend/src/world/numbers.js'
import { PAPERS, STAGES } from '../../../../web-backend/src/world/path.js'
import { Colleague, Hiring, Real, called } from '../Crew'
import { Person, cheering } from '../Pictures'
import { Office } from '../art/rooms'
import { num, pct, real } from '../format'
import { OFFICES, TEAM, faceOf, nameOf, paperBy, paperName, paperWhat, upDoes } from '../steps'
import { S, can, play, useWorld } from '../store'
import { Bar, Btn, Buy, Figures, Fold, Icon, Item, Money, Part, Scene, Sheet, Switch, Tag, Tile, Why } from '../ui'

function Room() {
  const draw = (O, g, t, dt) => {
    const s = S.game
    O.redo({ hue: s.hue, hour: clock(s.t).hour, level: s.office, team: s.team, who: s.who, papers: PAPERS.map((_, k) => { const p = s.papers.find((x) => x[0] === k); return p ? (p[1] <= s.t ? 2 : 1) : 0 }), badges: s.me.badges.length })
    O.frame(g, t, dt, { cheer: cheering() })
  }
  return <Scene make={(W, H) => new Office(W, H)} draw={draw} low={148} label="Your office with the team at their desks" />
}

// ---- the team --------------------------------------------------------------------------------------------------------------------------------
const SAY = { // what is good and what is dear about each kind (engine.js: TRAITS)
  steady: 'Does what was agreed, every single day. No fireworks, no surprises.',
  fresher: 'Works like three people for half a salary. From Series A on the job outgrows them, unless you pay for a course.',
  star: 'Half as good again as anybody else, and one more deal a day. Wants 40% more in a crisis, and rivals keep calling.',
  veteran: 'Has run big companies and is slow in a small one. From Series A on they are strong, and breakdowns, tax notices and lawsuits hardly happen.',
  trained: 'The same person after a course: nothing learned here is lost, and they can cope when you are big.',
}
const loves = (s, h) => LAYERS[BUSINESSES[s.biz].layer].heads.includes(h) // two departments count more than the others in every layer
const good = (s, h, k, late = s.stage >= LATE) => TRAITS[k].does[late ? 1 : 0] * (loves(s, h) ? FAVOURITE : 1)
const gains = (s, h) => { const [much, ...of] = TEAM[h][2](s.team[h] * good(s, h, s.who[h])).split(' '), what = of.join(' '); return [what[0].toUpperCase() + what.slice(1), much] } // what somebody brings: the word, how much
const Face = ({ h, k }) => <span className="w-tile" style={{ width: 44, height: 48 }}><Person id={faceOf(h, k)} apron={h ? null : undefined} /></span>
function Hire({ s, h, onClose }) { // three people have applied; when somebody has the job already: who could take over
  const level = s.team[h], who = s.who[h], cost = level ? swapCost(s, h) : levelCost(s, 'team', h), less = Math.ceil(level * 0.8)
  const list = level ? [...(who === FRESHER ? [TRAINED] : []), ...applicants(s, h).filter((k) => k !== who)] : applicants(s, h)
  return (
    <Sheet title={TEAM[h][0]} sub={level ? `Level ${level} now. Somebody new starts at ${less}` : TEAM[h][1]} onClose={onClose}>
      {loves(s, h) && <p><Tag>{`Counts ${Math.round((FAVOURITE - 1) * 100)}% more in your business`}</Tag></p>}
      <ul className="-mt-2">
        {list.map((k) => {
          const T = TRAITS[k], n = k === TRAINED ? level : level ? less : 1, name = nameOf(s, h, k)
          return (
            <Item key={T.id} pic={<Face h={h} k={k} />} name={name}
              sub={<><span className="block">{T.name}<Why name={T.name} what={SAY[T.id]} /></span><span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1"><Tag>{TEAM[h][2](n * good(s, h, k))}</Tag><span className="whitespace-nowrap">−{num(wage(h, n, k))} an hour</span></span></>}
              right={<Buy name={name} cost={cost} label={k === TRAINED ? 'Course' : 'Hire'} onBuy={() => { const r = level ? play('swap', h, k) : play('head', h, 1, k); if (r) onClose(); return r }} done="claim" />} />
          )
        })}
      </ul>
      <Link to="/world/admin/hire" className="w-btn quiet !flex" data-cta="world_hire"><Icon name="people" size={18} />Real builders</Link>
    </Sheet>
  )
}
function Head({ s, h, onClose, change }) { // everything about somebody from the town who has the job
  const level = s.team[h], k = s.who[h], [title, , , keeps] = TEAM[h], [what, much] = gains(s, h)
  return (
    <Sheet title={nameOf(s, h, k)} icon={<Face h={h} k={k} />} sub={`${title}, level ${level}`} onClose={onClose}>
      <p className="text-soft">{TRAITS[k].name}: {SAY[TRAITS[k].id]}</p>
      <Figures list={[[what, much, '', 'text-go'], ['Salary', `§${num(wage(h, level, k))}`, 'payroll'], ['Prevents', pct(guard(s, ISSUES.find((x) => x.of === h && !x.strict).id)), 'issue']]} />
      <p className="text-sm text-muted">Keeps away {keeps}.</p>
      {h < 2 && <div className="flex min-h-11 items-center gap-3"><p className="min-w-0 flex-1"><span className="block font-display leading-tight">Buys by themselves<Why term="autopilot" /></span><span className="block text-[0.8125rem] text-muted">{level < AUTO_FROM ? `From level ${AUTO_FROM}` : `${h ? 'Marketing' : 'Product'} levels, without asking`}</span></p>{level >= AUTO_FROM && can('auto', h) ? <Switch on={s.auto[h] === 1} label={`${title} buys without asking`} onChange={(v) => play('auto', h, v ? 1 : 0)} /> : <Icon name="lock" size={18} className="text-muted" />}</div>}
      <Buy best className="wide" name={title} cost={levelCost(s, 'team', h)} label="Train" onBuy={() => play('head', h, 1)} />
      <Btn tone="quiet" className="w-full" does="swap" onClick={change}>{k === FRESHER ? 'Course or change' : 'Change'}</Btn>
    </Sheet>
  )
}
function Team({ s }) {
  const [one, setOne] = useState(null), [hire, setHire] = useState(null), r = calm(s), best = advice(s, s.cash).find((a) => a.do[0] === 'head')?.do[1], next = HEADS.findIndex((x) => x.from > s.stage), real = (h) => s.who[h] === REAL && S.crew?.find((p) => p.h === h), p = one !== null && real(one)
  const together = S.seat < 0 && <ul className="w-box w-list"><Item icon="people" hue={s.hue} name="Hire a real builder" sub="From startsy. You run it together" to="/world/admin/hire" cta="world_hire" right={<Icon name="right" size={18} className="text-muted" />} /></ul>
  return (
    <Part does="head">
      <header className="flex min-h-8 items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg">Team</h1>{r.pay > 0 && <span className="text-[0.8125rem] text-muted">Salaries <Money n={-r.pay} className="text-soft" /> an hour<Why term="payroll" /></span>}</header>
      {s.stage > 1 && together /* below the team as long as Dot shows how to hire the first one */}
      <ul className="w-box w-list">
        {HEADS.map((x, h) => {
          const level = s.team[h], [title, what, brings] = TEAM[h], k = s.who[h], p = real(h)
          if (h === next) return <Item key={h} spot={`head-${h}`} icon="lock" dark name={title} sub={`Opens with ${STAGES[x.from].name}`} />
          return x.from <= s.stage && (level
            ? <Item key={h} spot={`head-${h}`} pic={p ? <Real p={p} /> : <Face h={h} k={k} />} name={title} onOpen={() => setOne(h)} sub={<><span className={`block ${p ? 'text-soft' : ''}`}>{p ? called(p) : nameOf(s, h, k)}, level {level}</span><span className="block text-go">{brings(level * good(s, h, k))}</span></>} right={<Buy name={title} cost={levelCost(s, 'team', h)} label="Train" best={h === best} onBuy={() => play('head', h, 1)} />} />
            : <Item key={h} spot={`head-${h}`} icon="person" dark name={title} sub={what} right={<Buy name={title} cost={levelCost(s, 'team', h)} label="Hire" best={h === best} onBuy={() => { setHire(h); return true }} done="open" />} />)
        })}
      </ul>
      {s.stage < 2 && together}
      {p ? <Colleague s={s} h={one} brings={gains(s, one)} onClose={() => setOne(null)} train={<Buy best className="wide" name={TEAM[one][0]} cost={levelCost(s, 'team', one)} label="Train" onBuy={() => play('head', one, 1)} />} />
        : one !== null && <Head s={s} h={one} onClose={() => setOne(null)} change={() => { setHire(one); setOne(null) }} />}
      {hire !== null && <Hire s={s} h={hire} onClose={() => setHire(null)} />}
    </Part>
  )
}

// ---- the licences ------------------------------------------------------------------------------------------------------------------------------
function Licences({ s }) {
  const at = (k) => s.papers.find((x) => x[0] === k)?.[1], all = PAPERS.map((_, k) => k), have = all.filter((k) => at(k) <= s.t), wait = all.filter((k) => at(k) > s.t), open = all.filter((k) => !at(k) && PAPERS[k].from <= s.stage), next = all.find((k) => PAPERS[k].from > s.stage)
  const row = (k, right, more) => { const P = PAPERS[k], name = paperName(s.biz, k), does = upDoes(s.biz, P.does); return <Item key={k} spot={`paper-${k}`} icon="stamp" hue={s.hue} name={<>{name}<Why name={name} what={paperWhat(s.biz, k)} /></>} sub={<><span className="block">{P.needs && !at(k) ? P.needs : paperBy(s.biz, k)}</span>{more}{does && <span className="mt-1.5 block"><Tag>{does}</Tag></span>}</>} right={right} /> }
  return (
    <Part does="paper">
      <header className="flex min-h-8 items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg">Licences<Why term="licence" /></h1><span className="tnum text-[0.8125rem] text-muted">{have.length} of {PAPERS.length}</span></header>
      {(wait.length > 0 || open.length > 0 || next !== undefined) && (
        <ul className="w-box w-list">
          {wait.map((k) => row(k, <span className="tnum shrink-0 text-sm text-soft">{real(at(k) - s.t)}</span>, <Bar k={1 - (at(k) - s.t) / PAPERS[k].secs} thin className="mt-2" />))}
          {open.map((k, i) => row(k, <Buy name={paperName(s.biz, k)} cost={PAPERS[k].cost} label="Apply" best={!i} onBuy={() => play('paper', k)} />))}
          {next !== undefined && <Item spot={`paper-${next}`} icon="lock" dark name={paperName(s.biz, next)} sub={`Opens with ${STAGES[PAPERS[next].from].name}`} />}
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
      {N && <ul className="w-box w-list"><Item spot="office" icon={N.from > s.stage ? 'lock' : 'city'} hue={s.hue} dark={N.from > s.stage} name={OFFICES[s.office + 1]} sub={N.from > s.stage ? `Opens with ${STAGES[N.from].name}` : <Tag>{`${N.hours} hours at ${pct(N.pace)}`}</Tag>} right={N.from <= s.stage && <Buy best name={OFFICES[s.office + 1]} cost={N.cost} label="Move in" onBuy={() => play('office')} done="double" />} /></ul>}
    </Part>
  )
}
export default function Admin() {
  const s = useWorld().game, { part } = useParams()
  return (
    <>
      <Room />
      <main className="w-page">{part === 'licences' ? <Licences s={s} /> : part === 'office' ? <Place s={s} /> : part === 'hire' && S.seat < 0 ? <Hiring s={s} /> : <Team s={s} />}</main>
    </>
  )
}
