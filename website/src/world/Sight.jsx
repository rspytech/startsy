// An attraction where one collects things (web-backend/src/world/sights.js): the place itself on top, then what is going on, what is for sale, what one has, and the finest of everybody.
import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Spinner } from '../components/ui'
import { CITY, purseOf } from '../../../web-backend/src/world/engine.js'
import { SIGHTS } from '../../../web-backend/src/world/sights.js'
import Auction from './Auction'
import { Account } from './Crew'
import ZooScene from './Zoo'
import YardScene from './Yard'
import { num, real } from './format'
import { sound } from './sound'
import { S, mine as own, useWorld } from './store'
import { useVenue, venueArt } from './venues'
import { Bar, Btn, Fold, Icon, Money, Sheet, Why, still } from './ui'

const POST = { zoo: (y, at) => `${y.name} lives at the zoo in ${at} now, and the tickets are mine.`, space: (y) => `${y.name} is up there now, and it pays me rent from space.`, art: (y, at) => `${y.name} is mine. There is only one of it, and it hangs in ${at}.` }
const Pic = ({ id, small, className = '' }) => <img src={venueArt(`it-${id}${small ? '-s' : ''}`)} alt="" loading="lazy" className={`mx-auto object-contain ${className}`} />
const picOf = (x) => x.done?.find || x.find || (!x.open && SIGHTS.gems.picks.some((p) => p[0] === x.pick) ? `${x.id}-${x.pick}` : x.id) // what is to be seen of it

function Shop({ V, x, act, toast }) {
  const [open, setOpen] = useState(null), [name, setName] = useState(''), [pick, setPick] = useState(null), [busy, setBusy] = useState(false), purse = purseOf(own()), t = open && V.things.find((y) => y[0] === open)
  const buy = async () => { setBusy(true); const title = name.trim(); try { await act('take', t[0], pick, ...(title.length > 1 ? [title] : [])); sound('stage'); toast(V.icon, V.hours ? `${V.waits}. Look in again in ${V.hours} hours.` : `${title || t[1]} is yours.`); setOpen(null); document.querySelector('.w-mid')?.scrollTo({ top: 0 }) } catch (e) { sound('no'); toast('close', e.message) } finally { setBusy(false) } }
  return (
    <section className="space-y-2.5" aria-labelledby="shop">
      <div className="flex items-end justify-between gap-3 px-1"><div><h1 id="shop" className="font-display text-xl leading-tight">{V.buy}</h1><p className="text-sm text-soft">{V.say}</p></div>{S.user && <p className="shrink-0 text-right text-[0.8125rem] text-muted">You have<Money n={purse} className="block text-sm text-ink" /></p>}</div>
      {!S.user && <Account>Buying something here needs an account. It is free, and your startup comes along.</Account>}
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">{V.things.map(([id, title, price]) => (
        <li key={id} className="min-w-0"><button type="button" onClick={() => { sound('open'); setName(''); setPick(null); setOpen(id) }} className="w-box flex h-full w-full flex-col px-3 pb-2.5 pt-1.5 text-left">
          <Pic id={id} small className="h-28" /><span className="mt-1 block truncate font-display leading-tight">{title}</span><Money n={price} className={`text-[0.8125rem] ${price > purse ? 'text-muted' : 'text-go'}`} />
        </button></li>
      ))}</ul>
      {t && (
        <Sheet title={t[1]} sub={t[3]} onClose={() => setOpen(null)} picture={<div className="bg-night px-3 pt-3"><Pic id={t[0]} className="max-h-[32svh]" /></div>}>
          {S.user ? <>
            {V.picks && <fieldset><legend className="text-sm text-soft">{x.clue}</legend><p className="mt-2 font-display">{V.ask}</p><div className="mt-2 grid grid-cols-3 gap-2">{V.picks.map(([id, label]) => <button key={id} type="button" aria-pressed={pick === id} onClick={() => { sound('tap'); setPick(id) }} className={`min-h-11 rounded-full border px-2 text-sm ${pick === id ? 'border-go text-go' : 'border-line-strong text-soft'}`}>{label}</button>)}</div></fieldset>}
            {V.named && <label className="block text-sm text-soft">Its name<input value={name} maxLength={24} placeholder={t[1]} onChange={(e) => setName(e.target.value)} className="field mt-1.5" /></label>}
            {V.odds && <p className="flex justify-between text-sm"><span className="text-muted">Gets there</span><span className="tnum">{Math.round(V.odds[t[0]] * 100)} of 100</span></p>}
            {purse < t[2] ? <><Bar k={purse / t[2]} /><p className="text-center text-soft"><Money n={t[2] - purse} className="font-medium text-ink" /> more to go</p></> : <Btn className="w-full" snd="" disabled={busy || (!!V.picks && !pick)} data-cta="world_sight" onClick={buy}><span>{V.picks && !pick ? 'Pick one first' : <>Pay <Money n={t[2]} /></>}</span></Btn>}
            <p className="text-sm text-muted">From your own money.{V.back === 1 || !V.back ? '' : ` Sold again, it brings ${V.back * 100}% back.`}</p>
          </> : <Account>Buying something here needs an account. It is free, and your startup comes along.</Account>}
        </Sheet>
      )}
    </section>
  )
}
function Going({ V, item, busy, onOpen }) { // one that is on its way
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const left = (item.open - now) / 1000
  return (
    <section className="w-box shrink-0 px-4 pb-3.5 pt-2"><Pic id={item.id} small className="h-32" /><h2 className="truncate font-display text-lg leading-tight">{item.name}</h2><p className="mb-3 text-[0.8125rem] text-muted">{left > 0 ? V.waits : 'Ready'}</p>
      {left > 0 && <Bar k={1 - left / (V.hours * 3600)} className="mb-3" />}<Btn className="w-full" snd="" tone={left > 0 ? 'quiet' : ''} disabled={busy || left > 0} onClick={onOpen}>{left > 0 ? `Ready in ${real(left)}` : V.over}</Btn></section>
  )
}

export default function Sight({ v }) {
  const V = SIGHTS[v], { toast, open: tell } = useOutletContext(), { x, act, error } = useVenue(v), [busy, setBusy] = useState(false), [seen, setSeen] = useState(null), [came, setCame] = useState(null), [fly, setFly] = useState(null), Top = v === 'zoo' ? ZooScene : YardScene, m = x?.mine
  useWorld()
  useEffect(() => { if (x?.born) toast('heart', `A young one is born: ${x.born.join(', ')}.`) }, [x?.born, toast])
  const go = async (...what) => { setBusy(true); try { return await act(...what) } catch (e) { sound('no'); toast('close', e.message) } finally { setBusy(false) } return null }
  const list = m?.list || [], going = list.filter((y) => y.open), have = list.filter((y) => !y.open).reverse(), item = seen && list.find((y) => y.n === seen)
  const gather = async () => { const r = await go('gather'); if (r) { sound('claim'); toast('bill', `§${num(r.got)} on your own account.`) } }
  const open = async (n) => { const r = await go('open', n); if (r && v === 'space' && !still()) { setFly({ gone: !!r.came.gone }); sound('stage'); document.querySelector('.w-mid')?.scrollTo({ top: 0 }); await new Promise((ok) => setTimeout(ok, 4200)); setFly(null) } if (r) { sound(r.came.gone || (r.came.done.pay < r.came.price && !r.came.done.value && V.kind === 'film') ? 'no' : 'stage'); setCame(r.came) } }
  const sell = async (y) => { const r = await go('away', y.n); if (r) { setSeen(null); setCame(null); sound('claim'); toast('bill', `Sold for §${num(r.got)}.`) } }
  const place = CITY[V.city].name, post = (y) => tell({ tell: { what: 'sight', v, team: picOf(y), name: y.name, head: y.done && V.grades ? V.grades[y.done.grade] : 'Mine', line: y.done && v !== 'space' ? `${y.name}: ${y.done.say}` : POST[v](y, place) } })
  const Post = ({ y }) => S.user && S.game && <Btn tone="quiet" className="w-full" onClick={() => { setSeen(null); setCame(null); post(y) }}><Icon name="share" size={18} />Post on startsy</Btn>
  const care = have.length && V.food ? have.reduce((n, y) => n + y.care, 0) / have.length : 0, priceOf = (y) => (y.done?.value ?? y.price) * (y.baby ? 0.5 : 1) * (V.back || 1)
  return (
    <>
      <Top v={v} x={x} fly={fly} label={`${V.name} in ${CITY[V.city].name}`}><p className="w-chip absolute left-2 top-2 text-ink"><Icon name="pin" size={16} />{V.name}, {CITY[V.city].name}</p></Top>
      <main className="w-page">
        {!x && (error ? <p className="px-1 text-soft">{error}</p> : <div className="grid place-items-center py-8"><Spinner aside /></div>)}
        {going.map((y) => <Going key={y.n} V={V} item={y} busy={busy} onOpen={() => open(y.n)} />)}
        {V.day && have.length > 0 && <section className="w-box shrink-0 space-y-3 px-4 py-3">
          <div className="flex items-center justify-between gap-3"><p className="min-w-0 text-sm text-muted">Earned so far<Money n={m.till} className="block font-display text-xl text-ink" /><span className="flex items-center"><Money n={m.day} /><span className="ml-1">a day</span><Why term="ticketday" /></span></p><Btn snd="" disabled={busy || !m.till} onClick={gather}>Collect</Btn></div>
          {V.food && <div className="flex items-center gap-3 border-t border-line pt-3"><span className="min-w-0 flex-1"><span className="mb-1.5 flex items-center text-sm">Care<Why term="care" /><span className={`tnum ml-auto ${care < 0.5 ? 'text-alert' : 'text-muted'}`}>{Math.round(care * 100)}%</span></span><Bar k={care} thin /></span><Btn small tone="quiet" snd="" className="shrink-0" disabled={busy || care > 0.97} onClick={async () => { if (await go('feed')) { sound('buy'); toast('heart', 'Everybody has eaten well.') } }}><span>Feed <Money n={m.food} /></span></Btn></div>}
        </section>}
        {have.length > 0 && <section className="space-y-2.5" aria-labelledby="have"><h2 id="have" className="flex justify-between px-1 font-display text-lg"><span>Your {V.many}</span><span className="tnum text-muted">{have.length}</span></h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">{have.map((y) => <li key={y.n} className="min-w-0"><button type="button" onClick={() => { sound('open'); setSeen(y.n) }} className="w-box w-full px-2 pb-2 pt-1.5 text-left"><Pic id={picOf(y)} small className={y.baby ? 'my-3 h-14' : 'h-20'} /><span className="block truncate text-sm">{y.name}</span></button></li>)}</ul></section>}
        {x && (V.auction ? <Auction V={V} x={x} act={act} toast={toast} /> : <Shop V={V} x={x} act={act} toast={toast} />)}
        {x?.best.length > 0 && <Fold name={`The finest ${V.many}`} right={String(x.best.length)}><ol className="-mt-1 divide-y divide-line">{x.best.map((y, i) => { const line = <><Pic id={picOf(y)} small className="!mx-0 h-10 w-12 shrink-0" /><span className="min-w-0 flex-1"><span className={`block truncate ${y.mine ? 'text-go' : ''}`}>{y.name}</span>{y.username && !y.mine && <span className="block truncate text-[0.8125rem] text-muted">@{y.username}</span>}</span><Money n={y.worth} className="text-muted" /></>, c = 'flex min-h-12 items-center gap-3 text-sm'; return <li key={i}>{y.username && !y.mine ? <Link to={`/world/s/${y.username}`} className={`${c} hover:text-go`}>{line}</Link> : <span className={c}>{line}</span>}</li> })}</ol></Fold>}
      </main>
      {item && <Sheet title={item.name} sub={V.things.find((t) => t[0] === item.id)[item.name === V.things.find((t) => t[0] === item.id)[1] ? 3 : 1]} onClose={() => setSeen(null)} picture={<div className="bg-night px-3 pt-3"><Pic id={picOf(item)} className="max-h-[32svh]" /></div>}>
        {item.done?.say && <p className="text-soft">{item.done.say}</p>}
        {item.care !== undefined && <p className="flex items-center justify-between text-sm"><span>Care</span><span className="tnum text-muted">{Math.round(item.care * 100)}%</span></p>}
        {item.left !== undefined && <p className="flex items-center justify-between text-sm"><span>Pays rent for</span><span className="tnum text-muted">{item.left > 0 ? `${Math.ceil(item.left)} more days` : 'Worn out'}</span></p>}
        {V.grades && item.done && <p className="flex items-center justify-between text-sm"><span>{V.grades[item.done.grade]}</span><Money n={item.done.pay} /></p>}
        <Post y={item} />
        {V.back > 0 && <Btn tone="quiet" className="w-full" snd="" disabled={busy} onClick={() => sell(item)}><span>Sell for <Money n={priceOf(item)} /></span></Btn>}
      </Sheet>}
      {came && <Sheet title={came.gone ? 'It did not work' : V.grades ? V.grades[came.done.grade] : came.name} sub={V.grades ? came.name : V.things.find((t) => t[0] === came.id)[came.gone || came.name !== V.things.find((t) => t[0] === came.id)[1] ? 1 : 3]} onClose={() => setCame(null)} picture={<div className="bg-night px-3 pt-3"><Pic id={picOf(came)} className="max-h-[36svh]" /></div>}>
        <p className="text-soft">{came.done.say}</p>
        <p className="flex items-center justify-between"><span className="text-muted">{came.done.value !== undefined ? 'Worth' : came.gone ? 'Insurance' : V.grades ? 'Tickets sold' : 'Rent a day'}</span><Money n={came.done.value ?? (came.done.pay || came.price * 0.065)} className="font-display text-xl" /></p>
        {came.done.value !== undefined && <Btn className="w-full" snd="" disabled={busy} onClick={() => sell(came)}><span>Sell for <Money n={came.done.value} /></span></Btn>}
        <Btn tone={came.done.value !== undefined ? 'quiet' : ''} className="w-full" onClick={() => setCame(null)}>{came.done.value !== undefined ? 'Keep and show it' : 'Good'}</Btn>
        {!came.gone && (!V.grades || came.done.grade < 2) && <Post y={came} />}
      </Sheet>}
    </>
  )
}
