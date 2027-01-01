// /world/life: what is the player's own (founder, 2026-12-27): the account companies pay out to, and what it buys: homes, cars, planes, boats, islands, and gifts
// for a city. The picture is the living city with one's own things in it, one after the other, or the map with every city that has some (founder, 2026-12-31:
// "instead of what I own I should be shown it in the map"). All of it stays when a company is over.
import { useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLoad } from '../../components/ui'
import { isIn } from '../../../../web-backend/src/world/economy.js'
import { CITY, around, clock, fortune, purseOf, valueOf } from '../../../../web-backend/src/world/engine.js'
import { KINDS, LIFE, costOf, thing, wealth, weekly } from '../../../../web-backend/src/world/life.js'
import { VENUES, fromPrice } from '../../../../web-backend/src/world/venues.js'
import { useOwned, venueArt } from '../venues'
import Living from '../Living'
import { PayAsked, PayOut } from '../Payout'
import { Shown, Thing, dreamOf } from '../Things'
import { sound } from '../sound'
import { S, mine, useWorld } from '../store'
import { Bar, Btn, Icon, Money, Pick, Why } from '../ui'

const NONE = {}
function Place() { // among the richest: members only
  const { data } = useLoad('/world/rich'), navigate = useNavigate()
  return data?.place ? <button type="button" className="text-right text-sm text-soft hover:text-go" onClick={() => { sound('open'); navigate('/world/ranks?of=rich') }}>Number {data.place}<span className="block text-[0.8125rem] text-muted">in India</span></button> : null
}
function Sights() { // the attractions of India: what one owns there, or what it costs to begin
  const own = useOwned(), navigate = useNavigate()
  return (
    <section aria-labelledby="sights" className="space-y-2.5"><h2 id="sights" className="px-1 font-display text-lg">Attractions</h2>
      <ul className="grid grid-cols-2 gap-2.5">{Object.entries(VENUES).map(([v, V]) => { const t = own[v]; return (
        <li key={v} className="min-w-0 only:col-span-2"><button type="button" onClick={() => { sound('open'); navigate(`/world/place/${v}`) }} className="w-box flex h-full w-full flex-col px-3 pb-3 pt-2 text-left"><img src={venueArt(`${v}-s`)} alt="" className="mx-auto h-32 object-contain" /><span className="mt-1.5 block font-display leading-tight">{V.name}</span><span className="block text-[0.8125rem] text-muted">{CITY[V.city].name}</span>
          {t?.name ? <span className="mt-auto block truncate pt-1 text-sm text-go">{t.name}{t.ready > 0 ? ', ready' : ''}</span> : <span className="mt-auto block pt-1 text-sm">From <Money n={fromPrice(v)} /></span>}</button></li>) })}</ul>
    </section>
  )
}
function Mine({ list, at, step, open }) { // what the picture shows, and on to the next one
  const [city, id] = at < 0 ? [] : list[at].split(':'), next = (by) => { sound('open'); step(at < 0 ? 0 : (at + by + list.length) % list.length) }
  return (
    <section className="w-box flex items-center gap-1 px-1.5 py-1.5" aria-label="Yours">
      {list.length > 1 && <button type="button" className="w-icon shrink-0" aria-label="The one before" onClick={() => next(-1)}><Icon name="left" size={18} /></button>}
      <button type="button" className="min-w-0 flex-1 px-2 py-1 text-center hover:text-go" onClick={() => (id ? open(city, id) : next(0))}>
        <span className="block truncate font-display leading-tight">{id ? thing(id).name : 'Show what is yours'}</span>
        <span className="tnum block truncate text-[0.8125rem] text-muted">{id ? `${CITY[city].name}, ${at + 1} of ${list.length}` : `${list.length} in all`}</span>
      </button>
      {list.length > 1 && <button type="button" className="w-icon shrink-0" aria-label="The next one" onClick={() => next(1)}><Icon name="right" size={18} /></button>}
    </section>
  )
}
export default function Life() {
  const { game: s, day, seat, user, pay, garage } = useWorld(), navigate = useNavigate(), { state } = useLocation(), me = mine(), purse = purseOf(me), things = me.things || [], week = thing(weekly(day)), to = state?.to || null, dream = dreamOf()
  const key = [...new Set(things.map((x) => `${x[1]}:${x[0]}`))].reverse().join(), list = useMemo(() => (key ? key.split(',') : []), [key]) // the newest first, and what they have twice in a city once
  const [kind, setKind] = useState('wheels'), [take, setTake] = useState(false), [open, setOpen] = useState(null), [see, setSee] = useState(() => (list.includes(state?.see) ? state.see : list[0] || null)), [city, setCity] = useState(() => (see ? see.split(':')[0] : s.city)) // see: "<city>:<thing>"
  const worth = seat < 0 ? fortune(s) + garage.reduce((n, x) => n + x.value * x.own, 0) : purse + wealth(me) + (s.crew[seat] ? s.crew[seat][2] * valueOf(s) : 0), homes = useMemo(() => [...new Set(list.map((x) => x.split(':')[0]))], [list]), at = list.indexOf(see), has = new Set(things.map((x) => x[0]))
  const show = (where, id, up = true) => { setSee(`${where}:${id}`); setCity(where); if (up) document.querySelector('.w-mid')?.scrollTo({ top: 0, behavior: 'smooth' }) }
  const pick = useCallback((id) => { setCity(id); setSee(id ? list.find((x) => x.startsWith(`${id}:`)) || null : null) }, [list])
  const look = (x) => { sound('open'); setOpen(x) }, own = (where, id) => look({ id, at: things.findIndex((x) => x[0] === id && x[1] === where) })
  const of = (k) => LIFE.filter((x) => x.kind === k), count = (k) => `${of(k).filter((x) => has.has(x.id)).length} of ${of(k).length}`
  return (
    <>
      <Living things mine={NONE} cities={NONE} home={homes.length ? homes : [s.city]} picked={city} onPick={pick} find={at < 0 ? null : `${S.user || 'me'}:${see.split(':')[1]}`} onOwn={(id) => own(city, id)} visit hour={clock(s.t).hour} sky={around(s).now.filter((x) => x.kind === 'calamity' && isIn(x.at, city)).map((x) => x.what)} />
      <main className="w-page">
        <PayAsked green />
        {to && <section className="w-box flex items-center gap-3 px-3.5 py-2.5"><Icon name="gift" className="text-gold" /><p className="min-w-0 flex-1 truncate">A gift for {to.name || to.username}</p><button type="button" className="w-icon" aria-label="No gift" onClick={() => navigate('/world/life', { replace: true })}><Icon name="close" size={18} /></button></section>}
        {list.length > 0 && !to && <Mine list={list} at={at} step={(i) => show(...list[i].split(':'))} open={own} />}
        <section className="w-box space-y-3 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="text-sm text-soft">Your own money</h2><p className="truncate font-display text-3xl leading-tight"><Money n={purse} /></p><p className="text-[0.8125rem] text-muted">Net worth <Money n={worth} /><Why term="networth" /></p></div>
            {user && <Place />}
          </div>
          {dream && !to && <button type="button" className="flex w-full items-center gap-3 border-t border-line pt-3 text-left" onClick={() => look({ id: dream.id })}><Thing id={dream.id} hue={dream.hue ?? s.hue} className="!h-10 !w-14 shrink-0" /><span className="min-w-0 flex-1"><span className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate">{dream.name}</span>{purse >= costOf(dream, day) ? <span className="shrink-0 text-go">It can be yours</span> : <span className="shrink-0 text-muted"><Money n={costOf(dream, day) - purse} /> to go</span>}</span><Bar k={purse / costOf(dream, day)} thin /></span></button>}
          {!pay && !to && <Btn tone="quiet" className="w-full" onClick={() => setTake(true)}>Take money out</Btn>}
        </section>
        <button type="button" className="w-box flex w-full items-center gap-3 px-3 py-2.5 text-left" onClick={() => look({ id: week.id })}>
          <Thing id={week.id} hue={week.hue ?? s.hue} className="!h-14 !w-20 shrink-0" />
          <span className="min-w-0 flex-1"><span className="block text-[0.8125rem] text-muted">This week, until Sunday night</span><span className="block truncate font-display leading-tight">{week.name}</span><span className="tnum block text-sm"><Money n={costOf(week, day)} className="text-gold" /> <s className="text-muted"><Money n={week.price} /></s></span></span>
          <Icon name="right" size={18} className="text-muted" />
        </button>
        {!to && <Sights />}
        <div className="flex items-center justify-between gap-3 px-1"><p className="tnum text-sm text-muted">{count(kind)} yours</p><Pick label="Show" value={kind} onChange={setKind} options={Object.entries(KINDS).map(([k, name]) => [k, name, count(k)])} className="min-w-44" /></div>
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3" aria-label={KINDS[kind]}>{of(kind).map((x) => { const price = costOf(x, day); return (
          <li key={x.id} className="min-w-0"><button type="button" onClick={() => look({ id: x.id })} className="w-box relative flex h-full w-full flex-col px-3 pb-2.5 pt-2 text-left"><Thing id={x.id} hue={x.hue ?? s.hue} className="h-20" />{has.has(x.id) && <Icon name="tick" size={18} alt="Yours" className="absolute right-2.5 top-2.5 text-go" />}<span className="mt-1.5 block font-display leading-tight">{x.name}</span><Money n={price} className={`mt-auto block pt-0.5 text-[0.8125rem] ${price > purse ? 'text-muted' : 'text-go'}`} /></button></li>
        ) })}</ul>
      </main>
      {take && !pay && <PayOut onClose={() => setTake(false)} />}
      {open && <Shown key={`${open.id}${open.at}`} {...open} to={to} onSee={show} onClose={() => setOpen(null)} />}
    </>
  )
}
