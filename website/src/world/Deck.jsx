// startsy world: asking the startsy fund for money (founder, 2026-12-27: "keep a drop down of the things that they want to show, rather than just typing a
// box ... along with the note if they want. And it should be routed to me"). What can be shown and what a part costs: web-backend/src/world/fund.js.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { HOW, LIMITS, MOST, SHOW, hows, priceOfPart, slide } from '../../../web-backend/src/world/fund.js'
import { afterLent, owes, paperDone, purseOf, roundOf, valueOf } from '../../../web-backend/src/world/engine.js'
import { gainTax } from '../../../web-backend/src/world/tax.js'
import { FREE, ROUNDS, STAGES, USES, liftOf } from '../../../web-backend/src/world/path.js'
import { Account } from './Crew'
import { cheer } from './Pictures'
import { ago, num, small } from './format'
import { sound } from './sound'
import { paperName } from './steps'
import { S, answerFund, askFund, can, guest, openLetter, useWorld } from './store'
import { Btn, Decides, Figures, Fold, Icon, Item, Money, Note, Pick, Say, Seg, Sheet, Tile, Why, hueOf } from './ui'

const net = (s, sum) => sum - gainTax(sum - (s.paid || 0) * s.own) // what the founder keeps after tax
export const share = (x) => `${Math.round(x * 1000) / 10}%`
const inUnit = (v, unit) => (unit === 'bills' ? `${v < 0 ? '−' : ''}§${num(Math.abs(v))}` : unit === '%' ? `${Math.round(v)}%` : unit === 'star' ? `${v.toFixed(1)} stars` : num(Math.round(v)))
export function Slide({ data: { what, how, now, list, was, day }, hue = 0 }) { // one thing the founder shows, as the fund sees it
  const X = SHOW.find((x) => x.id === what), say = (v) => inUnit(v, X.unit), all = list?.map((x) => x[1]) || [], top = Math.max(0, ...all), low = Math.min(0, ...all), span = top - low || 1
  return (
    <figure className="rounded-xl border border-line bg-night px-3.5 py-3" style={hueOf(hue)}>
      <figcaption className="text-[0.8125rem] text-muted">{X.name}</figcaption>
      {how === 'growth' ? <div className="mt-1 flex items-end gap-4"><p className="tnum"><span className="block text-[0.8125rem] text-muted">Day {day}</span><span className="font-display text-lg leading-tight text-soft"><Say>{say(was)}</Say></span></p><Icon name="right" size={18} className="mb-1 text-muted" /><p className="tnum"><span className="block text-[0.8125rem] text-muted">Now</span><span className="font-display text-2xl leading-tight"><Say>{say(now)}</Say></span></p></div>
        : <p className="tnum mt-0.5 font-display text-2xl leading-tight"><Say>{say(now)}</Say></p>}
      {how === 'chart' && <div className="relative mt-2 flex h-16 gap-1" role="img" aria-label={`The last ${list.length} days`}>{list.map(([d, v], i) => <i key={d} className="relative min-w-0 flex-1"><b className="absolute inset-x-0 mx-auto block max-w-5 rounded-sm" style={{ top: `${((top - Math.max(v, 0)) / span) * 100}%`, height: `max(2px, ${(Math.abs(v) / span) * 100}%)`, background: i === list.length - 1 ? 'var(--hue)' : '#5b6161' }} /></i>)}</div>}
    </figure>
  )
}
export const PLAN = { product: ['Product', (l) => `+${Math.round(l * 100)}% capacity for good`], marketing: ['Marketing', (l) => `+${Math.round(l * 100)}% customers for good`], both: ['Both', (l) => `+${Math.round(l * 55)}% capacity and customers for good`] }

// Money and a part of the company, typed in: the same for a founder who asks and for the startsy fund (pages/admin/Fund.jsx). terms: { money, unit, percent } as typed
const UNITS = [[1, 'S bills'], [1e5, 'lakh'], [1e7, 'crore']], within = (v, [least, most]) => v >= least && v <= most
export const typed = (sum, part) => { const [unit] = UNITS.findLast(([u]) => sum >= u) || UNITS[0]; return { money: String(Math.round((sum / unit) * 100) / 100), unit, percent: String(Math.round(part * 1000) / 10) } }
export function read({ money, unit, percent }) { // { sum, part: in percent, ok }
  const sum = Math.round(Number(money) * unit), part = Math.round(Number(percent) * 10) / 10
  return { sum, part, ok: money !== '' && within(sum, LIMITS.sum) && within(part, LIMITS.part) }
}
export const against = (sum, worth) => { const x = sum / worth, off = Math.round(Math.abs(x - 1) * 100); return off < 1 ? 'exactly what it is worth' : x >= 2 ? `${small(x)} times what it is worth` : `${off}% ${x > 1 ? 'above' : 'below'} its worth` }
export function Terms({ terms, onChange, value }) { // value: what the company is worth today
  const { sum, part, ok } = read(terms), worth = priceOfPart(value, part / 100), put = (x) => onChange({ ...terms, ...x })
  return (
    <div className="space-y-2.5">
      <div className="flex items-end gap-2 text-sm">
        <label className="min-w-0 flex-1 text-muted">Money<input value={terms.money} onChange={(e) => put({ money: (e.target.value.replace(/[^\d.]/g, '').match(/^\d*\.?\d*/)[0]).slice(0, 15) })} inputMode="decimal" className="field tnum mt-1" /></label>
        <Pick label="Counted in" value={terms.unit} onChange={(v) => put({ unit: Number(v) })} options={UNITS} className="mb-0.5 shrink-0" />
        <label className="w-20 shrink-0 text-muted">Part in %<input value={terms.percent} onChange={(e) => put({ percent: (e.target.value.replace(',', '.').replace(/[^\d.]/g, '').match(/^\d*\.?\d?/)[0]).slice(0, 5) })} inputMode="decimal" className="field tnum mt-1" /></label>
      </div>
      <p className="text-sm text-soft" aria-live="polite"><Say>{!ok ? 'Name the money, and a part from 0.1 to 100%.' : `${part === 100 ? 'All of the company' : `${part}% of the company`} is worth §${num(worth)} today. §${num(sum)} is ${against(sum, worth)}.`}</Say></p>
    </div>
  )
}
export const Talk = ({ list, me, names = ['The founder', 'The startsy fund'] }) => list?.length > 1 && ( // what both sides have named so far. me: 0 the founder, 1 the fund. Without a part it is about a whole company (Firms.jsx)
  <Fold bare name="The talk so far" right={list.length}><ol className="space-y-2 text-sm">{list.map(([who, sum, part, words], i) => <li key={i}><span className="flex justify-between gap-3"><span className="text-muted">{who === me ? 'You' : names[who]}</span><span className="tnum"><Say>{`§${num(sum)}${part ? ` for ${share(part)}` : ''}`}</Say></span></span>{words && <span className="mt-0.5 block whitespace-pre-line text-soft">“{words}”</span>}</li>)}</ol></Fold>
)
export const NoteField = ({ value, onChange }) => <textarea value={value} onChange={(e) => onChange(e.target.value.slice(0, 300))} rows={2} aria-label="A note, if you like" placeholder="A note, if you like" className="field resize-none !rounded-2xl text-sm" />

function Request({ s }) { // for how much, what for, what to show: the money first, and where every part of it goes (founder, 2026-12-28: "be more clear while asking for funding")
  const { toast } = useOutletContext(), [show, setShow] = useState([['rev', 'number']]), [terms, setTerms] = useState(() => typed(priceOfPart(valueOf(s), 0.1), 0.1)), [own, setOwn] = useState(false), [sure, setSure] = useState(false), [use, setUse] = useState(2), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const value = Math.round(valueOf(s)), { sum, part, ok } = read(terms), all = part === 100, round = ROUNDS[roundOf(s)], put = (i, x) => setShow(show.map((y, k) => (k === i ? x : y)))
  const change = (x) => { const mine = own || x.money !== terms.money || x.unit !== terms.unit, p = read(x).part; setOwn(mine); setTerms(mine || !within(p, LIMITS.part) ? x : { ...typed(priceOfPart(value, p / 100), p / 100), percent: x.percent }) } // until they name a sum of their own it is what the part is worth
  const send = async () => { setSure(false); setBusy(true); setError(''); try { await askFund({ show, sum, part, use, ...(note.trim() && { note: note.trim() }) }); sound('claim'); toast('send', 'Sent to the startsy fund.') } catch (e) { setError(e.message); setBusy(false) } } // else the page goes on without this form
  const Head = ({ n, children }) => <h2 className="font-display text-[1.0625rem] leading-tight"><span className="text-muted">{n}. </span>{children}</h2>
  return (
    <section className="w-box space-y-4 px-3.5 py-3.5" data-spot="round">
      <header><h1 className="font-display text-lg leading-tight">{round}<Why term="round" /></h1><p className="mt-1 text-sm text-soft">The startsy fund pays for a part of your company. A real person reads every request.</p></header>
      <div className="space-y-2.5">
        <Head n={1}>What do you ask for?</Head>
        <Terms terms={terms} onChange={change} value={value} />
        {ok && <Figures list={[['They pay', `§${num(sum)}`, '', 'text-go'], ['They get', `${part}%`], ['You keep', share(s.own * (1 - part / 100)), 'dilution']]} />}
      </div>
      {!all && <div className="space-y-2.5">
        <Head n={2}>What is the money for?</Head>
        <Seg className="wide" label="What is the money for?" value={use} onChange={setUse} options={USES.map((u, k) => [k, PLAN[u.id][0]])} />
        {ok && <ul className="space-y-2 text-sm">
          <li className="flex justify-between gap-3"><span className="min-w-0"><span className="block">{{ product: 'Into your product', marketing: 'Into your marketing', both: 'Into product and marketing' }[USES[use].id]}</span><span className="block text-[0.8125rem] text-go">{PLAN[USES[use].id][1](liftOf(sum, value))}</span></span><Money n={sum - sum * FREE} className="shrink-0 font-medium" /></li>
          <li className="flex justify-between gap-3"><span className="min-w-0"><span className="block">Into your bank</span><span className="block text-[0.8125rem] text-muted">Yours to spend on anything</span></span><Money n={sum * FREE} className="shrink-0 font-medium" /></li>
        </ul>}
      </div>}
      <div className="space-y-2.5">
        <Head n={all ? 2 : 3}>Why should they say yes?</Head>
        <p className="text-sm text-soft">Show one to three of your numbers.</p>
        {show.map(([what, how], i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center gap-2"><Pick className="flex-[3]" label="Show" value={what} onChange={(v) => put(i, [v, hows(s, v).includes(how) ? how : 'number'])} options={SHOW.map((x) => [x.id, x.name])} /><Pick className="flex-[2]" label="As" value={how} onChange={(v) => put(i, [what, v])} options={HOW.filter((x) => hows(s, what).includes(x.id)).map((x) => [x.id, x.name])} />{show.length > 1 && <button type="button" aria-label="Take this away" className="-mr-2 grid size-9 shrink-0 place-items-center text-muted hover:text-ink" onClick={() => setShow(show.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button>}</div>
            <Slide data={slide(s, what, how)} hue={s.hue} />
          </div>
        ))}
        {show.length < MOST && <Btn small tone="quiet" onClick={() => setShow([...show, [SHOW.find((x) => !show.some((y) => y[0] === x.id)).id, 'number']])}>Add a number</Btn>}
      </div>
      <NoteField value={note} onChange={setNote} />
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <Btn className="w-full" snd="" disabled={busy || !ok} data-cta="world_fund" onClick={() => (all ? setSure(true) : send())}>{busy ? 'One moment' : <span>Ask for {ok && <Money n={sum} />}</span>}</Btn>
      {sure && <Sheet title={`Sell all of ${s.name}?`} onClose={() => setSure(false)}><p className="text-soft">If the startsy fund says yes, the company is theirs and you start a new one with your part of the money.</p><Btn tone="red" className="w-full" onClick={send}>Ask for it</Btn><Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Back</Btn></Sheet>}
    </section>
  )
}
const Box = ({ title, children }) => <section className="w-box space-y-3 px-3.5 py-3.5" data-spot="round"><h1 className="font-display text-lg leading-tight">{title}</h1>{children}</section>
export function Offered({ a }) { // the fund's own offer: take it, say no, or answer with numbers of one's own
  const s = useWorld().game, { toast } = useOutletContext(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), all = a.part >= 1, { fund } = S, [mine, setMine] = useState(null), [note, setNote] = useState(''), { sum, part, ok } = mine ? read(mine) : {} // mine: the counter offer while it is typed
  const buy = a.buy, poor = buy && a.sum > purseOf(s.me) // the founder buys back, the fund has named its price
  const say = async (how) => {
    setBusy(true); setSure(false)
    try { const l = await answerFund(a, how, how === 'offer' ? { sum, part, ...(note.trim() && { note: note.trim() }) } : undefined); if (how === 'offer') { sound('claim'); return toast('send', 'Your offer is on its way.') } if (l && openLetter(l)) { sound('stage'); cheer(); if (buy) toast('bank', `${share(a.part)} of ${s.name} is yours again.`); else toast('bank', `§${num(a.sum)} from the startsy fund.`, 'raise') } } catch (e) { toast('close', e.message); setBusy(false) }
  }
  return (
    <Box title={<Say>{buy ? `The startsy fund asks for §${num(a.sum)} for ${share(a.part)}` : all ? `The startsy fund wants to buy all of ${s.name} for §${num(a.sum)}` : `The startsy fund offers §${num(a.sum)} for ${share(a.part)}`}</Say>}>
      {!all && fund?.sum && <p className="text-soft"><Say>{`You ${buy ? 'offered' : 'asked for'} §${num(fund.sum)} for ${share(fund.part)}.`}</Say></p>}
      {a.words && <Note text={a.words} />}
      <Talk list={a.talk} me={0} />
      {mine ? <><Terms terms={mine} onChange={setMine} value={valueOf(s)} /><NoteField value={note} onChange={setNote} /><Btn className="w-full" snd="" disabled={busy || !ok} onClick={() => say('offer')}><span><Say>{!ok ? 'Offer' : buy ? `Offer §${num(sum)} for ${part}%` : `Offer ${part}% for §${num(sum)}`}</Say></span></Btn><Btn tone="quiet" className="w-full" onClick={() => setMine(null)}>Back</Btn></>
        : <><Btn className="w-full" snd="" disabled={busy || poor} onClick={() => (all && !buy ? setSure(true) : say('yes'))}>{poor ? 'More than you have' : buy ? 'Pay it' : all ? 'Sell it' : 'Take it'}</Btn><div className="flex gap-2"><Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setMine(typed(a.sum, a.part))}>Counter offer</Btn><Btn tone="quiet" disabled={busy} onClick={() => say('no')}>No</Btn></div></>}
      {sure && <Sheet title={`Sell all of ${s.name}?`} onClose={() => setSure(false)}><p className="text-soft"><Say>{`You get §${num(net(s, Math.max(0, afterLent(s, a.sum - owes(s)).left) * s.own))} on your own account, and the company is gone.`}</Say></p><Btn tone="red" className="w-full" onClick={() => say('yes')}>Sell it</Btn><Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Keep it</Btn></Sheet>}
    </Box>
  )
}
const DAY = 864e5
export function Round({ s }) { // where the next round stands
  const { fund, asked, letters } = useWorld(), { show, open, toast } = useOutletContext(), [now] = useState(Date.now), [anew, setAnew] = useState(false), a = asked.find((x) => x.kind === 'fund'), l = letters.find((x) => x.kind === 'fund' && x.what === 'yes'), same = fund?.stage === s.stage
  if (guest()) return <div data-spot="round"><Account>The startsy fund only deals with members. Make a free account, and your startup comes along.</Account></div>
  if (!can('ask')) return <div data-spot="round"><Decides does="ask" /></div>
  if (a) return <Offered a={a} />
  if (l) { const [what, sum, x] = l.does[0]; return <Box title={<Say>{what === 'round' ? `The startsy fund is in: §${num(sum)} for ${share(x)}` : `The startsy fund has bought ${s.name}`}</Say>}>{l.note && <Note text={l.note} />}<Btn className="w-full" snd="" onClick={() => { if (openLetter(l)) { sound('stage'); cheer(); if (what === 'round') open({ tell: 'raise' }) } else toast('close', 'That did not work. Load the page again.') }}>Take it</Btn></Box> }
  if (fund?.status === 'open' && fund.buy) return <Box title="Your offer is with the startsy fund"><p className="text-soft"><Say>{`§${num(fund.sum)} for ${share(fund.part)} of ${s.name}. Usually answered within a day or two, then you can ask for money again.`}</Say></p><Talk list={fund.talk} me={0} /></Box>
  if (fund?.status === 'open' && (same || fund.stage === undefined)) return (
    <Box title={`With the startsy fund since ${ago(fund.at).replace(' ago', '')}`}>
      <p className="text-soft">Usually answered within a day or two. After three days without an answer you get a small present and can ask again.</p>
      {s.asked === s.stage && STAGES[s.stage].goals.some((g) => g.round !== undefined) && <p className="flex items-center gap-2 text-sm text-soft"><Icon name="tick" size={18} className="text-go" />The goal counts already.</p>}
      <Talk list={fund.talk} me={0} />
      {fund.show && <Fold bare name="What you have sent" right={<Say>{`§${num(fund.sum)} for ${share(fund.part)}`}</Say>}><div className="space-y-2">{fund.show.map((x, i) => <Slide key={i} data={x} hue={s.hue} />)}</div></Fold>}
    </Box>
  )
  if (s.rounds.length >= Math.min(ROUNDS.length, Math.max(1, s.stage - 2))) return <Box title={s.rounds.length < ROUNDS.length ? ROUNDS[roundOf(s)] : 'You have had every round'}><p className="text-soft">{s.rounds.length < ROUNDS.length ? 'One round in every stage. Move up, then ask for the next one.' : 'The next money comes from the S Exchange.'}</p></Box>
  if (fund?.status === 'no' && same && !fund.buy && !anew) return <Box title="Not this time">{fund.words && <Note text={fund.words} />}<p className="text-soft">Better numbers help. You can ask again a day after the answer.</p><Btn className="w-full" disabled={now - fund.answered < DAY} onClick={() => setAnew(true)}>Ask again</Btn></Box>
  if (!paperDone(s, 0)) return <ul className="w-box w-list"><Item spot="round" pic={<Tile icon="stamp" hue={1} />} name={paperName(s.biz, 0)} sub={s.papers.some((x) => x[0] === 0) ? 'On its way. Then you can ask the startsy fund for money' : 'The startsy fund only gives money to a registered company'} right={!s.papers.some((x) => x[0] === 0) && <Btn small className="shrink-0" onClick={() => show({ page: 'admin', spot: 'paper-0' })}>Get it</Btn>} /></ul>
  return <Request s={s} />
}
