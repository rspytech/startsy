// startsy world: the race track in Shillong, the snake boats of Kochi and the mountain rally of Leh, alive. The picture is a render (scripts/venue-art), cars and boats are renders too, seen from 24 sides, and drive on the line both were made from.
import { useRef } from 'react'
import { COURSES } from './art/circuit'
import { Scene, still } from './ui'
import { venueArt } from './venues'

const loaded = new Map(), LAST = 9, SIDES = 24 // LAST: seconds that one part of a race takes
const image = (name) => { if (!loaded.has(name)) { const i = new Image(); i.src = venueArt(name); loaded.set(name, i) } const i = loaded.get(name); return i.complete && i.naturalWidth ? i : null }
const along = (LINE, p) => { const n = LINE.length, q = ((p % n) + n) % n, i = Math.floor(q), a = LINE[i], b = LINE[(i + 1) % n], t = q - i, c = LINE[(i + 6) % n], e = LINE[(i - 5 + n) % n]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(c[1] - e[1], c[0] - e[0])] }
const ease = (t) => t * t * (3 - 2 * t)

class Track {
  constructor(W, H, dpr, kind) { Object.assign(this, { W, H, dpr, C: COURSES[kind], cam: null, t: 0 }) } // C.cell: one view of a car in its strip and where it stands in it
  frame(g, dt, { cars, rows, part, me, started, onOrder, onEnd }) { // rows: the order after every part, the grid first; part: which one is on
    const { W, H, dpr, C } = this, { frame: F, cell: CELL } = C, racing = !!rows, spot = (x, y, z) => [F.at[0] + (x - y) * F.px, F.at[1] + ((x + y) / 2 - 1.2247 * z) * F.px]
    const now = `${part}${started}`
    if (racing && this.part !== now) { this.part = now; this.at = started ? 0 : 1 } // started false: this part was seen already
    if (!racing) this.part = undefined
    this.t += dt; if (racing && this.at < 1) { this.at = still() ? 1 : Math.min(1, this.at + dt / LAST); if (this.at === 1 && started) setTimeout(onEnd, 0) }
    const gap = (id, k) => rows[k].find((x) => x[0] === id)[1], lead = racing ? (part + ease(this.at) * 0.5 + this.at * 0.5) * C.lap + 560 : 0
    const list = cars.map((id, i) => { const d = racing ? lead - Math.min(260, (gap(id, part) * (1 - this.at) + gap(id, part + 1) * this.at) * 9 * C.gap + rows[part + 1].findIndex((x) => x[0] === id) * this.at * 6 * C.gap + rows[part].findIndex((x) => x[0] === id) * (1 - this.at) * 6 * C.gap) : this.t * (46 + (i % 3)) * (C.lap / 900) + i * (770 / cars.length), [x, y, a] = along(C.line, d), s = i % 2 ? C.side : -C.side; return { id, d, x: x - Math.sin(a) * s, y: y + Math.cos(a) * s, a } })
    if (racing) { const order = [...list].sort((a, b) => b.d - a.d).map((c) => c.id); if (order.join() !== this.order) { this.order = order.join(); setTimeout(() => onOrder(order), 0) } }
    // the camera: all of it, or close to one's own car
    const fit = Math.min(W / 1900, H / (F.h - 130)), mine = racing && this.at < 1 && list.find((c) => c.id === me), near = Math.max(fit * 1.5, Math.min(W, H * 1.5) / 800), want = mine ? [...spot(mine.x, mine.y, C.rise(mine.x, mine.y)), near] : [...C.mid, fit], k = this.cam && dt ? 1 - 0.04 ** dt : 1
    this.cam = this.cam ? this.cam.map((v, i) => v + (want[i] - v) * k) : want
    const [cx, cy, z] = this.cam, X = (x) => W / 2 + (x - cx) * z, Y = (y) => H / 2 + (y - cy) * z, pic = image(C.art) || image(`${C.art}-s`)
    g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    if (pic) g.drawImage(pic, X(0), Y(0), F.w * z, F.h * z)
    for (const c of list.sort((a, b) => a.x + a.y - b.x - b.y)) {
      const strip = image(`run-${c.id}`), [x, y] = spot(c.x, c.y, C.rise(c.x, c.y)), n = ((Math.round((c.a / (2 * Math.PI)) * SIDES) % SIDES) + SIDES) % SIDES, s = C.size * z
      if (!still() && (C.wake || C.dust)) for (let i = 1; i < 7; i++) { // foam behind a boat and where the oars dip, dust behind a car
        const back = i * 0.13 + ((this.t * 0.5) % 0.13), w = (C.wake ? 0.05 + i * 0.022 : 0.02) * (i % 2 ? 1 : -1), [e, f] = spot(c.x - Math.cos(c.a) * (back + (C.wake ? 0.55 : 0.1)) - Math.sin(c.a) * w, c.y - Math.sin(c.a) * (back + (C.wake ? 0.55 : 0.1)) + Math.cos(c.a) * w, C.rise(c.x, c.y)); g.fillStyle = C.wake ? `rgba(235,250,255,${0.42 - i * 0.055})` : `rgba(196,176,146,${0.34 - i * 0.045})`; g.beginPath(); g.ellipse(X(e), Y(f), (C.wake ? 9 : 5 + i * 2.4) * z, (C.wake ? 4 : 4 + i * 1.6) * z, 0, 0, 7); g.fill()
        if (!C.wake) continue
        const o = (i - 3.5) * 0.14, dip = Math.sin(this.t * 7 + i * 0.2) > 0.2; if (dip) for (const q of [-0.17, 0.17]) { const [m, r] = spot(c.x + Math.cos(c.a) * o - Math.sin(c.a) * q, c.y + Math.sin(c.a) * o + Math.cos(c.a) * q, 0.03); g.fillStyle = 'rgba(245,253,255,.75)'; g.beginPath(); g.ellipse(X(m), Y(r), 4 * z, 2 * z, 0, 0, 7); g.fill() }
      }
      if (strip) g.drawImage(strip, n * CELL[0], 0, CELL[0], CELL[1], X(x) - CELL[2] * s, Y(y) - CELL[3] * s, CELL[0] * s, CELL[1] * s)
      if (c.id !== me) continue
      const a = X(x), b = Y(y) - 26 * z - 4 * dpr; g.fillStyle = '#00de62'; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 5 * dpr, b - 8 * dpr); g.lineTo(a + 5 * dpr, b - 8 * dpr); g.fill() // this one is yours
    }
  }
}
// cars: the teams' ids. race: { rows, part, started } while there is one; onOrder hears who is where, onEnd that the part is over
export default function Race({ kind, cars, me, race, onOrder, onEnd, label, children }) {
  const now = useRef(null)
  now.current = { cars, me, ...race, onOrder, onEnd }
  return <Scene fine className={`venue ${race ? 'on' : ''}`} label={label} make={(W, H, dpr) => new Track(W, H, dpr, kind)} draw={(T, g, t, dt) => T.frame(g, dt, now.current)}>{children}</Scene>
}
