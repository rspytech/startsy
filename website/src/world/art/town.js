// startsy world: a town at a crossing. Your building grows with your startup, the other startups of the city stand around it, and
// everybody who walks there is a customer, was one, or will be one. Dot, the founder, minds the shop.
import { BANG, BILL, BILL2, COW, DOG, HEART, HUES, PUFF, SPARK, Stage, T, asRows, isDark, noise, person } from './iso'
import { pixels } from './icons'
import { fits, letters } from './font'
import { dotRows } from './dot'

// How big a building is at each of the ten stages: 0 a cart, 1 a shop, 2 a store, 3 an office, 4 a tower, 5 a headquarters
export const tierOf = (stage) => [0, 0, 1, 1, 2, 2, 3, 4, 4, 5][Math.min(9, stage)]
export const WIDE = [1.3, 2, 2.4, 2.8, 3.1, 3.4], TALL = [14, 21, 36, 52, 70, 88]
const need = (tier) => Math.round(Math.max(25, TALL[tier]) + 38 + (tier === 5 ? 9 : 0) + (1.75 + WIDE[tier] / 2) * 16) // from the crossing up to the name on the roof
export const roomFor = (tier) => need(tier) + 26 // so high must a picture be at least

// ---- what a town is made of: the street here and the whole city (city.js) are built from the same pieces ---------------------------------
const near = (v) => Math.abs(v - Math.round(v / 8) * 8) // how far to the middle of the nearest road: there is one every eight tiles
// The ground at x, y: roads with their dashes and zebra crossings, pavements, earth. bright: under a lamp
export function street(x, y, X, Y, bright) {
  const dx = near(x), dy = near(y), plain = bright ? '#1a1c1b' : T.road
  if (dx < 0.95 && dy < 0.95) return plain
  if (dx < 0.95 || dy < 0.95) { const [along, across, side] = dx < 0.95 ? [y, dx, x] : [x, dy, y], to = near(along); return to > 1.02 && to < 1.5 && across < 0.85 ? (Math.floor(side * 5 + 100) % 2 ? T.zebra : T.road) : across < 0.045 && to > 1.7 && Math.floor(along * 1.5 + 200) % 2 ? T.dash : plain }
  return dx < 1.02 || dy < 1.02 ? T.curb : dx < 1.42 || dy < 1.42 ? (bright ? '#2c302e' : (Math.floor(x * 4 + 200) + Math.floor(y * 4 + 200)) % 2 ? T.path : T.path2) : bright ? T.pool : noise(X, Y) < 0.03 ? '#1a1d1c' : T.ground
}
// What drives there, along x or along y. In India on the left.
const hood = (c) => (i, k, n) => (k < 4 && i > 1 && i < n - 2 ? '#101212' : c), body = (S, way, a, b, ...more) => (way === 'x' ? S.box(-a, -b, a, b, ...more) : S.box(-b, -a, b, a, ...more))
export const RIDES = {
  auto: (S, way) => { body(S, way, 0.39, 0.21, 1, 6, '#009a46', '#00713a', T.roof, null); body(S, way, 0.36, 0.18, 6, 12, hood('#f4c64f'), hood('#b27e2b'), '#f4c64f', null) },
  bus: (S, way) => body(S, way, 1, 0.3, 2, 14, (i, k, n) => (k > 5 && k < 10 ? (n < 12 ? T.warm : i % 6 < 5 ? (noise(Math.floor(i / 6), 5) < 0.75 ? T.lit : '#33302a') : '#c0564f') : k === 4 ? T.ink : k === 3 ? T.soft : '#c0564f'), (i, k, n) => (k > 5 && k < 10 && i % 6 < 5 ? (n < 12 ? T.warm : noise(Math.floor(i / 6), 5) < 0.75 ? T.lit : '#33302a') : k === 3 || k === 4 ? T.soft : '#8f3b38'), '#d9d2c4'),
  car: (S, way, [c, d]) => { body(S, way, 0.55, 0.22, 1, 6, c, d, c, null); body(S, way, 0.3, 0.18, 6, 10, (i) => (i % 5 < 4 ? '#8fd0ea' : c), '#4583ad', c, null) },
}
export const ride = (kind, way, colours) => asRows(`${kind}${way}${colours || ''}`, 44, 40, (S) => RIDES[kind](S, way, colours))

export class Houses extends Stage { // needs seed, lampLit, festival and spots
  panes(s, tone, lit, { fw = 7, fh = 10, left = 3, base = 4 } = {}) {
    return (i, h, n, top) => { const c = Math.floor((i - left) / fw), f = Math.floor((h - base) / fh), a = i - left - c * fw, b = h - base - f * fh; if (c < 0 || f < 0 || a > 2 || b > 3 || left + c * fw + 3 > n - 2 || base + f * fh + 4 > top - 2) return tone; const r = noise(s, c * 7 + 3, f * 13 + 1); return r < lit ? (r < lit * 0.35 && a === 1 ? T.tan : T.lit) : T.dim }
  }
  tank(x, y, z) { this.box(x, y, x + 0.42, y + 0.42, z, z + 8, (i, h) => (h % 3 === 1 ? '#232727' : '#181b1b'), (i, h) => (h % 3 === 1 ? '#191c1c' : '#101212'), '#2b3030', '#333939') } // the black water tank on every roof
  lamps(x0, y0, x1, y1, z) { if (!this.festival) return; const put = (x, y, bright) => { const [a, b] = this.at(x, y, z + 1); this.px(a, b - 1, T.gold, x + y); if (bright) this.px(a, b - 2, '#fff0c2', x + y) }; for (let i = 0; i < (x1 - x0) * 16; i += 4) put(x0 + i / 16, y1, i % 8 === 0); for (let i = 2; i < (y1 - y0) * 16; i += 4) put(x1, y1 - i / 16, i % 8 === 2) }
  plate(name, X, top, rim, d) { // a name on a board, its middle at X, its upper edge at top
    const rows = letters(name, '#ffffff'), w = rows[0].length + 4, L = Math.min(this.W - w - 1, Math.max(1, X - (w >> 1)))
    for (let j = 0; j < 9; j++) for (let i = 0; i < w; i++) this.px(L + i, top + j, i === 0 || i === w - 1 || j === 0 || j === 8 ? rim : '#0d0e0e', d)
    this.put(rows, L + 2, top + 2, d)
  }
  sign(x, y, z, icon, [a, b], name) { // a board on two legs with the picture of the business, and the name over it
    const [X, Y] = this.at(x, y, z), n = 22, l = X - 11, top = Y - n - 4, d = x + y + 2
    if (z && z - this.sink < 3) return
    if (name && fits(name)) this.plate(name, X, top - 10, b, d)
    for (const i of [4, n - 6]) for (let k = 0; k < 5; k++) { this.px(l + i, Y - k, T.low, d); this.px(l + i + 1, Y - k, '#3a3f3f', d) }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.px(l + i, top + j, i < 2 || j < 2 ? a : i > n - 3 || j > n - 3 ? b : '#1b1e1e', d)
    this.put(pixels(icon), l + 2, top + 2, d)
    return [X, top - (name ? 10 : 0)]
  }
  building({ x1, y1, tier, hue, icon, mine, name }) { // of a startup. x1, y1: the corner in front
    const w = WIDE[tier], h = TALL[tier], x0 = x1 - w, y0 = y1 - w * 0.92, c = HUES[hue] || HUES[0], [a, b] = c, lit = this.lampLit
    const front = (tone, shade, board) => (i, k, n) => (k < 11 && i > 3 && i < n - 4 ? (k < 5 ? (i % 6 < 5 ? shade : T.dark) : (i + k) % 9 === 0 ? '#b7ae8c' : lit || mine ? T.warm : '#8f8a76') : k > 12 && k < 20 && i > 1 && i < n - 2 ? board : tone)
    if (tier === 0) { // a cart: two wheels, a counter, a striped roof
      for (const [x, y] of [[x0 + 0.25, y1], [x1 - 0.2, y1], [x1, y1 - 0.25]]) { const [X, Y] = this.at(x, y); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 11) this.px(X + i, Y - 3 + j, i * i + j * j < 3 ? T.mid : '#050606', x + y) }
      this.box(x0, y0, x1, y1, 3, 10, (i, k) => (k < 2 ? b : k === 6 ? T.soft : a), (i, k) => (k < 2 ? '#1b1e1e' : k === 6 ? T.mid : b), '#4b4f4b')
      for (const [x, y] of [[x0 + 0.05, y0 + 0.05], [x1 - 0.12, y0 + 0.05], [x0 + 0.05, y1 - 0.12], [x1 - 0.12, y1 - 0.12]]) this.box(x, y, x + 0.09, y + 0.09, 10, 23, T.mid, T.low, T.soft, null)
      this.wall('l', x0 - 0.12, x1 + 0.12, y1 + 0.12, 21, 25, (i) => (i % 6 < 3 ? a : '#f4f1e8')); this.wall('r', y0 - 0.12, y1 + 0.12, x1 + 0.12, 21, 25, (i) => (i % 6 < 3 ? b : '#a9adac'))
      this.flat(x0 - 0.12, y0 - 0.12, x1 + 0.12, y1 + 0.12, 25, (p) => (Math.floor(p * 16) % 6 < 3 ? a : '#dcdad2'))
      return this.sign((x0 + x1) / 2, (y0 + y1) / 2, 25, icon, c, name)
    }
    const up = this.panes(this.seed + 5, T.left, lit ? 0.85 : 0.3, { fw: 6, fh: 11, base: 3 }), side = this.panes(this.seed + 6, T.right, lit ? 0.8 : 0.25, { fw: 6, fh: 11, base: 3 })
    const L = front(T.left, '#4b4f4b', a), R = front(T.right, '#3c403c', b)
    this.box(x0, y0, x1, y1, 0, h, (i, k, n) => (k < 21 ? L(i, k, n) : i < 1 || i > n - 2 ? a : (k - 21) % 11 === 10 && tier > 2 ? b : up(i, k - 21, n, h - 21)), (i, k, n) => (k < 21 ? R(i, k, n) : i < 1 || i > n - 2 ? b : (k - 21) % 11 === 10 && tier > 2 ? '#1b1e1e' : side(i, k - 21, n, h - 21)), (p, q) => (p < 0.12 || q < 0.12 || p > w - 0.12 || q > w * 0.92 - 0.12 ? '#565c5c' : T.roof), tier > 1 ? a : T.edge)
    const lip = 0.34
    this.wall('l', x0 + 0.1, x1 + lip, y1 + lip, 9, 12, (i) => (i % 6 < 3 ? a : '#f4f1e8')); this.wall('r', y0 + 0.1, y1 + lip, x1 + lip, 9, 12, (i) => (i % 6 < 3 ? b : '#a9adac'))
    this.flat(x0 + 0.1, y1, x1 + lip, y1 + lip, 12, (p) => (Math.floor(p * 16) % 6 < 3 ? a : '#dcdad2')); this.flat(x1, y0 + 0.1, x1 + lip, y1 + lip, 12, (p, q) => (Math.floor(q * 16) % 6 < 3 ? b : '#c0c3c0'))
    this.lamps(x0, y0, x1, y1, h)
    this.tank(x0 + 0.2, y0 + 0.25, h); if (tier > 3) this.tank(x0 + 0.75, y0 + 0.25, h)
    if (tier === 5) { // another floor on top, and a mast with a red light
      this.box(x0 + 0.6, y0 + 0.6, x1 - 0.5, y1 - 0.5, h, h + 9, (i) => (i % 5 < 4 ? '#8fd0ea' : a), (i) => (i % 5 < 4 ? '#4583ad' : b), '#565c5c', a)
      const [X, Y] = this.at(x0 + 0.4, y1 - 0.4, h); for (let k = 0; k < 28; k++) this.px(X, Y - k, k % 6 < 3 ? '#f4f1e8' : T.alert, x0 + y1); this.spots.mast = [X, Y - 29]
    }
    return this.sign((x0 + x1) / 2 + 0.2, (y0 + y1) / 2 + 0.2, h + (tier === 5 ? 9 : 0), icon, c, name)
  }
  flats({ x0, y0, x1, y1, h, s }) { const lit = this.lampLit ? 0.56 : 0.16; this.box(x0, y0, x1, y1, 0, h, this.panes(s, T.left, lit), this.panes(s + 9, T.right, lit * 0.9), (a, b) => (a < 0.12 || b < 0.12 || a > x1 - x0 - 0.12 || b > y1 - y0 - 0.12 ? '#474d4d' : T.roof)); this.tank(x0 + 0.3, y0 + 0.3, h); if (h > 50) this.tank(x0 + 0.95, y0 + 0.4, h); this.lamps(x0, y0, x1, y1, h) }
  house({ x0, y0, x1, y1, h, s }) { const lit = this.lampLit ? 0.7 : 0.2, l = this.panes(s, T.left, lit, { fw: 9, left: 13, base: 5 }); this.box(x0, y0, x1, y1, 0, h, (i, k, n, m) => (i > 4 && i < 9 && k < 9 ? '#121414' : l(i, k, n, m)), this.panes(s + 5, T.right, lit, { fw: 9, base: 5 }), s % 3 === 0 ? '#4d4038' : T.roof); if (s % 3) this.tank(x0 + 0.25, y0 + 0.25, h); this.lamps(x0, y0, x1, y1, h) }
  phone({ x0, y0, x1, y1, h = 17 }) { // the mast every town has
    this.box(x0, y0, x1, y1, 0, h, (i, k, n) => (k < 9 && i > 3 && i < n - 4 ? (k < 3 ? '#5a5f58' : T.lit) : k > 10 ? T.soft : T.left), (i, k, n) => (k < 9 && i > 3 && i < n - 4 ? T.tan : k > 10 ? T.mid : T.right)); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, [sx, sy] = this.at(cx, cy, h), up = 46, d = cx + cy, px = (x, y, c) => this.px(x, y, c, d)
    for (let k = 0; k < up; k++) { const w = Math.round(6 - (4.4 * k) / up), s = k % 8, a = Math.round((s / 4) * w); px(sx - w, sy - k, '#9aa0a0'); px(sx + w, sy - k, '#6b7171'); px(sx - w + a, sy - k, T.low); px(sx + w - a, sy - k, T.low); if (!s) for (let i = -w; i <= w; i++) px(sx + i, sy - k, '#7b8080') }
    for (const [dx, dy] of [[-5, up - 9], [4, up - 11], [-1, up - 2]]) for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) px(sx + dx + i, sy - dy - k, i === 2 ? '#a3a3a3' : '#f2f2f2'); this.spots.mastTop = [sx, sy - up - 10, d]
  }
  fuel({ x0, y0, x1, y1 }) {
    this.flat(x0, y0, x1, y1, 0, (a, b, X, Y) => ((X + Y) % 2 ? '#3a3d38' : '#2f3230')); const leg = (x, y) => this.box(x, y, x + 0.14, y + 0.14, 0, 19, '#7b8080', '#4a4f4f', T.soft, null); leg(x0 + 0.15, y0 + 0.15); leg(x1 - 0.3, y0 + 0.15); leg(x0 + 0.15, y1 - 0.3)
    for (const x of [x0 + 0.65, x0 + 1.4]) this.box(x, y1 - 1.05, x + 0.34, y1 - 0.79, 0, 10, (i, k) => (k > 5 && k < 9 ? T.warm : T.soft), T.mid, T.ink, null); leg(x1 - 0.3, y1 - 0.3)
    this.box(x0, y0, x1, y1, 19, 25, (i, k) => (k > 0 && k < 5 ? '#c9c9c9' : '#777d7d'), (i, k) => (k > 0 && k < 5 ? T.mid : '#4a4f4f'), '#4a5050'); this.lamps(x0, y0, x1, y1, 25)
  }
  mandi({ x0, y0, x1 }) { // open stalls under striped cloth, sacks and crates in front
    for (let r = 0; r < 2; r++) { const a = y0 + r * 1.2, b = a + 0.78; this.box(x0, a, x1, b, 0, 5, (i, k) => (k > 2 ? [T.gold2, '#6a7070', '#6cbb62', '#a03c3f', '#e08a3c'][Math.floor(i / 5) % 5] : '#33302a'), '#2b2a26', (p, q, X, Y) => (noise(X, Y, 3) < 0.5 ? '#6a6450' : noise(X, Y, 4) < 0.5 ? '#8f8a76' : '#4b4f4b'), null); for (const x of [x0, (x0 + x1) / 2 - 0.05, x1 - 0.12]) this.box(x, b - 0.1, x + 0.09, b, 5, 14, '#7b8080', '#4a4f4f', T.roof, null); this.wall('l', x0, x1, b + 0.1, 13, 16, (i) => (i % 8 < 4 ? T.soft : '#4583ad')); this.wall('r', a, b + 0.1, x1, 13, 16, (i) => (i % 8 < 4 ? T.mid : '#2b3950')); this.flat(x0, a, x1, b + 0.1, 16, (p) => (Math.floor(p * 16) % 8 < 4 ? '#b9bdbd' : '#3b6480')) }
  }
  park({ x0, y0, x1, y1 }) { this.flat(x0, y0, x1, y1, 0, (a, b, X, Y) => (noise(X, Y, 8) < 0.12 ? '#3c4b3d' : '#232d25')); this.box(x0 + 0.8, y0 + 1, x0 + 1.5, y0 + 1.2, 2, 5, '#9a5b2e', '#5f381d', '#b27e2b', null) }
  field({ x0, y0, x1, y1, s }) { this.flat(x0, y0, x1, y1, 0, (a, b, X, Y) => (Math.floor(b * 5) % 2 ? (noise(X, Y, s) < 0.6 ? '#3a4a34' : '#28332a') : '#1a1c19')) }
  tree({ x, y, s = 1 }) { const [a, b] = this.at(x, y), r = Math.round(6 * s), d = x + y; for (let k = 0; k < 5; k++) { this.px(a, b - k, '#5f381d', d); this.px(a + 1, b - k, '#33302a', d) } for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j * 1.25 < r * r + noise(i, j, a) * r) this.px(a + i, b - 4 - r + j, i + j < -r * 0.4 ? '#4a6148' : noise(i, j, b) < 0.12 ? '#56704f' : i + j > r * 0.7 ? '#22302a' : '#334537', d) }
  lamp({ x, y }) { const [a, b] = this.at(x, y), d = x + y; for (let k = 0; k < 21; k++) this.px(a, b - k, '#7b8080', d); for (let i = 0; i < 5; i++) this.px(a + i, b - 21, T.mid, d); for (let i = 3; i < 6; i++) { this.px(a + i, b - 20, this.lampLit ? '#fff6da' : '#b9bdbd', d); this.px(a + i, b - 19, this.lampLit ? T.lit : T.mid, d) } }
  pole({ x, y }) { const [a, b] = this.at(x, y); for (let k = 0; k < 33; k++) this.px(a, b - k, T.low, x + y); for (let i = -3; i <= 3; i++) this.px(a + i, b - 31, '#6a7070', x + y) }
}

export class Town extends Houses {
  // seed: which town; size "M" metro, "C" city, "T" town; hour: 0 to 24; me: { tier, hue, icon, name } or null; others: [{ id, tier, hue, icon }];
  // slab: only a piece of town, on nothing: so many tiles from the crossing to the far edges, `near` to the near ones; rise(d, what): how far a house d tiles away has come out of the ground
  constructor(W, H, { seed = 1, size = 'C', hour = 14, me = null, others = [], festival = false, slab = 0, near = slab, cut = slab + near, rise = null, ox = W / 2, oy = 0 } = {}) {
    super(W, H, ox, oy || Math.min(H - 20, Math.max(H * 0.6, me ? need(me.tier) : 0)))
    Object.assign(this, { seed, size, me, others, festival, slab, near, cut, rise, spots: { others: {} }, walkers: [], goods: [], grown: 1, room: slab ? Math.max(2, Math.floor((slab - 2.4) / 0.5) + 1) : 6 }) // room: so many stand in one line
    this.make(hour)
  }
  make(hour) { // everything that stands still
    this.live = false; this.raw = null; this.lampLit = isDark(hour); this.base.fill(0); this.deep.fill(-1e9); this.spots = { others: {} }
    this.build(); this.light(hour); this.hour = hour
  }
  set({ hour = this.hour, me = this.me, others = this.others, festival = this.festival }) { // only what has changed is done again
    const grows = me && this.me && me.tier !== this.me.tier
    if (JSON.stringify([me, others, festival]) !== JSON.stringify([this.me, this.others, this.festival]) || isDark(hour) !== this.lampLit) { Object.assign(this, { me, others, festival }); if (grows) { this.grown = 0; this.hour = hour } else this.make(hour) } else if (hour !== this.hour) { this.light(hour); this.hour = hour }
  }
  keeps() { return true } // street.js: something else may stand there
  startup(o) { const top = this.building(o); if (top) { if (o.mine) this.spots.me = [...this.at(o.x1, o.y1), top[1]]; else this.spots.others[o.id] = [top[0], top[1]] } }
  build() {
    const { seed, size, slab, near: front, cut, festival, rise } = this
    const lights = [[-4.05, -1.2], [1.2, -5], [-1.2, 5], [5, 1.2], [-5, -1.2], [1.2, 1.2], [-6.8, 1.2], [1.2, 6.6], [-9.2, -9.2], [6.8, -1.2]], edge = slab || 34, end = slab ? front : 34
    const paved = `${this.lampLit}${festival}`
    if (this.paved?.key === paved) { this.base.set(this.paved.base); this.deep.set(this.paved.deep) } else { // the ground is the slow half and looks the same every time
      if (!slab) this.base.fill(0xff0a0a0a)
      else for (const side of ['l', 'r']) this.wall(side, Math.max(-slab, front - cut), front, front, -9, 0, (i, h) => (h > 7 ? T.curb : h > 5 ? (side === 'l' ? '#1d2020' : '#171a1a') : noise(i >> 2, h >> 1, 9) < 0.16 ? '#1b1e1e' : side === 'l' ? '#141616' : '#101212')) // the cut earth
      const lamplight = this.lampLit
      this.flat(-edge, -edge, end, end, 0, (p, q, X, Y) => {
        const x = p - edge, y = q - edge
        if (slab && Math.abs(x - y) > cut) return null
        let glow = 9
        if (lamplight) for (const [a, b] of lights) glow = Math.min(glow, (x - a) ** 2 + (y - b) ** 2)
        return street(x, y, X, Y, glow < 0.75 || (glow < 1.7 && (X + Y) % 2 === 0))
      })
      if (festival) this.flat(-1.74, -1.74, -0.74, -0.74, 0, (a, b) => { const dx = a - 0.5, dy = b - 0.5, d = Math.hypot(dx, dy) * 2, k = (Math.atan2(dy, dx) * 8) / (2 * Math.PI), petal = Math.abs(k - Math.round(k)); return d > 1 ? null : d < 0.16 ? T.gold : d > 0.9 ? '#cfcfcf' : d > 0.3 && d < 0.8 && petal < 0.32 * Math.sin(((d - 0.3) / 0.5) * Math.PI) ? (Math.round(k) % 2 ? T.gold : '#f2f2f2') : d > 0.82 ? T.curb : null }) // a rangoli at the door
      this.paved = { key: paved, base: this.base.slice(), deep: this.deep.slice() }
    }

    // Who stands where: your corner first, then the other startups of the city, homes fill the rest
    const lot = (is, x0, y0, x1, y1, more) => ({ is, x0, y0, x1, y1, ...more }), r = (n) => noise(seed, n, 5), home = (n, x0, y0, x1, y1, tall) => { const h = { M: 52 + 34 * r(n), C: 36 + 30 * r(n), T: 22 + 14 * r(n) }[size]; return size === 'T' && r(n + 40) < 0.3 ? lot('field', x0, y0, x1, y1, { s: n }) : tall && r(n + 70) > 0.2 ? lot('flats', x0, y0, x1, y1, { h: Math.round(h), s: seed * 31 + n }) : lot('house', x0, y0, x1, y1, { h: Math.round(15 + 9 * r(n)), s: seed * 17 + n }) }
    const st = (o, x1, y1, mine) => ({ is: 'startup', x0: x1 - WIDE[o.tier], y0: y1 - WIDE[o.tier] * 0.92, x1, y1, h: TALL[o.tier], ...o, mine })
    const corners = [[6.5, 6.4], [-1.9, 6.3], [3.75, -4.75], [6.6, -1.9]], plots = [[4.5, 4.6, 6.5, 6.4], [-4, 4.6, -1.9, 6.3], [1.8, -6.5, 3.75, -4.75], [4.6, -3.7, 6.6, -1.9]], side = -1.95 - WIDE[Math.max(1, this.me?.tier || 0)]
    const things = [
      ...(this.me ? [st(this.me, -1.75, -1.75, true)] : [home(60, -3.75, -3.5, -1.75, -1.75, 1)]),
      ...plots.map((q, i) => (this.others[i] ? st({ ...this.others[i], tier: Math.min(3, this.others[i].tier) }, ...corners[i]) : home(61 + i, ...q))),
      lot('phone', -6.5, -6.5, -4.7, -4.7), lot('fuel', -4.2, 1.75, -1.75, 4), lot(size === 'M' ? 'flats' : 'house', 1.75, -4, 4, -1.75, { h: size === 'M' ? 44 : 22, s: seed + 3 }), lot('park', 1.75, 1.75, 4, 4), lot('house', 4.4, 1.7, 6.6, 4, { h: 24, s: seed + 9 }), lot('mandi', 1.75, 4.2, 4, 6.6),
      ...[[-6.55, -3.7, side, -1.7, 1], [-3.7, -6.5, -1.7, side, 1], [-6.6, 1.7, -4.8, 3.8, 1], [-11.5, -3.8, -9.6, -1.8, 1], [-14.4, -6.4, -12.4, -4.6], [-11.4, -6.6, -9.6, -4.7], [-3.9, -11.6, -1.9, -9.6, 1], [-6.5, -11.5, -4.7, -9.6], [-6.4, -14.4, -4.6, -12.4], [-11.6, -11.6, -9.6, -9.6], [-14.4, -11.6, -12.4, -9.6, 1], [-11.6, -14.4, -9.6, -12.4, 1], [-3.8, 9.6, -1.8, 11.6, 1], [9.6, -3.8, 11.6, -1.8, 1], [1.8, 9.6, 3.8, 11.4], [9.6, 1.8, 11.4, 3.8], [9.6, 9.6, 11.6, 11.6, 1], [-14.4, 1.8, -12.4, 3.8, 1], [1.8, -14.4, 3.8, -12.4, 1], [-11.6, 1.8, -9.7, 3.8], [1.8, -11.6, 3.8, -9.7], [-11.6, 9.6, -9.6, 11.6, 1], [9.6, -11.6, 11.6, -9.6, 1], [-6.5, 9.7, -4.6, 11.5], [9.7, -6.5, 11.5, -4.6], [-14.4, 9.7, -12.4, 11.6], [9.7, -14.4, 11.6, -12.4], [4.7, -11.5, 6.6, -9.7, 1], [-11.5, 4.7, -9.7, 6.6, 1]].map(([a, b, c, d, tall], i) => home(i + 1, a, b, c, d, tall)),
      ...[[1.65, 3.6], [4.1, -4.5], [-1.6, 6.9], [6.9, 4.4], [-7, -1.6], [-1.6, -6.95], [4.3, 6.9], [-9.4, -7], [-7, -9.4], [-4.5, 4.4], [2.2, 2.1], [3.6, 2.4], [3.3, 3.6], [12.6, 2], [2, 12.8], [-12.7, 7], [7, -12.7]].map(([x, y], i) => ({ is: 'tree', x, y, s: 0.85 + 0.25 * r(i + 80) })), ...lights.map(([x, y]) => ({ is: 'lamp', x, y })), ...[3.4, -3.3, -8.8, 8.9].map((y) => ({ is: 'pole', x: 1.3, y })),
    ]
    const far = (o) => (o.x0 !== undefined ? (o.x0 + o.x1 + o.y0 + o.y1) / 2 - (o.is === 'field' || o.is === 'park' ? 9 : 0) : o.x + o.y)
    const inside = (o) => !slab || (o.x0 !== undefined ? Math.min(o.x0, o.y0) >= -slab && Math.max(o.x1, o.y1) <= front && Math.max(o.x1 - o.y0, o.y1 - o.x0) <= cut : Math.abs(o.x - o.y) < cut - 0.2 && Math.min(o.x, o.y) >= -slab && Math.max(o.x, o.y) <= front - 0.2)
    const tall = { phone: 78, fuel: 26, mandi: 17, field: 0, park: 5 }, up = (o) => (o.mine && this.grown < 1 ? this.grown : rise ? Math.min(1, Math.max(0, rise(o.x0 !== undefined ? Math.max(Math.abs(o.x0 + o.x1), Math.abs(o.y0 + o.y1)) / 2 : Math.max(Math.abs(o.x), Math.abs(o.y)), o))) : 1)
    things.filter((o) => inside(o) && this.keeps(o)).sort((a, b) => far(a) - far(b)).forEach((o) => { const k = up(o); if (k <= 0 || (k < 1 && o.x0 === undefined)) return; this.sink = k < 1 ? (1 - k) * (o.h || tall[o.is] || 20) : 0; this[o.is](o); this.sink = 0 })
    const string = (a, b, sag, bulbs, d) => { const [x0, y0] = this.at(...a), [x1, y1] = this.at(...b), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const f = i / n, x = Math.round(x0 + (x1 - x0) * f), y = Math.round(y0 + (y1 - y0) * f + sag * 4 * f * (1 - f)); this.px(x, y, bulbs ? '#33302a' : '#454b4b', d); if (bulbs && i % 5 === 2) for (const k of [1, 2]) this.px(x, y + k, [T.gold, '#fff0c2', T.lit][((i / 5) | 0) % 3], d) } }
    for (const [a, b] of [[-8.8, -3.3], [-3.3, 3.4], [3.4, 8.9]]) if (!slab || (a > -slab && b < front && up({ x: 1.3, y: a }) >= 1)) string([1.3, a, 31], [1.3, b, 31], 4, 0, 1.3 + b)
    if (festival && (!slab || front > 3)) { string([-1.75, -4.5, 40], [1.8, -4.8, 22], 7, 1, 9); string([-4.6, -1.7, 32], [-4.2, 1.75, 25], 7, 1, 9) }
  }

  // ---- everything that moves -------------------------------------------------------------------------------------------------------------
  // Customers come along the pavement, stand in line at the counter and leave with what they bought.
  slot(i) { const n = this.room; return i < n ? [-1.3, -2.15 - 0.5 * i] : [-0.92, -2.15 - 0.5 * Math.max(0, 2 * n - 1 - i)] }
  get waiting() { return this.walkers.filter((w) => w.at !== 'go') }
  arrive(n = 1, minds = [1, 1, 1, 1], here = false) { // minds: how many of each kind of customer live here; here: they are in line already
    for (let k = 0; k < n && this.walkers.length < 28; k++) {
      let mind = 0, x = Math.random() * minds.reduce((a, b) => a + b, 0); while (mind < 3 && (x -= minds[mind]) > 0) mind++
      const from = [[-1.25, -9.5], [-1.25, 8], [9, -1.25], [-9.5, -1.25]][Math.floor(Math.random() * 4)], i = Math.min(2 * this.room - 1, this.waiting.length)
      const w = { id: Math.floor(Math.random() * 9999), mind, x: from[0], y: from[1], at: 'come', way: Math.abs(from[0] + 1.25) < 0.1 ? [] : [[-1.25, -1.25]], v: 1.7 + Math.random() * 0.8, wait: 0 }
      if (here) { const [a, b] = this.slot(i); Object.assign(w, { x: a, y: b, at: 'line', way: [] }) }
      this.walkers.push(w)
    }
  }
  serve(n = 1) { let k = 0; for (const w of this.walkers) if (k < n && (w.at === 'line' || (w.at === 'come' && w.y > -4.6 && w.y < -1.3 && Math.abs(w.x + 1.25) < 0.5))) { this.off(w, 'happy'); k++ } return k }
  leave() { const w = this.walkers.filter((x) => x.at === 'line').at(-1); if (w) this.off(w, 'cross') } // the line was too long
  off(w, mood) { Object.assign(w, { at: 'go', mood, wait: 1, way: mood === 'cross' ? [[-1.05, -11]] : Math.random() < 0.5 ? [[-0.95, -1.2], [-1.25, 9]] : [[-0.95, -1.2], [10, -1.25]] }) }
  move(dt) {
    let i = 0
    for (const w of this.walkers) {
      if (w.wait > 0) w.wait -= dt
      if (w.at !== 'go') { const s = this.slot(Math.min(2 * this.room - 1, i++)); w.goal = w.way.length ? w.way[0] : s } else w.goal = w.way[0]
      const dx = w.goal[0] - w.x, dy = w.goal[1] - w.y, far = Math.hypot(dx, dy), s = Math.min(far, w.v * dt)
      w.walk = far > 0.06
      if (w.walk) { w.x += (dx / far) * s; w.y += (dy / far) * s; w.back = dy < -0.2 && Math.abs(dy) > Math.abs(dx) } else if (w.way.length) w.way.shift(); else if (w.at === 'come') w.at = 'line'
    }
    this.walkers = this.walkers.filter((w) => w.at !== 'go' || w.way.length)
    this.goods = this.goods.filter((c) => (c.t += dt) < 1)
  }
  pay(n = 1) { for (let i = 0; i < Math.min(5, n) && this.goods.length < 30; i++) this.goods.push({ t: -i * 0.06, x: -1.5 + Math.random() * 0.5, y: -1.7 - Math.random() * 0.7, v: 0.7 + Math.random() * 0.5, s: Math.random() - 0.5 }) } // S bills fly out of the shop
  frame(g, t, dt, { rush = false, staff = 0, happy = false, rain = false } = {}) { // t: seconds
    if (this.grown < 1) { this.grown = dt ? Math.min(1, this.grown + dt * 1.4) : 1; this.make(this.hour) } // a new building comes out of the ground, or simply stands there where motion is switched off
    this.begin()
    this.move(dt)
    const step = Math.floor(t * 7), C = HUES[this.me?.hue ?? 0], list = [], at = (d, draw) => list.push([d, draw]), tier = this.me?.tier || 0, whole = !this.slab || this.near > 3 // the whole crossing is there
    const beside = (x, y) => this.slab && (Math.min(x, y) < 0.4 - this.slab || Math.max(x, y) > this.near - 0.4 || Math.abs(x - y) > this.cut - 0.4) // beside the piece of town
    const car = (x, y, ...what) => beside(x, y) || at(x + y, () => this.stamp(ride(...what), x, y, 0, { d: x + y, dy: 6 }))
    if (whole) {
      const lane = (n, v) => ((((t * v + n) % 34) + 34) % 34) - 17
      car(lane(3, 2.4), -0.45, 'auto', 'x'); car(0.45, lane(12, 2.1), 'auto', 'y'); car(-0.42, -lane(20, 1.7), 'bus', 'y'); car(-lane(9, 3), 0.45, 'car', 'x', ['#4583ad', '#2f5d7e']); car(lane(24, 3.1), -0.45, 'car', 'x', ['#e4605e', '#a03c3f']); car(lane(15, 2.2), 7.55, 'auto', 'x'); car(-7.55, lane(2, 2.2), 'auto', 'y')
      const cow = ((t * 0.22 + this.seed * 3) % 30) - 15, dog = ((t * 0.9 + this.seed * 7) % 40) - 20 // every street has one
      beside(cow, 1.24) || at(cow + 1.24, () => this.stamp(COW[Math.floor(t * 2) % 2], cow, 1.24)); beside(dog, -1.5) || at(dog - 1.5, () => this.stamp(DOG[Math.floor(t * 5) % 2], dog, -1.5))
    }
    for (const w of this.walkers) if (!beside(w.x, w.y)) at(w.x + w.y, () => {
      this.stamp(person({ id: w.id, mind: w.mind, step: w.walk ? step + w.id : 0, mood: w.mood === 'happy' ? 'happy' : '', carry: w.mood === 'happy', back: w.walk && w.back }), w.x, w.y)
      if (w.wait > 0) this.stamp(w.mood === 'happy' ? HEART : BANG, w.x, w.y, 15 + Math.round((1 - w.wait) * 7), { d: 60 })
    })
    if (this.me && whole) {
      const jump = happy || rush ? Math.round(Math.abs(Math.sin(t * 9)) * 3) : 0
      at(-2.62, () => this.stamp(dotRows({ arms: happy || rush ? 'up' : 'down', eyes: happy || rush ? 'happy' : 'n', blink: Math.floor(t * 5) % 17 === 0, look: Math.floor(t / 2) % 3 === 0 ? 1 : 0 }), -1.28, -1.34, jump, { d: -2.4 }))
      for (let i = 0; i < Math.min(3, staff); i++) { const x = -1.62 - WIDE[tier] * (0.3 + i * 0.28); at(x - 1.4, () => this.stamp(person({ id: this.seed + i * 7 + 3, apron: C, step: Math.floor(t * 3 + i) % 2 }), x, -1.32, 0, { d: x - 1.3 })) }
    }
    list.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]())
    for (const c of this.goods) if (c.t > 0) this.stamp(Math.floor(c.t * 10 + c.v * 9) % 4 === 3 ? BILL2 : BILL, c.x + c.s * c.t, c.y, Math.round(14 + 58 * c.v * c.t - 38 * c.t * c.t), { d: 70 })
    const blink = (spot, on) => { if (spot && on) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) this.px(spot[0] + i, spot[1] + j, T.alert, spot[2] ?? 60) }
    blink(this.spots.mastTop, Math.floor(t * 1.5) % 2); blink(this.spots.mast, Math.floor(t * 2) % 2)
    if (this.me) for (let i = 0; i < 2; i++) { const k = (t * 0.45 + i / 2) % 1; this.stamp(PUFF, -1.75 - WIDE[tier] + 0.35, -1.75 - WIDE[tier] * 0.92 + 0.3, Math.round((tier ? TALL[tier] + 11 : 26) + k * 16), { d: 20, dx: Math.round(Math.sin(k * 5 + i) * 2) }) }
    if (rush) for (let i = 0; i < 8; i++) { const k = (t * 1.4 + i / 8) % 1; this.stamp(SPARK, -1.8 - noise(i, 3) * WIDE[tier], -1.8 - noise(i, 4) * WIDE[tier], Math.round(6 + k * (TALL[tier] + 24)), { d: 60 }) }
    if (this.festival && whole) for (let i = 0; i < 3; i++) this.firework(t * 0.5 + i / 3, i)
    if (rain) for (let i = 0; i < this.W / 5; i++) { const x = Math.floor(noise(i, 1) * this.W), y = Math.floor((noise(i, 2) * this.H + t * 170) % this.H), aside = Math.abs(x - this.ox) / 16; if (!this.slab || (aside < this.cut && y < this.oy + (2 * this.near - aside) * 8)) for (let k = 0; k < 4; k++) this.px(x - (k >> 1), y + k, '#5f8ba6', 80) }
    this.show(g)
  }
  firework(k, i) {
    const n = Math.floor(k), p = (k % 1) * 1.3, x = this.W * (0.12 + 0.76 * noise(n, i, 1)), y = this.H * (0.08 + 0.2 * noise(n, i, 2)), c = HUES[Math.floor(noise(n, i, 3) * 8)][0]
    if (p < 1) for (let a = 0; a < 14; a++) for (const f of [1, 0.6]) { const r = 15 * f * (1 - (1 - p) ** 3), q = (a / 14) * Math.PI * 2; if (p < 0.75 || (a + Math.floor(k * 30)) % 2) this.px(Math.round(x + Math.cos(q) * r), Math.round(y + Math.sin(q) * r + p * p * 5), p < 0.4 ? '#fff0c2' : c, 90) }
  }
}

export const hashOf = (text) => { let h = 7; for (const c of String(text)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h % 9973 }
const SIDE = [3.8, 4.3, 4.7, 5.1, 5.4, 5.7] // how much of the town belongs to it
// Only the building with the pavement around it, on nothing, standing at the lower edge of the picture
export const modelOf = (me, city, W, H, hour = 13) => new Town(W, H, { seed: hashOf(city), hour, me, slab: SIDE[me.tier], near: 0.95, ox: W / 2, oy: H - 26 })
// For `rise`: the houses come out of the ground from the crossing outwards while k goes from 0 to 1
export const rising = (k) => (far) => 1 - (1 - Math.min(1, Math.max(0, k * 2.75 - far * 0.26))) ** 3
