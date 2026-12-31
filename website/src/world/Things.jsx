// startsy world: the things founders buy with their own money (web-backend/src/world/life.js): one as a picture, all that somebody has, and the window of one.
import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Avatar, Spinner } from '../components/ui'
import { CITIES } from '../../../web-backend/src/world/cities.js'
import { CITY, purseOf } from '../../../web-backend/src/world/engine.js'
import { BRINGS, GIVES, MOST, costOf, fits, mine as givable, taxIn, taxRate, thing } from '../../../web-backend/src/world/life.js'
import { api } from '../lib/api'
import Tell from './Tell'
import { paint } from './art/life'
import { num } from './format'
import { useOnly } from './map'
import { life, mine, useWorld } from './store'
import { sound } from './sound'
import { Bar, Btn, Hues, Icon, Item, Money, Pick, Sheet, Why } from './ui'

export function Thing({ id, hue = 0, className = '' }) { // loads only when it is in sight
  const ref = useRef(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (ref.current) paint(ref.current, id, hue).catch(() => {}) } }, { rootMargin: '200px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [id, hue])
  return <canvas ref={ref} width="1" height="1" role="img" aria-label={thing(id).name} className={`w-thing ${className}`} />
}
export const Owns = ({ things }) => <ul className="grid grid-cols-3 gap-2">{things.map(([id, city, hue], i) => <li key={i} className="min-w-0 text-center text-[0.8125rem]"><Thing id={id} hue={hue} className="h-16" /><span className="block truncate">{thing(id).name}</span><span className="block truncate text-muted">{CITY[city].name}</span></li>)}</ul>

// Somebody of startsy, for a present: whom the player follows first, then everybody. onPick gets { id, name, username }
function Whom({ what, onPick, onClose }) {
  const [q, setQ] = useState(''), [got, setGot] = useState({}), words = q.trim()
  useEffect(() => {
    let here = true
    const t = setTimeout(() => api(`/world/people?${new URLSearchParams({ q: words })}`).then((x) => here && setGot(x), (error) => here && setGot({ error: error.message })), words ? 300 : 0)
    return () => { here = false; clearTimeout(t) }
  }, [words])
  return (
    <Sheet title="Who is it for?" sub={what} onClose={onClose}>
      <label className="relative block"><Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input type="search" value={q} maxLength={60} enterKeyHint="search" placeholder="Name or city" aria-label="Search people" onChange={(e) => setQ(e.target.value)} className="field !rounded-full !pl-11 pr-4" /></label>
      {got.error ? <p role="alert" className="text-sm text-alert">{got.error}</p> : !got.list ? <div className="grid place-items-center py-6"><Spinner aside /></div> : !got.list.length ? <p className="text-soft">Nobody by that name.</p>
        : <ul className="w-box w-list">{got.list.map((p) => <Item key={p.id} pic={<Avatar user={p} size={40} />} name={p.name || p.username} sub={p.runs ? `Runs ${p.runs}` : `@${p.username}`} onOpen={() => onPick(p)} right={<Icon name="right" size={18} className="text-muted" />} />)}</ul>}
    </Sheet>
  )
}
const DREAM = 'startsy.dream' // the thing they save for, in this browser
export const dreamOf = () => { try { return thing(localStorage.getItem(DREAM)) } catch { return null } }
export const dreamAt = (id) => { try { if (id) localStorage.setItem(DREAM, id); else localStorage.removeItem(DREAM) } catch { /* then without one */ } }
const by = (p) => (p.name || p.username).split(' ')[0]

// at: which of the player's own things it is, or undefined in the shop; to: whom it is for; onSee: shows it in its city
export function Shown({ id, at, to = null, onSee, onClose }) {
  const { game: s, day, user } = useWorld(), { toast } = useOutletContext(), x = thing(id), gift = x.kind === 'gifts'
  const [own, setOwn] = useState(() => mine().things?.[at] || null), [city, setCity] = useState(() => (fits(x, s.city) ? s.city : CITIES.find((c) => fits(x, c.id)).id)), [hue, setHue] = useState(x.hue ?? s.hue), [bought, setBought] = useState(false), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [tell, setTell] = useState(false), [whom, setWhom] = useState(false), [dream, setDream] = useState(() => dreamOf()?.id === id)
  const price = costOf(x, day), purse = purseOf(mine()), missing = price - purse, where = own ? own[1] : city, only = useOnly(where, id), full = (mine().things?.length || 0) >= MOST
  const act = async (what) => { setBusy(true); try { const r = await life(...what); if (r) return r; sound('no') } catch (e) { toast('close', e.message) } finally { setBusy(false) } return null }
  const buy = async () => { if (await act(['buy', id, city, hue])) { sound('stage'); if (dream) dreamAt(null); setOwn(mine().things.at(-1)); setBought(true); onSee(city, id, false) } }
  const sell = async () => { const r = await act(['sell', mine().things.indexOf(own)]); if (r) { sound('claim'); toast('bill', `Sold for §${num(r.got)}.`); onClose() } }
  const give = async (p) => { // one they have, or a new one from the shop
    setWhom(false)
    if (mine().sent?.[0] === day && mine().sent[1] >= GIVES) return toast('close', `${GIVES} presents a day at most.`)
    if (!own && !(await act(['buy', id, city, hue]))) return
    if (await act(['send', own ? mine().things.indexOf(own) : mine().things.length - 1, p.id])) { sound('stage'); toast('gift', `${x.name}: on its way to ${by(p)}.`) }
    onClose()
  }
  const wish = () => { dreamAt(dream ? null : id); setDream(!dream) }
  if (tell) return <Tell s={s} what={{ what: gift ? 'gift' : 'thing', id, city: where, hue: own[2] }} toast={toast} onClose={() => setTell(false)} />
  if (whom) return <Whom what={x.name} onPick={give} onClose={() => setWhom(false)} />
  return (
    <Sheet title={bought ? (gift ? `${CITY[where].name} says thank you` : 'It is yours') : x.name} sub={bought ? `${x.name}, ${CITY[where].name}` : x.say} onClose={onClose} picture={<div className="grid place-items-center bg-night px-4 pt-4"><Thing id={id} hue={own ? own[2] : hue} className="h-[min(15rem,34svh)]" /></div>}>
      {own ? (
        <>
          {!bought && <p className="text-soft">{gift ? `Your name stands on it, in ${CITY[where].name}.` : own[3] ? <>In {CITY[where].name}. You paid <Money n={own[3]} />.</> : `In ${CITY[where].name}. A present from ${own[5] || 'a friend'}.`}</p>}
          {only && !gift && <p className="flex items-center gap-2 text-gold"><Icon name="crown" size={18} />The only one in {CITY[where].name}</p>}
          <Btn className="w-full" onClick={() => { onClose(); onSee(where, id) }}>See it in {CITY[where].name}</Btn>
          <Btn tone="quiet" className="w-full" onClick={() => setTell(true)}><Icon name="share" size={18} />Post on startsy</Btn>
          {!bought && givable(own) && <div className="flex gap-2">
            {user && !sure && <Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setWhom(true)}><Icon name="gift" size={18} />Give</Btn>}
            <Btn tone={sure ? 'red' : 'quiet'} className="flex-1" disabled={busy} onClick={() => (sure ? sell() : setSure(true))}><span>{sure ? 'Yes, sell for ' : 'Sell for '}<Money n={Math.floor(own[3] * BRINGS)} /></span></Btn>
          </div>}
        </>
      ) : (
        <>
          <div><span className="mb-1.5 block text-sm text-soft">Where</span><Pick label="Where" value={city} onChange={setCity} options={CITIES.filter((c) => fits(x, c.id)).map((c) => [c.id, c.name])} className="w-full" /></div>
          <Hues value={hue} onChange={setHue} />
          <p className="flex items-center justify-between gap-3 text-sm text-muted">{taxRate(x) ? <><span>S Tax in the price<Why term="stax" /></span><span><Money n={taxIn(x, price)} /></span></> : 'Your name stays on it. No tax on a gift for a city.'}</p>
          {missing > 0 ? <><Bar k={purse / price} /><p className="text-center text-soft"><Money n={missing} className="font-medium text-ink" /> more to go</p><Btn tone="quiet" className="w-full" onClick={wish}><Icon name={dream ? 'tick' : 'star'} size={18} />{dream ? 'My next dream' : 'Make it my dream'}</Btn></>
            : full ? <p className="text-soft">You have {MOST} things. Sell or give one first.</p>
              : to && !gift ? <Btn className="w-full" snd="" disabled={busy} data-cta="world_gift" onClick={() => give(to)}><span>Give {by(to)} for <Money n={price} /></span></Btn>
                : <><Btn className="w-full" snd="" disabled={busy} data-cta="world_buy" onClick={buy}><span>Buy for <Money n={price} /></span></Btn>{user && !gift && <Btn tone="quiet" className="w-full" disabled={busy} onClick={() => setWhom(true)}><Icon name="gift" size={18} />Buy as a gift</Btn>}</>}
        </>
      )}
    </Sheet>
  )
}
