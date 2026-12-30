// /world/finance: what the company is worth and earns, money from outside (/funding: Deck.jsx), and the books (/books).
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ROUNDS, STAGES } from '../../../../web-backend/src/world/path.js'
import { COVER } from '../../../../web-backend/src/world/economy.js'
import { afterLent, CITY, around, calm, clock, exitValue, live, loanSum, netOf, owes, repFor, taxOf, valueOf, working } from '../../../../web-backend/src/world/engine.js'
import { gainTax } from '../../../../web-backend/src/world/tax.js'
import { Split, Statement, hourOf } from '../Books'
import { brings } from '../Firms'
import { called, part } from '../Crew'
import { Round } from '../Deck'
import { Owners, former } from '../Stake'
import { cheer, cheering } from '../Pictures'
import { Vault } from '../art/rooms'
import { many, num, pct, small } from '../format'
import { ending } from '../Startups'
import { sound } from '../sound'
import { S, can, play, useWorld } from '../store'
import { runwayOf } from '../terms'
import { Bar, Btn, Figures, Fold, Icon, Item, Money, Pick, Say, Scene, Sheet, Switch, Tile, Why } from '../ui'

function Room() {
  const draw = (V, g, t, dt) => {
    const s = S.game, r = live(s), days = s.days.map((d) => netOf(d.slice(1))), top = Math.max(1, ...days.map(Math.abs)), guest = ['open', 'offer'].includes(S.fund?.status) // the fund is at the table
    V.redo({ hue: s.hue, hour: clock(s.t).hour, piles: Math.min(40, Math.max(0, Math.floor(Math.log10(Math.max(1, s.cash)) * 4 - 8))), days: days.map((v) => Math.round((v / top) * 20) / 20), guest })
    V.frame(g, t, dt, { flow: Math.max(-1, Math.min(1, r.net / Math.max(1, r.rev) * 1.6)), guest, cheer: cheering() })
  }
  return <Scene make={(W, H) => new Vault(W, H)} draw={draw} low={148} label="Your vault, with the profit of the last days on the screen" />
}

// ---- overview ------------------------------------------------------------------------------------------------------------------------------------
export function Days({ s }) { // net profit of the last two weeks
  const [on, setOn] = useState(null), days = s.days.map((d) => [d[0], netOf(d.slice(1))]), at = days.find((d) => d[0] === on) || days.at(-1), top = Math.max(0, ...days.map((d) => d[1])), low = Math.min(0, ...days.map((d) => d[1])), all = top - low || 1
  if (days.length < 2) return null
  return (
    <section className="w-box px-3.5 py-3.5">
      <header className="mb-3 flex items-baseline justify-between gap-3"><h2 className="font-display text-[1.0625rem] leading-tight">Net profit<Why term="net" /></h2><p className="tnum text-sm"><span className="text-muted">Day {at[0]} </span><Money n={at[1]} plus className={at[1] < 0 ? 'text-alert' : 'text-go'} /></p></header>
      <div className="relative flex h-24 gap-1" onMouseLeave={() => setOn(null)}>
        <span aria-hidden="true" className="absolute inset-x-0 h-px bg-line-strong" style={{ top: `${(top / all) * 100}%` }} />
        {days.map(([d, v]) => (
          <button key={d} type="button" onMouseEnter={() => setOn(d)} onFocus={() => setOn(d)} onClick={() => setOn(d)} aria-label={`Day ${d}: ${v < 0 ? 'minus ' : ''}${num(Math.abs(v))} S bills`} className="relative min-w-0 flex-1 rounded">
            <i className="absolute inset-x-0 mx-auto max-w-5 rounded" style={{ top: `${((top - Math.max(v, 0)) / all) * 100}%`, height: `max(3px, ${(Math.abs(v) / all) * 100}%)`, background: d === at[0] ? (v < 0 ? 'var(--color-alert)' : 'var(--color-go)') : v < 0 ? '#7a4343' : '#1c6b3f' }} />
          </button>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[0.75rem] text-muted"><span>Day {days[0][0]}</span><span>Day {days.at(-1)[0]}</span></p>
    </section>
  )
}
function Tax({ s }) { // founder, 2026-12-31: what the company pays, and why
  const { part: x, until } = taxOf(s), r = calm(s)
  return (
    <Fold name="Tax" right={x ? <><Money n={r.tax} /> an hour</> : 'None yet'}>
      <p className="text-sm text-soft"><Say>{x ? `A quarter of the net profit goes to S Tax. §${num(s.tot.tax || 0)} so far. A company that loses money pays none.` : until ? `Free until day ${clock(until).day}, because of the startsy certificate. Then a quarter of the net profit.` : 'It begins with the S Tax number: a quarter of the net profit. The startsy certificate makes the first six months free.'}</Say><Why term="companytax" /></p>
    </Fold>
  )
}
function Overview({ s }) {
  const r = calm(s), old = (s.firms || []).filter((f) => f[4] > 0) // bought before one could run them: a part of their profit comes in
  return (
    <>
      <section className="px-1" data-spot="value"><h1 className="text-sm text-muted">{S.seat < 0 ? 'Your' : 'The'} company is worth<Why term="valuation" /></h1><p className="tnum mt-0.5 font-display text-3xl leading-tight"><Money n={valueOf(s)} /></p></section>
      <Figures list={[['Profit an hour', `${r.net < 0 ? '−' : '+'}§${num(Math.abs(r.net))}`, 'net', r.net < 0 ? 'text-alert' : 'text-go'], r.net < 0 ? ['Runway', `${small(runwayOf(s, r))} h`, 'runway', 'text-alert'] : ['Margin', pct(r.gross / Math.max(1, r.rev)), 'margin'], [S.seat < 0 ? 'You own' : 'Founder owns', pct(s.own, s.own > 0.1 ? 0 : 1), 'dilution']]} />
      <Days s={s} />
      <Owners s={s} />
      <Tax s={s} />
      {old.length > 0 && <Fold name="Companies that pay you" right={old.length}><ul className="space-y-2 text-sm">{old.map(([id, name, , city, gross]) => <li key={id} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{name}, {CITY[city].name}</span><span className="shrink-0"><Money n={brings(gross)} plus className="text-go" /> an hour</span></li>)}</ul></Fold>}
      {S.seat < 0 && <ul className="w-box w-list"><Item icon="shop" hue={s.hue} name="Buy a company" sub="Every company in India, and what it costs" to="/world/friends/deals" state={{ buy: true }} right={<Icon name="right" size={18} className="text-muted" />} /></ul>}
      {s.me.exits.length > 0 && S.seat < 0 && <Fold name="Companies you have built" right={s.me.exits.length}><ul className="space-y-2 text-sm">{s.me.exits.map((x, i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{x.name}, {ending[x.how] || ending.sold} after {many(x.day, 'day')}</span><Money n={x.value} /></li>)}</ul></Fold>}
    </>
  )
}

// ---- the books ---------------------------------------------------------------------------------------------------------------------------------
const add = (a, b) => (a.length > b.length ? a : b).map((_, i) => (a[i] || 0) + (b[i] || 0))
export function Books({ s }) { // also in Admin -> World, for the owner
  const [span, setSpan] = useState('hour'), last = s.days.at(-1), month = s.months.at(-1)
  const rows = { hour: ['An average hour', hourOf(calm(s))], today: ['Today', s.today], day: last && [`Day ${last[0]}`, last.slice(1)], month: s.days.length > 1 && ['This month', add(s.month, s.today)], before: month && [`Month ${month[0]}`, month.slice(1)] }, b = rows[rows[span] ? span : 'hour'][1], net = netOf(b)
  return (
    <>
      <header className="flex items-center justify-between gap-3 px-1"><h1 className="font-display text-lg">Profit and loss</h1><Pick label="Period" value={rows[span] ? span : 'hour'} onChange={setSpan} options={Object.entries(rows).filter(([, x]) => x).map(([k, x]) => [k, x[0]])} /></header>
      <Figures list={[['Revenue', `§${num(b[0])}`, 'revenue'], ['Costs', `§${num(b[0] - net)}`, 'expenses'], ['Net profit', `${net < 0 ? '−' : '+'}§${num(Math.abs(net))}`, 'net', net < 0 ? 'text-alert' : 'text-go']]} />
      <section className="w-box px-3.5 pb-1 pt-3.5"><Split b={b} list="costs" /></section>
      <Fold name="The full statement"><Statement b={b} /></Fold>
    </>
  )
}

// ---- the bank, the insurance, the fund, the exit: one line each, the rest in a window ------------------------------------------------------------------------------
function Loan({ s, onClose }) {
  const n = loanSum(s), L = s.loan, { open, hours, days, fee } = around(s).bank
  return (
    <Sheet title="Business loan" icon={<Tile icon="bank" hue={s.hue} />} sub={L ? 'From the S Bank' : `The S Bank lends ${hours} hours of net profit`} onClose={onClose}>
      {L ? <><Bar k={1 - L.owe / Math.max(L.owe, L.sum * (1 + fee))} /><Figures list={[['To pay', `§${num(L.owe)}`, 'loan'], ['A day', `§${num(L.edi)}`, 'emi']]} /><Btn className="w-full" does="repay" disabled={s.cash < L.owe} onClick={() => { if (play('repay')) { sound('claim'); onClose() } }}>Repay all</Btn></>
        : !open ? <p className="text-soft">The S Bank lends nothing at the moment. It will not stay like that.</p>
          : n < 1000 ? <p className="text-soft">Make a profit first.</p>
            : <><Figures list={[['You get', `§${num(n)}`, 'loan'], ['A day', `§${num((n * (1 + fee)) / days)}`, 'emi'], ['For', `${days} days`]]} /><p className="text-sm text-muted">You pay back {Math.round(fee * 100)}% more. The company stays yours.</p><Btn className="w-full" does="loan" snd="" onClick={() => { if (play('loan')) { sound('claim'); cheer(); onClose() } }}>Borrow <Money n={n} /></Btn></>}
    </Sheet>
  )
}
function Insurance({ s, onClose }) {
  return (
    <Sheet title="Insurance" icon={<Tile icon="umbrella" hue={s.hue} dark={!s.safe} />} sub={s.safe ? 'On' : 'Off'} onClose={onClose}>
      <Figures list={[['When something breaks', `Pays ${COVER.pays * 100}%`, 'insurance'], ['An hour', `§${num(calm(s).gross * COVER.share)}`, 'bills']]} />
      <Btn tone={s.safe ? 'quiet' : ''} className="w-full" does="safe" onClick={() => play('safe', s.safe ? 0 : 1)}>{s.safe ? 'Stop it' : 'Insure the startup'}</Btn>
    </Sheet>
  )
}
const going = (s) => { const ipo = s.stage === STAGES.length - 1 && s.done.length === STAGES[s.stage].goals.length, value = exitValue(s, ipo), all = value - owes(s), { bank, back, left } = afterLent(s, all); return { ipo, value, bank, back, left: Math.max(0, left), after: (x) => { const n = Math.max(0, left) * x; return n - gainTax(n - (s.paid || 0) * x) } } } // left: for everybody who owns a part; after(x): what a part of it is after tax
function Exit({ s, onClose }) {
  const navigate = useNavigate(), { ipo, value, bank, back, left, after } = going(s), yours = after(s.own), rep = repFor(left * s.own), others = [...Object.entries(s.crew).map(([h, c]) => [called(S.crew.find((p) => p.h === Number(h)) || { name: 'A co-founder' }), c[2]]), ...former(s).map((x) => [x.name, x.x])]
  return (
    <Sheet title={ipo ? `Take ${s.name} public?` : `Sell ${s.name}?`} icon={<Tile icon="bell" hue={1} />} onClose={onClose}>
      <Figures list={[...(left * s.own - yours >= 1 ? [['Your part', `§${num(left * s.own)}`, ipo ? 'ipo' : 'exit'], ['Tax', `−§${num(left * s.own - yours)}`, 'gainstax']] : [['It brings', `§${num(value)}`, ipo ? 'ipo' : 'exit']]), ['Yours', `§${num(yours)}`, '', 'text-go']]} />
      <p className="text-soft"><Say>{`§${num(value)} for the company${s.cash >= 1 ? `, and §${num(s.cash)} in the bank` : ''}${s.loan ? `, less the loan of §${num(s.loan.owe)}` : ''}.${s.own < 0.9995 ? ` You own ${part(s.own)}.` : ''}`}</Say></p>
      {others.length > 0 && <ul className="space-y-2 text-sm">{others.map(([name, x]) => <li key={name} className="flex justify-between gap-3"><span className="text-soft">{name}, {part(x)}</span><Money n={after(x)} /></li>)}</ul>}
      {bank > 0 && <p className="text-soft"><Say>{`§${num(bank)} in the bank were not earned, so they go back to the startsy fund.`}</Say></p>}
      {back > 0 && <p className="text-soft"><Say>{`§${num(back)} go back to ${S.garage.some((x) => x.name === s.lent.name) ? s.lent.name : S.garage.length ? 'your other company' : 'the startsy fund'}. ${s.name} was bought with money that was not earned, so nobody can keep it.`}</Say></p>}
      <p className="text-soft">This startup ends here. Your own account, badges and friends stay{rep > 0 && <>, and your name grows by {num(rep)}<Why term="reputation" /></>}.</p>
      <Btn tone={ipo ? 'gold' : 'red'} className="w-full" snd="" onClick={() => { if (play('exit', ipo ? 'ipo' : 'sold')) { sound('stage'); navigate('/world') } }}>{ipo ? 'Ring the bell' : 'Sell it'}</Btn>
      <Btn tone="quiet" className="w-full" onClick={onClose}>Keep building</Btn>
    </Sheet>
  )
}
function Funding({ s }) {
  const [open, setOpen] = useState(''), shut = () => setOpen(''), { ipo, value, after } = going(s), more = <Icon name="right" size={18} className="text-muted" />
  return (
    <>
      <Round s={s} />
      <ul className="w-box w-list">
        <Item icon="bank" hue={s.hue} name="Business loan" sub={s.loan ? <><Money n={s.loan.owe} className="text-soft" /> to pay</> : !around(s).bank.open ? 'Closed at the moment' : loanSum(s) < 1000 ? 'Make a profit first' : <>Up to <Money n={loanSum(s)} className="text-soft" /></>} onOpen={() => setOpen('loan')} right={more} />
        <Item icon="umbrella" hue={s.hue} dark={!s.safe} name="Insurance" sub={<><Money n={calm(s).gross * COVER.share} className="text-soft" /> an hour</>} onOpen={() => setOpen('safe')} right={can('safe') ? <Switch on={!!s.safe} label="Insurance" onChange={(v) => play('safe', v ? 1 : 0)} /> : <span className="text-sm text-muted">{s.safe ? 'On' : 'Off'}</span>} />
      </ul>
      {(ipo || working(s)) && can('exit') && (
        <section className={`w-box space-y-3 px-3.5 py-3.5 ${ipo ? 'gold' : ''}`} data-spot="exit">
          <h2 className="font-display text-[1.0625rem] leading-tight">{ipo ? 'Go public' : 'Sell the company'}<Why term={ipo ? 'ipo' : 'exit'} /></h2>
          <p className="text-sm text-soft"><Say>{`§${num(value)} today. §${num(after(s.own))} of it is yours after tax.${s.red ? ' Below zero it brings 30% less.' : ''}`}</Say></p>
          <Btn tone={ipo ? 'gold' : 'quiet'} className="w-full" onClick={() => setOpen('exit')}>{ipo ? 'Go public' : 'Sell'}</Btn>
        </section>
      )}
      {s.rounds.length > 0 && <Fold name="Closed rounds" right={s.rounds.length}><ul className="space-y-2">{s.rounds.map(([sum, x, , day], i) => <li key={i} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 text-soft"><Icon name="tick" size={18} className="text-go" />{ROUNDS[i]}, day {day}</span><span className="tnum"><Money n={sum} /> for {part(x)}</span></li>)}</ul></Fold>}
      {open === 'loan' && <Loan s={s} onClose={shut} />}
      {open === 'safe' && <Insurance s={s} onClose={shut} />}
      {open === 'exit' && <Exit s={s} onClose={shut} />}
    </>
  )
}
export default function Finance() {
  const s = useWorld().game, { part } = useParams()
  return (
    <>
      <Room />
      <main className="w-page">{part === 'funding' ? <Funding s={s} /> : part === 'books' ? <Books s={s} /> : <Overview s={s} />}</main>
    </>
  )
}
