// startsy world: the map of India, and behind every dot its city as a living town. Tap a city or zoom in on it and you stand in its streets:
// every startup that is at home there has its building, and a tap on it visits it. The buttons, the wheel or two fingers come closer and go
// further away, but never out of the town (founder, 2026-12-31): only the button "India" brings the map back.
// The town is drawn here, on the phone (art/city.js): looking around, dragging and zooming never asks the server for anything.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SEA } from '../../../web-backend/src/world/cities.js'
import { CITY } from '../../../web-backend/src/world/engine.js'
import { VENUES } from '../../../web-backend/src/world/venues.js'
import Dots from './Dots'
import { cheering } from './Pictures'
import { City } from './art/city'
import { tell, told } from './art/owned'
import { meOf } from './art/picture'
import { hashOf } from './art/town'
import { many } from './format'
import { pathOf, toOwner, useFinest, useMap, useThings, useTown } from './map'
import { sound } from './sound'
import { Icon, Scene, still } from './ui'

const sizeOf = (c) => (c.size >= 1.4 ? 'M' : c.size >= 0.7 ? 'C' : 'T')

function Town({ id, hour, sky, visit, find, onOwn, onBack }) {
  const all = useTown(id), own = JSON.stringify(useThings(id)), sight = Object.keys(VENUES).find((v) => VENUES[v].city === id) || null, by = useMap().signs[sight] || '', things = useMemo(() => JSON.parse(own), [own]), box = useRef(null), stage = useRef(null), fingers = useRef(new Map()), aimed = useRef(null), how = useRef({ far: 0, two: false, speed: [0, 0] }), now = useRef({}), [least, setLeast] = useState(false), go = useNavigate()
  const key = JSON.stringify(all.map((c) => { const { name, tier, hue, icon } = meOf(c); return { id: c.id, name, tier: c.branch ? Math.min(2, tier) : tier, hue, icon, mine: !!c.mine } })), cards = useMemo(() => JSON.parse(key), [key]) // built again only when something shows
  const zoom = (by, x, y) => { const T = stage.current; if (!T) return; T.zoom(by, x, y); T.wake() }
  useEffect(() => { now.current = { all, zoom } })
  useEffect(() => { // the wheel; React's own wheel event can't stop the page from scrolling
    const el = box.current
    const wheel = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(); now.current.zoom(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  const at = (e) => { const r = box.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() } }
  const down = (e) => {
    box.current.setPointerCapture(e.pointerId)
    if (e.isPrimary) { fingers.current.clear(); how.current = { far: 0, two: false, speed: [0, 0] } }
    if (fingers.current.size) how.current.two = true
    fingers.current.set(e.pointerId, at(e)); stage.current?.drag(0, 0) // a finger stops the gliding
  }
  const drag = (e) => {
    const T = stage.current, old = fingers.current.get(e.pointerId), to = at(e), other = [...fingers.current].find(([n]) => n !== e.pointerId)?.[1], h = how.current
    if (!T) return
    if (!old) { box.current.style.cursor = visit && T.hit(to.x / T.unit, to.y / T.unit) ? 'pointer' : ''; return } // a mouse above a building
    const dx = to.x - old.x, dy = to.y - old.y, dt = Math.max(0.008, (to.t - old.t) / 1000)
    h.far += Math.abs(dx) + Math.abs(dy)
    fingers.current.set(e.pointerId, to)
    if (other) { // two fingers: what lies between them stays there
      const by = Math.max(1, Math.hypot(to.x - other.x, to.y - other.y)) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y))
      T.drag(dx / 2 / T.unit, dy / 2 / T.unit)
      zoom(by, (to.x + other.x) / 2, (to.y + other.y) / 2)
      return
    }
    h.speed = [0.6 * h.speed[0] + (0.4 * dx) / dt, 0.6 * h.speed[1] + (0.4 * dy) / dt]
    T.drag(dx / T.unit, dy / T.unit); T.wake()
  }
  const up = (e) => {
    const T = stage.current, was = fingers.current.get(e.pointerId), h = how.current
    fingers.current.delete(e.pointerId)
    if (!T || !was || e.type === 'pointercancel' || fingers.current.size || h.two) return
    if (h.far > 8) { if (!still() && performance.now() - was.t < 60) { T.throw(h.speed[0] / T.unit, h.speed[1] / T.unit); T.wake() } return }
    const at = [was.x / T.unit, was.y / T.unit], name = visit && told(T, ...at)
    if (name) { sound('open'); return toOwner(go, id, name) }
    const c = visit && T.hit(...at), card = c && !c.what && now.current.all.find((x) => x.id === c.id)
    if (c?.id === 'venue') { sound('open'); return go(`/world/place/${c.what}`) }
    if (c?.mine && c.what && onOwn) { sound('open'); return onOwn(c.what) }
    tell(T, c?.what ? c : null); T.wake() // whose it is pops up above it
    if (T.told) sound('tap')
    if (card) { sound('open'); go(card.mine ? '/world' : pathOf(card)) }
  }
  return (
    <div ref={box} className="w-near absolute inset-0 touch-none cursor-grab active:cursor-grabbing" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
      <Scene fine style={{ position: 'absolute', inset: 0, height: '100%' }} label={`${CITY[id].name}, a living town with ${many(cards.length, 'startup')}: ${cards.slice(0, 8).map((c) => c.name).join(', ')}${sight ? `. ${VENUES[sight].name}${by ? `, with the name of ${by}` : ''}` : ''}`}
        make={(w, h, dpr) => (aimed.current = null, stage.current = new City(w, h, dpr, { seed: hashOf(id), size: sizeOf(CITY[id]), sea: SEA.has(id), sight, hour, cards, things, by, festival: sky.includes('festival') }))}
        draw={(T, g, t, dt) => { T.set({ hour, cards, things, by, festival: sky.includes('festival') }); if (find && aimed.current !== find && T.find(find)) aimed.current = find; setLeast(T.least); T.frame(g, t, dt, { happy: cheering(), rain: sky.includes('flood') || sky.includes('cyclone') }) }} />
      <div className="pointer-events-none absolute bottom-2 left-2 right-16 flex items-center gap-2">
        <button type="button" className="w-chip pointer-events-auto min-h-11 shrink-0 cursor-pointer border border-line-strong text-ink" aria-label="India, the whole map" onPointerDown={(e) => e.stopPropagation()} onClick={() => { sound('open'); onBack() }}><Icon name="left" size={16} />India</button>
        {sight ? <button type="button" className="w-chip pointer-events-auto min-h-11 min-w-0 cursor-pointer border border-line-strong text-ink" onPointerDown={(e) => e.stopPropagation()} onClick={() => { const T = stage.current; if (T?.find('venue')) { sound('tap'); T.wake() } }}><Icon name="pin" size={16} className="shrink-0 text-go" /><span className="truncate">{VENUES[sight].name}</span></button>
          : <p className="w-chip min-w-0 text-soft"><span className="truncate">{visit ? 'Tap to see whose it is' : 'Drag or pinch'}</span></p>}
      </div>
      <div className="absolute bottom-2 right-2 flex cursor-default flex-col gap-2" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" className="w-icon" aria-label="Closer" onClick={() => zoom(1.6)}><Icon name="plus" size={18} /></button>
        <button type="button" className="w-icon" aria-label="Further away" disabled={least} onClick={() => zoom(1 / 1.6)}><Icon name="minus" size={18} /></button>
      </div>
    </div>
  )
}

// find: whose or what to look at first (a startup's id, or "<member's id>:<thing>"). hour: what the clock says there; sky: what is going on in the city that is open ("flood", "festival"); visit: a tap on a building leads to it; onOwn: a tap on something of one's own, without it that leads to Life; the rest: see Dots.jsx
export default function India({ picked, onPick, hour = 17, sky = [], visit = false, find = null, onOwn, ...map }) {
  const finest = useFinest(), [there, setThere] = useState(null), open = there === picked && picked
  useEffect(() => { const id = setTimeout(() => setThere(picked), picked && !still() ? 340 : 0); return () => clearTimeout(id) }, [picked]) // first the map comes closer
  return (
    <div className="w-scene map" style={open ? { '--part': 0.74 } : null}>
      <div className={`absolute inset-0 transition-[visibility] duration-0 ${open ? 'invisible delay-300' : ''}`}><Dots picked={picked} onPick={onPick} quiet={!!open} finest={finest} {...map} /></div>
      {open && <Town key={open} id={open} hour={hour} sky={sky} visit={visit} find={find} onOwn={onOwn} onBack={() => onPick(null)} />}
    </div>
  )
}
