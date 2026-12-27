// /world/finance: what the company is worth and earns, money from outside (/funding), and the books (/books).
import { useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { EXIT_FROM, FREE, ROUNDS, STAGES, USES } from '../../../../web-backend/src/world/path.js'
import { COVER } from '../../../../web-backend/src/world/economy.js'
import { around, calm, clock, live, loanSum, netOf, offerCash, paperDone, pitch, repFor, runRate, valueOf } from '../../../../web-backend/src/world/engine.js'
import { Split, Statement, hourOf } from '../Books'
import { called, part } from '../Crew'
import { Model, Person, cheer, cheering } from '../Pictures'
import { Vault } from '../art/rooms'
import { ago, many, num, pct, small } from '../format'
import Tell from '../Tell'
import { sound } from '../sound'
import { S, askFund, can, guest, play, useWorld } from '../store'
import { runwayOf } from '../terms'
import { Bar, Btn, Decides, Figures, Fold, Icon, Item, Money, Note, Pick, Say, Scene, Sheet, Switch, Tag, Tile, Why } from '../ui'

const wants = (s) => { const R = pitch(s); return R && R.from <= s.stage ? R : null } // the round that is open now
function Room() {
  const draw = (V, g, t, dt) => {
    const s = S.game, r = live(s), days = s.days.map((d) => netOf(d.slice(1))), top = Math.max(1, ...days.map(Math.abs)), guest = !!wants(s)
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
function Owners({ s }) { // everybody who owns a part; what is left to 100% belongs to the startsy fund
  const crew = Object.entries(s.crew).map(([h, c]) => [S.crew?.find((p) => p.h === Number(h)), c[2]]), former = (s.holders || []).reduce((n, x) => n + x[1], 0), fund = 1 - s.own - former - crew.reduce((n, x) => n + x[1], 0)
  const rows = [[S.seat < 0 ? 'You' : called(S.crew[0]), s.own], ...crew.map(([p, x]) => [p ? called(p) : 'A co-founder', x]), ['Former co-founders', former], ['The startsy fund', fund]].filter(([, x]) => x >= 0.0005)
  return rows.length > 1 && <Fold name="Who owns it" right={rows.length}><ul className="space-y-2 text-sm">{rows.map(([name, x], i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{name}</span><span className="tnum">{part(x)}</span></li>)}</ul></Fold>
}
function Overview({ s }) {
  const r = calm(s)
  return (
    <>
      <section className="px-1" data-spot="value"><h1 className="text-sm text-muted">{S.seat < 0 ? 'Your' : 'The'} company is worth<Why term="valuation" /></h1><p className="tnum mt-0.5 font-display text-3xl leading-tight"><Money n={valueOf(s)} /></p></section>
      <Figures list={[['Profit an hour', `${r.net < 0 ? '−' : '+'}§${num(Math.abs(r.net))}`, 'net', r.net < 0 ? 'text-alert' : 'text-go'], r.net < 0 ? ['Runway', `${small(runwayOf(s, r))} h`, 'runway', 'text-alert'] : ['Margin', pct(r.gross / Math.max(1, r.rev)), 'margin'], [S.seat < 0 ? 'You own' : 'Founder owns', pct(s.own, s.own > 0.1 ? 0 : 1), 'dilution']]} />
      <Days s={s} />
      <Owners s={s} />
      {s.me.exits.length > 0 && S.seat < 0 && <Fold name="Companies you have built" right={s.me.exits.length}><ul className="space-y-2 text-sm">{s.me.exits.map((x, i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{x.name}, {x.how === 'ipo' ? 'went public' : 'sold'} after {many(x.day, 'day')}</span><Money n={x.value} /></li>)}</ul></Fold>}
    </>
  )
}

// ---- the books ---------------------------------------------------------------------------------------------------------------------------------
const add = (a, b) => a.map((v, i) => v + b[i])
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

// ---- investors ---------------------------------------------------------------------------------------------------------------------------------------
const ASK = { // what they ask, how the answer is written, the word behind it, how they say what is right
  margin: ['What is your gross margin?', (v) => `${v}%`, 'margin'], back: ['How many of your customers come back?', (v) => `${v}%`, 'repeat'], cac: ['What does one new customer cost you?', (v) => `§${num(v)}`, 'cac'],
  cities: ['In how many cities do you sell?', (v) => String(v), 'cities'], own: ['How much of the company is still yours?', (v) => `${v}%`, 'dilution'],
}
const WHO = [['The careful one', 31], ['The partner', 47], ['The big ticket', 71]], SUIT = ['#2b3950', '#1d2739']
const PLAN = [['Product', 'box', (l) => `+${Math.round(l * 100)}% capacity`], ['Marketing', 'horn', (l) => `+${Math.round(l * 100)}% customers`], ['Both', 'shake', (l) => `+${Math.round(l * 55)}% of each`]] // in the order of USES
const Steps = ({ at }) => <span className="flex gap-1.5" role="img" aria-label={`Step ${at + 1} of 5`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={`h-1 flex-1 rounded-full ${i <= at ? 'bg-go' : 'bg-white/15'}`} />)}</span> // three questions, the offers, the plan
function Pitch({ onClose, toast }) {
  const s = useWorld().game, [p] = useState(() => pitch(s)), [answers, setAnswers] = useState([]), [step, setStep] = useState(0), [offer, setOffer] = useState(null), [done, setDone] = useState(null), [tell, setTell] = useState(false)
  const right = p.asks.filter((q, n) => answers[n] === q.right).length, q = p.asks[step], said = answers[step]
  const close = (use) => { const r = play('raise', offer, answers, use); if (!r) return sound('no'); sound('stage'); cheer(); setDone(r) }
  if (tell) return <Tell s={s} what="raise" last="Go on" toast={toast} onClose={onClose} />
  if (done) return (
    <Sheet title={`${p.name} closed`} onClose={onClose} picture={<Model s={s} pay />}>
      <p className="text-center font-display text-3xl text-go"><Money n={done.sum} plus /></p>
      <p className="text-center text-soft"><Money n={done.cash} className="text-ink" /> is in your bank, the rest is at work. You own {pct(s.own)}.</p>
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
      <Btn tone="quiet" className="w-full" onClick={() => setTell(true)}><Icon name="share" size={18} />Tell the others</Btn>
    </Sheet>
  )
  if (q) return (
    <Sheet title={p.name} sub={`Question ${step + 1} of 3`} onClose={onClose}>
      <Steps at={step} />
      <div className="flex items-center gap-3.5"><Person id={WHO[step][1]} apron={SUIT} size={6} /><p className="font-display text-lg leading-snug">{ASK[q.id][0]}<Why term={ASK[q.id][2]} /></p></div>
      <div className="grid gap-2">
        {q.options.map((v, i) => { const ok = said !== undefined && i === q.right, no = said === i && !ok; return <button key={i} type="button" disabled={said !== undefined} onClick={() => { sound(i === q.right ? 'claim' : 'no'); setAnswers([...answers, i]) }} className={`w-box flex min-h-12 items-center justify-between px-4 text-left font-display text-lg transition-colors ${ok ? 'on' : no ? '![--edge:var(--color-alert)]' : 'enabled:hover:bg-raised'}`}><span className="tnum"><Say>{ASK[q.id][1](v)}</Say></span>{(ok || no) && <Icon name={ok ? 'tick' : 'close'} className={ok ? 'text-go' : 'text-alert'} />}</button> })}
      </div>
      {said === undefined ? <p className="text-sm text-muted">The small i shows your own number.</p> : <><p className="text-sm text-soft">{said === q.right ? 'Right. They pay 10% more.' : 'Not quite. No bonus for this one.'}</p><Btn className="w-full" onClick={() => setStep(step + 1)}>{step < 2 ? 'Next question' : 'See the offers'}</Btn></>}
    </Sheet>
  )
  if (offer === null) return (
    <Sheet title="Three offers" sub={`You knew ${right} of 3 numbers`} onClose={onClose}>
      <Steps at={3} />
      <p className="text-sm text-soft">More money means a smaller part for you.<Why term="dilution" /></p>
      {p.offers.map((o, i) => (
        <button key={i} type="button" onClick={() => { sound('open'); setOffer(i) }} className="w-box flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-raised">
          <Person id={WHO[i][1]} apron={SUIT} size={4} />
          <span className="min-w-0 flex-1"><span className="block text-[0.8125rem] text-muted">{WHO[i][0]}</span><span className="block font-display text-xl leading-tight"><Money n={offerCash(p, i, right)} /></span><span className="block text-[0.8125rem] text-soft">for {pct(o.part)}, you keep {pct(s.own * (1 - o.part))}</span></span>
          <Icon name="right" size={18} className="text-muted" />
        </button>
      ))}
    </Sheet>
  )
  return (
    <Sheet title="What is the money for?" onClose={onClose}>
      <Steps at={4} />
      <p className="text-sm text-soft">{Math.round((1 - FREE) * 100)}% goes into your plan and stays at work for good. {Math.round(FREE * 100)}% is yours to spend.</p>
      {USES.map((u, k) => <button key={u.id} type="button" onClick={() => close(k)} className="w-box flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-raised"><Tile icon={PLAN[k][1]} hue={s.hue} /><span className="min-w-0 flex-1"><span className="block font-display text-lg leading-tight">{PLAN[k][0]}</span><span className="block text-[0.8125rem] text-go">{PLAN[k][2](p.offers[offer].lift)}</span></span><Icon name="right" size={18} className="text-muted" /></button>)}
      <Btn tone="quiet" className="w-full" onClick={() => setOffer(null)}>Back to the offers</Btn>
    </Sheet>
  )
}
const Check = ({ done, text, term, now, go }) => <p className="flex min-h-9 items-center gap-2.5 text-sm"><Icon name={done ? 'tick' : 'lock'} size={18} className={done ? 'text-go' : 'text-muted'} /><span className={`flex-1 ${done ? 'text-soft' : ''}`}><Say>{text}</Say>{term && <Why term={term} />}</span>{!done && now && <span className="tnum text-muted"><Say>{now}</Say></span>}{!done && go && <Btn tone="quiet" small onClick={go}>Go</Btn>}</p>
function Round({ s, open }) { // the next round, what is still missing for it, and the one button
  const { show } = useOutletContext(), k = s.rounds.length, R = pitch(s), run = runRate(s), mood = Math.round((around(s).bank.mood - 1) * 100), company = paperDone(s, 0)
  if (!R) return <p className="px-1 text-soft" data-spot="round">Every round is closed. The next money comes from the S Exchange.</p>
  if (R.from > s.stage) return <ul className="w-box w-list"><Item spot="round" icon="lock" dark name={R.name} sub={`Opens with ${STAGES[R.from].name}`} /></ul>
  return (
    <section className={`w-box space-y-2.5 px-3.5 py-3.5 ${run >= R.run && company ? 'gold' : ''}`} data-spot="round">
      <header className="flex items-baseline justify-between gap-3"><h1 className="font-display text-lg leading-tight">{R.name}<Why term="round" /></h1><span className="tnum text-[0.8125rem] text-muted">Round {k + 1} of {ROUNDS.length}</span></header>
      <div><Check done={company} text="Registered company" go={() => show({ page: 'admin', spot: 'paper-0' })} /><Check done={run >= R.run} text={`Run-rate §${num(R.run)}`} term="runrate" now={`§${num(run)}`} />{run < R.run && <Bar k={run / R.run} className="mt-1" />}</div>
      {mood !== 0 && <p className="text-sm"><Tag good={mood > 0}>{`Investors pay ${Math.abs(mood)}% ${mood > 0 ? 'more' : 'less'} now`}</Tag><Why term="mood" /></p>}
      <Btn className="w-full" does="raise" disabled={run < R.run || !company} onClick={open}>Meet the investors</Btn>
    </section>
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
function Fund({ s, onClose }) { // the owner of startsy reads these
  const { fund } = useWorld(), [text, setText] = useState(''), [state, setState] = useState(''), week = fund && Date.now() - fund.at < 7 * 864e5
  const send = async () => { setState('busy'); try { await askFund(text.trim()); setState(''); setText('') } catch (e) { setState(e.message) } }
  return (
    <Sheet title="The startsy fund" icon={<Tile icon="gift" hue={s.hue} />} sub="Read by a real person" onClose={onClose}>
      {week ? <p className="text-soft">{fund.status === 'open' ? `The startsy team is reading your pitch, sent ${ago(fund.at)}. The answer comes as a letter, within three days.` : fund.cash ? <>The fund said yes: <Money n={fund.cash} plus className="text-go" />. You can pitch again a week after the last time.</> : fund.status === 'late' ? 'Nobody got round to your pitch, and that is our fault. A present is waiting in your letters. You can pitch again a week after the last time.' : 'Not this time. You can pitch again a week after the last time.'}{fund.note && <Note text={fund.note} />}</p>
        : (
          <>
            <p className="text-soft">Say why you will win. A yes puts game money into your startup.</p>
            <div><textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} rows={4} aria-label="Your pitch" placeholder="We sell…" className="field !rounded-2xl resize-none" /><p className="tnum mt-1 text-right text-[0.8125rem] text-muted">{text.length} of 300</p></div>
            {state && state !== 'busy' && <p role="alert" className="text-sm text-alert">{state}</p>}
            <Btn className="w-full" disabled={text.trim().length < 10 || state === 'busy'} onClick={send}>Send the pitch</Btn>
          </>
        )}
    </Sheet>
  )
}
const going = (s) => { const ipo = s.stage === STAGES.length - 1 && s.done.length === STAGES[s.stage].goals.length; return { ipo, stake: valueOf(s) * (ipo ? 1.4 : 1) * s.own } }
function Exit({ s, onClose }) {
  const navigate = useNavigate(), { ipo, stake } = going(s), rep = repFor(stake)
  return (
    <Sheet title={ipo ? `Take ${s.name} public?` : `Sell ${s.name}?`} icon={<Tile icon="bell" hue={1} />} onClose={onClose}>
      <Figures list={[['Your shares', `§${num(stake)}`, ipo ? 'ipo' : 'exit'], ['Reputation', `+${num(rep)}`, 'reputation', 'text-gold']]} />
      <p className="text-soft">This startup ends here and you open a new one. Reputation, badges and friends stay: everything you build next is {num((s.me.rep + rep) * 2)}% better.{S.crew && ' Whoever works here is free again.'}</p>
      <p className="text-sm text-muted">{ipo ? 'The S Exchange pays 40% more than any buyer.' : 'The more it is worth, the more reputation. Waiting can pay.'}</p>
      <Btn tone="gold" className="w-full" snd="" onClick={() => { if (play('exit', ipo ? 'ipo' : 'sold')) { sound('stage'); navigate('/world') } }}>{ipo ? 'Ring the bell' : 'Sell it'}</Btn>
      <Btn tone="quiet" className="w-full" onClick={onClose}>Keep building</Btn>
    </Sheet>
  )
}
function Funding({ s }) {
  const { toast } = useOutletContext(), { fund } = useWorld(), [open, setOpen] = useState(''), shut = () => setOpen(''), { ipo, stake } = going(s), week = fund && Date.now() - fund.at < 7 * 864e5
  return (
    <>
      {!can('raise') && <Decides does="raise" />}
      <Round s={s} open={() => setOpen('pitch')} />
      <ul className="w-box w-list">
        {s.stage >= EXIT_FROM && can('exit') && <Item spot="exit" icon="bell" hue={1} name={ipo ? 'Go public' : 'Sell the company'} sub={<>Your shares <Money n={stake} className="text-soft" /></>} onOpen={() => setOpen('exit')} right={<Icon name="right" size={18} className="text-muted" />} />}
        {s.stage >= 2 && <Item icon="bank" hue={s.hue} name="Business loan" sub={s.loan ? <><Money n={s.loan.owe} className="text-soft" /> to pay</> : !around(s).bank.open ? 'Closed at the moment' : loanSum(s) < 1000 ? 'Make a profit first' : <>Up to <Money n={loanSum(s)} className="text-soft" /></>} onOpen={() => setOpen('loan')} right={<Icon name="right" size={18} className="text-muted" />} />}
        <Item icon="umbrella" hue={s.hue} dark={!s.safe} name="Insurance" sub={<><Money n={calm(s).gross * COVER.share} className="text-soft" /> an hour</>} onOpen={() => setOpen('safe')} right={can('safe') ? <Switch on={!!s.safe} label="Insurance" onChange={(v) => play('safe', v ? 1 : 0)} /> : <span className="text-sm text-muted">{s.safe ? 'On' : 'Off'}</span>} />
        {s.stage >= 3 && !guest() && S.seat < 0 && <Item icon="gift" hue={s.hue} name="The startsy fund" sub={!week ? 'Pitch to a real person' : fund.status === 'open' ? 'Reading your pitch' : fund.cash ? 'Said yes' : 'Answered'} onOpen={() => setOpen('fund')} right={<Icon name="right" size={18} className="text-muted" />} />}
      </ul>
      {s.rounds.length > 0 && <Fold name="Closed rounds" right={s.rounds.length}><ul className="space-y-2">{s.rounds.map(([sum, part, , day], i) => <li key={i} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 text-soft"><Icon name="tick" size={18} className="text-go" />{ROUNDS[i].name}, day {day}</span><span className="tnum"><Money n={sum} /> for {pct(part)}</span></li>)}</ul></Fold>}
      {open === 'pitch' && <Pitch onClose={shut} toast={toast} />}
      {open === 'loan' && <Loan s={s} onClose={shut} />}
      {open === 'safe' && <Insurance s={s} onClose={shut} />}
      {open === 'fund' && <Fund s={s} onClose={shut} />}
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
