// /world/finance: the books, what the company is worth, and money from outside: investors, the bank, the startsy fund, and the exit.
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { EXIT_FROM, FREE, ROUNDS, STAGES, USES } from '../../../../web-backend/src/world/path.js'
import { COVER } from '../../../../web-backend/src/world/economy.js'
import { around, calm, clock, live, loanSum, netOf, offerCash, paperDone, pitch, repFor, runRate, valueOf } from '../../../../web-backend/src/world/engine.js'
import { Statement, hourOf } from '../Books'
import { Model, Person, cheer, cheering } from '../Pictures'
import { Vault } from '../art/rooms'
import { ago, many, num, pct, small } from '../format'
import { post } from '../share'
import { sound } from '../sound'
import { S, askFund, guest, play, useWorld } from '../store'
import { runwayOf, spends } from '../terms'
import { Bar, Btn, Card, Icon, Money, Note, Say, Scene, Seg, Sheet, Stat, Tile, Why } from '../ui'

const wants = (s) => { const R = pitch(s); return R && R.from <= s.stage ? R : null } // the round that is open now
function Room() {
  const draw = (V, g, t, dt) => {
    const s = S.game, r = live(s), days = s.days.map((d) => netOf(d.slice(1))), top = Math.max(1, ...days.map(Math.abs)), guest = !!wants(s)
    V.redo({ hue: s.hue, hour: clock(s.t).hour, piles: Math.min(40, Math.max(0, Math.floor(Math.log10(Math.max(1, s.cash)) * 4 - 8))), days: days.map((v) => Math.round((v / top) * 20) / 20), guest })
    V.frame(g, t, dt, { flow: Math.max(-1, Math.min(1, r.net / Math.max(1, r.rev) * 1.6)), guest, cheer: cheering() })
  }
  return <Scene make={(W, H) => new Vault(W, H)} draw={draw} low={148} label="Your vault, with the profit of the last days on the screen" />
}

// ---- the books ---------------------------------------------------------------------------------------------------------------------------------
const add = (a, b) => a.map((v, i) => v + b[i])
function Books({ s }) {
  const [span, setSpan] = useState('hour'), last = s.days.at(-1), month = s.months.at(-1)
  const rows = { hour: ['An average hour', hourOf(calm(s))], today: ['Today', s.today], day: last && [`Day ${last[0]}`, last.slice(1)], month: s.days.length > 1 && ['This month', add(s.month, s.today)], before: month && [`Month ${month[0]}`, month.slice(1)] }, at = rows[span] ? span : 'hour'
  return (
    <Card title="Profit and loss">
      <div className="-mx-1 mb-1 overflow-x-auto px-1"><Seg label="Period" value={at} onChange={setSpan} options={Object.entries(rows).filter(([, x]) => x).map(([k, x]) => [k, k === 'hour' ? 'An hour' : x[0]])} className="w-max min-w-full" /></div>
      <Statement b={rows[at][1]} />
    </Card>
  )
}
function Days({ s }) { // net profit of the last two weeks
  const [on, setOn] = useState(null), days = s.days.map((d) => [d[0], netOf(d.slice(1)), d[1]]), at = days.find((d) => d[0] === on) || days.at(-1), top = Math.max(0, ...days.map((d) => d[1])), low = Math.min(0, ...days.map((d) => d[1])), all = top - low || 1
  if (days.length < 2) return null
  return (
    <Card title="Net profit, day by day" right={<p className="tnum text-right text-sm leading-tight"><span className="text-muted">Day {at[0]} </span><Money n={at[1]} plus className={at[1] < 0 ? 'text-alert' : 'text-go'} /></p>}>
      <div className="relative flex h-28 gap-1" onMouseLeave={() => setOn(null)}>
        <span aria-hidden="true" className="absolute inset-x-0 h-px bg-line-strong" style={{ top: `${(top / all) * 100}%` }} />
        {days.map(([d, v]) => (
          <button key={d} type="button" onMouseEnter={() => setOn(d)} onFocus={() => setOn(d)} onClick={() => setOn(d)} aria-label={`Day ${d}: ${v < 0 ? 'minus ' : ''}${num(Math.abs(v))} S bills`} className="relative min-w-0 flex-1 rounded">
            <i className="absolute inset-x-0 mx-auto max-w-5 rounded" style={{ top: `${((top - Math.max(v, 0)) / all) * 100}%`, height: `max(3px, ${(Math.abs(v) / all) * 100}%)`, background: d === at[0] ? (v < 0 ? 'var(--color-alert)' : 'var(--color-go)') : v < 0 ? '#7a4343' : '#1c6b3f' }} />
          </button>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[0.75rem] text-muted"><span>Day {days[0][0]}</span><span>Day {days.at(-1)[0]}</span></p>
    </Card>
  )
}
function Worth({ s }) {
  const r = calm(s), value = valueOf(s), left = runwayOf(s, r)
  return (
    <div>
      <div className="w-box flex items-center gap-3 px-3.5 py-3" data-spot="value"><Tile icon="chart" hue={s.hue} size={48} /><div className="min-w-0 flex-1"><p className="text-[0.8125rem] text-muted">Your company is worth<Why term="valuation" /></p><p className="tnum font-display text-2xl leading-tight"><Money n={value} /></p></div>{s.own < 0.999 && <div className="text-right"><p className="text-[0.8125rem] text-muted">You own<Why term="dilution" /></p><p className="tnum font-display text-lg leading-tight">{pct(s.own, s.own > 0.1 ? 0 : 1)}</p></div>}</div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Stat name="Run-rate" term="runrate" value={`§${num(runRate(s))}`} />
        <Stat name="Expenses" term="expenses" value={`${Math.round((spends(r) / Math.max(1, r.rev)) * 100)}%`} tone={r.net < 0 ? 'text-alert' : ''} />
        {r.net < 0 ? <Stat name="Runway" term="runway" value={`${small(left)} h`} tone="text-alert" /> : <Stat name="Margin" term="margin" value={pct(r.gross / Math.max(1, r.rev))} />}
      </div>
    </div>
  )
}

// ---- investors ---------------------------------------------------------------------------------------------------------------------------------------
const ASK = { // what they ask, how the answer is written, the word behind it, how they say what is right
  margin: ['What is your gross margin?', (v) => `${v}%`, 'margin'], back: ['How many of your customers come back?', (v) => `${v}%`, 'repeat'], cac: ['What does one new customer cost you?', (v) => `§${num(v)}`, 'cac'],
  cities: ['In how many cities do you sell?', (v) => String(v), 'cities'], own: ['How much of the company is still yours?', (v) => `${v}%`, 'dilution'],
}
const WHO = [['The careful one', 31], ['The partner', 47], ['The big ticket', 71]], SUIT = ['#2b3950', '#1d2739']
const PLAN = [['Product', 'box', (l) => `+${Math.round(l * 100)}% capacity`], ['Marketing', 'horn', (l) => `+${Math.round(l * 100)}% customers`], ['Both', 'shake', (l) => `+${Math.round(l * 55)}% of each`]] // in the order of USES
function Pitch({ onClose, toast }) {
  const s = useWorld().game, { user } = useAuth(), [p] = useState(() => pitch(s)), [answers, setAnswers] = useState([]), [step, setStep] = useState(0), [offer, setOffer] = useState(null), [done, setDone] = useState(null), [busy, setBusy] = useState(false)
  const right = p.asks.filter((q, n) => answers[n] === q.right).length, q = p.asks[step], said = answers[step]
  const close = (use) => { const r = play('raise', offer, answers, use); if (!r) return sound('no'); sound('stage'); cheer(); setDone(r) }
  const tell = async () => { setBusy(true); try { await post(s, 'raise', user.username); toast('tick', 'Posted on startsy.'); onClose() } catch (e) { toast('close', e.message) } setBusy(false) }
  if (done) return (
    <Sheet title={`${p.name} closed`} onClose={onClose} picture={<Model s={s} height={200} pay />}>
      <p className="text-center font-display text-3xl text-go"><Money n={done.sum} plus /></p>
      <p className="text-soft"><Money n={done.cash} className="text-ink" /> of it is in your bank to spend as you like. The rest goes into what you agreed on, and works for you from now on. You own {pct(s.own)} of {s.name}.</p>
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
      {!guest() && <Btn tone="quiet" className="w-full" disabled={busy} data-cta="world_posted" onClick={tell}><Icon name="share" size={18} />{busy ? 'Drawing the picture…' : 'Post it on startsy'}</Btn>}
    </Sheet>
  )
  if (q) return (
    <Sheet title={p.name} onClose={onClose}>
      <div className="flex items-center gap-3.5"><Person id={WHO[step][1]} apron={SUIT} size={6} /><div><p className="text-[0.8125rem] text-muted">Question {step + 1} of 3</p><p className="font-display text-lg leading-snug">{ASK[q.id][0]}<Why term={ASK[q.id][2]} /></p></div></div>
      <div className="grid gap-2">
        {q.options.map((v, i) => { const ok = said !== undefined && i === q.right, no = said === i && !ok; return <button key={i} type="button" disabled={said !== undefined} onClick={() => { sound(i === q.right ? 'claim' : 'no'); setAnswers([...answers, i]) }} className={`w-box flex min-h-12 items-center justify-between px-4 text-left font-display text-lg transition-colors ${ok ? 'on' : no ? '![--edge:var(--color-alert)]' : 'enabled:hover:bg-raised'}`}><span className="tnum"><Say>{ASK[q.id][1](v)}</Say></span>{(ok || no) && <Icon name={ok ? 'tick' : 'close'} className={ok ? 'text-go' : 'text-alert'} />}</button> })}
      </div>
      {said === undefined ? <p className="text-sm text-muted">Not sure? The small i shows your own number. Investors want founders who look it up.</p> : <><p className="text-sm text-soft">{said === q.right ? 'Right. They trust your numbers and pay 10% more.' : 'They have looked it up, and it is another number. No bonus for this one.'}</p><Btn className="w-full" onClick={() => setStep(step + 1)}>{step < 2 ? 'Next question' : 'See the offers'}</Btn></>}
    </Sheet>
  )
  if (offer === null) return (
    <Sheet title="Three offers" onClose={onClose}>
      <p className="text-soft">You knew {right} of 3 numbers. More money means a smaller part for you.<Why term="dilution" /></p>
      {p.offers.map((o, i) => (
        <button key={i} type="button" onClick={() => { sound('open'); setOffer(i) }} className="w-box flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-raised">
          <Person id={WHO[i][1]} apron={SUIT} size={4} />
          <span className="min-w-0 flex-1"><span className="block text-[0.8125rem] text-muted">{WHO[i][0]}</span><span className="block font-display text-xl leading-tight"><Money n={offerCash(p, i, right)} /></span><span className="block text-[0.8125rem] text-soft">for {pct(o.part)} of the company, you keep {pct(s.own * (1 - o.part))}</span></span>
          <Icon name="right" size={18} className="text-muted" />
        </button>
      ))}
    </Sheet>
  )
  return (
    <Sheet title="What is the money for?" onClose={onClose}>
      <p className="text-soft">Investors want a plan. {Math.round((1 - FREE) * 100)}% goes into it and lifts that part of the business for good. {Math.round(FREE * 100)}% is yours to decide.</p>
      {USES.map((u, k) => <button key={u.id} type="button" onClick={() => close(k)} className="w-box flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-raised"><Tile icon={PLAN[k][1]} hue={s.hue} /><span className="min-w-0 flex-1"><span className="block font-display text-lg leading-tight">{PLAN[k][0]}</span><span className="block text-[0.8125rem] text-go">{PLAN[k][2](p.offers[offer].lift)}</span></span><Icon name="right" size={18} className="text-muted" /></button>)}
      <Btn tone="quiet" className="w-full" onClick={() => setOffer(null)}>Back to the offers</Btn>
    </Sheet>
  )
}
function Round({ s, open }) {
  const { show } = useOutletContext(), k = s.rounds.length, R = pitch(s), run = runRate(s), closed = s.rounds.map(([sum, part, , day], i) => <li key={i} className="flex items-center justify-between gap-3 text-[0.8125rem]"><span className="flex items-center gap-2 text-soft"><Icon name="tick" size={18} className="text-go" />{ROUNDS[i].name}, day {day}</span><span className="tnum"><Money n={sum} /> for {pct(part)}</span></li>)
  const body = !R ? <p className="text-sm text-soft">Every round is closed. The next money comes from the S Exchange.</p>
    : R.from > s.stage ? <p className="flex items-center gap-2.5 text-sm text-muted"><Icon name="lock" size={18} />The {R.name} opens with the stage {STAGES[R.from].name}.</p>
      : (
        <div className="space-y-3">
          <Check done={paperDone(s, 0)} text="You are a registered company" go={() => show({ page: 'admin', spot: 'paper-0' })} />
          <div><Check done={run >= R.run} text={`A run-rate of §${num(R.run)}`} term="runrate" now={`§${num(run)}`} />{run < R.run && <Bar k={run / R.run} className="mt-2" />}</div>
          <Btn className="w-full" disabled={run < R.run || !paperDone(s, 0)} onClick={open}>Meet the investors</Btn>
        </div>
      )
  const mood = Math.round((around(s).bank.mood - 1) * 100)
  return <Card title={R ? R.name : 'Funding'} term="round" spot="round" tone={R && R.from <= s.stage && run >= R.run && paperDone(s, 0) ? 'gold' : ''} right={R && <span className="tnum text-[0.8125rem] text-muted">Round {k + 1} of {ROUNDS.length}</span>}>{R && mood !== 0 && <p className={`mb-3 text-sm ${mood > 0 ? 'text-go' : 'text-alert'}`}>Investors pay {Math.abs(mood)}% {mood > 0 ? 'more' : 'less'} than usual at the moment.<Why term="mood" /></p>}{body}{closed.length > 0 && <ul className="mt-3 space-y-1.5 border-t border-line pt-3">{closed}</ul>}</Card>
}
const Check = ({ done, text, term, now, go }) => <p className="flex items-center gap-2.5 text-sm"><Icon name={done ? 'tick' : 'lock'} size={18} className={done ? 'text-go' : 'text-muted'} /><span className={`flex-1 ${done ? 'text-soft' : ''}`}><Say>{text}</Say>{term && <Why term={term} />}</span>{!done && now && <span className="tnum text-muted"><Say>{now}</Say></span>}{!done && go && <Btn tone="quiet" small onClick={go}>Show me</Btn>}</p>

// ---- the bank, the fund, the exit ------------------------------------------------------------------------------------------------------------------------
function Loan({ s }) {
  const n = loanSum(s), L = s.loan, { open, hours, days, fee } = around(s).bank
  if (s.stage < 2) return null
  return (
    <Card title="Business loan" term="loan">
      {L ? <><Bar k={1 - L.owe / Math.max(L.owe, L.sum * (1 + fee))} /><div className="mt-3 flex items-center gap-3"><p className="min-w-0 flex-1 text-sm text-soft"><Money n={L.owe} className="text-ink" /> still to pay. EMI<Why term="emi" /> <Money n={L.edi} className="text-ink" /> a day.</p><Btn tone="quiet" className="shrink-0" disabled={s.cash < L.owe} onClick={() => { if (play('repay')) sound('claim') }}>Repay all</Btn></div></>
        : !open ? <p className="flex items-center gap-2.5 text-sm text-soft"><Icon name="lock" size={18} className="text-muted" />The S Bank lends nothing at the moment. It will not stay like that.</p>
        : n < 1000 ? <p className="text-sm text-soft">The S Bank lends you {hours} hours of your net profit. Make a profit first.</p>
          : <div className="flex items-center gap-3"><p className="min-w-0 flex-1 text-sm text-soft">Pay back <Money n={(n * (1 + fee)) / days} className="text-ink" /> a day for {days} days<Why term="emi" />, {Math.round(fee * 100)}% more than you got. The company stays yours.</p><Btn className="shrink-0" snd="" onClick={() => { if (play('loan')) { sound('claim'); cheer() } }}>Borrow <Money n={n} /></Btn></div>}
    </Card>
  )
}
function Insurance({ s }) {
  const r = calm(s)
  return (
    <Card title="Insurance" term="insurance" tone={s.safe ? 'on' : ''}>
      <div className="flex items-center gap-3"><Tile icon="umbrella" hue={s.hue} dark={!s.safe} /><p className="min-w-0 flex-1 text-sm text-soft">When something breaks it pays {COVER.pays * 100}% of the repair. <Money n={r.gross * COVER.share} className="text-ink" /> an hour.</p><button type="button" role="switch" aria-checked={!!s.safe} aria-label="Insurance" onClick={() => { sound('open'); play('safe', s.safe ? 0 : 1) }} className="w-switch"><i /></button></div>
    </Card>
  )
}
function Fund({ s }) { // the owner of startsy reads these
  const { fund } = useWorld(), [text, setText] = useState(''), [state, setState] = useState('')
  if (s.stage < 3 || guest()) return null
  const week = fund && Date.now() - fund.at < 7 * 864e5, send = async () => { setState('busy'); try { await askFund(text.trim()); setState(''); setText('') } catch (e) { setState(e.message) } }
  return (
    <Card title="The startsy fund">
      {week ? <p className="text-sm text-soft">{fund.status === 'open' ? `The startsy team is reading your pitch, sent ${ago(fund.at)}. The answer comes as a letter, within three days.` : fund.cash ? <>The fund said yes: <Money n={fund.cash} plus className="text-go" />. You can pitch again a week after the last time.</> : fund.status === 'late' ? 'Nobody got round to your pitch, and that is our fault. A present is waiting in your letters. You can pitch again a week after the last time.' : 'Not this time. You can pitch again a week after the last time.'}{fund.note && <Note text={fund.note} />}</p>
        : <div className="space-y-2.5"><p className="text-sm text-soft">A real person of the startsy team reads your pitch and may put game money into your startup. Say why you will win.</p><textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} rows={3} aria-label="Your pitch" placeholder="We sell…" className="field !rounded-2xl resize-none" />{state && state !== 'busy' && <p role="alert" className="text-sm text-alert">{state}</p>}<div className="flex items-center justify-between"><span className="tnum text-[0.8125rem] text-muted">{text.length} of 300</span><Btn disabled={text.trim().length < 10 || state === 'busy'} onClick={send}>Send the pitch</Btn></div></div>}
    </Card>
  )
}
function Exit({ s }) {
  const [ask, setAsk] = useState(false), navigate = useNavigate(), ipo = s.stage === STAGES.length - 1 && s.done.length === STAGES[s.stage].goals.length
  if (s.stage < EXIT_FROM) return null
  const stake = valueOf(s) * (ipo ? 1.4 : 1) * s.own, rep = repFor(stake)
  return (
    <Card title={ipo ? 'Ring the bell' : 'Sell the company'} term={ipo ? 'ipo' : 'exit'} spot="exit" tone={ipo ? 'gold' : ''}>
      <div className="flex items-center gap-3"><Tile icon="bell" hue={1} size={48} /><p className="min-w-0 flex-1 text-sm text-soft">{ipo ? 'The S Exchange pays 40% more than any buyer. ' : ''}Your shares: <Money n={stake} className="text-ink" />, and <b className="font-medium text-ink">+{num(rep)} reputation</b><Why term="reputation" />.</p><Btn tone={ipo ? 'gold' : 'quiet'} className="shrink-0" onClick={() => setAsk(true)}>{ipo ? 'Go public' : 'Sell'}</Btn></div>
      {ask && (
        <Sheet title={ipo ? `Take ${s.name} public?` : `Sell ${s.name}?`} onClose={() => setAsk(false)}>
          <p className="text-soft">This startup ends here and you open a new one. Reputation, badges and friends stay with you: everything you build next is {num((s.me.rep + rep) * 2)}% better from the first hour.{!ipo && s.stage < STAGES.length - 1 ? ' Your name grows faster the more the company is worth, so waiting can pay.' : ''}</p>
          <Btn tone="gold" className="w-full" snd="" onClick={() => { if (play('exit', ipo ? 'ipo' : 'sold')) { sound('stage'); navigate('/world') } }}>{ipo ? 'Ring the bell' : 'Sell it'}</Btn>
          <Btn tone="quiet" className="w-full" onClick={() => setAsk(false)}>Keep building</Btn>
        </Sheet>
      )}
    </Card>
  )
}
export default function Finance() {
  const s = useWorld().game, { toast } = useOutletContext(), [open, setOpen] = useState(false)
  return (
    <>
      <Room />
      <main className="w-page">
        <Worth s={s} />
        <Books s={s} />
        <Days s={s} />
        <Round s={s} open={() => { sound('open'); setOpen(true) }} />
        <Exit s={s} />
        <Loan s={s} />
        <Insurance s={s} />
        <Fund s={s} />
        {s.me.exits.length > 0 && <Card title="Companies you have built"><ul className="space-y-1.5 text-sm">{s.me.exits.map((x, i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{x.name}, {x.how === 'ipo' ? 'went public' : 'sold'} after {many(x.day, 'day')}</span><Money n={x.value} /></li>)}</ul></Card>}
      </main>
      {open && <Pitch onClose={() => setOpen(false)} toast={toast} />}
    </>
  )
}
