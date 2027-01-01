// startsy world: the casinos of Goa in the evening, alive. The beach is a render (scripts/venue-art/goa.glsl); the guests, the lights and the fireworks are drawn over it. Guests only walk in and have a good time: nobody in the game places a bet.
import { useRef } from 'react'
import { Scene, still } from './ui'
import { venueArt } from './venues'

const ART = { w: 2000, h: 1560, px: 100, at: [1000, 880] }, LAST = 8 // seconds that one part of a night takes
const HOUSE = { palms: [0.55, 0.35, 1.5, [1.75, 0.35]], ferry: [1.3, 3.75, 1.5, [-0.05, 3.9]], fort: [-3.1, 0.55, 1.5, [-2.05, 0.55]], shell: [3.2, -2.5, 1.2, [3.95, -1.75]], tower: [-3.1, -3, 3, [-2.35, -2.25]], palace: [0.1, -2.75, 2.1, [0.1, -1.55]] } // where it stands, how high, its door
const ROADS = [[[4.7, -1.15], [3, -1.1], [1.9, -0.9]], [[-4.7, -0.85], [-2.9, -0.85], [-1.6, -0.9]], [[-1.65, -4.7], [-1.6, -3], [-1.6, -1]]], COATS = ['#f4e7c8', '#e06a5a', '#6fb7e8', '#f2c14e', '#b79ae0', '#8fd6a8', '#ffffff']
const loaded = new Map(), image = (name) => { if (!loaded.has(name)) { const i = new Image(); i.src = venueArt(name); loaded.set(name, i) } const i = loaded.get(name); return i.complete && i.naturalWidth ? i : null }
const spot = (x, y, z = 0.1) => [ART.at[0] + (x - y) * ART.px, ART.at[1] + ((x + y) / 2 - 1.2247 * z) * ART.px], ease = (t) => t * t * (3 - 2 * t), any = (list) => list[Math.floor(Math.random() * list.length)]

class Beach {
  constructor(W, H, dpr) { Object.assign(this, { W, H, dpr, cam: null, t: 0, guests: [], sparks: [] }) }
  come(full) { // somebody arrives, and goes where it is liveliest
    const ids = Object.keys(HOUSE), all = ids.reduce((n, id) => n + full[id] ** 2, 0); let k = Math.random() * all; const to = ids.find((id) => (k -= full[id] ** 2) < 0) || ids[0]
    const way = to === 'ferry' ? [[-1.3, 1.5], [-1.3, 2.6], [-1.25, 3.85]] : any(ROADS), side = (Math.random() - 0.5) * 0.16
    this.guests.push({ to, at: 0, far: 0, side, coat: any(COATS), way: [...way, HOUSE[to][3]], speed: 0.35 + Math.random() * 0.2 })
  }
  frame(g, dt, { me, rows, part, started, onOrder, onEnd }) {
    const { W, H, dpr } = this, open = !!rows, now = `${part}${started}`
    if (open && this.part !== now) { this.part = now; this.at = started ? 0 : 1 }
    if (!open) this.part = undefined
    this.t += dt; if (open && this.at < 1) { this.at = still() ? 1 : Math.min(1, this.at + dt / LAST); if (this.at === 1 && started) setTimeout(onEnd, 0) }
    const e = open ? ease(this.at) : 0, gap = (id) => (open ? rows[part].find((x) => x[0] === id)[1] * (1 - e) + rows[part + 1].find((x) => x[0] === id)[1] * e : 4), full = Object.fromEntries(Object.keys(HOUSE).map((id) => [id, Math.max(0.25, 1 - gap(id) * 0.03)]))
    if (open) { const order = Object.keys(HOUSE).sort((a, b) => gap(a) - gap(b)); if (order.join() !== this.order) { this.order = order.join(); setTimeout(() => onOrder(order), 0) } this.first = order[0] }
    const fit = Math.min(W / 1960, H / 1470), mine = open && this.at < 1 && HOUSE[me], near = Math.max(fit * 1.6, Math.min(W, H * 1.5) / 850), want = mine ? [...spot(mine[0], mine[1], mine[2] * 0.4), near] : [1000, 770, fit], k = this.cam && dt ? 1 - 0.06 ** dt : 1
    this.cam = this.cam ? this.cam.map((v, i) => v + (want[i] - v) * k) : want
    const [cx, cy, z] = this.cam, X = (x) => W / 2 + (x - cx) * z, Y = (y) => H / 2 + (y - cy) * z, pic = image('casino') || image('casino-s')
    g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    if (pic) g.drawImage(pic, X(0), Y(0), ART.w * z, ART.h * z)
    if (!still() && this.guests.length < (open && this.at < 1 ? 70 : 24) && Math.random() < dt * (open ? 14 : 4)) this.come(full)
    for (const m of this.guests) { const a = m.way[m.at], b = m.way[m.at + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); m.far += m.speed * dt * (open ? 1.9 : 1); if (m.far >= d) { m.far = 0; m.at++; if (m.at >= m.way.length - 1) { m.gone = true; continue } } const p = m.way[m.at], q = m.way[m.at + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = m.far / l; m.x = p[0] + (q[0] - p[0]) * f - ((q[1] - p[1]) / l) * m.side; m.y = p[1] + (q[1] - p[1]) * f + ((q[0] - p[0]) / l) * m.side }
    this.guests = this.guests.filter((m) => !m.gone)
    for (const m of this.guests.sort((a, b) => a.x + a.y - b.x - b.y)) { const [x, y] = spot(m.x, m.y, m.to === 'ferry' ? 0.13 : 0.1), s = 1.5 * z, hop = Math.abs(Math.sin(m.far * 26)) * s; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(X(x), Y(y), 3.4 * s, 1.6 * s, 0, 0, 7); g.fill(); g.fillStyle = m.coat; g.beginPath(); g.ellipse(X(x), Y(y) - 5 * s - hop, 2.5 * s, 5 * s, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a3c'; g.beginPath(); g.arc(X(x), Y(y) - 11.5 * s - hop, 2.2 * s, 0, 7); g.fill() }
    g.globalCompositeOperation = 'lighter' // the fuller a house is, the brighter it shines
    for (const [id, [x, y, high]] of Object.entries(HOUSE)) { const [a, b] = spot(x, y, high * 0.35), r = (150 + 60 * high) * z, v = (full[id] - 0.2) * (0.26 + (still() ? 0 : 0.03 * Math.sin(this.t * 2.3 + x * 3))) * (open ? 1.25 : 0.7), q = g.createRadialGradient(X(a), Y(b), 0, X(a), Y(b), r); q.addColorStop(0, `rgba(255,170,80,${Math.max(0, v)})`); q.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = q; g.fillRect(X(a) - r, Y(b) - r, 2 * r, 2 * r) }
    if (open && this.first && !still() && this.at < 1 && Math.random() < dt * 1.5) { const [x, y, high] = HOUSE[this.first], [a, b] = spot(x, y, high + 1.1 + Math.random() * 0.5), hue = any(['255,200,90', '255,110,160', '110,210,255', '120,240,150']), ax = a + (Math.random() - 0.5) * 200; for (let n = 0; n < 34; n++) { const w = (n / 34) * 6.283, v = 70 + Math.random() * 60; this.sparks.push({ x: ax, y: b, vx: Math.cos(w) * v, vy: Math.sin(w) * v, left: 1, hue }) } }
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 55 * dt; s.vx *= 0.985; s.left -= dt * 0.85; g.fillStyle = `rgba(${s.hue},${Math.max(0, s.left)})`; g.beginPath(); g.arc(X(s.x), Y(s.y), Math.max(1, 2.6 * z), 0, 7); g.fill() }
    this.sparks = this.sparks.filter((s) => s.left > 0)
    g.globalCompositeOperation = 'source-over'
    if (HOUSE[me]) { const [x, y, high] = HOUSE[me], [p, q] = spot(x, y, high + 0.35), a = X(p), b = Y(q); g.fillStyle = '#00de62'; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 6 * dpr, b - 10 * dpr); g.lineTo(a + 6 * dpr, b - 10 * dpr); g.fill() } // this one is yours
  }
}
// race: { rows, part, started } while the doors are open; onOrder hears which house is the fullest, onEnd that the part is over
export default function Night({ me, race, onOrder, onEnd, label, children }) {
  const now = useRef(null)
  now.current = { me, ...race, onOrder, onEnd }
  return <Scene fine className={`venue ${race ? 'on' : ''}`} label={label} make={(W, H, dpr) => new Beach(W, H, dpr)} draw={(T, g, t, dt) => T.frame(g, dt, now.current)}>{children}</Scene>
}
