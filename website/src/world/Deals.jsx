// startsy world: deals with other startups (founder, 2026-12-26: "make the deals in such a way where users can decide what they earn/loose
// and what other party does"). One window is the table for both: what you give, what they give, for how long, and what that brings each of
// you in S bills an hour. It goes back and forth until somebody signs. Then the two shake hands, and a real partner brings a big order on
// top. What a deal is worth is worked out by web-backend/src/world/deals.js, here and on the server with the same rules.
import { useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Spinner, useLoad } from '../components/ui'
import { api } from '../lib/api'
import { BUSINESSES, BUSINESS_IDS, feeds } from '../../../web-backend/src/world/businesses.js'
import { LENGTHS, LEVEL, LEVELS, OPEN, ORDER, ROUNDS, fair, feeOf, matches, needsOf, sideOf, suggest, verdict, weigh } from '../../../web-backend/src/world/deals.js'
import { CITY, dealsOf, paperDone, worthOf } from '../../../web-backend/src/world/engine.js'
import { DAY } from '../../../web-backend/src/world/numbers.js'
import { rivalsAt } from '../../../web-backend/src/world/rivals.js'
import { Account } from './Crew'
import { Model, Person, cheer } from './Pictures'
import { Follow, byWhom } from './Startups'
import { HUES } from './art/iso'
import { hashOf, roomFor, tierOf } from './art/town'
import { many, num, pct, real } from './format'
import { pathOf } from './map'
import { invite, share } from './share'
import { sound } from './sound'
import { listed } from './steps'
import { S, answerDeal, nudge, offerDeal, openLetter, orderNow, useWorld } from './store'
import { Btn, Hits, Icon, Item, Level, Money, Pick, Say, Seg, Sheet, Tile, Why } from './ui'

const cap = (text) => text[0].toUpperCase() + text.slice(1)
const WAY = { // [name, what it means when you give it, when they do]; B: the business of whoever gives it
  ads: ['Customers', () => 'You tell your customers about them', () => 'They tell their customers about you'],
  goods: ['Supplies', (B) => `${cap(B.gives)}, cheaper for them`, (B) => `${cap(B.gives)}, cheaper for you`],
  team: ['Staff', () => 'Your people help out there', () => 'Their people help out here'],
  pay: ['S bills', () => 'You pay them every hour', () => 'They pay you every hour'],
}
const SIZE = ['A little', 'Some', 'A lot'], named = (way) => (way === 'pay' ? WAY.pay[0] : WAY[way][0].toLowerCase())
const VERDICT = { fair: ['Fair for both', 'text-go', '#00de62'], me: ['Better for you', 'text-gold', '#f0bf45'], them: ['Better for them', 'text-gold', '#f0bf45'], lose: ['You lose on this', 'text-alert', '#f26d6d'], cheat: ['They lose on this', 'text-alert', '#f26d6d'] }
const bare = ({ i, u, days }) => ({ i, u, days }), same = (a, b) => JSON.stringify(bare(a)) === JSON.stringify(bare(b))
export const signed = (l) => l.does?.find(([k]) => k === 'contract')?.[1] // what a letter about a deal has inside
export const knocks = ({ letters, asked }) => [...letters.filter(signed), ...asked.filter((a) => a.kind === 'deal' && a.who?.biz)] // hands to shake first, then offers to answer
export const knockOn = (x) => (x.terms ? { deal: { who: x.who, a: x } } : { shake: x }) // the window behind it

// ---- the table ------------------------------------------------------------------------------------------------------------------------------------------
function Half({ title, value: [way, size], sum, say, changed, fixed, onChange }) { // one of the two sides: what it is, how much of it, what it brings or costs you
  const n = sum(way, size), step = (by, label, icon) => <button type="button" aria-label={label} disabled={fixed || !SIZE[size + by]} onClick={() => { sound('open'); onChange([way, size + by]) }} className="grid size-10 place-items-center text-soft hover:text-ink disabled:opacity-30"><Icon name={icon} size={16} /></button>
  return (
    <section className="w-box px-3 py-2.5" aria-label={title}>
      <p className="mb-2 flex items-baseline justify-between gap-3"><span className="font-display">{title}{changed && <span className="ml-2 font-sans text-[0.8125rem] text-gold">Changed</span>}</span>{n ? <span className="whitespace-nowrap text-[0.8125rem] text-muted"><Money n={n} plus className={`text-[0.9375rem] font-medium ${n < 0 ? 'text-alert' : 'text-go'}`} /> an hour</span> : <span className="text-[0.8125rem] text-gold">Costs nothing</span>}</p>
      <div className="flex items-center gap-2">
        <Pick label={title} value={way} onChange={(w) => onChange([w, size])} options={Object.entries(WAY).map(([w, [name]]) => [w, name, <Money key={w} n={sum(w, size)} plus />])} className={`flex-1 ${fixed ? 'pointer-events-none' : ''}`} />
        <span role="group" aria-label={`How much: ${SIZE[size]}`} className="flex shrink-0 items-center rounded-full border border-line-strong">{step(-1, 'Less', 'minus')}<span className="w-11 text-center text-[0.8125rem]">{SIZE[size]}</span>{step(1, 'More', 'plus')}</span>
      </div>
      <p className="mt-2 text-[0.8125rem] leading-snug text-muted">{say}</p>
    </section>
  )
}
const Side = ({ name, x, days, right }) => ( // the share is against what they earn anyway: that is what makes a deal fair between a stall and a tower
  <p className={`whitespace-nowrap ${right ? 'text-right' : ''}`}><span className="tnum block text-[0.8125rem] text-muted">{name}, {x.k < 0 ? '−' : '+'}{pct(Math.abs(x.k))}</span><Money n={x.hour * days * 24} plus className={`text-lg font-medium leading-tight ${x.hour < 0 ? 'text-alert' : ''}`} /><span className="block text-[0.8125rem] text-muted">in all</span></p>
)
// The startups run by the game answer at once, and like this.
const HELLO = ['So, what do you bring us?', 'Sit down. Chai first, then business.', 'I have five minutes. Convince me.']
const TALK = {
  near: ['Almost. What about this?', 'So close. One small change.', 'Nearly there. Look at this.'],
  far: ['My accountant would faint. Try this.', 'No. But this I would sign.', 'We need something else. How about this?'],
  no: ['Not today. Come back tomorrow.', 'I am off home. Try again tomorrow.', 'We will not get there today. Tomorrow?'],
}
export function Deal({ who, a, toast, open, onClose }) { // who: the other startup; a: the offer they have made, if there is one
  const { data: P, error, retry } = useLoad(() => api(`/world/deal/${who.id}`), [who.id]), A = useMemo(() => P && sideOf(S.game, P.biz, P.n), [P]) // both as they are now, or the numbers would flicker while somebody thinks
  const [t, setT] = useState(null), [talk, setTalk] = useState(null), [busy, setBusy] = useState(false), [wrong, setWrong] = useState('')
  const by = who.by?.split(' ')[0] || who.name, head = { title: a ? `An offer from ${who.name}` : who.name, className: 'w-deal', onClose, icon: <Tile biz={who.biz} hue={who.hue} dark={who.game} size={48} />, sub: who.game ? `Run by the game${P ? `. ${P.temper}` : ''}` : `by ${who.by}, ${CITY[who.city].name}` }
  if (!P) return <Sheet {...head}>{error ? <><p className="text-soft">{error.message}</p><Btn tone="quiet" className="w-full" onClick={retry}>Try again</Btn></> : <div className="grid h-72 place-items-center"><Spinner aside /></div>}</Sheet>
  const me = S.game.biz, theirs = a?.terms || talk?.terms, terms = t || theirs || (P.last ? bare(P.last) : suggest(A, P.side)), signs = !!theirs && same(terms, theirs), over = talk?.say === 'no', fixed = over || a?.round >= ROUNDS
  const w = weigh(signs ? theirs : terms, A, P.side), v = verdict(w), [word, tone, colour] = VERDICT[v], was = a?.was || (talk?.terms && talk.asked)
  const fee = (k) => (signs && theirs.fee) || feeOf({ i: ['pay', k], u: ['ads', 0] }, A.g, P.side.g)
  const set = (x) => { if (fixed) return; const next = { ...bare(terms), ...x }; if (!fair(next)) next[x.i ? 'u' : 'i'] = ['ads', 1]; setT(next); setWrong('') } // money for money is no deal
  const even = () => { const x = suggest(A, P.side, terms.days, terms.u); sound('open'); set(verdict(weigh(x, A, P.side)) === 'fair' ? x : suggest(A, P.side, terms.days)) } // what you want stays, if there is a fair price for it
  const need = (who, needs, [way]) => (needs && needs !== way ? `. ${who} need ${named(needs)} most` : '')
  const [give, take] = [terms.i, terms.u], mine = needsOf(S.game)
  const says = {
    i: give[0] === 'goods' && feeds(me, P.biz) ? <span className="text-gold">Exactly what they need</span> : WAY[give[0]][1](BUSINESSES[me]) + need('They', P.needs, give),
    u: take[0] === 'goods' && feeds(P.biz, me) ? <span className="text-gold">Exactly what you need</span> : WAY[take[0]][2](BUSINESSES[P.biz]) + need('You', mine, take),
  }
  const act = async (f) => { setBusy(true); setWrong(''); try { await f() } catch (e) { setWrong(e.message); setBusy(false) } }
  const go = () => act(async () => {
    if (a && signs) return open({ shake: await answerDeal(a, 'yes') })
    if (a) { await answerDeal(a, 'change', bare(terms)); sound('claim'); toast('send', `Sent back. Now it is ${by}'s turn.`); return onClose() }
    const x = await offerDeal(who, bare(terms))
    if (x.letter) return open({ shake: x.letter })
    if (!x.say) { sound('claim'); toast('send', P.now ? `Sent. ${by} is playing right now.` : `Sent. ${by} has two days to answer.`); return onClose() }
    sound(x.say === 'no' ? 'no' : 'event'); setTalk({ ...x, asked: bare(terms) }); setT(null); setBusy(false)
  })
  const n = hashOf(who.city || ''), line = talk ? (talk.left === 1 ? 'My last word. Take it or leave it.' : TALK[talk.say][(n + talk.left) % 3]) : HELLO[n % 3]
  return (
    <Sheet {...head}>
      {who.game && <div className="flex items-end gap-3"><Person key={talk?.left} id={n} apron={HUES[who.hue]} mood={talk && !over ? 'happy' : ''} size={4} className="w-pop" /><p className="w-box min-w-0 flex-1 px-3.5 py-2.5"><span className="block">{line}</span>{!over && <span className="tnum block text-[0.8125rem] text-muted">{many(talk?.left ?? P.left, 'offer')} left today</span>}</p></div>}
      {!over && (
        <>
          <div className="w-terms">
            <Half title="You give" value={give} sum={(way, k) => A.costs[way]?.[k] ?? -fee(k)} say={says.i} changed={was && String(was.i) !== String(give) && signs} fixed={fixed} onChange={(i) => set({ i })} />
            <span className="relative z-10 mx-auto -my-2 grid size-7 place-items-center rounded-full border border-line-strong bg-raised text-soft" aria-hidden="true"><Icon name="swap" size={14} className="rotate-90" /></span>
            <Half title="They give" value={take} sum={(way, k) => A.gets[way]?.[k] ?? fee(k)} say={says.u} changed={was && String(was.u) !== String(take) && signs} fixed={fixed} onChange={(u) => set({ u })} />
          </div>
          <div className="flex items-center gap-3"><span className="text-sm text-muted">For</span><Seg label="How long" className="flex-1" value={terms.days} onChange={(days) => set({ days })} options={LENGTHS.map((d) => [d, real(d * DAY)])} /></div>
          {who.city && !S.game.at.includes(who.city) && paperDone(S.game, 1) && <p className="text-[0.8125rem] text-soft">They are at home in {CITY[who.city].name}. While the deal runs, your branch there costs half.</p>}
          {P.n > 0 && <p className="tnum text-[0.8125rem] text-gold">Deal number {P.n + 1} together: help counts {Math.round(LEVEL * Math.min(LEVELS, P.n) * 100)}% more</p>}
        </>
      )}
      {over ? <Btn className="w-full" onClick={onClose}>Got it</Btn> : (
        <div className="w-sum">
          <div className="flex items-end justify-between gap-3"><Side name="You" x={w[0]} days={terms.days} /><p className={`pb-0.5 text-center text-sm font-medium ${tone}`}>{word}<Why term="goodwill" /></p><Side name="They" x={w[1]} days={terms.days} right /></div>
          <div className="my-3 flex items-center gap-3"><div className="flex-1"><Level k={v === 'lose' ? 0 : v === 'cheat' ? 1 : w[0].k / (w[0].k + w[1].k)} colour={colour} /></div>{v !== 'fair' && !fixed && <Btn tone="quiet" className="tiny !px-3.5" snd="" onClick={even}>Make it fair</Btn>}</div>
          {wrong && <p role="alert" className="mb-3 text-sm text-alert">{wrong}</p>}
          <div className="flex gap-2">{a && <Btn tone="quiet" disabled={busy} onClick={() => act(async () => { await answerDeal(a, 'no'); onClose() })}>Not now</Btn>}<Btn className="flex-1" snd="" disabled={busy} data-cta={signs ? 'world_sign' : 'world_deal'} onClick={go}>{signs ? (a ? 'Sign it' : 'Agree') : a ? 'Send it back' : who.game ? 'Offer this' : 'Send the offer'}</Btn></div>
        </div>
      )}
    </Sheet>
  )
}

// ---- both have signed -----------------------------------------------------------------------------------------------------------------------------------
export function Shake({ l, toast, open, serve, onClose }) { // the deal begins with the handshake
  const W = useWorld(), s = W.game, p = signed(l), them = { stage: OPEN, city: s.city, ...p, ...(l.who || rivalsAt(W.day).find((r) => r.id === p.id)) }, [done, setDone] = useState(false), order = W.orders.find((o) => o.id === p.id), low = Math.max(...[s, them].map((x) => roomFor(tierOf(x.stage))))
  const { data } = useLoad(them.username ? `/world/s/${them.username}` : []), who = data?.who
  const shake = () => { if (openLetter(l)) { sound('stage'); cheer(); setDone(true) } else { toast('close', 'That did not work. Load the page again.'); onClose() } }
  return (
    <Sheet title={done ? `${p.name} is your partner` : `${cap(BUSINESSES[p.biz].gives)} ${BUSINESSES[s.biz].place}`} sub={done ? `For ${real(p.days * DAY)}` : p.game ? 'Shake hands, and it starts' : `${them.by || p.name} has signed too. Shake hands, and it starts`} onClose={onClose}
      picture={<div className="w-pair">{[s, them].map((x, i) => <div key={i}><Model s={x} height={low + 8} low={low} pay={done} /></div>)}<span className={done ? 'w-pop' : 'w-hop'} key={done}><Icon name={done ? 'heart' : 'shake'} size={26} /></span></div>}>
      <Hits list={p.does} fee={p.fee * p.days * 24} />
      {!done ? <Btn className="w-full" snd="" data-cta="world_shake" onClick={shake}>Shake hands</Btn> : (
        <>
          {order && <div className="w-box gold px-3.5 py-3"><p className="font-display">A big order on top</p><p className="mt-0.5 text-sm text-soft"><Say>{`Serve ${order.of} people together by this time tomorrow, and you both get §${num(worthOf(s, order.pays))}.`}</Say></p></div>}
          {order ? <Btn className="w-full" onClick={serve}>Start serving</Btn> : <Btn className="w-full" onClick={onClose}>Go on</Btn>}
          <div className="flex gap-2">{who && <Follow who={who} social={data.social} toast={toast} className="flex-1" />}<Btn tone="quiet" small className="flex-1" onClick={() => open({ tell: 'deal' })}><Icon name="share" size={16} />Tell others</Btn></div>
        </>
      )}
    </Sheet>
  )
}
export function Order({ o, s, toast }) { // so many people served by hand by the two together, then both are paid. Your part first, in your colour
  const x = orderNow(o), full = x.me >= o.most, part = (n, hue) => <i style={{ width: `${(n / o.of) * 100}%`, background: HUES[hue][0] }} />
  const push = async () => { try { await nudge(o); toast('bell', `${o.name} knows that you are serving.`) } catch (e) { toast('close', e.message) } }
  return (
    <div data-spot="order">
      <p className="tnum flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate">Big order with {o.name}</span><span className="shrink-0 text-soft">{num(x.me + x.they)} of {num(o.of)}</span></p>
      <span className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">{part(x.me, s.hue)}{part(x.they, o.hue === s.hue ? (o.hue + 1) % HUES.length : o.hue)}</span>
      <div className="mt-1.5 flex items-center justify-between gap-3"><p className="tnum text-[0.8125rem] leading-snug text-muted">{full ? 'Your part is done. Now it is their turn' : `You ${num(x.me)}, they ${num(x.they)}`}. <Money n={worthOf(s, o.pays)} plus className="text-gold" /> each, {real((o.until - Date.now()) / 1000)} left</p>{S.seat < 0 && <Btn small tone="quiet" className="shrink-0" disabled={o.told} onClick={push}>{o.told ? 'Nudged' : 'Nudge'}</Btn>}</div>
    </div>
  )
}

// ---- Friends, Deals -------------------------------------------------------------------------------------------------------------------------------------
export function Knock({ x, best }) { // somebody has signed, or has an offer
  const { open } = useOutletContext(), p = signed(x), go = () => open(knockOn(x))
  return <Item pic={<Tile biz={(p || x.who).biz} hue={(p || x.who).hue} />} name={(p || x.who).name} sub={p ? <span className="text-gold">Has signed</span> : `${x.round > 1 ? 'Changed: gives' : 'Gives'} ${named(x.terms.u[0])}, wants ${named(x.terms.i[0])}`} onOpen={go} right={<Btn small tone={best ? '' : 'quiet'} className="shrink-0" onClick={go}>{p ? 'Shake hands' : 'Look'}</Btn>} />
}
export function Dealing({ s, me }) {
  const W = useWorld(), { open, toast } = useOutletContext(), running = dealsOf(s), news = knocks(W), sent = W.sent.filter((x) => x.who?.biz), ready = !!me && s.stage >= OPEN
  const { data, error, retry } = useLoad(() => (ready ? api('/world/partners') : Promise.resolve(null)), [ready, running.length, news.length, sent.length]), list = data?.list.filter((c) => !sent.some((x) => x.to === c.id)) || []
  const fit = BUSINESS_IDS.filter((b) => matches(b, s.biz)), alone = data && !list.some((c) => !c.game && fit.includes(c.biz))
  const ask = async () => { const r = await share({ text: `I run ${s.name} in startsy world and need a partner for ${listed(fit)}. Open one, and we both earn more.`, url: invite(me, fit[0]) }); if (r) toast(r === 'sent' ? 'tick' : 'copy', r === 'sent' ? 'Sent.' : 'Copied. Paste it into any chat.') }
  if (!me) return <Account>In a deal two startups help each other, and you decide the terms. That needs an account, so that the other founder knows who asks.</Account>
  if (!ready) return <ul className="w-box w-list"><Item icon="shake" dark name="Deals with other startups" sub="Possible once somebody works for you" /></ul>
  return (
    <>
      {news.length > 0 && <ul className="w-box w-list">{news.map((x, i) => <Knock key={x.id} x={x} best={!i} />)}</ul>}
      {running.length > 0 && (
        <ul className="w-box w-list" aria-label="Your deals">{running.map((d) => { const o = W.orders.find((x) => x.id === d.id); return (
          <li key={d.id} className="space-y-3 border-line py-3 [&+&]:border-t">
            <Link to={pathOf(d)} className="flex items-center gap-3"><Tile biz={d.biz} hue={d.hue} dark={d.game} /><span className="min-w-0 flex-1"><span className="block truncate font-display leading-tight">{d.name}</span><span className="tnum mt-0.5 block text-[0.8125rem] text-muted">{real(d.to - s.t)} left</span></span><Icon name="right" size={18} className="text-muted" /></Link>
            <Hits list={d.does} fee={(d.fee * (d.to - s.t)) / 60} />
            {o && <Order o={o} s={s} toast={toast} />}
          </li>
        ) })}</ul>
      )}
      <header className="flex items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg leading-tight">Find a partner<Why term="goodwill" /></h1>{data && <span className="tnum text-[0.8125rem] text-muted">{data.room > 0 ? `${many(data.room, 'place')} free` : 'No place free'}</span>}</header>
      {data?.room < 1 ? <p className="px-1 text-soft">All your places for deals are taken. One gets free when a deal ends.</p> : list.length > 0 && (
        <ul className="w-box w-list">{list.map((c, i) => (
          <Item key={c.id} pic={<Tile biz={c.biz} hue={c.hue} dark={c.game} />} name={c.name} onOpen={() => open({ deal: { who: c } })}
            sub={<>{c.now ? <span className="text-go">Playing now</span> : byWhom(c)}{c.needs && `, needs ${named(c.needs)}`}{c.n > 0 && <span className="text-gold">, {many(c.n, 'deal')} before</span>}</>}
            right={!i && !news.length ? <Btn small className="shrink-0" onClick={() => open({ deal: { who: c } })}>Offer</Btn> : <>{matches(s.biz, c.biz) && <span className="text-[0.8125rem] text-gold">Match</span>}<Icon name="right" size={18} className="text-muted" /></>} />
        ))}</ul>
      )}
      {!data && (error ? <div className="px-1 text-soft">{error.message}<Btn tone="quiet" small className="mt-3 !flex" onClick={retry}>Try again</Btn></div> : <div className="grid place-items-center py-8"><Spinner aside /></div>)}
      {sent.length > 0 && <ul className="w-box w-list" aria-label="Your offers">{sent.map((x) => <Item key={x.to} pic={<Tile biz={x.who.biz} hue={x.who.hue} />} name={x.who.name} sub={x.no ? 'Said no. Something else, maybe?' : `Has ${real(172800 - (Date.now() - x.at) / 1000)} to answer`} to={pathOf(x.who)} right={x.no ? <Btn small tone="quiet" className="shrink-0" onClick={() => open({ deal: { who: x.who } })}>Try again</Btn> : <span className="text-[0.8125rem] text-muted">Waiting</span>} />)}</ul>}
      {data && <p className="px-1 text-[0.8125rem] text-muted"><Say>{`A real founder brings a big order on top: §${num(worthOf(s, ORDER.secs))} for each of you.`}</Say></p>}
      {alone && fit.length > 0 && <section className="w-box space-y-3 px-3.5 py-3.5"><p className="text-soft">A perfect match for you: {listed(fit)}. No founder has opened one yet.<Why term="synergy" /></p><Btn tone="quiet" small data-cta="world_invite" onClick={ask}><Icon name="send" size={16} />Ask a friend</Btn></section>}
    </>
  )
}
