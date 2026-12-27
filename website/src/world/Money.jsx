// startsy world: where the money goes. The game is hard, so it always says why (founder, 2026-12-27): the leaks of a company that loses money,
// what went wrong when it is bankrupt, and once for everybody who played before that day what is new. Found by leaks() in engine.js.
import { useNavigate } from 'react-router-dom'
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { KEEP, billsOf, brinkOf, calm, leaks, purseOf } from '../../../web-backend/src/world/engine.js'
import { PRICES } from '../../../web-backend/src/world/numbers.js'
import { cheer } from './Pictures'
import { num, small } from './format'
import { sound } from './sound'
import { chan, lessonOf, workerOf } from './steps'
import { can, mine, play, useWorld } from './store'
import { runwayOf } from './terms'
import { Btn, Icon, Money, Say, Sheet } from './ui'

const LEAK = { // [icon, what it is, the button, where it leads]
  empty: (s, i) => ['box', `${BUSINESSES[s.biz].lines[i].name}: too many places`, 'Sell some', { page: 'product', spot: `line-${i}` }],
  ads: (s, i) => [chan(i)[2], `${chan(i)[0]} costs more than it brings`, 'Pause', { page: 'marketing', spot: `chan-${i}` }],
  team: (s, i) => ['person', `${workerOf(s, i)} costs more than they bring`, 'Look', { page: 'admin', spot: `head-${i}` }],
  price: (s, i) => ['tag', `${PRICES[i].name} would earn more`, 'Change', { page: 'product', spot: 'price' }],
  loan: () => ['bank', 'The loan. Pay it back when you can', 'Look', { page: 'finance', spot: 'round' }],
  trouble: () => ['alert', 'Something is broken', 'Fix', null],
  spent: () => ['bill', 'New things in the last two days. Keep the bills of 8 hours in the bank', '', null],
}
export function Leaks({ show, open, onClose }) {
  const s = useWorld().game, r = calm(s), list = leaks(s).slice(0, 4), put = s.cash < 0 && can('put') ? Math.min(Math.floor(purseOf(mine())), Math.ceil(KEEP * billsOf(s) - s.cash)) : 0
  const go = (x, to) => { onClose(); if (to) show(to); else open(s.bad.length ? 'fix' : 'now') }
  return (
    <Sheet title={`You ${r.net < 0 ? 'lose' : 'make'} §${num(Math.abs(r.net))} an hour`} sub={s.red ? `At −§${num(brinkOf(s))} the company is bankrupt` : r.net < 0 && s.cash > 0 ? `Your money lasts ${small(runwayOf(s, r))} hours` : undefined} onClose={onClose}>
      {put > 0 && <Btn className="w-full" snd="" onClick={() => { if (play('put')) { sound('claim'); cheer() } else sound('no') }}><span>Put my own money in, <Money n={put} /></span></Btn>}
      {list.length ? <ul className="w-box w-list">{list.map((x) => { const [icon, text, label, to] = LEAK[x.id](s, x.i); return <li key={`${x.id}${x.i}`} className="w-item"><Icon name={icon} className="text-alert" /><span className="min-w-0 flex-1"><span className="block text-sm leading-snug">{text}</span><span className="tnum block text-[0.8125rem] text-alert"><Money n={x.hour} /> an hour</span></span>{label && <Btn small tone="quiet" className="shrink-0" onClick={() => go(x, to)}>{label}</Btn>}</li> })}</ul>
        : <p className="text-soft">Nothing leaks. Bring more people, or raise the price.</p>}
    </Sheet>
  )
}
export function Lessons({ s }) { // what went wrong in a company that is bankrupt
  const list = s.over.why || []
  return <div><h3 className="mb-2 font-display">What went wrong</h3><ul className="space-y-3 text-sm">{(list.length ? list : [{ id: 'none' }]).map((w, i) => { const [what, next] = lessonOf(s, w); return <li key={i}><Say>{what}</Say>{next && <span className="mt-0.5 block text-muted">Next time: {next}</span>}</li> })}</ul></div>
}
export function Rules({ onClose }) { // once, for somebody whose startup is older than the rules
  const navigate = useNavigate(), team = useWorld().game.old?.length > 0
  return (
    <Sheet firm title="The game got harder">
      <ul className="space-y-3 text-soft">{[
        ['tick', 'You keep everything: your money, your products, your cities, your stage.'],
        ['bill', 'Every bill is higher now. A company that goes too far below zero is bankrupt.'],
        team && ['person', 'Your team was let go. Hire again: luck decides who comes, and this once startsy pays for the search.'],
        ['shake', 'Money for a part of the company comes from the startsy fund now.'],
        ['people', "Real people don't work for a salary any more. Invite them as co-founders, for a part of the company."],
      ].filter(Boolean).map(([icon, text]) => <li key={icon} className="flex gap-3"><Icon name={icon} className="mt-0.5 text-muted" /><span>{text}</span></li>)}</ul>
      <Btn className="w-full" onClick={() => { onClose(); if (team) navigate('/world/admin') }}>{team ? 'Hire my team' : 'Got it'}</Btn>
    </Sheet>
  )
}
