// startsy world: pictures with something of a startup in them. Dot, the people, the model of a building, and the town around it that
// shows what the numbers say: many people in line when you are too small for them, an empty counter when nobody knows you.
import { useEffect, useRef, useState } from 'react'
import { calamities, calm, clock, crowd, live, working } from '../../../web-backend/src/world/engine.js'
import { dotRows } from './art/dot'
import { person } from './art/iso'
import { hashOf, meOf, model } from './art/picture'
import { Town, roomFor, tierOf } from './art/town'
import { num } from './format'
import { sound } from './sound'
import { brief } from './steps'
import { S, tap, waitingNow } from './store'
import { Scene, float, still } from './ui'

function Rows({ rows, size, className = '' }) {
  const ref = useRef(null)
  useEffect(() => { const g = ref.current.getContext('2d'); g.clearRect(0, 0, 40, 40); rows.forEach((r, y) => r.forEach((v, x) => { if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1) } })) }, [rows])
  return <canvas ref={ref} width={rows[0].length} height={rows.length} aria-hidden="true" className={`px-art shrink-0 ${className}`} style={{ width: rows[0].length * size, height: rows.length * size }} />
}
export const Person = ({ size = 3, className, ...who }) => <Rows rows={person(who)} size={size} className={className} />
export function DotFace({ pose = {}, size = 2, className }) {
  const [blink, setBlink] = useState(false)
  useEffect(() => { if (still()) return; let off; const t = setInterval(() => { setBlink(true); off = setTimeout(() => setBlink(false), 130) }, 3100); return () => { clearInterval(t); clearTimeout(off) } }, [])
  return <Rows rows={dotRows(blink ? { ...pose, blink: true } : pose)} size={size} className={className} />
}

// The building on a piece of pavement. s needs only { biz, name, city, hue, stage }.
export function Model({ s, height = 200, pay = false, className = '', hour = 13 }) {
  const tier = tierOf(s.stage), n = useRef(0)
  return (
    <Scene key={`${s.biz}${s.hue}${s.city}${tier}`} low={[132, 132, 160, 160, 200, 200][tier]} className={className} style={{ height }} label={`${s.name}, drawn as a pixel model`}
      make={(W, H) => { const T = model(s, W, H, hour); T.arrive(T.room + 1, [1, 1, 1, 1], true); return T }}
      draw={(T, g, t, dt) => {
        n.current += dt * (pay ? 1.6 : 0.5)
        if (n.current > 1) { n.current--; T.serve(1); if (pay) T.pay(2); T.arrive(1) }
        T.frame(g, t, dt, { staff: tier ? 2 : 0, happy: pay })
      }} />
  )
}

// ---- the town: your street, right now -----------------------------------------------------------------------------------------------------------------
let party = 0, here = null // here: the town on the screen, so that a button can move something in it
export const cheer = () => { party = performance.now() + 2600; here?.pay(5) }
export const cheering = () => performance.now() < party
export function serve(x, y) { // one tap: somebody gets what they came for
  const r = tap()
  if (!r) return null
  const T = here, words = r.empty ? 'Nobody in line' : `+${num(r.cash)}`
  sound(r.empty ? 'no' : 'tap')
  if (T) { if (!r.empty) { T.serve(1); T.pay(1) } float(T.el, x ?? T.spots.me[0] * T.unit, y ?? T.spots.me[1] * T.unit, words, !r.empty) }
  return r
}
const hit = (T, a, b) => Object.entries(T.spots.others).find(([, p]) => Math.abs(p[0] - a) < 26 && b > p[1] - 14 && b < p[1] + 44)?.[0] // the neighbour somebody has tapped
export function TownScene({ others = [], onOther }) {
  const s = S.game, tier = tierOf(s.stage), due = useRef({ come: 0, serve: 0, leave: 0, first: true })
  const draw = (T, g, t, dt) => {
    const s = S.game, r = live(s), mix = crowd(s).mix, d = due.current, on = (why) => s.boosts.some((b) => b[3] === why && b[2] > s.t), sky = calamities(s).map((c) => c.what)
    here = T
    T.set({ hour: clock(s.t).hour, me: meOf(s), others, festival: on('stage') || on('news') || sky.includes('festival') })
    if (!working(s)) { const gap = waitingNow() - T.waiting.length; if (gap > 0) T.arrive(d.first ? gap : 1, mix, d.first) } else {
      if (d.first) T.arrive(Math.min(T.room, Math.round((r.lost / r.want) * 12) + 1), mix, true)
      const pace = Math.min(3, Math.max(0.3, 0.35 + Math.log10(Math.max(1, r.want / 60)) * 0.5)) * dt
      d.come += pace; d.serve += (pace * r.served) / r.want; d.leave += (pace * r.lost) / r.want
      for (; d.come >= 1; d.come--) T.arrive(1, mix)
      for (; d.serve >= 1; d.serve--) if (T.serve(1)) T.pay(1 + Math.min(3, tier))
      for (; d.leave >= 1; d.leave--) if (T.waiting.length > T.room) T.leave()
    }
    d.first = false
    T.frame(g, t, dt, { rush: on('rush'), staff: working(s) ? Math.min(3, 1 + Math.floor(s.team[0] / 8)) : 0, happy: cheering(), rain: sky.includes('flood') || sky.includes('cyclone') })
  }
  useEffect(() => () => { here = null }, [])
  return (
    <Scene low={roomFor(tier)} kind="town" label={`${s.name} in its street. ${Math.round(calm(s).want)} people an hour want to buy`} draw={draw}
      make={(W, H) => { due.current.first = true; return new Town(W, H, { seed: hashOf(s.city), size: s.at.length > 4 || s.stage > 4 ? 'M' : 'C', hour: clock(s.t).hour, me: meOf(s), others }) }}
      onTap={(T, a, b, x, y) => {
        const near = onOther && hit(T, a, b)
        if (near) { sound('open'); return onOther(near) }
        serve(x, y)
      }} />
  )
}
// A startup in its street: one that is about to open, or somebody else's. grow: from the first cart to the headquarters, again and
// again, so one sees where it leads; s is null: an empty corner.
export function Street({ s, grow = false, hour = 17, others = [], onOther }) {
  const began = useRef(0), most = grow ? 5 : s ? tierOf(s.stage) : 0, at = (tier) => s && { ...meOf(s), tier }
  return (
    <Scene key={`${s?.city}${s?.biz}`} low={roomFor(Math.max(1, most))} kind="town" label={s ? `${s.name}, ${brief(s.biz)}${grow ? ', growing from a cart to a tower' : ''}` : 'An empty corner'}
      make={(W, H) => { began.current = 0; return Object.assign(new Town(W, H, { seed: hashOf(s?.city || 'pune'), hour, me: at(most), others }), { grown: 0 }) }}
      draw={(T, g, t, dt) => {
        began.current ||= t
        const tier = grow ? Math.min(5, Math.floor(((t - began.current) % 11) / 1.3)) : most
        T.set({ hour, me: at(tier), others })
        if (s && T.waiting.length < 2 + tier && Math.random() < dt * (0.6 + tier / 2)) T.arrive(1)
        if (s && Math.random() < dt * (0.3 + tier / 2) && T.serve(1)) T.pay(1 + (tier >> 1))
        T.frame(g, t, dt, { staff: Math.min(3, tier) })
      }}
      onTap={onOther && ((T, a, b) => { const near = hit(T, a, b); if (near) { sound('open'); onOther(near) } })} />
  )
}
