// startsy world: buying another founder's company (founder, 2026-12-27: "a company as in a real person who made it"). The list, the offer, the question on
// the other side of the table, and what comes of it. The rules are in web-backend/src/services/world/firms.js.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Spinner, useLoad } from '../components/ui'
import { THEIRS, valueOf } from '../../../web-backend/src/world/engine.js'
import { HOUR } from '../../../web-backend/src/world/numbers.js'
import { Account } from './Crew'
import { cheer } from './Pictures'
import { byWhom } from './Startups'
import { num, real } from './format'
import { sound } from './sound'
import { S, answerFirm, askFirm, changed, useWorld } from './store'
import { Btn, Figures, Icon, Item, Money, Say, Sheet, Tile, Why } from './ui'

const YOURS = 1 - THEIRS, LEAST = 0.5, MOST = 3
const first = (c) => (c.by || 'They').split(' ')[0]
const round = (n) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 2); return Math.max(1, Math.round(n / k) * k) } // 1,23,456 is 1,23,000: nobody offers to the last S bill
export const brings = (gross) => gross * YOURS // of its profit, the rest is for its own people
function Price({ worth, value, onChange, label }) {
  return <label className="block"><span className="flex items-baseline justify-between gap-3"><span className="text-sm text-soft">{label}</span><Money n={value} className="font-display text-xl" /></span><input type="range" min={LEAST} max={MOST} step="0.01" value={value / worth} onChange={(e) => onChange(Math.min(Math.floor(worth * MOST), Math.max(Math.ceil(worth * LEAST), round(worth * Number(e.target.value)))))} aria-label={label} aria-valuetext={`${num(value)} S bills`} className="mt-1 h-11 w-full accent-[#00de62]" /></label>
}

export function BuyFirm({ c, toast, onClose }) { // c: a startup from the list, or from its own page
  const { data, set } = useLoad('/world/firms'), [price, setPrice] = useState(() => Math.ceil(c.value)), [busy, setBusy] = useState(false), dear = data && price > data.can
  const go = async () => { setBusy(true); try { await askFirm(c.id, price); set({ ...data, waits: { id: c.id, price, mine: false } }); sound('claim'); toast('shake', `${c.name}: your offer is on its way.`); onClose() } catch (e) { toast('close', e.message); setBusy(false) } }
  return (
    <Sheet title={`Buy ${c.name}`} icon={<Tile biz={c.biz} hue={c.hue} size={48} />} sub={byWhom(c)} onClose={onClose}>
      <Figures list={[['Worth today', `§${num(c.value)}`, 'acquisition'], ['Adds an hour', `§${num(brings(c.gross))}`], ['You can pay', data ? `§${num(data.can)}` : '…', '', dear ? 'text-alert' : '']]} />
      <Price label="Your offer" worth={c.value} value={price} onChange={setPrice} />
      <p className="text-sm text-soft"><Say>{`Its people stay, and the rest of its profit is yours. Paid back in ${real((price / brings(c.gross)) * HOUR)}.`}</Say></p>
      <Btn className="w-full" snd="" disabled={busy || !data || dear || !!data.waits} data-cta="world_firm" onClick={go}><span>{data?.waits ? 'One offer at a time' : dear ? 'More than you can pay' : <>Offer <Money n={price} /></>}</span></Btn>
      <p className="text-[0.8125rem] text-muted">{first(c)} can say yes, no, or name another price.</p>
    </Sheet>
  )
}
export function Market() { // Friends, Deals, "Buy a company"
  const { open } = useOutletContext(), { user, asked } = useWorld(), { data, error, retry } = useLoad(user ? '/world/firms' : []), w = data?.waits, theirs = w && (data.list.find((x) => x.id === w.id)?.name || 'a company')
  if (!user) return <Account>The companies you can buy belong to other founders. Make a free account first, and your startup comes along.</Account>
  if (!data) return error ? <div className="px-1 text-soft">{error.message}<Btn tone="quiet" small className="mt-3 !flex" onClick={retry}>Try again</Btn></div> : <div className="grid place-items-center py-8"><Spinner aside /></div>
  return (
    <>
      <FirmAsks list={asked} />
      {w && !w.mine && <p className="w-box px-3.5 py-3 text-soft"><Say>{`You offered §${num(w.price)} for ${theirs}. They have three days.`}</Say></p>}
      <h1 className="px-1 font-display text-lg leading-tight">Companies for you<Why term="acquisition" /></h1>
      {data.list.length ? <ul className="w-box w-list">{data.list.map((c) => <Item key={c.id} pic={<Tile biz={c.biz} hue={c.hue} />} dark={c.value * LEAST > data.can} name={c.name} sub={<>{byWhom(c)}, adds <Money n={brings(c.gross)} /> an hour</>} onOpen={() => open({ firm: c })} right={<Money n={c.value} className="shrink-0 text-[0.9375rem] font-medium" />} />)}</ul>
        : <p className="px-1 text-soft">Nobody smaller than you has a team yet. Grow, and look again.</p>}
    </>
  )
}

function FirmAsk({ a }) { // "buy": somebody wants this company. "sell": the owner of another one names a price
  const s = useWorld().game, { toast } = useOutletContext(), [sure, setSure] = useState(false), [other, setOther] = useState(false), [busy, setBusy] = useState(false), sells = a.kind === 'buy', them = a.who || {}, worth = sells ? valueOf(s) : them.value || a.price, [price, setPrice] = useState(a.price)
  const say = async (how, sum) => { setBusy(true); setSure(false); setOther(false); try { await answerFirm(a, how, sum); if (how === 'yes') { sound('stage'); cheer() } else toast('tick', how === 'no' ? 'You said no.' : 'Your price is on its way.') } catch (e) { toast('close', e.message); setBusy(false) } }
  const yours = Math.max(0, a.price - (s.loan?.owe || 0) + s.cash) * s.own
  return (
    <section className="w-box space-y-3 px-3.5 py-3.5">
      <h1 className="font-display text-lg leading-tight"><Say>{sells ? `${them.by || 'A founder'} wants to buy ${s.name} for §${num(a.price)}` : `${them.by || 'The founder'} asks for §${num(a.price)} for ${them.name || 'the company'}`}</Say><Why term="acquisition" /></h1>
      <p className="text-soft"><Say>{sells ? `Worth §${num(worth)} today. §${num(yours)} would be yours.${Object.keys(s.crew).length ? ' Your co-founders get their part too.' : ''}` : `You offered §${num(a.was)}. It adds §${num(brings(a.gross))} an hour to your profit.`}</Say></p>
      <Btn className="w-full" snd="" disabled={busy} onClick={() => (sells ? setSure(true) : say('yes'))}><span>{sells ? 'Sell for ' : 'Pay '}<Money n={a.price} /></span></Btn>
      <div className="flex gap-2"><Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setOther(true)}>Another price</Btn><Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => say('no')}>No</Btn></div>
      {sure && <Sheet title={`Sell ${s.name}?`} sub="The company is gone, the money is yours." onClose={() => setSure(false)}><Btn tone="red" className="w-full" onClick={() => say('yes')}><span>Sell for <Money n={a.price} /></span></Btn><Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Keep it</Btn></Sheet>}
      {other && <Sheet title={sells ? 'Ask for another price' : 'Offer another price'} sub={`On the table: §${num(a.price)}`} onClose={() => setOther(false)}><Price label="Your price" worth={worth} value={price} onChange={setPrice} /><Btn className="w-full" disabled={price === a.price} onClick={() => say('price', price)}><span>{sells ? 'Ask for ' : 'Offer '}<Money n={price} /></span></Btn></Sheet>}
    </section>
  )
}
export const FirmAsks = ({ list }) => list.filter((a) => a.kind === 'buy' || a.kind === 'sell').map((a) => <FirmAsk key={a.id} a={a} />)
export function Bought({ firm: [, , name, , , gross], open }) { // the letter has come: it is theirs
  const close = () => { S.firm = null; changed() }
  return (
    <Sheet title={`${name} is yours`} icon={<Tile icon="shop" hue={1} size={48} />} sub="Its people stay and go on working." onClose={close}>
      <p className="text-center font-display text-3xl text-go"><Money n={brings(gross)} plus /><span className="block font-sans text-sm text-soft">more profit an hour</span></p>
      <Btn className="w-full" onClick={close}>Go on</Btn>
      <Btn tone="quiet" className="w-full" onClick={() => { close(); open({ tell: { what: 'firm', name } }) }}><Icon name="share" size={18} />Post on startsy</Btn>
    </Sheet>
  )
}
