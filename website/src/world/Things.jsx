// startsy world: the things founders buy with their own money (web-backend/src/world/life.js): one as a picture, all that somebody has, and the window of one.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { CITIES } from '../../../web-backend/src/world/cities.js'
import { CITY, purseOf } from '../../../web-backend/src/world/engine.js'
import { BRINGS, costOf, fits, thing } from '../../../web-backend/src/world/life.js'
import Tell from './Tell'
import { paint } from './art/life'
import { num } from './format'
import { S, life, mine, useWorld } from './store'
import { sound } from './sound'
import { Btn, Hues, Icon, Money, Pick, Sheet } from './ui'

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

export function Shown({ id, at, onClose }) { // at: which of the player's own things it is, or undefined in the shop
  const { game: s, day } = useWorld(), { toast } = useOutletContext(), navigate = useNavigate(), x = thing(id), gift = x.kind === 'gifts'
  const [own, setOwn] = useState(() => mine().things?.[at] || null), [city, setCity] = useState(() => (fits(x, s.city) ? s.city : CITIES.find((c) => fits(x, c.id)).id)), [hue, setHue] = useState(s.hue), [bought, setBought] = useState(false), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [tell, setTell] = useState(false)
  const price = costOf(x, day), missing = price - purseOf(mine()), where = own ? own[1] : city
  const act = async (what, then) => { setBusy(true); try { const r = await life(...what); if (r) then(r); else sound('no') } catch (e) { toast('close', e.message) } setBusy(false) }
  const buy = () => act(['buy', id, city, hue], () => { sound('stage'); setOwn([id, city, hue, price]); setBought(true) })
  const sell = () => act(['sell', mine().things.indexOf(own)], ({ got }) => { sound('claim'); toast('bill', `Sold for §${num(got)}.`); onClose() })
  const see = () => { onClose(); navigate('/world/india', { state: { city: where, see: `${S.user || 'me'}:${id}` } }) }
  if (tell) return <Tell s={s} what={{ what: gift ? 'gift' : 'thing', id, city: where, hue: own[2] }} toast={toast} onClose={() => setTell(false)} />
  return (
    <Sheet title={bought ? (gift ? `${CITY[where].name} says thank you` : 'It is yours') : x.name} sub={bought ? `${x.name}, ${CITY[where].name}` : x.say} onClose={onClose} picture={<div className="grid place-items-center bg-night px-4 pt-4"><Thing id={id} hue={own ? own[2] : hue} className="h-[min(15rem,34svh)]" /></div>}>
      {own ? (
        <>
          {!bought && <p className="text-soft">{gift ? `Your name stands on it, in ${CITY[where].name}.` : <>In {CITY[where].name}. You paid <Money n={own[3]} />.</>}</p>}
          <Btn className="w-full" onClick={see}>See it in {CITY[where].name}</Btn>
          <Btn tone="quiet" className="w-full" onClick={() => setTell(true)}><Icon name="share" size={18} />Post on startsy</Btn>
          {!bought && !gift && <Btn tone={sure ? 'red' : 'quiet'} className="w-full" disabled={busy} onClick={() => (sure ? sell() : setSure(true))}><span>{sure ? 'Yes, sell it for ' : 'Sell for '}<Money n={Math.floor(own[3] * BRINGS)} /></span></Btn>}
        </>
      ) : (
        <>
          <label className="block"><span className="mb-1.5 block text-sm text-soft">Where</span><Pick label="Where" value={city} onChange={setCity} options={CITIES.filter((c) => fits(x, c.id)).map((c) => [c.id, c.name])} className="w-full" /></label>
          <Hues value={hue} onChange={setHue} />
          {gift && <p className="text-sm text-soft">Your name stays on it.</p>}
          {missing > 0 ? <Btn tone="quiet" className="w-full" disabled><span><Money n={missing} /> more to go</span></Btn> : <Btn className="w-full" snd="" disabled={busy} data-cta="world_buy" onClick={buy}><span>Buy for <Money n={price} /></span></Btn>}
        </>
      )}
    </Sheet>
  )
}
