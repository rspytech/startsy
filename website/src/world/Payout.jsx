// startsy world: paying out what the company has earned, to everybody who owns a part of it (founder, 2026-12-27). On your own it is a tap; with
// co-founders one asks and everybody else has to agree. The rules: payable and take in the engine, web-backend/src/services/world/payouts.js.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { payable } from '../../../web-backend/src/world/engine.js'
import { incomeTax } from '../../../web-backend/src/world/tax.js'
import { called, first } from './Crew'
import { num } from './format'
import { sound } from './sound'
import { S, answerPay, askPay, mine, play, useWorld } from './store'
import { Btn, Money, Say, Seg, Sheet, Why } from './ui'

const PARTS = [[0.25, 'A quarter'], [0.5, 'Half'], [1, 'All']]
const share = (s, seat) => (seat < 0 ? s.own : s.crew[seat]?.[2] || 0)
const until = (at) => { const d = new Date(at + 864e5); return `${d.toDateString() === new Date().toDateString() ? 'today' : 'tomorrow'}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase()}` } // a day to answer, as on the server
const names = (list) => list.map(called).join(list.length > 2 ? ', ' : ' and ')

export function PayOut({ onClose }) { // the window: how much, and who gets what
  const { game: s, crew, seat } = useWorld(), { toast } = useOutletContext(), most = payable(s), [k, setK] = useState(1), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const sum = text ? Number(text) : Math.floor(most * k), ok = sum >= 1 && sum <= most, together = Object.keys(s.crew).length > 0
  const all = (crew || [{ h: -1 }]).map((p) => [p.h === seat ? 'You' : called(p), share(s, p.h)]), rest = 1 - all.reduce((n, [, x]) => n + x, 0), tax = ok ? incomeTax(mine(), Math.floor(sum * share(s, seat))) : 0
  const go = async () => {
    if (!together) { const r = play('take', sum); if (!r) return sound('no'); sound('claim'); toast('bill', `§${num(r.mine)} is on your own account${r.tax ? `, after §${num(r.tax)} of tax` : ''}.`); return onClose() }
    setBusy(true); setError('')
    try { await askPay(sum); sound('claim'); toast('send', 'Asked. Everybody has a day to answer.'); onClose() } catch (e) { setError(e.message); setBusy(false) }
  }
  if (most < 1) return <Sheet title="Pay out" onClose={onClose}><p className="text-soft">There is nothing to pay out yet. Only what the company has earned itself can be yours.<Why term="dividend" /></p><Btn className="w-full" onClick={onClose}>Go on</Btn></Sheet>
  return (
    <Sheet title="Pay out" sub={`You can pay out §${num(most)}`} onClose={onClose}>
      <Seg className="w-full" label="How much" value={text ? 0 : k} onChange={(v) => { setK(v); setText('') }} options={PARTS} />
      <label className="flex items-center justify-between gap-3"><span className="text-soft">Or a number</span><input value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 15))} inputMode="numeric" autoComplete="off" placeholder={String(Math.floor(most * k))} aria-label="How many S bills" className="field tnum min-w-0 !w-44 text-right" /></label>
      {sum > most && <p className="text-sm text-alert"><Say>{`Not more than §${num(most)}.`}</Say></p>}
      <ul className="w-box divide-y divide-line px-3.5">{[...all, ...(rest > 0.0005 ? [[s.holders?.length ? 'Others who own a part' : 'The startsy fund', rest]] : [])].map(([name, x], i) => <li key={i} className="flex min-h-11 items-center justify-between gap-3"><span className="min-w-0 truncate">{name}</span><Money n={ok ? Math.floor(sum * x) : 0} className="shrink-0 font-medium" /></li>)}</ul>
      <p className="flex items-center justify-between gap-3 px-3.5 text-sm text-muted"><span>{tax ? 'Income tax on your part' : 'No income tax on this'}<Why term="incometax" /></span>{tax > 0 && <Money n={-tax} />}</p>
      {together && <p className="text-sm text-muted">Set aside while they answer, for one day at most.</p>}
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <Btn className="w-full" snd="" disabled={busy || !ok} data-cta="world_take" onClick={go}>{together ? 'Ask everyone' : <span>Pay out {ok && <Money n={sum} />}</span>}</Btn>
    </Sheet>
  )
}
export function PayAsked({ green }) { // a payout somebody has asked for: the question, or who hasn't answered yet
  const { game: s, crew, seat, pay: p, user } = useWorld(), { toast } = useOutletContext(), [busy, setBusy] = useState(false)
  if (!p || !crew || !s) return null
  const by = crew.find((x) => x.id === p.by), wait = crew.filter((x) => !p.yes.includes(x.id)), asks = !p.yes.includes(user)
  const say = async (how) => { setBusy(true); try { await answerPay(p, how); sound(how === 'yes' ? 'claim' : 'no') } catch (e) { toast('close', e.message) } setBusy(false) }
  return (
    <section className="w-box space-y-3 px-3.5 py-3.5" aria-label="Payout">
      <h2 className="font-display text-lg leading-tight"><Say>{asks ? `${by ? first(by) : 'Somebody'} wants to pay out §${num(p.sum)}` : `§${num(p.sum)} for everybody`}</Say><Why term="dividend" /></h2>
      <p className="text-soft"><Say>{asks ? `You would get §${num(Math.floor(p.sum * share(s, seat)) - incomeTax(mine(), Math.floor(p.sum * share(s, seat))))} after tax.` : `Waiting for ${names(wait)}. Set aside until ${until(p.at)}.`}</Say></p>
      {asks ? <div className="flex gap-2"><Btn tone={green ? '' : 'quiet'} className="flex-1" snd="" disabled={busy} data-cta="world_take" onClick={() => say('yes')}>Yes, pay out</Btn><Btn tone="quiet" className="px-6" snd="" disabled={busy} onClick={() => say('no')}>No</Btn></div>
        : p.by === user && <Btn tone="quiet" className="w-full" snd="" disabled={busy} onClick={() => say('no')}>Take it back</Btn>}
    </section>
  )
}
export function PayCard() { // on the team's page
  const { game: s, pay } = useWorld(), [open, setOpen] = useState(false), most = payable(s)
  return (
    <>
      {pay ? <PayAsked green /> : most >= 1 && <section className="w-box flex items-center justify-between gap-3 px-3.5 py-3"><p className="min-w-0"><span className="block text-[0.8125rem] text-muted">You can pay out<Why term="dividend" /></span><Money n={most} className="font-display text-lg leading-tight" /></p><Btn small tone="quiet" className="shrink-0" onClick={() => setOpen(true)}>Pay out</Btn></section>}
      {open && !S.pay && <PayOut onClose={() => setOpen(false)} />}
    </>
  )
}
