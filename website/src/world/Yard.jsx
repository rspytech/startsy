// startsy world: the film studio, the spaceport, the dives, the diamond house and the auction house, alive. Each is a render (scripts/venue-art/yard.glsl, gallery.glsl); people, fish, steam and light are drawn over it.
import { useRef } from 'react'
import { Scene, still } from './ui'
import { venueArt } from './venues'

const ART = { w: 2000, h: 1560, px: 100, at: [1000, 850] }, COATS = ['#f4e7c8', '#e06a5a', '#6fb7e8', '#f2c14e', '#b79ae0', '#8fd6a8', '#ffffff'], FISH = ['#ffb13d', '#ff6f59', '#7fd4ff', '#ffe27a', '#d9a5ff']
const PATHS = { // where people walk
  film: [[[4.2, -0.95], [0.5, -0.95], [0.4, 2.9], [3, 4]], [[3.9, 4], [1.9, 2.3], [1.5, 1.6]], [[-2.6, 3.7], [0, 3.6], [1.3, 2.2]], [[0.45, 4.1], [0.5, -0.6], [0.55, -3.9]]],
  space: [[[-4.2, 2.75], [4.2, 2.75]], [[-1.2, -1.3], [-1.2, 2.2], [0.5, 2.7]], [[2.3, 2.2], [2.3, -1.3]]], dives: [], art: [[[2.6, 1.05], [1.6, 0.35], [0.9, 0.1]], [[4.2, -3.9], [4.0, -0.4], [2.6, -1.0], [1.2, -0.3]], [[4.1, 4.2], [4.05, 0.5], [2.5, 1.1], [1.3, 0.3]], [[0.8, -3.4], [0.8, 3.4]]], gems: [[[4.3, 0.1], [1.9, 0.1]], [[0.1, 4.3], [0.1, 1.9]], [[4.2, -0.3], [3.3, 0.4], [2.3, 2.4], [0.4, 3.3], [-0.3, 4.2]], [[-4.2, 0.2], [-2.2, 0.2]]],
}
const loaded = new Map(), image = (name) => { if (!loaded.has(name)) { const i = new Image(); i.src = venueArt(name); loaded.set(name, i) } const i = loaded.get(name); return i.complete && i.naturalWidth ? i : null }
const spot = (x, y, z = 0.1) => [ART.at[0] + (x - y) * ART.px, ART.at[1] + ((x + y) / 2 - 1.2247 * z) * ART.px], any = (list) => list[Math.floor(Math.random() * list.length)]

class Yard {
  constructor(W, H, dpr, v) {
    Object.assign(this, { W, H, dpr, v, t: 0, puffs: [] })
    this.people = PATHS[v].length ? Array.from({ length: v === 'space' ? 7 : 16 }, () => this.somebody(Math.random())) : []
    this.fish = v === 'dives' ? Array.from({ length: 16 }, (_, n) => ({ a: Math.random() * 6.28, x: 1 + Math.random() * 3.2, y: 1 + Math.random() * 3.2, z: -0.95 + Math.random() * 0.75, r: 0.25 + Math.random() * 0.6, s: (0.25 + Math.random() * 0.4) * (n % 2 ? 1 : -1), hue: any(FISH) })) : []
  }
  somebody(k = 0) { const way = Math.random() < 0.5 ? any(PATHS[this.v]) : [...any(PATHS[this.v])].reverse(); return { way, at: 0, far: k, side: (Math.random() - 0.5) * 0.3, speed: 0.22 + Math.random() * 0.18, coat: any(COATS) } }
  light(g, x, y, r, hue, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${hue},${a})`); q.addColorStop(1, `rgba(${hue},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
  puff(x, y, z, k) { this.puffs.push({ x, y, z, left: 1, r: 8 + Math.random() * 10, vx: (Math.random() - 0.5) * 50, ...k }) }
  frame(g, dt, { busy, mine, fly }) {
    const { W, H, v } = this, z = Math.min(W / 1960, H / 1480), X = (x) => W / 2 + (x - 1000) * z, Y = (y) => H / 2 + (y - 790) * z, pic = image(v) || image(`${v}-s`), calm = still(), at = (...p) => { const [x, y] = spot(...p); return [X(x), Y(y)] }
    this.t += dt; const t = this.t
    g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    if (pic) g.drawImage(pic, X(0), Y(0), ART.w * z, ART.h * z)
    for (const m of this.people) {
      if (!calm) m.far += m.speed * dt
      let a = m.way[m.at], b = m.way[m.at + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (m.far > d) { m.far = 0; m.at++; if (m.at >= m.way.length - 1) Object.assign(m, this.somebody()); a = m.way[m.at]; b = m.way[m.at + 1]; d = Math.hypot(b[0] - a[0], b[1] - a[1]) }
      const f = m.far / d; m.x = a[0] + (b[0] - a[0]) * f + m.side; m.y = a[1] + (b[1] - a[1]) * f + m.side
    }
    for (const m of this.people.sort((a, b) => a.x + a.y - b.x - b.y)) { const [x, y] = at(m.x, m.y), s = 1.35 * z, hop = Math.abs(Math.sin(m.far * 26)) * s; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, 3.4 * s, 1.6 * s, 0, 0, 7); g.fill(); g.fillStyle = m.coat; g.beginPath(); g.ellipse(x, y - 5 * s - hop, 2.5 * s, 5 * s, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a3c'; g.beginPath(); g.arc(x, y - 11.5 * s - hop, 2.2 * s, 0, 7); g.fill() }
    for (const f of this.fish) { // in front of the wall of water
      f.a += f.s * dt * (calm ? 0 : 1); const px = f.x + Math.cos(f.a) * f.r, py = f.y - Math.cos(f.a) * f.r; if (px + py < 1.7) continue
      const [x, y] = at(px, py, f.z + 0.05 * Math.sin(f.a * 3)), s = 2.1 * z, w = -Math.sin(f.a) * f.s > 0 ? 1 : -1, tail = Math.sin(t * 9 + f.x * 5) * 1.6; g.save(); g.translate(x, y); g.scale(w * s, s); g.fillStyle = f.hue; g.beginPath(); g.ellipse(0, 0, 6, 2.8, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5, 0); g.lineTo(-9.5, -3 + tail); g.lineTo(-9.5, 3 + tail); g.fill(); g.fillStyle = '#101010'; g.beginPath(); g.arc(3.6, -0.7, 0.8, 0, 7); g.fill(); g.restore()
    }
    if (!calm) { // what rises
      if (v === 'dives' && Math.random() < dt * (busy ? 9 : 3)) this.puff(0.8 + Math.random() * 0.2, 1.4, -0.4, { r: 2 + Math.random() * 4, vx: (Math.random() - 0.5) * 10, air: 1 })
      if (v === 'space' && Math.random() < dt * (busy ? 26 : 7)) this.puff(0.55 + (Math.random() - 0.5), 0.75 + Math.random() * 0.5, 0.35, {})
      for (const p of this.puffs) { p.left -= dt * (p.air ? 0.55 : 0.45); p.up = (p.up || 0) + dt * (p.air ? 60 : 34); p.x0 = (p.x0 || 0) + p.vx * dt; const [x, y] = at(p.x, p.y, p.z), r = p.r * (p.air ? 1 : 2.6 - 1.6 * p.left) * z; if (p.air) { g.strokeStyle = `rgba(210,245,255,${0.8 * Math.max(0, p.left)})`; g.lineWidth = Math.max(1, 1.4 * z); g.beginPath(); g.arc(x + p.x0 * z, y - p.up * z, r, 0, 7); g.stroke() } else this.light(g, x + p.x0 * z, y - p.up * z, r * 1.5, '240,244,248', 0.34 * Math.max(0, p.left)) }
      this.puffs = this.puffs.filter((p) => p.left > 0)
    }
    g.globalCompositeOperation = 'lighter'
    if (v === 'film') for (const [n, [a, b]] of [[0.7, 3.5], [2.5, 2.85], [-0.9, 3.2], [3.7, 0.25]].entries()) { const [x, y] = at(a, b, 1.22), [tx, ty] = at(1.5 + 0.35 * Math.sin(t * 0.7 + n * 2), 1.6 + 0.35 * Math.cos(t * 0.6 + n), 0.5), q = g.createLinearGradient(x, y, tx, ty), k = busy ? 0.34 : 0.15, wide = 42 * z; q.addColorStop(0, `rgba(255,226,160,${k})`); q.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 3 * z, y); g.lineTo(tx - wide, ty); g.lineTo(tx + wide, ty); g.lineTo(x + 3 * z, y); g.fill(); this.light(g, x, y, 42 * z, '255,220,150', 0.5) }
    if (v === 'dives') { const [x, y] = at(-2.9, -2.9, 2.23), w = calm ? 0.6 : t * 0.7, tx = x + Math.cos(w) * 620 * z, ty = y + Math.sin(w) * 300 * z, q = g.createLinearGradient(x, y, tx, ty); q.addColorStop(0, 'rgba(255,236,180,.34)'); q.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(tx - Math.sin(w) * 60 * z, ty + Math.cos(w) * 60 * z); g.lineTo(tx + Math.sin(w) * 60 * z, ty - Math.cos(w) * 60 * z); g.fill() }
    if (v === 'gems') for (let n = 0; n < 9; n++) { const k = (t * 0.55 + n * 0.37) % 1, a = Math.sin(k * Math.PI), w = n * 2.4 + Math.floor(t * 0.55 + n * 0.37), [x, y] = at(0, 0, 2.8), px = x + Math.cos(w) * 62 * z, py = y + Math.sin(w * 1.7) * 44 * z, r = (calm ? 8 : 24) * a * z; g.fillStyle = `rgba(255,255,255,${0.95 * a})`; g.beginPath(); for (let i = 0; i < 8; i++) { const e = (i * Math.PI) / 4, l = i % 2 ? r * 0.14 : r; g.lineTo(px + Math.cos(e) * l, py + Math.sin(e) * l) } g.fill() }
    if (v === 'gems') { const [x, y] = at(0, 0, 2.75); this.light(g, x, y, 230 * z, '120,205,255', 0.22 + (calm ? 0 : 0.05 * Math.sin(t * 1.6))) }
    if (fly !== this.fly) { this.fly = fly; this.up = 0 }
    if (fly) { // a launch: fire on the pad, then a light that climbs, and comes down again when it goes wrong
      this.up += dt; const k = Math.max(0, this.up - 0.9), high = fly.gone && k > 1.5 ? 1.35 - (k - 1.5) ** 2 * 0.9 : 0.6 * k * k, [x, y] = at(0.55, 0.35, 0.5), px = x + (fly.gone && k > 1.5 ? (k - 1.5) * 130 * z : k * k * 9 * z), py = y - high * 260 * z
      const q = g.createLinearGradient(px, py, x, y); q.addColorStop(0, 'rgba(255,214,140,.95)'); q.addColorStop(0.35, 'rgba(255,150,60,.5)'); q.addColorStop(1, 'rgba(255,255,255,.12)'); g.strokeStyle = q; g.lineCap = 'round'; g.lineWidth = 15 * z; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, (y + py) / 2, px, py); g.stroke()
      this.light(g, x, y, (this.up < 2.6 ? 330 : 120) * z, '255,170,80', 0.75 * Math.max(0, 1 - this.up / 4)); this.light(g, px, py, 110 * z, '255,236,190', 1); for (let n = 0; n < 2; n++) this.puff(0.55 + (Math.random() - 0.5) * 1.4, 0.7 + (Math.random() - 0.5) * 1.4, 0.3, { r: 20 + Math.random() * 16, vx: (Math.random() - 0.5) * 190 })
    }
    g.globalCompositeOperation = 'source-over'
    if (v === 'space') { // your own satellites pass over the port, one behind the other
      const up = mine.filter((m) => !m.open).slice(0, 6), ids = up.length ? up.map((m) => m.id) : ['relay']
      for (const [n, id] of ids.entries()) { const k = calm ? (n + 1) / (ids.length + 1) : (t * 0.022 + n / ids.length) % 1, sky = image(`it-${id}-s`), x = X(-40 + 2080 * k), y = Y(330 - 250 * Math.sin(k * Math.PI)), w = 150 * z; g.globalAlpha = Math.min(1, Math.sin(k * Math.PI) * 5); g.strokeStyle = 'rgba(255,255,255,.14)'; if (sky) g.drawImage(sky, x - w / 2, y - w * 0.42, w, w * sky.naturalHeight / sky.naturalWidth) }
      g.globalAlpha = 1
    }
  }
}
export default function YardScene({ v, x, fly, label, children }) {
  const now = useRef(null), mine = x?.mine?.list || []
  now.current = { mine, fly, busy: mine.some((m) => m.open) }
  return <Scene fine className="venue" label={label} make={(W, H, dpr) => new Yard(W, H, dpr, v)} draw={(T, g, t, dt) => T.frame(g, dt, now.current)}>{children}</Scene>
}
