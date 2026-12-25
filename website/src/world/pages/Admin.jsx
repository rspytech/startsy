// /world/admin: the company behind the business. The team, the licences, the office, and what you have achieved.
import { useState } from 'react'
import { BUSINESSES, FAVOURITE, LAYERS } from '../../../../web-backend/src/world/businesses.js'
import { ISSUES } from '../../../../web-backend/src/world/economy.js'
import { AUTO_FROM, FRESHER, LATE, TRAINED, TRAITS, applicants, calm, clock, goalOf, guard, levelCost, swapCost } from '../../../../web-backend/src/world/engine.js'
import { HEADS, OFFICE, PAY_GROW } from '../../../../web-backend/src/world/numbers.js'
import { BADGES, PAPERS, STAGES } from '../../../../web-backend/src/world/path.js'
import { Person, cheering } from '../Pictures'
import { Office } from '../art/rooms'
import { num, pct, real } from '../format'
import { sound } from '../sound'
import { OFFICES, TEAM, faceOf, nameOf, paperBy, paperName, paperWhat, upDoes } from '../steps'
import { S, play, useWorld } from '../store'
import { Bar, Btn, Buy, Card, Icon, Money, Say, Scene, Sheet, Tile, Why } from '../ui'

const salary = (h, level, k) => ((HEADS[h].pay * (PAY_GROW ** level - 1)) / (PAY_GROW - 1)) * TRAITS[k].pay
function Room() {
  const draw = (O, g, t, dt) => {
    const s = S.game
    O.redo({ hue: s.hue, hour: clock(s.t).hour, level: s.office, team: s.team, who: s.who, papers: PAPERS.map((_, k) => { const p = s.papers.find((x) => x[0] === k); return p ? (p[1] <= s.t ? 2 : 1) : 0 }), badges: s.me.badges.length })
    O.frame(g, t, dt, { cheer: cheering() })
  }
  return <Scene make={(W, H) => new Office(W, H)} draw={draw} low={148} label="Your office with the team at their desks" />
}
const Locked = ({ icon, name, what, from, spot }) => <li className="w-box flex items-center gap-3 px-3 py-3" data-spot={spot}><Tile icon={icon} dark /><div className="min-w-0 flex-1"><p className="font-display leading-tight text-soft">{name}{what && <Why name={name} what={what} />}</p><p className="text-[0.8125rem] text-muted">Opens with {STAGES[from].name}</p></div><Icon name="lock" className="mr-1 text-muted" /></li>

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
function Hire({ s, h, onClose }) { // three people have applied; when somebody has the job already: who could take over
  const level = s.team[h], who = s.who[h], cost = level ? swapCost(s, h) : levelCost(s, 'team', h), less = Math.ceil(level * 0.8)
  const list = level ? [...(who === FRESHER ? [TRAINED] : []), ...applicants(s, h).filter((k) => k !== who)] : applicants(s, h)
  return (
    <Sheet title={`${level ? 'Change' : 'Hire'}: ${TEAM[h][0]}`} onClose={onClose}>
      <p className="text-soft">{level ? `${nameOf(s, h, who)} has the job now, at level ${level}. Somebody new starts at level ${less}, because a part of what was learned goes.` : `${TEAM[h][1]}. Three people have applied. Look at what they bring and what they cost you every hour.`}</p>
      {loves(s, h) && <p className="flex items-center gap-2.5 text-sm text-soft"><Icon name="up" size={18} className="text-go" />In a business like yours this job counts {Math.round((FAVOURITE - 1) * 100)}% more.</p>}
      {list.map((k) => {
        const T = TRAITS[k], n = k === TRAINED ? level : level ? less : 1, now = good(s, h, k), then = good(s, h, k, true)
        return (
          <div key={T.id} className="w-box px-3.5 py-3">
            <div className="flex items-center gap-3.5">
              <Person id={faceOf(h, k)} size={4} />
              <div className="min-w-0 flex-1"><p className="font-display text-lg leading-tight">{nameOf(s, h, k)}</p><p className="text-[0.8125rem] text-muted">{T.name}</p></div>
              <Buy cost={cost} label={k === TRAINED ? 'Pay a course' : 'Hire'} onBuy={() => { const r = level ? play('swap', h, k) : play('head', h, 1, k); if (r) onClose(); return r }} done="claim" />
            </div>
            <p className="mt-2.5 text-[0.8125rem] text-soft">{SAY[T.id]}</p>
            <p className="tnum mt-1.5 flex flex-wrap gap-x-4 text-[0.8125rem]"><span className="text-go">{TEAM[h][2](n * now)}{then !== now && s.stage < LATE && <span className="text-muted">, later {TEAM[h][2](n * then)}</span>}</span><span className="text-soft">Salary <Say>{`−§${num(salary(h, n, k))}`}</Say> an hour</span></p>
          </div>
        )
      })}
    </Sheet>
  )
}
function Head({ s, h, hire }) {
  const level = s.team[h], k = s.who[h], [title, what, brings, keeps] = TEAM[h], can = h < 2 && level > 0
  if (HEADS[h].from > s.stage) return <Locked icon="person" name={title} from={HEADS[h].from} spot={`head-${h}`} />
  return (
    <li className="w-box px-3 py-3" data-spot={`head-${h}`}>
      <div className="flex items-center gap-3">
        {level ? <span className="w-tile" style={{ width: 48, height: 52 }}><Person id={faceOf(h, k)} apron={h ? null : undefined} /></span> : <Tile icon="person" dark />}
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-2"><span className="truncate font-display leading-tight">{level ? nameOf(s, h, k) : title}</span>{level > 0 && <span className="tnum shrink-0 text-[0.8125rem] text-muted">Lv {level}</span>}</p>
          <p className="text-[0.8125rem] leading-snug text-muted">{level ? `${title}, ${TRAITS[k].name}` : what}</p>
          {level > 0 && <p className="tnum mt-0.5 flex flex-wrap gap-x-3 text-[0.8125rem]"><span className="text-go">{brings(level * good(s, h, k))}</span><span className="text-soft">−{num(salary(h, level, k))} an hour</span></p>}
        </div>
        {level ? <Buy cost={levelCost(s, 'team', h)} label="Train" onBuy={() => play('head', h, 1)} /> : <Buy cost={levelCost(s, 'team', h)} label="Hire" onBuy={() => { hire(h); return true }} done="open" />}
      </div>
      {level > 0 && (
        <div className="mt-2.5 flex items-center gap-3 border-t border-line pt-2.5 text-[0.8125rem]">
          <span className="flex-1 text-soft">Stops {pct(guard(s, ISSUES.find((x) => x.of === h && !x.strict).id))} of {keeps} before you notice.<Why term="issue" /></span>
          <Btn tone="quiet" small className="shrink-0" onClick={() => hire(h)}>{k === FRESHER ? 'Course or change' : 'Change'}</Btn>
        </div>
      )}
      {can && (
        <div className="mt-2.5 flex items-center gap-3 border-t border-line pt-2.5 text-[0.8125rem]">
          <span className={`flex-1 ${level < AUTO_FROM ? 'text-muted' : 'text-soft'}`}>{level < AUTO_FROM ? `From level ${AUTO_FROM} they buy ${h ? 'marketing' : 'product'} levels without asking you.` : `Buys ${h ? 'marketing' : 'product'} levels without asking you`}<Why term="autopilot" /></span>
          {level >= AUTO_FROM && <button type="button" role="switch" aria-checked={s.auto[h] === 1} aria-label={`${title} buys without asking`} onClick={() => { sound('open'); play('auto', h, s.auto[h] ? 0 : 1) }} className="w-switch"><i /></button>}
        </div>
      )}
    </li>
  )
}

// ---- the licences ------------------------------------------------------------------------------------------------------------------------------
function Paper({ s, k }) {
  const P = PAPERS[k], p = s.papers.find((x) => x[0] === k), left = p ? p[1] - s.t : 0, name = paperName(s.biz, k), good = upDoes(s.biz, P.does)
  if (P.from > s.stage) return <Locked icon="stamp" name={name} what={paperWhat(s.biz, k)} from={P.from} spot={`paper-${k}`} />
  return (
    <li className={`w-box flex items-center gap-3 px-3 py-3 ${p && left <= 0 ? 'on' : ''}`} data-spot={`paper-${k}`}>
      <Tile icon="stamp" dark={!p} hue={p && left <= 0 ? 1 : s.hue} />
      <div className="min-w-0 flex-1">
        <p className="font-display leading-tight">{name}<Why name={name} what={paperWhat(s.biz, k)} /></p>
        <p className="text-[0.8125rem] leading-snug text-muted">{p && left > 0 ? `${paperBy(s.biz, k)} is looking at it` : p ? paperBy(s.biz, k) : P.needs || paperBy(s.biz, k)}</p>
        {good && <p className="text-[0.8125rem] text-go">{good}</p>}
        {left > 0 && <Bar k={1 - left / P.secs} thin className="mt-2" />}
      </div>
      {!p ? <Buy cost={P.cost} label="Apply" onBuy={() => play('paper', k)} /> : left > 0 ? <span className="tnum shrink-0 text-sm text-soft">{real(left)}</span> : <Icon name="tick" alt="Granted" className="mr-1 text-go" />}
    </li>
  )
}
function Place({ s }) { // the office: how long the team keeps going without you
  const O = OFFICE[s.office], N = OFFICE[s.office + 1], line = (o) => `Your team works ${o.hours} real hours after you leave, at ${pct(o.pace)} speed`
  return (
    <Card title="Office" term="office">
      <p className="font-display leading-tight">{OFFICES[s.office]}</p>
      <p className="text-[0.8125rem] text-muted">{line(O)}.</p>
      {N && <div className="mt-3 flex items-center gap-3 border-t border-line pt-3"><Tile icon="city" hue={s.hue} dark={N.from > s.stage} /><div className="min-w-0 flex-1"><p className="font-display leading-tight">{OFFICES[s.office + 1]}</p><p className="text-[0.8125rem] leading-snug text-soft">{N.hours} hours at {pct(N.pace)}</p></div>{N.from > s.stage ? <span className="max-w-28 text-right text-[0.8125rem] text-muted">Opens with {STAGES[N.from].name}</span> : <Buy cost={N.cost} label="Move in" onBuy={() => play('office')} done="double" />}</div>}
    </Card>
  )
}
function Badges({ s }) {
  const [on, setOn] = useState(null), b = BADGES.find((x) => x.id === on), g = b && goalOf(s, b), have = b && s.me.badges.includes(b.id)
  return (
    <Card title="Badges" right={<span className="tnum text-sm text-soft">{s.me.badges.length} of {BADGES.length}</span>}>
      <p className="mb-3 text-[0.8125rem] text-muted">Each one makes everything 1% better, for good. They stay with you when you start over.</p>
      <ul className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-7">
        {BADGES.map((x) => { const got = s.me.badges.includes(x.id); return <li key={x.id}><button type="button" aria-pressed={on === x.id} onClick={() => { sound('open'); setOn(on === x.id ? null : x.id) }} aria-label={`${x.name}${got ? ', earned' : ''}`} className={`grid aspect-square w-full place-items-center rounded-xl border transition-colors ${on === x.id ? 'border-ink' : got ? 'border-gold/50' : 'border-line'} ${got ? 'bg-gold/10' : ''} hover:bg-raised`}><Icon name={x.icon} size={22} className={got ? 'text-gold' : 'text-white/25'} /></button></li> })}
      </ul>
      {b && <div className="mt-3 border-t border-line pt-3"><p className="flex items-baseline justify-between gap-3"><span className="font-display">{b.name}</span><span className={`tnum text-[0.8125rem] ${have ? 'text-gold' : 'text-muted'}`}>{have ? 'Earned' : `${num(g.have)} of ${num(g.need)}`}</span></p><p className="text-sm text-soft"><Say>{b.say}</Say></p>{!have && <Bar k={g.have / g.need} colour="#f0bf45" thin className="mt-2" />}</div>}
    </Card>
  )
}
export default function Admin() {
  const s = useWorld().game, [hire, setHire] = useState(null), r = calm(s)
  return (
    <>
      <Room />
      <main className="w-page">
        <div className="flex items-baseline justify-between gap-3 px-1"><h1 className="font-display text-xl">Team</h1>{r.pay > 0 && <span className="text-[0.8125rem] text-muted">All salaries <Money n={-r.pay} className="text-soft" /> an hour<Why term="payroll" /></span>}</div>
        <ul className="space-y-2">{HEADS.map((_, h) => <Head key={h} s={s} h={h} hire={setHire} />)}</ul>
        <Place s={s} />
        <h2 className="px-1 font-display text-xl">Licences<Why term="licence" /></h2>
        <ul className="space-y-2">{PAPERS.map((_, k) => <Paper key={k} s={s} k={k} />)}</ul>
        <Badges s={s} />
      </main>
      {hire !== null && <Hire s={s} h={hire} onClose={() => setHire(null)} />}
    </>
  )
}
