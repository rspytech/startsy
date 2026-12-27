// startsy world: the map of India, and behind every dot its city as a living town. Tap a city or zoom in on it and you stand in its streets:
// every startup that is at home there has its building, and a tap on it visits it. The minus, the wheel or two fingers bring India back.
// The town is drawn here, on the phone (art/city.js): looking around, dragging and zooming never asks the server for anything.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SEA } from '../../../web-backend/src/world/cities.js'
import { CITY } from '../../../web-backend/src/world/engine.js'
import Dots from './Dots'
import { cheering } from './Pictures'
import { City } from './art/city'
import { meOf } from './art/picture'
import { hashOf } from './art/town'
import { many } from './format'
import { pathOf, useThings, useTown } from './map'
import { sound } from './sound'
import { Icon, Scene, still } from './ui'

const CLOSE = 1.6 // one pixel of the picture is about so many on the screen
const sizeOf = (c) => (c.size >= 1.4 ? 'M' : c.size >= 0.7 ? 'C' : 'T')

function Town({ id, hour, sky, visit, find, onBack }) {
  const all = useTown(id), own = JSON.stringify(useThings(id)), things = useMemo(() => JSON.parse(own), [own]), box = useRef(null), stage = useRef(null), fingers = useRef(new Map()), aimed = useRef(null), how = useRef({ far: 0, wide: 1, speed: [0, 0] }), now = useRef({}), go = useNavigate()
  const key = JSON.stringify(all.map((c) => { const { name, tier, hue, icon } = meOf(c); return { id: c.id, name, tier: c.branch ? Math.min(2, tier) : tier, hue, icon, mine: !!c.mine } })), cards = useMemo(() => JSON.parse(key), [key]) // built again only when something shows
  useEffect(() => { now.current = { all, onBack } })
  useEffect(() => { // the wheel; React's own wheel event can't stop the page from scrolling
    const el = box.current; let out = 0
    const wheel = (e) => { e.preventDefault(); out = e.deltaY > 0 ? out + e.deltaY : 0; if (out > 150) { out = 0; now.current.onBack() } }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  const at = (e) => { const r = box.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() } }
  const down = (e) => {
    box.current.setPointerCapture(e.pointerId)
    if (e.isPrimary) { fingers.current.clear(); how.current = { far: 0, wide: 1, speed: [0, 0] } }
    fingers.current.set(e.pointerId, at(e)); stage.current?.drag(0, 0) // a finger stops the gliding
  }
  const drag = (e) => {
    const T = stage.current, old = fingers.current.get(e.pointerId), to = at(e), other = [...fingers.current].find(([n]) => n !== e.pointerId)?.[1], h = how.current
    if (!T) return
    if (!old) { box.current.style.cursor = visit && T.hit(to.x / T.unit, to.y / T.unit) ? 'pointer' : ''; return } // a mouse above a building
    const dx = to.x - old.x, dy = to.y - old.y, dt = Math.max(0.008, (to.t - old.t) / 1000)
    h.far += Math.abs(dx) + Math.abs(dy)
    fingers.current.set(e.pointerId, to)
    if (other) { h.wide *= Math.max(1, Math.hypot(to.x - other.x, to.y - other.y)) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y)); if (h.wide < 0.72) { fingers.current.clear(); onBack() } return }
    h.speed = [0.6 * h.speed[0] + (0.4 * dx) / dt, 0.6 * h.speed[1] + (0.4 * dy) / dt]
    T.drag(dx / T.unit, dy / T.unit); T.wake()
  }
  const up = (e) => {
    const T = stage.current, was = fingers.current.get(e.pointerId), h = how.current
    fingers.current.delete(e.pointerId)
    if (!T || !was || e.type === 'pointercancel' || fingers.current.size || h.wide !== 1) return
    if (h.far > 8) { if (!still() && performance.now() - was.t < 60) { T.throw(h.speed[0] / T.unit, h.speed[1] / T.unit); T.wake() } return }
    const c = visit && T.hit(was.x / T.unit, was.y / T.unit), card = c && !c.what && now.current.all.find((x) => x.id === c.id)
    if (c?.what && (c.mine || c.username)) { sound('open'); go(c.mine ? '/world/life' : pathOf(c)) }
    if (card) { sound('open'); go(card.mine ? '/world' : pathOf(card)) }
  }
  return (
    <div ref={box} className="w-near absolute inset-0 touch-none cursor-grab active:cursor-grabbing" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
      <Scene close={CLOSE} style={{ position: 'absolute', inset: 0, height: '100%' }} label={`${CITY[id].name}, a living town with ${many(cards.length, 'startup')}: ${cards.slice(0, 8).map((c) => c.name).join(', ')}`}
        make={(w, h) => (stage.current = new City(w, h, { seed: hashOf(id), size: sizeOf(CITY[id]), sea: SEA.has(id), hour, cards, things, festival: sky.includes('festival') }))}
        draw={(T, g, t, dt) => { T.set({ hour, cards, things, festival: sky.includes('festival') }); if (find && aimed.current !== find && T.find(find)) aimed.current = find; T.frame(g, t, dt, { happy: cheering(), rain: sky.includes('flood') || sky.includes('cyclone') }) }} />
      <p className="w-chip pointer-events-none absolute bottom-3.5 left-2 text-soft">{visit ? 'Tap a house to see whose it is' : 'Drag to look around'}</p>
      <span className="absolute bottom-2 right-2 cursor-default" onPointerDown={(e) => e.stopPropagation()}><button type="button" className="w-icon" aria-label="Further away" onClick={() => { sound('open'); onBack() }}><Icon name="minus" size={18} /></button></span>
    </div>
  )
}

// find: whose or what to look at first (a startup's id, or "<member's id>:<thing>"). hour: what the clock says there; sky: what is going on in the city that is open ("flood", "festival"); visit: a tap on a building leads to it; the rest: see Dots.jsx
export default function India({ picked, onPick, hour = 17, sky = [], visit = false, find = null, ...map }) {
  const [there, setThere] = useState(null), open = there === picked && picked
  useEffect(() => { const id = setTimeout(() => setThere(picked), picked && !still() ? 340 : 0); return () => clearTimeout(id) }, [picked]) // first the map comes closer
  return (
    <div className="w-scene map" style={open ? { '--part': 0.74 } : null}>
      <div className={`absolute inset-0 transition-[visibility] duration-0 ${open ? 'invisible delay-300' : ''}`}><Dots picked={picked} onPick={onPick} quiet={!!open} {...map} /></div>
      {open && <Town key={open} id={open} hour={hour} sky={sky} visit={visit} find={find} onBack={() => onPick(null)} />}
    </div>
  )
}
