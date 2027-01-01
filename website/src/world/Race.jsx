// startsy world: the race track in Shillong, alive. The picture is a render (scripts/venue-art), the cars are renders too, seen from 24 sides, and drive on the line both were made from.
import { useRef } from 'react'
import { FRAME, LINE, rise, spot } from './art/circuit'
import { Scene, still } from './ui'
import { venueArt } from './venues'

const loaded = new Map(), LAST = 9, SIDES = 24, CELL = [136, 88, 68, 50], SIZE = 11 / 15 // LAST: seconds that one part of a race takes; CELL: one view of a car in its strip and where it stands in it
const image = (name) => { if (!loaded.has(name)) { const i = new Image(); i.src = venueArt(name); loaded.set(name, i) } const i = loaded.get(name); return i.complete && i.naturalWidth ? i : null }
const along = (p) => { const n = LINE.length, q = ((p % n) + n) % n, i = Math.floor(q), a = LINE[i], b = LINE[(i + 1) % n], t = q - i, c = LINE[(i + 6) % n], e = LINE[(i - 5 + n) % n]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(c[1] - e[1], c[0] - e[0])] }
const ease = (t) => t * t * (3 - 2 * t)

class Track {
  constructor(W, H, dpr) { Object.assign(this, { W, H, dpr, cam: null, t: 0, hurry: !still() }) }
  frame(g, dt, { cars, rows, part, me, started, onOrder, onEnd }) { // rows: the order after every part, the grid first; part: which one is on
    const { W, H, dpr } = this, racing = !!rows
    const now = `${part}${started}`
    if (racing && this.part !== now) { this.part = now; this.at = started ? 0 : 1 } // started false: this part was seen already
    if (!racing) this.part = undefined
    this.t += dt; if (racing && this.at < 1) { this.at = still() ? 1 : Math.min(1, this.at + dt / LAST); if (this.at === 1 && started) setTimeout(onEnd, 0) }
    const gap = (id, k) => rows[k].find((x) => x[0] === id)[1], lead = racing ? (part + ease(this.at) * 0.5 + this.at * 0.5) * 900 + 560 : 0
    const list = cars.map((id, i) => { const d = racing ? lead - Math.min(260, (gap(id, part) * (1 - this.at) + gap(id, part + 1) * this.at) * 9 + rows[part + 1].findIndex((x) => x[0] === id) * this.at * 6 + rows[part].findIndex((x) => x[0] === id) * (1 - this.at) * 6) : this.t * (46 + (i % 3)) + i * 70, [x, y, a] = along(d), s = i % 2 ? 0.07 : -0.07; return { id, d, x: x - Math.sin(a) * s, y: y + Math.cos(a) * s, a } })
    if (racing) { const order = [...list].sort((a, b) => b.d - a.d).map((c) => c.id); if (order.join() !== this.order) { this.order = order.join(); setTimeout(() => onOrder(order), 0) } }
    // the camera: all of it, or close to one's own car
    const fit = Math.min(W / 1900, H / 1230), mine = racing && this.at < 1 && list.find((c) => c.id === me), near = Math.max(fit * 1.5, Math.min(W, H * 1.5) / 800), want = mine ? [...spot(mine.x, mine.y, 0.1), near] : [1000, 655, fit], k = this.cam && dt ? 1 - 0.04 ** dt : 1
    this.cam = this.cam ? this.cam.map((v, i) => v + (want[i] - v) * k) : want
    const [cx, cy, z] = this.cam, X = (x) => W / 2 + (x - cx) * z, Y = (y) => H / 2 + (y - cy) * z, pic = image('track') || image('track-s')
    g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    if (pic) g.drawImage(pic, X(0), Y(0), FRAME.w * z, FRAME.h * z)
    for (const c of list.sort((a, b) => a.x + a.y - b.x - b.y)) {
      const strip = image(`run-${c.id}`), [x, y] = spot(c.x, c.y, rise(c.x, c.y)), n = ((Math.round((c.a / (2 * Math.PI)) * SIDES) % SIDES) + SIDES) % SIDES, s = SIZE * z
      if (strip) g.drawImage(strip, n * CELL[0], 0, CELL[0], CELL[1], X(x) - CELL[2] * s, Y(y) - CELL[3] * s, CELL[0] * s, CELL[1] * s)
      if (c.id !== me) continue
      const a = X(x), b = Y(y) - 26 * z - 4 * dpr; g.fillStyle = '#00de62'; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 5 * dpr, b - 8 * dpr); g.lineTo(a + 5 * dpr, b - 8 * dpr); g.fill() // this one is yours
    }
  }
}
// cars: the teams' ids. race: { rows, part, started } while there is one; onOrder hears who is where, onEnd that the part is over
export default function Race({ cars, me, race, onOrder, onEnd, label, children }) {
  const now = useRef(null)
  now.current = { cars, me, ...race, onOrder, onEnd }
  return <Scene fine className={`venue ${race ? 'on' : ''}`} label={label} make={(W, H, dpr) => new Track(W, H, dpr)} draw={(T, g, t, dt) => T.frame(g, dt, now.current)}>{children}</Scene>
}
