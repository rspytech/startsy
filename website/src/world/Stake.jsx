// startsy world: who owns the company, and buying a part of it back with one's own money (founder, 2026-12-28: "an option as a founder in the game to buy
// out other investors or cofounders equity (applies when he leaves too)"). The rules are in web-backend/src/services/world/stakes.js.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { fundPart, purseOf, sellable, valueOf } from '../../../web-backend/src/world/engine.js'
import { priceOfPart } from '../../../web-backend/src/world/fund.js'
import { called, part } from './Crew'
import { Terms, read, typed } from './Deck'
import { cheer } from './Pictures'
import { num } from './format'
import { sound } from './sound'
import { S, answerStake, askBack, useWorld } from './store'
import { Btn, Figures, Fold, Say, Sheet } from './ui'

const LEAST = 0.0005, FUND = 'The startsy fund'
export const former = (s) => (s.holders || []).filter((x) => x[1] >= LEAST).map(([id, x]) => ({ id, name: called(S.owners.find((o) => o.id === id) || { name: 'A former co-founder' }), x }))
export function Owners({ s }) { // everybody who owns a part; what is left to 100% belongs to the startsy fund
  const [one, setOne] = useState(null), own = S.seat < 0
  const crew = Object.entries(s.crew).map(([h, c]) => ({ id: c[0], name: called(S.crew?.find((p) => p.h === Number(h)) || { name: 'A co-founder' }), x: c[2] }))
  const rows = [{ name: own ? 'You' : called(S.crew[0]), x: s.own }, ...crew, ...former(s), { name: FUND, x: fundPart(s), fund: true }].filter((r) => r.x >= LEAST)
  return rows.length > 1 && (
    <Fold name="Who owns it" right={rows.length}>
      <ul className="space-y-1 text-sm">{rows.map((r) => (
        <li key={r.id || r.name} className="flex min-h-9 items-center justify-between gap-3"><span className="min-w-0 flex-1 truncate text-soft">{r.name}</span><span className="tnum">{part(r.x)}</span>
          {own && <span className="w-24 shrink-0 text-right">{(r.fund || r.id) && sellable(s, r.id) >= LEAST && (r.fund && S.fund?.buy && S.fund.status === 'open' ? <span className="text-muted">Asked</span> : <Btn small tone="quiet" onClick={() => setOne(r)}>Buy back</Btn>)}</span>}
        </li>
      ))}</ul>
      {one && <BuyBack s={s} from={one} onClose={() => setOne(null)} />}
    </Fold>
  )
}
function BuyBack({ s, from, onClose }) {
  const { toast } = useOutletContext(), value = valueOf(s), has = sellable(s, from.id), mine = Math.floor(purseOf(s.me)), [terms, setTerms] = useState(() => { const all = Math.round(has * 1000) / 1000; return typed(priceOfPart(value, all), all) }), [state, setState] = useState({}), { sum, part: percent, ok } = read(terms), dear = ok && sum > mine, most = ok && percent / 100 > has + LEAST
  const send = async () => { setState({ busy: true }); try { await askBack(from.id, { sum, part: percent }); sound('claim'); toast('send', `Your offer is with ${from.fund ? 'the startsy fund' : from.name}.`); onClose() } catch (e) { setState({ error: e.message }) } }
  return (
    <Sheet title={`Buy back from ${from.fund ? 'the startsy fund' : from.name}`} onClose={onClose}>
      <Figures list={[['They can sell', part(has), s.crew && Object.values(s.crew).some((c) => c[0] === from.id) ? 'vesting' : ''], ['Your account', `§${num(mine)}`, '', dear ? 'text-alert' : '']]} />
      <Terms terms={terms} onChange={setTerms} value={value} />
      {(state.error || dear || most) && <p role="alert" className="text-sm text-alert"><Say>{state.error || (most ? `They can sell ${part(has)} at most.` : `You pay from your own account, and §${num(sum - mine)} is missing there.`)}</Say></p>}
      <Btn className="w-full" snd="" disabled={state.busy || !ok || dear || most} data-cta="world_stake" onClick={send}><span><Say>{ok ? `Offer §${num(sum)}` : 'Offer'}</Say></span></Btn>
      <p className="text-[0.8125rem] text-muted">They can say yes, no, or name other numbers.</p>
    </Sheet>
  )
}
function Ask({ a }) { // "stake": the founder wants to buy the player's part. "stakeback": the player is the founder, and the other one names other numbers
  const s = useWorld().game, { toast } = useOutletContext(), [mine, setMine] = useState(null), [busy, setBusy] = useState(false), sells = a.kind === 'stake', them = a.who || {}, by = them.by || (sells ? 'The founder' : 'The owner'), name = sells ? them.name || 'the company' : s.name, value = sells ? a.value : valueOf(s), { sum, part: percent, ok } = mine ? read(mine) : {}, poor = !sells && a.sum > purseOf(s.me)
  const say = async (how) => { setBusy(true); try { await answerStake(a, how, how === 'offer' ? { sum, part: percent } : undefined); if (how === 'yes') { sound('stage'); cheer(); toast('shake', sells ? `Sold. §${num(a.sum)} goes to your own account.` : `${part(a.part)} of ${name} is yours again.`) } else toast('tick', how === 'no' ? 'You said no.' : 'Your offer is on its way.') } catch (e) { toast('close', e.message); setBusy(false) } }
  return (
    <section className="w-box space-y-3 px-3.5 py-3.5">
      <h1 className="font-display text-lg leading-tight"><Say>{sells ? `${by} offers you §${num(a.sum)} for ${part(a.part)} of ${name}` : `${by} asks for §${num(a.sum)} for ${part(a.part)} of ${name}`}</Say></h1>
      <p className="text-soft"><Say>{`That part is worth §${num(priceOfPart(value, a.part))} today.${a.was ? ` You ${sells ? 'asked for' : 'offered'} §${num(a.was[0])} for ${part(a.was[1])}.` : ''}`}</Say></p>
      {mine ? <><Terms terms={mine} onChange={setMine} value={value} /><Btn className="w-full" snd="" disabled={busy || !ok} onClick={() => say('offer')}><span><Say>{ok ? `${sells ? 'Ask for' : 'Offer'} §${num(sum)} for ${percent}%` : 'Offer'}</Say></span></Btn><Btn tone="quiet" className="w-full" onClick={() => setMine(null)}>Back</Btn></>
        : <><Btn className="w-full" snd="" disabled={busy || poor} onClick={() => say('yes')}><span><Say>{poor ? 'More than you have' : `${sells ? 'Sell for' : 'Pay'} §${num(a.sum)}`}</Say></span></Btn><div className="flex gap-2"><Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setMine(typed(a.sum, a.part))}>Counter offer</Btn><Btn tone="quiet" disabled={busy} onClick={() => say('no')}>No</Btn></div></>}
    </section>
  )
}
export const StakeAsks = () => useWorld().asked.filter((a) => a.kind === 'stake' || (a.kind === 'stakeback' && S.game)).map((a) => <Ask key={a.id} a={a} />)
