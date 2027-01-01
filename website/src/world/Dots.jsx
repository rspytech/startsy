// startsy world: the map of India, made of dots. Drag it, pinch it, turn the wheel or use the two buttons; every name is a button.
// With a city picked it comes closer to it, without one it shows all of India again. Whoever zooms in until only one city is left has picked it
// (founder, 2026-12-31: "when I zoom so much that there is no other dot visible, only then").
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CITIES } from '../../../web-backend/src/world/cities.js'
import { VENUES } from '../../../web-backend/src/world/venues.js'
import { thing } from '../../../web-backend/src/world/life.js'
import { FEET, PLACE, dotSize, drawDots, drawLife, project } from './art/india'
import { toOwner } from './map'
import { venueArt } from './venues'
import { sound } from './sound'
import { Thing } from './Things'
import { Icon, still } from './ui'

const ALL = { zoom: 1, dx: 0, dy: 0 }, MOST = 60, THERE = 4 // before that nobody wants to see a city itself
const held = (v, most) => Math.max(-most, Math.min(most, v))
const hold = ({ zoom, dx, dy }, w, h) => { const z = Math.min(MOST, Math.max(1, zoom)), k = (1 - 1 / z) / 2; return { zoom: z, dx: held(dx, w * k), dy: held(dy, h * k) } } // India never gets out of sight
const closer = (o, by, w, h, x = w / 2, y = h / 2) => { const z = Math.min(MOST, Math.max(1, o.zoom * by)), k = 1 / z - 1 / o.zoom; return hold({ zoom: z, dx: o.dx + (x - w / 2) * k, dy: o.dy + (y - h / 2) * k }, w, h) } // what is under the finger stays there
const alone = (at, w, h, most) => { // the only city left in the picture, once it is not just at the edge; cities that are almost one can't be told apart any closer: then the one in the middle
  const seen = CITIES.map((c) => [c.id, ...at(c)]).filter(([, x, y]) => x > 0 && y > 0 && x < w && y < h).map(([id, x, y]) => [id, Math.max(Math.abs(x / w - 0.5), Math.abs(y / h - 0.5))]).sort((a, b) => a[1] - b[1])
  return seen.length && (seen.length === 1 || most) && seen[0][1] < 0.36 ? seen[0][0] : null
}
function venuesOf(at, w, h, zoom, k = 1) { // the attractions, large and always in sight, each as near to its city as it gets; a little smaller when there is no room for one
  const wide = Math.round(k * Math.min(150, Math.min(120, Math.max(58, w / 5.6)) * Math.sqrt(zoom))), high = Math.round(wide * 0.7), taken = [[0, 0, 190, 44], [w - 60, 0, w, 60], [w - 62, h - 112, w, h]], out = []
  for (const [id, { city }] of Object.entries(VENUES)) {
    const [x, y] = at(PLACE[city]), spots = [0, 12, 26, 42, 60, 80].flatMap((r) => [[-wide / 2, -high - 4 - r], [6 + r, -high / 2], [-wide - 6 - r, -high / 2], [-wide / 2, 8 + r], [4 + r * 0.7, -high - 4 - r * 0.7], [-wide - 4 - r * 0.7, -high - 4 - r * 0.7], [4 + r * 0.7, 6 + r * 0.7], [-wide - 4 - r * 0.7, 6 + r * 0.7]])
    let there = x < 0 || y < 0 || x > w || y > h
    for (const [a, b] of spots) { const q = [x + a, y + b, x + a + wide, y + b + high]; if (q[0] < 2 || q[1] < 2 || q[2] > w - 2 || q[3] > h - 2 || taken.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) continue; taken.push(q); out.push({ id, x: q[0], y: q[1], wide, high, q }); there = true; break }
    if (!there && k > 0.6) return venuesOf(at, w, h, zoom, k - 0.08)
  }
  return out
}
function namesOf(at, w, h, weight, home, most, there) { // the important ones first, at most so many; one that would cover another, or Dot at home, waits until you come closer
  const taken = [[0, 0, 190, 80], [w - 60, 0, w, 60], [w - 62, h - 112, w, h], [0, h - 36, 270, h], [w - 340, h - 36, w, h], ...there], out = [] // the corners: buttons and notices lie there
  if (home) { const [x, y] = at(PLACE[home]), u = dotSize(at); taken.push([x - 7 * u, y - FEET - 17 * u, x + 7 * u, y - FEET - 6]) }
  for (const c of [...CITIES].sort((a, b) => weight(b) - weight(a))) for (const left of [false, true]) {
    if (out.length >= most) return out
    const [x, y] = at(c), wide = c.name.length * 6.2 + 10, a = left ? x - 7 - wide : x + 7, b = [a, y - 9, a + wide, y + 9]
    if (b[0] < 2 || b[2] > w - 2 || b[1] < 2 || b[3] > h - 2 || taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] + 2 && b[3] > o[1] - 2)) continue
    taken.push(b); out.push({ id: c.id, name: c.name, left, x: left ? b[2] : a, y }); break
  }
  return out
}
function picturesOf(at, w, h, finest, names, home, zoom, there) { // the finest thing of each city beside its dot, yours and then the dearest first, where neither a name nor another one is in the way
  const size = Math.round(Math.min(56, 26 + 6 * zoom)), taken = [[0, 0, 190, 80], [w - 60, 0, w, 60], [w - 62, h - 112, w, h], ...there, ...names.map((n) => { const wide = n.name.length * 6.2 + 10; return n.left ? [n.x - wide, n.y - 9, n.x, n.y + 9] : [n.x, n.y - 9, n.x + wide, n.y + 9] })], out = []
  if (home) { const [x, y] = at(PLACE[home]), u = dotSize(at); taken.push([x - 7 * u, y - FEET - 17 * u, x + 7 * u, y]) }
  for (const [id, [what, hue, who, username, mine]] of Object.entries(finest).sort((a, b) => !!b[1][4] - !!a[1][4] || thing(b[1][0]).price - thing(a[1][0]).price)) {
    const [x, y] = at(PLACE[id])
    for (const [a, b] of [0, 10, 20, 32].flatMap((r) => [[-size / 2, -size - 3 - r], [-size - 4 - r, -size / 2], [4 + r, -size / 2], [6 + r * 0.7, -size - 3 - r * 0.7], [-size - 6 - r * 0.7, -size - 3 - r * 0.7], [-size / 2, 6 + r], [6 + r * 0.7, 4 + r * 0.7], [-size - 6 - r * 0.7, 4 + r * 0.7]])) {
      const q = [x + a, y + b, x + a + size, y + b + size]
      if (q[0] < 2 || q[1] < 2 || q[2] > w - 2 || q[3] > h - 2 || taken.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) continue
      taken.push(q); out.push({ city: id, id: who, mine, what, hue, username, x: q[0], y: q[1], size }); break
    }
  }
  return out
}

// mine: { city: which part of it buys from you }; cities: who builds where (map.js); home: your cities, the first one is home; things: they are the cities with something of yours, no customers; news: the city where something has just happened; tips: the ones worth a look
// finest: the dearest thing somebody owns in each city, { city: [what, hue, id, username, yours] }; quiet: a town covers it
export default function Dots({ mine, cities, home = [], news, tips = [], picked, quiet, things = false, finest = {}, venues = false, signs = {}, onPick }) {
  const box = useRef(null), under = useRef(null), over = useRef(null), fingers = useRef(new Map()), moved = useRef(0), lifted = useRef(0), run = useRef(0), now = useRef({})
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 }), [look, setLook] = useState(ALL), [told, setTold] = useState(null), go = useNavigate(), // told: the city whose picture says whose it is
     [lit, setLit] = useState(() => (still() ? 1 : 0)), scale = window.devicePixelRatio || 1, ready = w > 0
  const at = project(w, h, look), sights = ready && venues && !quiet ? venuesOf(at, w, h, look.zoom) : [], there = sights.map((o) => o.q), names = ready ? namesOf(at, w, h, (c) => (c.id === picked ? 9 : c.id === home[0] ? 8 : home.includes(c.id) ? 7 : c.id === news ? 6 : tips.includes(c.id) ? 5.5 : c.size), home[0], look.zoom > 1.5 ? 60 : home.length + 9, there) : []
  const pics = ready && !quiet ? picturesOf(at, w, h, finest, names, home[0], look.zoom, there) : [], owner = (city) => { sound('open'); toOwner(go, city, pics.find((o) => o.city === city)) }, reveal = (city) => { sound('tap'); setTold(city) }, enter = (id) => { sound('open'); go(`/world/place/${id}`) }
  const live = useCallback(() => { const n = now.current, g = n.w && over.current?.getContext('2d'); if (g) drawLife(g, n.w, n.h, scale, n.at, performance.now() / 1000, { cities: n.home, news: n.news, picked: n.picked, still: still() }) }, [scale])
  const glide = useCallback((to) => { // a short move to somewhere
    cancelAnimationFrame(run.current)
    const from = now.current.look, t0 = performance.now()
    if (still()) return setLook(to)
    run.current = requestAnimationFrame(function step(t) { const k = Math.min(1, Math.max(0, t - t0) / 320), e = 1 - (1 - k) ** 4, mid = (key) => from[key] + (to[key] - from[key]) * e; setLook({ zoom: mid('zoom'), dx: mid('dx'), dy: mid('dy') }); if (k < 1) run.current = requestAnimationFrame(step) })
  }, [])

  useLayoutEffect(() => { now.current = { at, look, w, h, home, news, picked } })
  useEffect(() => { const el = box.current, ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => { ro.disconnect(); cancelAnimationFrame(run.current) } }, [])
  useEffect(() => { // the lights come on once
    if (still()) return
    const t0 = performance.now(); let id = requestAnimationFrame(function step(t) { const k = Math.min(1, Math.max(0, t - t0) / 900); setLit(k); if (k < 1) id = requestAnimationFrame(step) })
    return () => cancelAnimationFrame(id)
  }, [])
  useEffect(() => { if (quiet) return; const id = setInterval(() => !document.hidden && live(), still() ? 1000 : 60); return () => clearInterval(id) }, [live, quiet])
  const near = (x, y, far) => CITIES.map((c) => { const [a, b] = at(c); return [Math.hypot(a - x, b - y), c.id] }).filter(([d]) => d < far).sort((a, b) => a[0] - b[0])[0]?.[1], close = !picked && look.zoom >= THERE ? alone(at, w, h, look.zoom >= MOST) : null
  useEffect(() => { if (!close) return; const id = setTimeout(() => { if (fingers.current.size) return; sound('open'); onPick(close) }, 350); return () => clearTimeout(id) }, [close, look, onPick]) // the city they have zoomed in on, once nothing moves any more and the fingers are off
  useEffect(() => { // the wheel; React's own wheel event can't stop the page from scrolling
    const el = box.current, wheel = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(), n = now.current; setLook((o) => closer(o, Math.exp(-e.deltaY * 0.0016), n.w, n.h, e.clientX - r.left, e.clientY - r.top)) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  useEffect(() => { // to the city that was picked, here or in a list, or back to all of India
    const n = now.current, o = n.look
    if (!ready) return
    if (!picked) { if (o.zoom > 1) glide(ALL); return }
    const [x, y] = n.at(PLACE[picked])
    glide(hold({ zoom: Math.max(o.zoom, 2.4), dx: o.dx - (x - n.w / 2) / o.zoom, dy: o.dy - (y - n.h / 2) / o.zoom }, n.w, n.h))
  }, [picked, ready, glide])
  useLayoutEffect(() => { const g = w && under.current.getContext('2d'); if (g) { drawDots(g, w, h, scale, project(w, h, look), { zoom: look.zoom, mine, cities, picked, lit, home: home[0] }); live() } }, [w, h, scale, look, mine, cities, picked, lit, live, home])

  const point = (e) => { const r = over.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const pick = (id) => { if (id) sound('open'); onPick(id) }
  const down = (e) => { // the map holds every finger itself, also one on a name: names go while it moves, and the finger would be lost with them
    cancelAnimationFrame(run.current)
    box.current.setPointerCapture(e.pointerId)
    if (e.isPrimary) { fingers.current.clear(); moved.current = 0 }
    fingers.current.set(e.pointerId, { ...point(e), ...e.target.dataset })
  }
  const drag = (e) => {
    const old = fingers.current.get(e.pointerId), to = point(e), other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    if (!old) return
    moved.current += Math.abs(to.x - old.x) + Math.abs(to.y - old.y)
    fingers.current.set(e.pointerId, { ...old, ...to })
    if (other) setLook((o) => closer(o, Math.hypot(to.x - other.x, to.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y)), w, h, (to.x + other.x) / 2, (to.y + other.y) / 2))
    else setLook((o) => hold({ ...o, dx: o.dx + (to.x - old.x) / o.zoom, dy: o.dy + (to.y - old.y) / o.zoom }, w, h))
  }
  const up = (e) => { // the click that follows is not for a name: another one may lie there by now. Clicks are for keyboards and screen readers
    const was = fingers.current.get(e.pointerId)
    if (!was) return
    fingers.current.delete(e.pointerId)
    lifted.current = performance.now()
    if (moved.current > 8 && !fingers.current.size) setLook((o) => ({ ...o })) // looks again whether only one city is left
    if (moved.current > 8 || fingers.current.size || e.type === 'pointercancel') return
    if (was.owner && pics.some((o) => o.city === was.owner)) return owner(was.owner)
    if (was.thing) return reveal(was.thing)
    if (was.venue) return enter(was.venue)
    setTold(null)
    pick(was.city || near(was.x, was.y, 30) || null)
  }
  const size = { width: Math.round(w * scale) || 1, height: Math.round(h * scale) || 1, style: { width: w, height: h } }
  return (
    <div ref={box} className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={under} {...size} aria-hidden="true" />
      <canvas ref={over} {...size} role="img" aria-label="India, made of dots: startups are green, customers are white. Every city is in the list on this page too" />
      {names.map((n) => <button key={n.id} type="button" data-city={n.id} onClick={() => { if (performance.now() - lifted.current > 700) pick(n.id) }} style={{ transform: `translate(${n.x}px, ${n.y}px) translate(${n.left ? '-100%' : '0'}, -50%)` }} className={`absolute left-0 top-0 whitespace-nowrap rounded-md px-1 text-[11px] leading-[18px] before:absolute before:-inset-2 hover:text-ink ${n.id === picked || home.includes(n.id) ? 'bg-night/85 font-medium text-ink' : 'bg-night/65 text-soft'}`}>{n.name}</button>)}
      {sights.map((o) => <button key={o.id} type="button" data-venue={o.id} aria-label={`${VENUES[o.id].name} in ${PLACE[VENUES[o.id].city].name}`} className="absolute left-0 top-0 transition-opacity hover:opacity-80" style={{ transform: `translate(${o.x}px, ${o.y}px)`, width: o.wide, height: o.high }} onClick={() => { if (performance.now() - lifted.current > 700) enter(o.id) }}><img src={venueArt(`${o.id}-s`)} alt="" draggable="false" className="pointer-events-none size-full object-contain" />{signs[o.id] && <span className="pointer-events-none absolute bottom-0 left-1/2 w-max max-w-32 -translate-x-1/2 truncate rounded bg-night px-1.5 text-[11px] leading-4 text-gold">{signs[o.id]}</span>}</button>)}
      {pics.map((o) => { const box = { transform: `translate(${o.x}px, ${o.y}px)`, width: o.size, height: o.size }, pic = <Thing key={`${o.what}${o.hue}`} id={o.what} hue={o.hue} className="pointer-events-none h-full" />; return o.username ? <button key={o.city} type="button" data-thing={o.city} aria-label={`${thing(o.what).name} in ${PLACE[o.city].name}`} className="absolute left-0 top-0" style={box} onClick={() => { if (performance.now() - lifted.current > 700) reveal(o.city) }}>{pic}</button> : <span key={o.city} className="pointer-events-none absolute left-0 top-0" style={box}>{pic}</span> })}
      {pics.filter((o) => o.city === told && o.username).map((o) => <button key="told" type="button" data-owner={o.city} onClick={() => { if (performance.now() - lifted.current > 700) owner(o.city) }} style={{ transform: `translate(${Math.min(w - 76, Math.max(76, o.x + o.size / 2))}px, ${Math.max(34, o.y - 2)}px) translate(-50%, -100%)` }} className={`absolute left-0 top-0 h-[30px] max-w-36 truncate rounded-full border border-line-strong bg-night px-2.5 text-[13px] font-medium before:absolute before:-inset-2 ${o.mine ? 'text-go' : 'text-ink'}`}>@{o.username} ›</button>)}
      <p className="pointer-events-none absolute bottom-2.5 left-3 flex gap-3 lg:left-auto lg:right-20 text-[11px] text-soft">{(things ? [] : [['#00de62', 'Startups'], home.length > 0 && ['#ffffff', 'Your customers'], ['#6f7575', home.length ? 'Not yet' : 'People']]).filter(Boolean).map(([c, name]) => <span key={name} className="flex items-center gap-1.5"><i className="size-1.5" style={{ background: c }} />{name}</span>)}</p>
      <div className="absolute bottom-2 right-2 flex cursor-default flex-col gap-2" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" className="w-icon" aria-label="Closer" disabled={look.zoom >= MOST} onClick={() => glide(closer(look, 1.8, w, h))}><Icon name="plus" size={18} /></button>
        <button type="button" className="w-icon" aria-label="Further away" disabled={look.zoom <= 1} onClick={() => glide(closer(look, 1 / 1.8, w, h))}><Icon name="minus" size={18} /></button>
      </div>
    </div>
  )
}
