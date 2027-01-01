// startsy world: the zoo in Sikkim, alive. The ground is a render (scripts/venue-art/zoo.glsl), the animals are renders from eight sides in four steps, and walk about between the same fences.
import { useRef } from 'react'
import { YARDS, pond } from './art/zoo'
import { Scene, still } from './ui'
import { venueArt } from './venues'

const HOME = { deer: 0, yak: 2, zebra: 3, redpanda: 6, bear: 2, giraffe: 3, lion: 1, rhino: 5, elephant: 5, tiger: 4, leopard: 1 }, CELL = [84, 96, 42, 78], ART = { w: 2000, h: 1440, px: 100, at: [1000, 760] }, SIZE = { redpanda: 0.62, giraffe: 1.12, elephant: 1.12 }, OWN = { deer: 2, zebra: 1, redpanda: 1, elephant: 1 } // OWN: what the zoo has itself, so that it is never empty
const loaded = new Map(), image = (name) => { if (!loaded.has(name)) { const i = new Image(); i.src = venueArt(name); loaded.set(name, i) } const i = loaded.get(name); return i.complete && i.naturalWidth ? i : null }
const spot = (x, y, z = 0.1) => [ART.at[0] + (x - y) * ART.px, ART.at[1] + ((x + y) / 2 - 1.2247 * z) * ART.px]
const somewhere = (k) => { const [a, b, r] = YARDS[k]; for (let n = 0; n < 20; n++) { const w = Math.random() * 7, f = Math.sqrt(Math.random()) * r * 0.7, x = a + Math.cos(w) * f, y = b + Math.sin(w) * f; if (pond(x, y) > 0.3) return [x, y] } return [a - r * 0.6, b] }
class Zoo {
  constructor(W, H, dpr) { Object.assign(this, { W, H, dpr, all: [] }) }
  who(here, mine) { // at most 22 of them, yours first
    const key = JSON.stringify([here, mine]); if (key === this.key) return; this.key = key
    const list = [...mine.map((m) => [m.id, true, m.baby])]; for (const [id, n] of Object.entries({ ...OWN, ...here })) for (let i = list.filter((x) => x[0] === id).length; i < Math.min(3, Math.max(n, OWN[id] || 0)); i++) list.push([id, false])
    this.all = list.slice(0, 22).map(([id, own, baby]) => { const [x, y] = somewhere(HOME[id]); return { id, own, baby, x, y, to: somewhere(HOME[id]), wait: Math.random() * 6, a: Math.random() * 6, far: 0 } })
  }
  frame(g, dt, { here, mine }) {
    const { W, H, dpr } = this, z = Math.min(W / 1960, H / 1390), X = (x) => W / 2 + (x - 1000) * z, Y = (y) => H / 2 + (y - 700) * z, pic = image('zoo') || image('zoo-s')
    this.who(here, mine); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    if (pic) g.drawImage(pic, X(0), Y(0), ART.w * z, ART.h * z)
    for (const m of this.all) {
      if (still()) continue
      if (m.wait > 0) { m.wait -= dt; if (m.wait <= 0) m.to = somewhere(HOME[m.id]); continue }
      const dx = m.to[0] - m.x, dy = m.to[1] - m.y, d = Math.hypot(dx, dy), step = Math.min(d, 0.16 * dt); if (d < 0.02) { m.wait = 2 + Math.random() * 7; continue }
      const nx = m.x + (dx / d) * step, ny = m.y + (dy / d) * step; m.a = Math.atan2(dy, dx); if (pond(nx, ny) < 0.16) { m.wait = 1; continue } m.x = nx; m.y = ny; m.far += step
    }
    for (const m of this.all.sort((a, b) => a.x + a.y - b.x - b.y)) {
      const strip = image(`walk-${m.id}`), [x, y] = spot(m.x, m.y), s = 1.5 * (SIZE[m.id] || 1) * (m.baby ? 0.6 : 1) * z, n = ((Math.round((m.a / (2 * Math.PI)) * 8) % 8) + 8) % 8, pose = m.wait > 0 ? 0 : Math.floor(m.far / 0.06) % 4
      if (strip) g.drawImage(strip, (pose * 8 + n) * CELL[0], 0, CELL[0], CELL[1], X(x) - CELL[2] * s, Y(y) - CELL[3] * s, CELL[0] * s, CELL[1] * s)
      if (m.own) { const a = X(x), b = Y(y) - 62 * s - 3 * dpr; g.fillStyle = '#00de62'; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 3.5 * dpr, b - 6 * dpr); g.lineTo(a + 3.5 * dpr, b - 6 * dpr); g.fill() } // yours
    }
  }
}
export default function ZooScene({ x, label, children }) {
  const now = useRef(null)
  now.current = { here: x?.here || {}, mine: x?.mine?.list || [] }
  return <Scene fine className="venue" label={label} make={(W, H, dpr) => new Zoo(W, H, dpr)} draw={(T, g, t, dt) => T.frame(g, dt, now.current)}>{children}</Scene>
}
