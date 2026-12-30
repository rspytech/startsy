// startsy world: deals with other startups (founder, 2026-12-30: "they will use my payment method, this will give me a steady supply of money
// in each transaction of theirs"). Every startup has five places for suppliers and room for customers of its own. A deal is a share of
// every sale: the two name shares until one says yes, and it runs until somebody ends it. Who can supply whom and what that brings is
// in web-backend/src/world/supply.js and deals.js, the same here and on the server.
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { Spinner, useLoad } from '../components/ui'
import { api } from '../lib/api'
import { BUSINESSES, BUSINESS_IDS, brief } from '../../../web-backend/src/world/businesses.js'
import { OPEN, aims, brings, earns, revOf, saves } from '../../../web-backend/src/world/deals.js'
import { CITY, dealsOf, tradesOf } from '../../../web-backend/src/world/engine.js'
import { rivalsAt } from '../../../web-backend/src/world/rivals.js'
import { CUSTOMERS, HIGH, LOW, PERK, PERKS, SUPPLY, slotOf, slotsOf, usual, within } from '../../../web-backend/src/world/supply.js'
import { Account } from './Crew'
import { NoteField } from './Deck'
import { Model, Person, cheer } from './Pictures'
import { Follow, byWhom } from './Startups'
import { HUES } from './art/iso'
import { hashOf, roomFor, tierOf } from './art/town'
import { lower, many, num, real } from './format'
import { pathOf } from './map'
import { invite, share } from './share'
import { sound } from './sound'
import { listed } from './steps'
import { S, answerDeal, endDeal, offerDeal, openLetter, repriceDeal, useWorld } from './store'
import { Btn, Figures, Hits, Icon, Item, Money, Note, Seg, Sheet, Tile, Why } from './ui'

export const percent = (rate) => `${Number((rate * 100).toFixed(2))}%`
const what = (seller) => SUPPLY[seller].what, slotName = (slot) => (slot === PERK ? 'Something for the team' : what(slot))
export const signed = (l) => l.kind === 'deal' && l.deal // what a letter about a deal has inside
export const knocks = ({ letters, asked }) => [...letters.filter(signed), ...asked.filter((a) => a.kind === 'deal' && a.who?.biz)] // hands to shake first, then offers to answer
export const knockOn = (x) => (x.rate ? { deal: { who: x.who, a: x } } : { shake: x }) // the window behind it

// ---- the table ------------------------------------------------------------------------------------------------------------------------------------------
// The startups run by the game answer at once, and like this.
const HELLO = ['So, what do you bring us?', 'Sit down. Chai first, then business.', 'I have five minutes. Convince me.']
const TALK = { near: 'Almost. What about this?', far: 'My accountant would faint. Try this.', no: 'Not today. Come back tomorrow.' }
const Side = ({ name, n, right }) => <p className={`min-w-0 ${right ? 'text-right' : ''}`}><span className="block truncate text-[0.8125rem] text-muted">{name}</span><Money n={n} plus className={`text-lg font-medium leading-tight ${n < 0 ? 'text-alert' : 'text-go'}`} /><span className="block text-[0.8125rem] text-muted">an hour</span></p>
export function Deal({ who, a, x, buys: wish, toast, open, onClose }) { // who: the other startup; a: the offer they have made; x: a deal that runs, for another share; buys: 1 when I would be the customer
  const s = S.game, { data: P, error, retry } = useLoad(() => api(`/world/deal/${who.id}`), [who.id])
  const [turn, setTurn] = useState(null), [named, setNamed] = useState(null), [talk, setTalk] = useState(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState('')
  const by = who.by?.split(' ')[0] || who.name, head = { title: a ? `An offer from ${who.name}` : who.name, className: 'w-deal', onClose, icon: <Tile biz={who.biz} hue={who.hue} dark={who.game} size={48} />, sub: who.game ? `Run by the game${P?.temper ? `. ${P.temper}` : ''}` : `by ${who.by || who.name}, ${CITY[who.city].name}` }
  if (!P) return <Sheet {...head}>{error ? <><p className="text-soft">{error.message}</p><Btn tone="quiet" className="w-full" onClick={retry}>Try again</Btn></> : <div className="grid h-72 place-items-center"><Spinner aside /></div>}</Sheet>
  const old = a || x, ways = old ? [old.buys ? 1 : 0] : [1, 0].filter((b) => (b ? P.buy : P.sell)), buys = ways.includes(turn) ? turn : ways.includes(wish) ? wish : ways.find((b) => !(b ? P.buy : P.sell).no) ?? ways[0]
  if (buys === undefined) return <Sheet {...head}><p className="text-soft">You have no use for each other's products yet.</p><Btn className="w-full" onClick={onClose}>Got it</Btn></Sheet>
  const [seller, buyer] = buys ? [P.biz, s.biz] : [s.biz, P.biz], way = buys ? P.buy : P.sell, no = !old && way.no, normal = usual(seller, buyer), theirs = a?.rate ?? talk?.rate, rate = named ?? theirs ?? x?.rate ?? aims(seller, buyer)
  const over = talk?.say === 'no' || way?.left === 0, signs = !!theirs && rate === theirs, deal = { c: x?.c || a?.c || 'new', id: who.id, name: who.name, biz: P.biz, city: who.city, buys, rate, rev: P.rev, game: P.game }
  const mine = brings(s, deal), other = buys ? Math.min(P.most, earns(seller, buyer, rate, revOf(s))) : saves(seller, buyer, rate, P.rev) + P.help
  const act = async (f) => { setBusy(true); setWrong(''); try { await f() } catch (e) { setWrong(e.message); setBusy(false) } }
  const go = () => act(async () => {
    const words = note.trim()
    if (a && signs) { const l = await answerDeal(a, 'yes'); if (l) return open({ shake: l }); sound('claim'); toast('tick', `${percent(rate)} from now on.`); return onClose() }
    if (a) { await answerDeal(a, 'change', rate, words); sound('claim'); toast('send', `Sent back. Now it is ${by}'s turn.`); return onClose() }
    if (x) { const { done } = await repriceDeal(x, who, rate, words); sound('claim'); toast(done ? 'tick' : 'send', done ? `${percent(rate)} from now on.` : `Sent. ${by} has two days to answer.`); return onClose() }
    const r = await offerDeal(who, buys, rate, words)
    if (r.letter) return open({ shake: r.letter })
    if (!r.say) { sound('claim'); toast('send', P.now ? `Sent. ${by} is playing right now.` : `Sent. ${by} has two days to answer.`); return onClose() }
    sound(r.say === 'no' ? 'no' : 'event'); setTalk(r); setNamed(null); setBusy(false)
  })
  const n = hashOf(who.city || ''), line = over ? TALK.no : talk ? (talk.left === 1 ? 'My last word. Take it or leave it.' : TALK[talk.say]) : HELLO[n % 3], left = talk?.left ?? way?.left
  return (
    <Sheet {...head}>
      <div className="w-terms space-y-3">
        {ways.length > 1 && <Seg label="Which way" value={buys} onChange={(b) => { setTurn(b); setNamed(null); setTalk(null); setWrong('') }} options={[[1, 'Buy from them'], [0, 'Sell to them']]} />}
        <section className="w-box space-y-2 px-3.5 py-3">
          <h3 className="font-display leading-tight">{buys ? `You use their ${lower(what(seller))}` : `They use your ${lower(what(seller))}`}<Why term="goodwill" /></h3>
          <p className="text-sm text-soft">{SUPPLY[seller].why}</p>
          {!no && !over && (
            <label className="block border-t border-line pt-2.5">
              <span className="flex items-baseline justify-between gap-3"><span className="text-sm text-soft">{buys ? 'You pay, of every sale' : 'They pay, of every sale'}</span><span className="tnum font-display text-xl">{percent(rate)}</span></span>
              <input type="range" min={LOW} max={HIGH} step="0.01" value={rate / normal} onChange={(e) => { setNamed(within(normal * Number(e.target.value), seller, buyer)); setWrong('') }} aria-label="Share of every sale" aria-valuetext={percent(rate)} className="mt-1 h-11 w-full accent-[#00de62]" />
              <span className="tnum block text-[0.8125rem] text-muted">An outside seller takes {percent(normal)}{x && `. Now it is ${percent(x.rate)}`}{a?.was && `. Before: ${percent(a.was)}`}</span>
            </label>
          )}
        </section>
        {who.game && !no && <div className="flex items-end gap-3"><Person key={talk?.left} id={n} apron={HUES[who.hue]} mood={talk && !over ? 'happy' : ''} size={3} className="w-pop" /><p className="w-box min-w-0 flex-1 px-3.5 py-2.5"><span className="block">{line}</span>{!over && left > 0 && <span className="tnum block text-[0.8125rem] text-muted">{many(left, 'offer')} left today</span>}</p></div>}
        {a?.note && <p className="w-box px-3.5 pb-3"><Note text={a.note} from={by} /></p>}
      </div>
      {no || over ? <>{no && <p className="text-soft">{no}</p>}<Btn className="w-full" onClick={onClose}>Got it</Btn></> : (
        <div className="w-sum space-y-3">
          <div className="flex items-end justify-between gap-3"><Side name="You" n={mine.all} /><Side name={who.name} n={other} right /></div>
          {mine.full && <p className="text-[0.8125rem] text-gold">Deals bring you as much as your company can handle. Grow to earn more.</p>}
          {!who.game && !signs && <NoteField value={note} onChange={setNote} />}
          {wrong && <p role="alert" className="text-sm text-alert">{wrong}</p>}
          <div className="flex gap-2">{a && <Btn tone="quiet" disabled={busy} onClick={() => act(async () => { await answerDeal(a, 'no'); onClose() })}>No</Btn>}<Btn className="flex-1" snd="" disabled={busy || (!!x && rate === x.rate)} data-cta={signs ? 'world_sign' : 'world_deal'} onClick={go}>{signs ? `Agree to ${percent(rate)}` : `Offer ${percent(rate)}`}</Btn></div>
        </div>
      )}
    </Sheet>
  )
}

// ---- both have said yes -----------------------------------------------------------------------------------------------------------------------------------
export function Shake({ l, toast, open, onClose }) { // the deal runs already; this is the moment for it
  const W = useWorld(), s = W.game, p = signed(l), them = { stage: OPEN, ...p, ...(l.who || rivalsAt(W.day).find((r) => r.id === p.id)) }, [done, setDone] = useState(false), low = Math.max(...[s, them].map((x) => roomFor(tierOf(x.stage)))), sum = brings(s, p).all
  const { data } = useLoad(them.username ? `/world/s/${them.username}` : []), who = data?.who, product = lower(what(p.buys ? p.biz : s.biz))
  const shake = () => { if (openLetter(l)) { sound('stage'); cheer(); setDone(true) } else { toast('close', 'That did not work. Load the page again.'); onClose() } }
  return (
    <Sheet title={p.buys ? `${p.name} supplies you` : `${p.name} is your customer`} sub={p.buys ? `Their ${product}, for ${percent(p.rate)} of your sales` : `Your ${product}, for ${percent(p.rate)} of their sales`} onClose={onClose}
      picture={<div className="w-pair">{[s, them].map((x, i) => <div key={i}><Model s={x} height={low + 8} low={low} pay={done} /></div>)}<span className={done ? 'w-pop' : 'w-hop'} key={done}><Icon name={done ? 'heart' : 'shake'} size={26} /></span></div>}>
      <p className="text-center font-display text-2xl text-go"><Money n={sum} plus /><span className="block font-sans text-sm text-soft">an hour for you, until one of you ends it</span></p>
      {!done ? <Btn className="w-full" snd="" data-cta="world_shake" onClick={shake}>Shake hands</Btn> : (
        <>
          <Btn className="w-full" onClick={onClose}>Go on</Btn>
          <div className="flex gap-2">{who && <Follow who={who} social={data.social} toast={toast} className="flex-1" />}<Btn tone="quiet" small className="flex-1" onClick={() => open({ tell: 'deal' })}><Icon name="share" size={16} />Tell others</Btn></div>
        </>
      )}
    </Sheet>
  )
}

// ---- Friends, Deals -------------------------------------------------------------------------------------------------------------------------------------
export function Knock({ x, best }) { // somebody has signed, or has an offer
  const { open } = useOutletContext(), p = signed(x), go = () => open(knockOn(x)), it = p || x.who
  return <Item pic={<Tile biz={it.biz} hue={it.hue} />} name={it.name} sub={p ? <span className="text-gold">Said yes</span> : x.c ? `Would like ${percent(x.rate)} from now on` : x.buys ? `${what(x.who.biz)} for ${percent(x.rate)} of your sales` : `Your ${lower(what(S.game.biz))} for ${percent(x.rate)} of theirs`} onOpen={go} right={<Btn small tone={best ? '' : 'quiet'} className="shrink-0" onClick={go}>{p ? 'Shake hands' : 'Look'}</Btn>} />
}
function Find({ s, slot, me, toast, open, onClose }) { // whom to ask: for one place of mine, or (slot null) to use what I make
  const { data, error, retry } = useLoad('/world/partners'), list = data && (slot ? data.suppliers[slot] || [] : data.customers), buys = slot ? 1 : 0
  const fit = slot === PERK ? PERKS.filter((b) => b !== s.biz) : slot ? [slot] : BUSINESS_IDS.filter((b) => slotOf(b, s.biz)), alone = list && !list.some((c) => !c.game)
  const ask = async () => { const r = await share({ text: `I run ${s.name} in startsy world and need a partner for ${listed(fit.slice(0, 3))}. Open one, and we both earn more.`, url: invite(me, fit[0]) }); if (r) toast(r === 'sent' ? 'tick' : 'copy', r === 'sent' ? 'Sent.' : 'Copied. Paste it into any chat.') }
  return (
    <Sheet title={slot ? slotName(slot) : 'Find a customer'} icon={<Tile icon={slot ? (slot === PERK ? 'heart' : BUSINESSES[slot].icon) : 'shake'} hue={s.hue} size={48} />} sub={!slot ? `Who could use your ${lower(what(s.biz))}` : slot === PERK ? 'A happy team works better' : SUPPLY[slot].why} onClose={onClose}>
      {!data ? (error ? <><p className="text-soft">{error.message}</p><Btn tone="quiet" className="w-full" onClick={retry}>Try again</Btn></> : <div className="grid place-items-center py-8"><Spinner aside /></div>)
        : list.length ? <ul className="w-box w-list">{list.map((c) => <Item key={c.id} pic={<Tile biz={c.biz} hue={c.hue} dark={c.game} />} name={c.name} sub={<>{c.now ? <span className="text-go">Playing now</span> : byWhom(c)}{(!slot || slot === PERK) && <span className="block">{slot ? what(c.biz) : brief(c.biz)}</span>}</>} onOpen={() => open({ deal: { who: c, buys } })} right={<Icon name="right" size={18} className="text-muted" />} />)}</ul>
          : <p className="text-soft">{data.room || slot ? 'Nobody is free for this at the moment.' : `You have ${CUSTOMERS} customers, and more you can't serve.`}</p>}
      {alone && <><p className="text-[0.8125rem] text-muted">Real founders bring twice as much. None is free here yet.</p><Btn tone="quiet" className="w-full" data-cta="world_invite" onClick={ask}><Icon name="send" size={18} />Ask a friend</Btn></>}
    </Sheet>
  )
}
function Running({ s, x, toast, open, onClose }) { // one deal: what it brings, another share, the end
  const navigate = useNavigate(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), seller = x.buys ? x.biz : s.biz, sum = brings(s, x)
  const end = async () => { setBusy(true); try { const { now } = await endDeal(x); toast('tick', now ? 'The deal is over.' : 'It ends in one day.'); onClose() } catch (e) { toast('close', e.message); setBusy(false) } }
  return (
    <Sheet title={x.name} icon={<Tile biz={x.biz} hue={x.hue} dark={x.game} size={48} />} sub={x.buys ? `Supplies you: ${lower(what(seller))}` : `Uses your ${lower(what(seller))}`} onClose={onClose}>
      <Figures list={[['Share', percent(x.rate), 'goodwill'], ['For you, an hour', `${sum.all < 0 ? '−' : '+'}§${num(Math.abs(sum.all))}`, '', sum.all < 0 ? 'text-alert' : 'text-go'], ...(x.buys ? [] : [['Their sales', `§${num(x.rev)}`]])]} />
      <p className="text-sm text-soft">{x.on ? SUPPLY[seller].why : `${x.name} isn't playing at the moment, so the deal rests. It goes on when they are back.`}</p>
      {x.to ? <p className="text-gold">Ends in {real(Math.max(60, (x.to - Date.now()) / 1000))}.</p> : sure ? (
        <><p className="text-soft">{x.on ? 'It runs for one more day, so that both can look for somebody else.' : 'It is over at once.'}</p><div className="flex gap-2"><Btn tone="red" className="flex-1" disabled={busy} onClick={end}>End it</Btn><Btn tone="quiet" className="flex-1" onClick={() => setSure(false)}>Keep it</Btn></div></>
      ) : <div className="flex gap-2"><Btn className="flex-1" disabled={!x.on} onClick={() => open({ deal: { who: x, x } })}>New share</Btn><Btn tone="quiet" className="flex-1" onClick={() => setSure(true)}>End deal</Btn></div>}
      <Btn tone="quiet" className="w-full" onClick={() => navigate(pathOf(x))}>Visit {x.name}</Btn>
    </Sheet>
  )
}
const state = (x) => (x.to ? <span className="text-gold">Ends soon</span> : !x.on && <span className="text-gold">Rests</span>)
export function Dealing({ s, me }) {
  const W = useWorld(), { open, toast } = useOutletContext(), [find, setFind] = useState(), [seen, setSeen] = useState(null), all = tradesOf(s), news = knocks(W), sent = W.sent.filter((x) => x.who?.biz), mine = all.filter((x) => !x.buys), slots = slotsOf(s.biz), by = (slot) => all.find((x) => x.buys && x.slot === slot), empty = slots.find((x) => !by(x)), x = all.find((y) => y.c === seen)
  if (!me) return <Account>In a deal another startup uses what you make and pays you a share of every sale. That needs an account, so that the other founder knows who asks.</Account>
  if (s.stage < OPEN) return <ul className="w-box w-list"><Item icon="shake" dark name="Deals with other startups" sub="Possible once somebody works for you" /></ul>
  const sum = (y) => <Money n={brings(s, y).all} plus className="shrink-0 text-[0.9375rem] font-medium text-go" />
  return (
    <>
      {news.length > 0 && <ul className="w-box w-list">{news.map((k, i) => <Knock key={k.id} x={k} best={!i} />)}</ul>}
      <section data-spot="customers-deals">
        <header className="mb-2 flex items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg leading-tight">Your customers<Why term="synergy" /></h1><span className="text-[0.8125rem] text-muted">For you, an hour</span></header>
        <ul className="w-box w-list">
          {mine.map((y) => <Item key={y.c} pic={<Tile biz={y.biz} hue={y.hue} dark={y.game} />} name={y.name} sub={<>{percent(y.rate)} of every sale {state(y)}</>} onOpen={() => setSeen(y.c)} right={sum(y)} />)}
          {mine.length < CUSTOMERS && <Item icon={BUSINESSES[s.biz].icon} hue={s.hue} name={mine.length ? 'One more' : `Sell your ${lower(what(s.biz))}`} sub="A share of every sale they make" onOpen={() => setFind(null)} right={<Btn small tone={news.length ? 'quiet' : ''} className="shrink-0" onClick={() => setFind(null)}>Find</Btn>} />}
        </ul>
      </section>
      <section>
        <header className="mb-2 flex items-baseline justify-between gap-3 px-1"><h2 className="font-display text-lg leading-tight">Your suppliers<Why term="supplier" /></h2><span className="tnum text-[0.8125rem] text-muted">{slots.filter(by).length} of {slots.length}</span></header>
        <ul className="w-box w-list">{slots.map((slot) => { const y = by(slot); return y
          ? <Item key={slot} pic={<Tile biz={y.biz} hue={y.hue} dark={y.game} />} name={what(y.biz)} sub={<>{y.name}, {percent(y.rate)} {state(y)}</>} onOpen={() => setSeen(y.c)} right={sum(y)} />
          : <Item key={slot} icon={slot === PERK ? 'heart' : BUSINESSES[slot].icon} dark name={slotName(slot)} sub={slot === PERK ? 'Lunches, a gym, new shoes' : `Outside seller, ${percent(usual(slot, s.biz))}`} onOpen={() => setFind(slot)} right={slot === empty ? <Btn small tone="quiet" className="shrink-0" onClick={() => setFind(slot)}>Find</Btn> : <Icon name="right" size={18} className="text-muted" />} /> })}</ul>
      </section>
      {sent.length > 0 && <ul className="w-box w-list" aria-label="Your offers">{sent.map((y) => <Item key={y.to} pic={<Tile biz={y.who.biz} hue={y.who.hue} />} name={y.who.name} sub={y.no ? `Said no to ${percent(y.rate)}` : `Has ${real(172800 - (Date.now() - y.at) / 1000)} to answer`} to={pathOf(y.who)} right={y.no && !y.c ? <Btn small tone="quiet" className="shrink-0" onClick={() => open({ deal: { who: y.who, buys: y.buys } })}>Try again</Btn> : <span className="tnum text-[0.8125rem] text-muted">{y.no ? '' : percent(y.rate)}</span>} />)}</ul>}
      {dealsOf(s).length > 0 && <ul className="w-box w-list" aria-label="Older deals">{dealsOf(s).map((d) => <li key={d.id} className="space-y-2 py-3 [&+&]:border-t"><p className="flex justify-between gap-3"><span className="truncate font-display">{d.name}</span><span className="tnum shrink-0 text-[0.8125rem] text-muted">{real(d.to - s.t)} left</span></p><Hits list={d.does} fee={(d.fee * (d.to - s.t)) / 60} /></li>)}</ul>}
      {find !== undefined && <Find s={s} slot={find} me={me} toast={toast} open={(y) => { setFind(undefined); open(y) }} onClose={() => setFind(undefined)} />}
      {x && <Running s={s} x={x} toast={toast} open={(y) => { setSeen(null); open(y) }} onClose={() => setSeen(null)} />}
    </>
  )
}
