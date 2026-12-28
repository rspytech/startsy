// startsy world: buying another founder's company (founder, 2026-12-27: "a company as in a real person who made it"). The list, the offer, the question on
// the other side of the table, and what comes of it. The rules are in web-backend/src/services/world/firms.js.
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { Spinner, useLoad } from '../components/ui'
import { afterLent, THEIRS, owes, valueOf } from '../../../web-backend/src/world/engine.js'
import { Account } from './Crew'
import { NoteField, Talk } from './Deck'
import { cheer } from './Pictures'
import { byWhom } from './Startups'
import { num } from './format'
import { lookAgain } from './map'
import { sound } from './sound'
import { S, answerFirm, askFirm, changed, switchTo, useWorld } from './store'
import { Btn, Figures, Icon, Item, Money, Note, Say, Sheet, Tile, Why } from './ui'

const YOURS = 1 - THEIRS, LEAST = 0.5, MOST = 3
const first = (c) => (c.by || 'They').split(' ')[0]
const round = (n) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 2); return Math.max(1, Math.round(n / k) * k) } // 1,23,456 is 1,23,000: nobody offers to the last S bill
export const brings = (gross) => gross * YOURS // of its profit, the rest is for its own people
function Price({ worth, value, onChange, label }) {
  return <label className="block"><span className="flex items-baseline justify-between gap-3"><span className="text-sm text-soft">{label}</span><Money n={value} className="font-display text-xl" /></span><input type="range" min={LEAST} max={MOST} step="0.01" value={value / worth} onChange={(e) => onChange(Math.min(Math.floor(worth * MOST), Math.max(Math.ceil(worth * LEAST), round(worth * Number(e.target.value)))))} aria-label={label} aria-valuetext={`${num(value)} S bills`} className="mt-1 h-11 w-full accent-[#00de62]" /></label>
}

export function useSwitch(toast) { // [busy, go]: to another company of one's own
  const [busy, setBusy] = useState(false), navigate = useNavigate()
  return [busy, async (x) => { setBusy(true); try { await switchTo(x.id); S.firm = null; lookAgain(); sound('stage'); navigate('/world'); toast('shop', `You run ${x.name} now.`) } catch (e) { toast('close', e.message) } setBusy(false) }]
}

export function BuyFirm({ c, toast, onClose }) { // c: a startup from the list, or from its own page
  const { data } = useLoad('/world/firms'), least = c.game ? c.value : Math.ceil(c.value * LEAST), [price, setPrice] = useState(c.value), [note, setNote] = useState(''), [busy, setBusy] = useState(false), can = data && (c.game ? data.can : data.earned), short = data ? least - can : 0, dear = data && price > can, waits = !c.game && data?.waits
  const go = async () => { setBusy(true); try { await askFirm(c.id, price, note.trim()); sound('claim'); if (!c.game) toast('shake', `${c.name}: your offer is on its way.`); onClose() } catch (e) { toast('close', e.message); setBusy(false) } }
  return (
    <Sheet title={`Buy ${c.name}`} icon={<Tile biz={c.biz} hue={c.hue} size={48} />} sub={byWhom(c)} onClose={onClose}>
      <Figures list={[c.game ? ['Its price', `§${num(c.value)}`] : ['Worth today', `§${num(c.value)}`, 'acquisition'], ...(c.game ? [] : [['From', `§${num(least)}`]]), ['You can pay', data ? `§${num(can)}` : '…', '', short > 0 ? 'text-alert' : '']]} />
      {short > 0 ? <p className="text-soft">Your company needs {c.game ? '' : 'to earn '}<Money n={short} className="font-medium text-ink" /> more{c.game ? ' in the bank' : ''} to buy it.</p>
        : data?.full ? <p className="text-soft">{data.full}</p> : waits ? <p className="text-soft">One offer at a time. The last one is not answered yet.</p> : <>
          {!c.game && <><Price label="Your offer" worth={c.value} value={price} onChange={setPrice} /><NoteField value={note} onChange={setNote} /></>}
          <Btn className="w-full" snd="" disabled={busy || !data || dear} data-cta="world_firm" onClick={go}><span>{dear ? 'More than you can pay' : <>{c.game ? 'Buy for ' : 'Offer '}<Money n={price} /></>}</span></Btn>
          <p className="text-[0.8125rem] text-muted">{c.game ? 'It is yours at once, with its products and its team.' : `${first(c)} can say yes, no, or write back with another price.`}</p>
        </>}
      {!c.game && data?.can > can && <p className="text-[0.8125rem] text-muted">Only money your company has earned buys another founder's company. Fund money and loans don't count.</p>}
    </Sheet>
  )
}
const SHOWN = 12
export function Market() { // Friends, Deals, "Buy a company": every company there is, those they can pay first
  const { open } = useOutletContext(), { user, asked } = useWorld(), { data, error, retry } = useLoad(user ? '/world/firms' : []), [all, setAll] = useState(false), w = data?.waits, theirs = w && (data.list.find((x) => x.id === w.id)?.name || 'a company')
  if (!user) return <Account>Make a free account first, then you can buy companies. Your startup comes along.</Account>
  if (!data) return error ? <div className="px-1 text-soft">{error.message}<Btn tone="quiet" small className="mt-3 !flex" onClick={retry}>Try again</Btn></div> : <div className="grid place-items-center py-8"><Spinner aside /></div>
  return (
    <>
      <FirmAsks list={asked} />
      {w && !w.mine && <p className="w-box px-3.5 py-3 text-soft"><Say>{`You offered §${num(w.price)} for ${theirs}. They have three days.`}</Say></p>}
      <header className="flex items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg leading-tight">All companies<Why term="acquisition" /></h1><span className="text-[0.8125rem] text-muted">You can pay <Money n={data.can} className="text-soft" /></span></header>
      <ul className="w-box w-list">{(all ? data.list : data.list.slice(0, SHOWN)).map((c) => { const short = c.least - (c.game ? data.can : data.earned); return <Item key={c.id} pic={<Tile biz={c.biz} hue={c.hue} />} dark={short > 0} name={c.name} sub={<>{byWhom(c)}<span className={`block ${short > 0 ? '' : 'text-go'}`}>{short > 0 ? <>You need {c.game ? '' : 'to earn '}<Money n={short} /> more</> : c.game ? 'You can buy it now' : <>Offers from <Money n={c.least} /></>}</span></>} onOpen={() => open({ firm: c })} right={<Money n={c.value} className="shrink-0 text-[0.9375rem] font-medium" />} /> })}</ul>
      {!all && data.list.length > SHOWN && <Btn tone="quiet" className="w-full" onClick={() => setAll(true)}>Show all {data.list.length}</Btn>}
    </>
  )
}

function FirmAsk({ a }) { // "buy": somebody wants this company. "sell": the owner of another one names a price
  const s = useWorld().game, { toast } = useOutletContext(), [sure, setSure] = useState(false), [other, setOther] = useState(false), [busy, setBusy] = useState(false), sells = a.kind === 'buy', them = a.who || {}, worth = sells ? valueOf(s) : them.value || a.price, [price, setPrice] = useState(a.price), [note, setNote] = useState(''), last = a.talk?.at(-1), names = sells ? [them.by || 'The buyer', 'You'] : ['You', them.by || 'The owner']
  const say = async (how, sum, words) => { setBusy(true); setSure(false); setOther(false); try { await answerFirm(a, how, sum, words); if (how === 'yes') { sound('stage'); cheer() } else toast('tick', how === 'no' ? 'You said no.' : 'Your answer is on its way.') } catch (e) { toast('close', e.message); setBusy(false) } }
  const yours = sells ? Math.max(0, afterLent(s, a.price - owes(s)).left) * s.own : 0
  return (
    <section className="w-box space-y-3 px-3.5 py-3.5">
      <h1 className="font-display text-lg leading-tight"><Say>{sells ? `${them.by || 'A founder'} wants to buy ${s.name} for §${num(a.price)}` : `${them.by || 'The founder'} asks for §${num(a.price)} for ${them.name || 'the company'}`}</Say><Why term="acquisition" /></h1>
      <p className="text-soft"><Say>{sells ? `Worth §${num(worth)} today. §${num(yours)} would be yours.${Object.keys(s.crew).length ? ' Your co-founders get their part too.' : ''}` : `You offered §${num(a.was)}. It becomes a second company of yours.`}</Say></p>
      {last?.[2] && <p><Note text={last[2]} from={them.by || 'They'} /></p>}
      <Talk list={a.talk?.map(([who, sum, words]) => [who, sum, 0, words])} me={sells ? 1 : 0} names={names} />
      <Btn className="w-full" snd="" disabled={busy} onClick={() => (sells ? setSure(true) : say('yes'))}><span>{sells ? 'Sell for ' : 'Pay '}<Money n={a.price} /></span></Btn>
      <div className="flex gap-2"><Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setOther(true)}>Reply</Btn><Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => say('no')}>No</Btn></div>
      {sure && <Sheet title={`Sell ${s.name}?`} sub="The company is gone, the money is yours." onClose={() => setSure(false)}><Btn tone="red" className="w-full" onClick={() => say('yes')}><span>Sell for <Money n={a.price} /></span></Btn><Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Keep it</Btn></Sheet>}
      {other && <Sheet title={`Reply to ${them.by || 'them'}`} sub={`On the table: §${num(a.price)}`} onClose={() => setOther(false)}><Price label="Your price" worth={worth} value={price} onChange={setPrice} /><NoteField value={note} onChange={setNote} /><Btn className="w-full" disabled={price === a.price && !note.trim()} onClick={() => say('price', price, note.trim())}><span>{price === a.price ? 'Send the note' : <>{sells ? 'Ask for ' : 'Offer '}<Money n={price} /></>}</span></Btn></Sheet>}
    </section>
  )
}
export const FirmAsks = ({ list }) => list.filter((a) => a.kind === 'buy' || a.kind === 'sell').map((a) => <FirmAsk key={a.id} a={a} />)
export function Bought({ firm: [, , name, , , gross], open, toast }) { // the letter has come: it is theirs
  const { garage } = useWorld(), [busy, go] = useSwitch(toast), it = garage.findLast((x) => x.name === name), close = () => { S.firm = null; changed() }
  return (
    <Sheet title={`${name} is yours`} icon={<Tile icon="shop" hue={1} size={48} />} sub="Its people stay. You run both, and switch in Admin." onClose={close}>
      {gross > 0 && <p className="text-center font-display text-3xl text-go"><Money n={brings(gross)} plus /><span className="block font-sans text-sm text-soft">more profit an hour</span></p>}
      {it && <Btn className="w-full" disabled={busy} onClick={() => go(it)}>Switch to it</Btn>}
      <Btn tone={it ? 'quiet' : ''} className="w-full" onClick={close}>{it ? 'Later' : 'Go on'}</Btn>
      <Btn tone="quiet" className="w-full" onClick={() => { close(); open({ tell: { what: 'firm', name } }) }}><Icon name="share" size={18} />Post on startsy</Btn>
    </Sheet>
  )
}
