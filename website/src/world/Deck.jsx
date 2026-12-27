// startsy world: asking the startsy fund for money (founder, 2026-12-27: "keep a drop down of the things that they want to show, rather than just typing a
// box ... along with the note if they want. And it should be routed to me"). What can be shown and what a part costs: web-backend/src/world/fund.js.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { HOW, MOST, PARTS, PRICES, SHOW, hows, priceOfPart, slide } from '../../../web-backend/src/world/fund.js'
import { owes, paperDone, roundOf, valueOf } from '../../../web-backend/src/world/engine.js'
import { FREE, ROUNDS, STAGES, USES, liftOf } from '../../../web-backend/src/world/path.js'
import { Account } from './Crew'
import { cheer } from './Pictures'
import { ago, num, pct } from './format'
import { sound } from './sound'
import { paperName } from './steps'
import { S, answerFund, askFund, can, guest, openLetter, useWorld } from './store'
import { Btn, Decides, Figures, Fold, Icon, Item, Money, Note, Pick, Say, Seg, Sheet, Tile, Why, hueOf } from './ui'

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

function Request({ s }) { // for how much, what for, what to show: the money first, and where every part of it goes (founder, 2026-12-28: "be more clear while asking for funding")
  const { toast } = useOutletContext(), [show, setShow] = useState([['rev', 'number']]), [partOf, setPart] = useState(PARTS[1]), [price, setPrice] = useState(1), [use, setUse] = useState(2), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const value = Math.round(valueOf(s)), sum = priceOfPart(value, partOf, price), round = ROUNDS[roundOf(s)], put = (i, x) => setShow(show.map((y, k) => (k === i ? x : y)))
  const send = async () => { setBusy(true); setError(''); try { await askFund({ show, part: partOf, price, use, ...(note.trim() && { note: note.trim() }) }); sound('claim'); toast('send', 'Sent to the startsy fund.') } catch (e) { setError(e.message); setBusy(false) } } // else the page goes on without this form
  const Head = ({ n, children }) => <h2 className="font-display text-[1.0625rem] leading-tight"><span className="text-muted">{n}. </span>{children}</h2>
  return (
    <section className="w-box space-y-4 px-3.5 py-3.5" data-spot="round">
      <header><h1 className="font-display text-lg leading-tight">{round}<Why term="round" /></h1><p className="mt-1 text-sm text-soft">The startsy fund pays for a part of your company. A real person reads every request.</p></header>
      <div className="space-y-2.5">
        <Head n={1}>How much of your company do you sell?</Head>
        <Seg className="wide" label="The part you sell" value={partOf} onChange={setPart} options={PARTS.map((x) => [x, pct(x)])} />
        <p className="text-sm text-soft"><Say>{`${pct(partOf)} of your company is worth §${num(value * partOf)} today.`}</Say></p>
        <div><p className="mb-1.5 text-sm text-soft">You ask for</p><Pick className="w-full" label={`Your price for ${pct(partOf)}`} value={price} onChange={(v) => setPrice(Number(v))} options={PRICES.map(([p, name]) => [p, name, <Money key={p} n={priceOfPart(value, partOf, p)} />])} /></div>
        <Figures list={[['They pay', `§${num(sum)}`, '', 'text-go'], ['They get', pct(partOf)], ['You keep', share(s.own * (1 - partOf)), 'dilution']]} />
      </div>
      <div className="space-y-2.5">
        <Head n={2}>What is the money for?</Head>
        <Seg className="wide" label="What is the money for?" value={use} onChange={setUse} options={USES.map((u, k) => [k, PLAN[u.id][0]])} />
        <ul className="space-y-2 text-sm">
          <li className="flex justify-between gap-3"><span className="min-w-0"><span className="block">{{ product: 'Into your product', marketing: 'Into your marketing', both: 'Into product and marketing' }[USES[use].id]}</span><span className="block text-[0.8125rem] text-go">{PLAN[USES[use].id][1](liftOf(sum, value))}</span></span><Money n={sum - sum * FREE} className="shrink-0 font-medium" /></li>
          <li className="flex justify-between gap-3"><span className="min-w-0"><span className="block">Into your bank</span><span className="block text-[0.8125rem] text-muted">Yours to spend on anything</span></span><Money n={sum * FREE} className="shrink-0 font-medium" /></li>
        </ul>
      </div>
      <div className="space-y-2.5">
        <Head n={3}>Why should they say yes?</Head>
        <p className="text-sm text-soft">Show one to three of your numbers.</p>
        {show.map(([what, how], i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center gap-2"><Pick className="flex-[3]" label="Show" value={what} onChange={(v) => put(i, [v, hows(s, v).includes(how) ? how : 'number'])} options={SHOW.map((x) => [x.id, x.name])} /><Pick className="flex-[2]" label="As" value={how} onChange={(v) => put(i, [what, v])} options={HOW.filter((x) => hows(s, what).includes(x.id)).map((x) => [x.id, x.name])} />{show.length > 1 && <button type="button" aria-label="Take this away" className="-mr-2 grid size-9 shrink-0 place-items-center text-muted hover:text-ink" onClick={() => setShow(show.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button>}</div>
            <Slide data={slide(s, what, how)} hue={s.hue} />
          </div>
        ))}
        {show.length < MOST && <Btn small tone="quiet" onClick={() => setShow([...show, [SHOW.find((x) => !show.some((y) => y[0] === x.id)).id, 'number']])}>Add a number</Btn>}
      </div>
      <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} rows={2} aria-label="A note, if you like" placeholder="A note, if you like" className="field resize-none !rounded-2xl text-sm" />
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <Btn className="w-full" snd="" disabled={busy} data-cta="world_fund" onClick={send}>{busy ? 'One moment' : <span>Ask for <Money n={sum} /></span>}</Btn>
    </section>
  )
}
const Box = ({ title, children }) => <section className="w-box space-y-3 px-3.5 py-3.5" data-spot="round"><h1 className="font-display text-lg leading-tight">{title}</h1>{children}</section>
export function Offered({ a }) { // the fund's own offer
  const s = useWorld().game, { toast } = useOutletContext(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), all = a.part >= 1, { fund } = S
  const say = async (how) => {
    setBusy(true); setSure(false)
    try { const l = await answerFund(a, how); if (l && openLetter(l)) { sound('stage'); cheer(); toast('bank', `§${num(a.sum)} from the startsy fund.`, 'raise') } } catch (e) { toast('close', e.message); setBusy(false) }
  }
  return (
    <Box title={<Say>{all ? `The startsy fund wants to buy all of ${s.name} for §${num(a.sum)}` : `The startsy fund offers §${num(a.sum)} for ${share(a.part)}`}</Say>}>
      {!all && fund?.sum && <p className="text-soft"><Say>{`You asked for §${num(fund.sum)} for ${share(fund.part)}.`}</Say></p>}
      {a.words && <Note text={a.words} />}
      <Btn className="w-full" snd="" disabled={busy} onClick={() => (all ? setSure(true) : say('yes'))}>{all ? 'Sell it' : 'Take it'}</Btn>
      <Btn tone="quiet" className="w-full" disabled={busy} onClick={() => say('no')}>No</Btn>
      {sure && <Sheet title={`Sell all of ${s.name}?`} onClose={() => setSure(false)}><p className="text-soft"><Say>{`You get §${num(Math.max(0, a.sum - owes(s)) * s.own)} on your own account, and the company is gone.`}</Say></p><Btn tone="red" className="w-full" onClick={() => say('yes')}>Sell it</Btn><Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Keep it</Btn></Sheet>}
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
  if (fund?.status === 'open' && (same || fund.stage === undefined)) return (
    <Box title={`With the startsy fund since ${ago(fund.at).replace(' ago', '')}`}>
      <p className="text-soft">Usually answered within a day or two. After three days without an answer you get a small present and can ask again.</p>
      {s.asked === s.stage && STAGES[s.stage].goals.some((g) => g.round !== undefined) && <p className="flex items-center gap-2 text-sm text-soft"><Icon name="tick" size={18} className="text-go" />The goal counts already.</p>}
      {fund.show && <Fold bare name="What you have sent" right={<Say>{`§${num(fund.sum)} for ${share(fund.part)}`}</Say>}><div className="space-y-2">{fund.show.map((x, i) => <Slide key={i} data={x} hue={s.hue} />)}</div></Fold>}
    </Box>
  )
  if (s.rounds.length >= Math.min(ROUNDS.length, Math.max(1, s.stage - 2))) return <Box title={s.rounds.length < ROUNDS.length ? ROUNDS[roundOf(s)] : 'You have had every round'}><p className="text-soft">{s.rounds.length < ROUNDS.length ? 'One round in every stage. Move up, then ask for the next one.' : 'The next money comes from the S Exchange.'}</p></Box>
  if (fund?.status === 'no' && same && !anew) return <Box title="Not this time">{fund.words && <Note text={fund.words} />}<p className="text-soft">Better numbers help. You can ask again a day after the answer.</p><Btn className="w-full" disabled={now - fund.answered < DAY} onClick={() => setAnew(true)}>Ask again</Btn></Box>
  if (!paperDone(s, 0)) return <ul className="w-box w-list"><Item spot="round" pic={<Tile icon="stamp" hue={1} />} name={paperName(s.biz, 0)} sub={s.papers.some((x) => x[0] === 0) ? 'On its way. Then you can ask the startsy fund for money' : 'The startsy fund only gives money to a registered company'} right={!s.papers.some((x) => x[0] === 0) && <Btn small className="shrink-0" onClick={() => show({ page: 'admin', spot: 'paper-0' })}>Get it</Btn>} /></ul>
  return <Request s={s} />
}
