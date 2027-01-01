// startsy world: a whole city as a living town (founder, 2026-12-27: "if you click on the city, if you zoom on the map, a city should be
// made just like the animation that you have currently working, in which all the startups in the city should be shown along with people").
// Every startup that is at home there has its building, the most valuable one at the crossing. By the sea there is a beach, and outside of
// every town lies an airfield. The more startups, homes and cars there are, the more blocks the town has (founder, 2026-12-31). It is far bigger than the screen and gets dragged around. How it stays light on a small phone: the ground is
// one small pattern laid again and again, houses are built a few at a time and the ones in sight first, and only what is on the screen is
// copied, moves and is thought about.
// An attraction of India (districts.js) has blocks of its own at the edge of its town: the streets end there, and the town gets big enough for it.
// Two fingers come closer. The town itself is drawn in its own pixels, which get bigger; what founders own has far finer pictures (art/life.js)
// that are laid over it, each cut where a house stands in front of it, so they get sharper the closer one is.
import { VENUES } from '../../../../web-backend/src/world/venues.js'
import { BILL, COW, DOG, HEART, T, isDark, lutOf, noise, person, rgb, toner } from './iso'
import { pixels } from './icons'
import { fits, widthOf } from './font'
import { Houses, TALL, WIDE, ride, street } from './town'
import { dotRows } from './dot'
import { AT } from './life'
import { DISTRICTS, EDGE, SITE, gateOf, pieces } from './districts'
import { cutOut, fetchPics, lay, nameOf, paste, sheetOf, tags, wear } from './owned'
import { drives, thing } from '../../../../web-backend/src/world/life.js'

const WORLD = [1088, 736], BLOCK = 16384, MID = 330 // its size in its own pixels while it is small, how many of them a block is, and how far down the middle crossing is
const LOT = 1.6, END = 6.4, GAP = 0.2 // in a block of eight tiles: houses stand between these two, a little apart
const LINES = [-1.25, 1.25, 6.75, 9.25], LAMPS = [[1.2, 3], [5, 6.8]] // in every block: where people walk, where the lamps are
const SAND = 17.42, WATER = 18.7 // the beach
const FIELD = [-6.5, 17.42, 15.4, 30], FAR = 46 // the airfield; what is further out nobody sees
const PAINT = [['#4583ad', '#2f5d7e'], ['#e4605e', '#a03c3f'], ['#d4d4d4', '#8a8f8f'], ['#3a3f3f', '#232727'], ['#e08a3c', '#9a5b2e']]
// What founders own (founder, 2026-12-27: "if I'm buying a mansion in Rajkot, when you zoom in into Rajkot, you should be able to find the mansion"):
const LOTS = 4.8, UNIT = 1 / 16 // a home or a gift fills a whole block; the pictures count in sixteenths of a tile
const DRIVE = { flat: [66, 9, 23, 37, 51, 65], villa: [66, 9, 23, 37, 51, 65], penthouse: [67, 9, 23, 37, 51, 65], house: [62, 55, 69], mansion: [62, 10, 23, 56, 69], ...Object.fromEntries(['tree', 'farm', 'tea', 'haveli', 'fort'].map((id) => [id, [66, 9, 23, 37, 51, 65]])) } // where cars fit in front of a home: how far down, then one after the other
const FLIES = ['balloon', 'glider', 'airship'], SHORT = 42 // what drifts over the roofs; a car with a longer picture than that needs a parking place
const NEAR = 4.4, FAR_OFF = 0.9, WIDER = 0.62, USUAL = 1.6 // how big one of its pixels is on the screen (CSS): at most, at least (and where there is an attraction to see as a whole), at first
const PIERS = [-16, -8, 0, 8, 16], BAYS = [0, 1, 2, 3, 4].flatMap((k) => [[0.75 + 0.82 * k, 3.75], [0.75 + 0.82 * k, 1.35]])
const wrap = (v) => v - Math.round(v / 8) * 8
const line = (v) => { const k = Math.round(v / 8) * 8; return v < k ? k - 1.25 : k + 1.25 } // the nearest pavement
const corner = (a, s) => { const k = Math.floor(a / 8) * 8, list = LINES.map((v) => v + k); return s > 0 ? list.find((v) => v > a + 0.01) : list.reverse().find((v) => v < a - 0.01) } // the next one on the way

const NONE = [], MOST = 2.25 // so many times as wide and as high a town can get
const MARK = ['ggggggg', '.ggggg.', '..ggg..', '...g...'].map((r) => [...r].map((v) => (v === 'g' ? T.go : null)))

export class City extends Houses {
  // Wd, Hd: the screen it is shown on, in the screen's own points, dpr of them to a CSS pixel. seed: which town; size: "M" metro, "C" city, "T" town; sea: it lies by the sea; sight: its attraction; the rest: see set()
  constructor(Wd, Hd, dpr, { seed = 1, size = 'C', sea = false, sight = null, ...now }) {
    super(1, 1)
    Object.assign(this, { Wd, Hd, dpr, seed, size, sea, sight, site: SITE[sight] || null, off1: sight ? WIDER : FAR_OFF, pics: {}, sprites: [], count: 0, spots: {}, walkers: [], goods: [], left: 0, top: 0 })
    this.eye = [0, 0]; this.lie(1); this.eye = [this.ox, this.oy - 16]
    this.fit(USUAL)
    this.set(now)
    this.come(true)
  }
  fit(want) { // so close: one pixel of the town is that many CSS pixels wide
    this.want = Math.max(this.off1, Math.min(NEAR, want))
    const k = this.want * this.dpr, was = this.k
    this.k = this.dpr < 2 ? Math.max(1, Math.round(k)) : k // on a coarse screen every pixel is equally big, or the names look uneven
    if (was !== this.k) {
      const w = Math.ceil(this.Wd / this.k) + 1, h = Math.ceil(this.Hd / this.k) + 1
      Object.assign(this, { w, h, unit: this.k / this.dpr, buf: new Uint32Array(w * h), front: new Uint32Array(w * h), paper: sheetOf(w, h), glass: sheetOf(w, h), many: Math.min(60, 16 + Math.round((w * h) / 3500)) })
      this.img = new ImageData(new Uint8ClampedArray(this.buf.buffer), w, h); this.over = new ImageData(new Uint8ClampedArray(this.front.buffer), w, h)
    }
    this.look(...this.eye)
  }
  lie(big) { // so many times its usual width and height. What was in the middle of the screen stays there, and the houses are built again around it
    const { ox, oy } = this, W = Math.max(Math.round(WORLD[0] * big), Math.ceil(this.Wd / (this.off1 * this.dpr)) + 4), H = Math.max(Math.round(WORLD[1] * big), Math.ceil(this.Hd / (this.off1 * this.dpr)) + 4)
    Object.assign(this, { big, W, H, ox: Math.round(W / 2), oy: MID + ((H - WORLD[1]) >> 1), base: null, spare: null, next: null, far: Math.round(FAR * big) })
    this.eye = [this.eye[0] + this.ox - ox, this.eye[1] + this.oy - oy]; this.aim = null
  }
  need() { // how big it has to be: homes and gifts take a block each, startups share one, and there are always ordinary houses in between
    const { cards, things, sea, site } = this, count = (ok) => things.filter((o) => ok(thing(o.what)?.kind)).length
    const own = site ? ((site[2] - site[0]) * (site[3] - site[1])) / 64 : 0, room = site ? Math.max(Math.abs(site[0] - site[3]), Math.abs(site[2] - site[1])) * 32 + 90 : 0 // the attraction has to fit in, with something around it
    const blocks = 24 + own + cards.length * 0.7 + count((k) => !['wheels', 'cars', 'luxury', 'ultra', 'air', 'sea', 'isles'].includes(k)) * 1.15 + things.filter((o) => drives(thing(o.what))).length / 8, land = ((WORLD[0] * WORLD[1]) / BLOCK) * (sea ? 0.5 : 0.8)
    return Math.min(MOST, Math.max(1, Math.ceil((room / WORLD[0]) * 8) / 8, Math.ceil(Math.sqrt(blocks / land) * 8) / 8))
  }
  get least() { return this.want < this.off1 * 1.01 }
  zoom(by, x = this.Wd / this.dpr / 2, y = this.Hd / this.dpr / 2) { // closer or further away; what is at this place of the screen (CSS pixels) stays there. false: it doesn't go any further
    if (by < 1 && this.least) return false
    const { unit, eye } = this, dx = x - this.Wd / this.dpr / 2, dy = y - this.Hd / this.dpr / 2, at = [eye[0] + dx / unit, eye[1] + dy / unit]
    this.aim = this.speed = this.goal = this.sought = null
    this.fit(this.want * by); this.look(at[0] - dx / this.unit, at[1] - dy / this.unit); this.moved = true
    return true
  }
  // cards: the startups, the most valuable first: [{ id, name, tier, hue, icon, mine }]; things: what founders own here, the dearest first: [{ what, hue, id }]. Only a new
  // list, a festival or another light builds it again, behind the picture.
  set({ hour, cards, things = NONE, festival = false, by = '' }) { // by: the company whose name is on the attraction
    if (!this.waits) this.waits = fetchPics(this.pics, things, () => { this.waits = false; this.things = null })
    if (cards === this.cards && by === this.by && things === this.things && festival === this.festival && isDark(hour) === this.lampLit && Math.abs(hour - this.hour) < 3) return
    Object.assign(this, { hour, cards, things, festival, by, lampLit: isDark(hour), afloat: !!DISTRICTS[this.sight]?.sea || things.some((o) => ['sea', 'isles'].includes(thing(o.what)?.kind)) }) // afloat: there is something to see out there
    this.plan()
  }
  look(X, Y) { // so that this place is in the middle, but never beyond the edge, nor so far out that only water is in sight
    const { w, h, left, top } = this, wide = this.Wd / this.k, high = this.Hd / this.k, out = this.sea && !this.afloat ? ((X - this.ox) / 16 + (Y - this.oy) / 8) / 2 - (14 + w / 64 + h / 32) : 0, held = (v, size, all) => Math.max(size / 2, Math.min(all - 2 - size / 2, v))
    if (out > 0) { X -= out * 16; Y -= out * 8 }
    this.eye = [held(X, wide, this.W), held(Y, high, this.H)]
    const L = this.eye[0] - wide / 2, U = this.eye[1] - high / 2
    this.left = Math.floor(L); this.top = Math.floor(U)
    this.slip = [Math.round((this.left - L) * this.k), Math.round((this.top - U) * this.k)] // the first pixel is only partly in sight
    if (left !== this.left || top !== this.top) this.moved = true
  }
  drag(dx, dy) { this.aim = this.speed = this.goal = this.sought = null; this.look(this.eye[0] - dx, this.eye[1] - dy) } // under a finger
  throw(vx, vy) { if (Math.hypot(vx, vy) > 60) this.speed = [vx, vy] } // in pixels a second: it glides on for a moment
  find(id) { // go there, and so close that a thing fills the picture. sought: until somebody drags, also when the town is built again and it stands somewhere else
    const to = this.homes[id]
    if (to) { this.speed = null; this.aim = to; this.sought = id; if (to[2]) this.goal = Math.max(id === 'venue' ? this.off1 : USUAL, Math.min(2.8, (this.Wd / to[2]) * (id === 'venue' ? 0.96 : 0.6) / this.dpr, (this.Hd / to[3]) * (id === 'venue' ? 0.9 : 0.66) / this.dpr)) }
    return !!to
  }
  glide(dt) {
    if (this.goal) { const to = dt ? this.want * (this.goal / this.want) ** Math.min(1, dt * 6) : this.goal, there = Math.abs(this.goal / to - 1) < 0.01; this.fit(there ? this.goal : to); if (there) this.goal = null }
    const { aim, speed, eye } = this
    if (aim) { const k = dt ? Math.min(1, dt * 7) : 1; if (Math.hypot(aim[0] - eye[0], aim[1] - eye[1]) < 1.5) this.aim = null; const { left, top } = this; this.look(eye[0] + (aim[0] - eye[0]) * k, eye[1] + (aim[1] - eye[1]) * k); if (left === this.left && top === this.top && dt > 0.01) this.aim = null }
    if (speed) { const k = 0.02 ** dt; this.look(eye[0] - speed[0] * dt, eye[1] - speed[1] * dt); this.speed = dt && Math.hypot(...speed) > 12 ? [speed[0] * k, speed[1] * k] : null }
  }
  get hurry() { return !!(this.next || this.aim || this.speed || this.goal) } // light.jsx: draw it as often as the screen can show it
  sees(x, y, wide = 26) { const X = this.ox + (x - y) * 16 - this.left, Y = this.oy + (x + y) * 8 - this.top; return X > -wide && Y > -4 && X < this.w + wide && Y < this.h + 40 }
  hit(a, b) { // whose building or thing is at this place of the screen, or right beside it
    const [X0, Y0] = [this.eye[0] - this.Wd / this.k / 2 + a, this.eye[1] - this.Hd / this.k / 2 + b], up = this.sky?.find((o, n) => { const [X, Y] = this.drift(n); return Math.abs(X0 - X) < o.wide / 2 && Y0 < Y && Y0 > Y - o.high })
    if (up) return up
    for (const r of [0, 4, 8]) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = Math.floor(this.eye[0] - this.Wd / this.k / 2 + a + x * r), Y = Math.floor(this.eye[1] - this.Hd / this.k / 2 + b + y * r), who = X >= 0 && Y >= 0 && X < this.W && Y < this.H && this.ids[Y * this.W + X]; if (who) return this.all[who - 1] }
    return null
  }

  // ---- drawing: into the new picture while it is built, into what the screen shows while it moves ---------------------------------------------------
  px(X, Y, c, d = -1e8) {
    if (!c) return
    if (this.live) {
      const x = X - this.left, y = Y - this.top
      if (x >= 0 && y >= 0 && x < this.w && y < this.h && d >= this.deep[Y * this.W + X]) (d > 9e5 || this.ids[Y * this.W + X] > this.count ? this.front : this.buf)[y * this.w + x] = typeof c === 'number' ? c : rgb(c) // in front of a finer picture: laid over it
    } else if (X >= 0 && Y >= 0 && X < this.W && Y < this.H) { // whatever is further to the front stays, so houses can come in any order
      const i = Y * this.W + X, to = this.next, e = Math.fround(d) // as exact as the list keeps it
      if (e >= to.deep[i]) { to.base[i] = to.tone(c); to.deep[i] = e; to.ids[i] = this.who }
    }
  }
  begin() { // only what is on the screen
    const { base, buf, W, w, h, left, top } = this
    for (let y = 0; y < h; y++) { const a = (top + y) * W + left; buf.set(base.subarray(a, a + w), y * w) }
    this.front.fill(0)
    this.live = true
  }
  work(ms) { // some more houses, for so many thousandths of a second
    const to = this.next, end = performance.now() + ms
    if (!to) return
    this.live = false
    while (to.todo.length && performance.now() < end) { const o = to.todo.pop(); this.who = o.who || 0; this[o.is](o) }
    if (!to.todo.length) { this.take(to); this.next = null }
  }
  take(to) { // the old picture is painted over next time
    if (this.base && this.base !== to.base) { this.spare = { base: this.base, deep: this.deep, ids: this.ids }; if (to.homes.me && !this.homes.me) this.aim = to.homes.me } // your new branch: have a look
    const { base, deep, ids, doors, masts, homes, all, sky, sprites, count } = to
    if (homes[this.sought]) this.aim = homes[this.sought]
    Object.assign(this, { base, deep, ids, doors, masts, homes, all, sky, sprites, count })
  }
  show(g) { // the town, what founders own, who walks in front of it, what flies, and whose it all is
    lay(this, g, this.paper, this.img)
    const tops = this.sprites.map((o) => [o, paste(this, g, o, o.x, o.y)])
    lay(this, g, this.glass, this.over)
    this.sky.forEach((o, n) => { const [X, Y] = this.drift(n); tops.push([o, paste(this, g, o, X - o.wide / 2, Y - o.high)]) })
    tags(this, g, tops.filter((x) => x[1]).sort((a, b) => a[0].rank - b[0].rank))
  }
  drift(n, t = this.now || 0) { return [this.ox + [-150, 190, 40, -330][n] + 90 * Math.sin(t / 47 + n * 2), this.oy + [-30, 60, 170, 110][n] - 70 + 12 * Math.sin(t / 19 + n) + 3 * Math.sin(t / 3 + n)] } // over the roofs

  // ---- who stands where -----------------------------------------------------------------------------------------------------------------------------
  plan() {
    const fresh = !this.planned, need = this.need()
    this.planned = true
    if (need > this.big) { this.lie(need); this.look(...this.eye); this.moved = true } // it never gets smaller while somebody looks
    const { W, H, ox, oy, seed, size, sea, cards } = this, r = (a, b = 0, c = 0) => noise(seed + a * 131, b, c)
    const { base, deep, ids } = this.spare || { base: new Uint32Array(W * H), deep: new Float32Array(W * H), ids: new Uint16Array(W * H) }, first = !this.base
    const to = this.next = { tone: toner(this.hour), base, deep: deep.fill(-1e9), ids: ids.fill(0), doors: [], masts: [], homes: {}, todo: [], all: [...cards], sky: [], sprites: [], count: cards.length, lut: lutOf(this.hour), last: [] }
    this.spare = null
    this.ground(to)
    const at = this.site, inside = (i, j) => at && i * 8 >= at[0] && i * 8 < at[2] && j * 8 >= at[1] && j * 8 < at[3]
    if (first) this.take(to) // the first time everybody may watch
    const blocks = []
    const R = Math.round(((W / 2 + 110) / 128 + (H / 2 + 90) / 64) / 2)
    for (let i = -R; i < (sea ? 2 : R); i++) for (let j = -R; j < R; j++) {
      const X = ox + (i - j) * 128, Y = oy + (i + j + 1) * 64
      if (X > -110 && X < W + 110 && Y > -30 && Y < H + 50 && !((j === 2 || j === 3) && i > -2 && i < 2) && !inside(i, j)) blocks.push({ i, j, X, Y, back: i + j < 0, far: Math.hypot(i + 0.5, j + 0.5) + (i + j) * 0.01, taken: [] })
    }
    blocks.sort((a, b) => a.far - b.far)
    const place = (b, k, w, d) => { const x0 = 8 * b.i + (k % 2 ? LOT : END - w), y0 = 8 * b.j + (k > 1 ? LOT : END - d); return { x0, y0, x1: x0 + w, y1: y0 + d } } // k: 0 the corner in front, 1 left of it, 2 right of it, 3 the yard behind
    const free = (b, q) => b.taken.every((o) => o.x1 + GAP <= q.x0 || q.x1 + GAP <= o.x0 || o.y1 + GAP <= q.y0 || q.y1 + GAP <= o.y0)
    const settle = (list, ks, w, d, ok = () => true) => { for (const b of list) for (const k of ks) { const q = place(b, k, w, d); if (free(b, q) && ok(b, q)) { b.taken.push(q); return { ...q, k } } } return null }
    // the startups: around the crossing, the tall ones behind it. Nobody's sign disappears behind somebody else's house.
    const lots = blocks.filter((b) => b.i || b.j).sort((a, b) => a.far + (a.back ? 0 : 1) - b.far - (b.back ? 0 : 1)), up = [], signs = [], over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
    const seen = (q, h) => [ox + (q.x0 - q.y1) * 16, oy + (q.x0 + q.y0) * 8 - h, ox + (q.x1 - q.y0) * 16, oy + (q.x1 + q.y1) * 8] // what a house covers of the picture
    const hides = (q, h) => signs.some((o) => o.d < q.x1 + q.y1 && over(o.at, seen(q, h)))
    cards.forEach((c, n) => {
      const w = WIDE[c.tier], d = w * 0.92, h = TALL[c.tier], wide = Math.max(12, widthOf(c.name) / 2 + 3), roof = (q) => this.at((q.x0 + q.x1) / 2 + 0.2, (q.y0 + q.y1) / 2 + 0.2, Math.max(25, h) + (c.tier === 5 ? 9 : 0))
      const sign = (q) => { const [X, Y] = roof(q); return [X - wide, Y - 37, X + wide, Y] }, door = (q) => { const [X, Y] = this.at(q.x1 + 0.46, q.y1 + 0.4); return [X - 7, Y - 18, X + 7, Y] }, shown = (q) => (c.mine ? [sign(q), door(q)] : [sign(q)]) // Dot minds your door
      const q = n < 250 && settle(lots, [0, 1, 2], w, d, (b, x) => roof(x)[1] > 58 && (b.back || c.tier < 4) && !hides(x, h) && shown(x).every((r) => !up.some((o) => o.d > x.x1 + x.y1 && over(o.at, r)) && !signs.some((o) => over(o.at, r))))
      if (!q) return
      const [X, Y] = roof(q), D = q.x1 + q.y1
      up.push({ d: D, at: seen(q, h) }); signs.push(...shown(q).map((at) => ({ d: D, at })))
      to.homes[c.mine ? 'me' : c.id] = [X, Math.min(Y - 18 + (h >> 1), Y - 52 + (this.h >> 1))] // the whole house with its sign, and where that is too much, the sign
      if (c.mine) to.homes.door = [q.x1 + 0.46, q.y1 + 0.4]
      if (q.k < 2) to.doors.push({ way: 'x', on: q.y1 + 0.35, at: (q.x0 + q.x1) / 2 })
      if (q.k !== 1) to.doors.push({ way: 'y', on: q.x1 + 0.35, at: (q.y0 + q.y1) / 2 })
      to.todo.push({ is: 'startup', ...q, ...c, name: fits(c.name) ? c.name : '', first: !n, who: n + 1 })
    })
    const start = to.homes.me || to.homes[cards[0]?.id]
    if (fresh && start) this.look(...start)
    if (this.things.length) this.theirs(to, { lots, settle, hides, seen, over, up, signs })
    // homes and gardens fill the rest: low ones in front
    for (const b of blocks) {
      const s = b.i + b.j, x = 8 * b.i, y = 8 * b.j, q = r(1, b.i, b.j), empty = !b.taken.length, out = b.far > 3.4 * this.big
      if (!b.i && !b.j && empty) to.todo.push({ is: 'park', x0: LOT, y0: LOT, x1: END, y1: END }, ...[[2.2, 2.4], [5.7, 2.2], [2.3, 5.6], [5.6, 5.5], [4.6, 3.2]].map(([a, c], i) => ({ is: 'tree', x: a, y: c, s: 0.9 + 0.1 * (i % 3) })))
      else if (empty && out && q < (size === 'T' ? 0.6 : 0.25)) to.todo.push({ is: 'field', x0: x + LOT, y0: y + LOT, x1: x + END, y1: y + END, s: b.i * 7 + b.j })
      else if (empty && q > 0.9) to.todo.push({ is: 'park', x0: x + LOT, y0: y + LOT, x1: x + END, y1: y + END }, ...[[2.6, 2.5], [5.4, 3], [3, 5.4]].map(([a, c]) => ({ is: 'tree', x: x + a, y: y + c, s: 1 })))
      else {
        if (empty && q > 0.8) { const o = place(b, 1, 2.25, 2.4); b.taken.push(o); to.todo.push({ is: 'mandi', ...o }) } else if (empty && q > 0.72) { const o = place(b, 0, 2.45, 2.25); b.taken.push(o); to.todo.push({ is: 'fuel', ...o }) } else if (empty && q > 0.66 && s < 0) { const o = place(b, 3, 1.8, 1.8); b.taken.push(o); to.todo.push({ is: 'phone', ...o }) }
        for (const k of [0, 1, 2, 3]) {
          const v = r(2 + k, b.i, b.j), o = settle([b], [k], 1.7 + 0.5 * v, 1.6 + 0.6 * r(7 + k, b.i, b.j)), high = Math.round(s < -3 ? { M: 40, C: 28 }[size] + 34 * v : 24 + 12 * v), tall = size !== 'T' && s < 0 && v > 0.3 && !hides(o || {}, high + 9)
          if (o) to.todo.push({ is: tall ? 'flats' : 'house', ...o, h: tall ? high : Math.round(14 + 9 * v), s: seed * 17 + b.i * 31 + b.j * 7 + k })
        }
      }
      for (const [a, c] of [[4, 4.1], [1.62, 4.6], [3.6, 6.38]]) { const t = { x: x + a, y: y + c }; if (r(20, b.i + a, b.j + c) < 0.55 && b.taken.every((o) => t.x < o.x0 - 0.1 || t.x > o.x1 + 0.1 || t.y < o.y0 - 0.1 || t.y > o.y1 + 0.1)) to.todo.push({ is: 'tree', ...t, s: 0.8 + 0.3 * r(21, b.i, a) }) }
      for (const [a, c] of LAMPS) to.todo.push({ is: 'lamp', x: x + a, y: y + c })
    }
    if (at) { // the attraction, its name on the gate, and lamps along its edge
      const all = this.sight, n = to.all.push({ id: 'venue', what: all }); to.ours = n
      for (const [x, y, make] of pieces(all)) to.todo.push({ is: 'sightly', x, y, make, who: n })
      to.todo.push({ is: 'sightly', x: at[2], y: (at[1] + at[3]) / 2, who: n, make: () => gateOf(this, all, VENUES[all].name.toUpperCase(), this.by) })
      if (!DISTRICTS[all].sea) for (let x = at[0]; x < at[2]; x += 8) for (let y = at[1]; y < at[3]; y += 8) for (const [a, c] of LAMPS) if (Math.min(x + a - at[0], at[2] - x - a, y + c - at[1], at[3] - y - c) < EDGE) to.todo.push({ is: 'lamp', x: x + a, y: y + c })
      const [L, U] = this.at(at[0], at[3]), [R] = this.at(at[2], at[1]), low = this.at(at[2], at[3])[1], top = this.at(at[0], at[1])[1] - 50
      to.homes.venue = [(L + R) / 2, (top + low) / 2, R - L, low - top]
    }
    for (let k = 0; k < 4; k++) to.todo.push({ is: 'airfield', x: -3.8 + k * 5.5, y: 23, k })
    if (sea) for (const y of PIERS) to.todo.push({ is: 'pier', x: 19, y })
    const cx = this.left + this.w / 2, cy = this.top + this.h / 2 + 30, far = (o) => { const [X, Y] = this.at(o.x ?? (o.x0 + o.x1) / 2, o.y ?? (o.y0 + o.y1) / 2); return Math.max(Math.abs(X - cx) / this.w, Math.abs(Y - cy) / this.h) }
    to.todo = to.todo.map((o) => [far(o), o]).sort((a, b) => b[0] - a[0]).map((x) => x[1]) // the last one is built first
    to.todo.unshift(...to.last) // what stands on something else comes when that is there
  }
  theirs(to, { lots, settle, hides, seen, over, up, signs }) { // homes and gifts on free blocks, cars in front of the homes, planes on the airfield, boats and islands on the water, balloons over the town
    const { W, H, sea, things } = this, of = (kinds, ...ids) => things.map((o, rank) => ({ ...o, rank })).filter((o) => AT[o.what] && this.pics[nameOf(o.what)] && (ids.includes(o.what) || (kinds.includes(thing(o.what)?.kind) && o.what !== 'rocket'))), bays = {}, over2 = [], size = (what) => { const [w, h, ax, ay, q] = AT[what]; return [w / q, h / q, ax / q, ay / q] }
    const put = (o, x, y, d = x + y) => { // its picture lies over the town; when all houses stand it is cut to what they leave free
      const [w, h, ax, ay] = size(o.what), [X, Y] = this.at(x, y), it = { ...o, x: X - ax, y: Y - ay, wide: w, high: h, q: AT[o.what][4], d }
      to.all.push(o); it.who = to.all.length; to.sprites.push(it); to.todo.push({ is: 'dressed', it, x, y }); to.last.push({ is: 'cut', it })
      to.homes[`${o.id}:${o.what}`] ??= [X - ax + w / 2, Y - ay + h / 2, w, h]
    }
    for (const o of of(['homes', 'gifts', 'places', 'marks'], 'rocket')) {
      const h = size(o.what)[3] - 39, inner = (q) => { const [X, Y] = this.at((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2); return [X - 50, Y - 30, X + 50, Y + 12] }
      const q = settle(lots, [0], LOTS, LOTS, (b, x) => !b.taken.length && !hides(x, h) && !up.some((p) => p.d > x.x1 + x.y1 && over(p.at, inner(x)))) || settle(lots, [0], LOTS, LOTS, (b) => !b.taken.length)
      if (!q) break
      const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2, D = q.x1 + q.y1
      put(o, x, y); up.push({ d: D, at: seen(q, h) }); signs.push({ d: D, at: inner(q) })
      const [down, ...row] = DRIVE[o.what] || [0]
      for (const r of row) (bays[o.id] ||= []).push([q.x0 + r * UNIT, q.y0 + down * UNIT, x + y])
    }
    for (const o of of(['wheels', 'cars', 'luxury', 'ultra'])) { const at = size(o.what)[0] < SHORT && bays[o.id]?.shift(); if (at) put(o, at[0], at[1], Math.max(at[2] + 0.01, at[0] + at[1])); else over2.push(o) }
    for (let n = 0; n < over2.length; n += BAYS.length) { // whoever has no home here parks beside everybody else
      const q = settle(lots, [0], LOTS, LOTS, (b, x) => !b.taken.length && !up.some((p) => p.d > x.x1 + x.y1 && over(p.at, seen(x, 0)))) || settle(lots, [0], LOTS, LOTS, (b) => !b.taken.length)
      if (!q) break
      to.todo.push({ is: 'parking', ...q }); over2.slice(n, n + BAYS.length).forEach((o, k) => put(o, q.x0 + BAYS[k][0], q.y0 + BAYS[k][1]))
    }
    let x = -2
    for (const o of of(['air'])) if (FLIES.includes(o.what)) {
      if (to.sky.length > 3) continue
      const [wide, high] = size(o.what), it = { ...o, wide, high, q: AT[o.what][4] }, n = to.sky.push(it) - 1
      to.todo.push({ is: 'dressed', it, x: 0, y: 0 }); to.homes[`${o.id}:${o.what}`] ??= { get 0() { return it.at()[0] }, get 1() { return it.at()[1] }, 2: wide, 3: high }
      it.at = () => { const [X, Y] = this.drift(n); return [X, Y - high / 2] }
    } else { const w = size(o.what)[0] * 0.53 * UNIT; if (x + w < FIELD[2]) { put(o, x + w / 2, FIELD[1] + 2.35); x += w + 0.15 } }
    if (!sea) return void to.sprites.sort((a, b) => a.d - b.d)
    const taken = this.sight && DISTRICTS[this.sight].sea ? [[(this.site[0] + this.site[2]) / 2, (this.site[1] + this.site[3]) / 2, (this.site[2] - this.site[0]) / 2, (this.site[3] - this.site[1]) / 2]] : [], spots = []
    for (let a = 19.5; a < 60; a += 0.5) for (let b = -40; b < 50; b += 0.5) { const [X, Y] = this.at(a, b); if (X > 0 && X < W && Y > 0 && Y < H) spots.push([a, b, X, Y]) }
    for (const o of of(['sea', 'isles'])) { // each where there is still water: boats near the piers, islands far out
      const [w, h, ax, ay] = size(o.what), isle = thing(o.what).kind === 'isles', l = w * (isle ? 0.25 : 0.38) * UNIT, m = w * (isle ? 0.25 : 0.13) * UNIT, rank = ([a, b]) => (isle ? -a - 0.2 * b : (a - 21) ** 2 + 0.4 * (b - 4) ** 2)
      const fits = ([a, b, X, Y]) => a - l > WATER + 0.6 && X - ax > 4 && X - ax + w < W - 4 && Y - ay > 4 && Y - ay + h < H - 4 && PIERS.every((p) => a - l > 22.8 || Math.abs(b - p) > m + 0.5) && taken.every((t) => Math.abs(a - t[0]) > l + t[2] + 0.7 || Math.abs(b - t[1]) > m + t[3] + 0.7)
      const at = spots.filter(fits).sort((p, q) => rank(p) - rank(q))[0]
      if (at) { taken.push([at[0], at[1], l, m]); put(o, at[0], at[1]) }
    }
    to.sprites.sort((a, b) => a.d - b.d) // who stands in front comes last
  }
  ground({ base, tone }) { // a road every eight tiles is the same picture every 256 x 64 pixels, each time half of it to the side
    const { W, H, ox, oy, sea, lampLit } = this, sheet = new Uint32Array(256 * 64)
    for (let Y = 0; Y < 64; Y++) for (let X = 0; X < 256; X++) {
      const u = (X + 0.5 - ox) / 16, v = (Y + 0.5 - oy) / 8, x = (u + v) / 2, y = (v - u) / 2, glow = lampLit ? Math.min(...LAMPS.map(([a, b]) => wrap(x - a) ** 2 + wrap(y - b) ** 2)) : 9
      sheet[Y * 256 + X] = tone(street(x, y, X, Y, glow < 0.75 || (glow < 1.7 && (X + Y) % 2 === 0)))
    }
    for (let Y = 0; Y < 128; Y++) for (let X = 0; X < W; X++) base[Y * W + X] = sheet[(Y & 63) * 256 + ((X + (Y & 64) * 2) & 255)]
    for (let n = 128; n < H; n *= 2) base.copyWithin(n * W, 0, n * W)
    if (!sea) return
    const [water, wave, sand, wet, grain] = ['#17323f', '#1f4353', '#6a6450', '#4d4a3d', '#8f8a76'].map(tone)
    for (let Y = 0; Y < H; Y++) {
      const v = (Y + 0.5 - oy) / 8, to = (x) => Math.min(W, Math.max(0, Math.round(ox + 16 * (2 * x - v)))), row = Y * W, a = to(SAND), b = to(WATER)
      for (let X = a; X < b; X++) base[row + X] = X > b - 7 ? wet : noise(X, Y, 6) < 0.08 ? grain : sand
      base.fill(water, row + b, row + W)
      for (let k = 0; k < 9 * this.big; k++) { const X = b + 6 + Math.floor(noise(Y, k, 8) * 620 * this.big); if (X < W - 6 && noise(Y, k, 9) < 0.35) base.fill(wave, row + X, row + X + 5) }
    }
  }

  // ---- what only a whole city has ---------------------------------------------------------------------------------------------------------------------
  startup(o) {
    const top = this.building(o), d = o.x1 + o.y1
    if (this.spots.mast) { this.next.masts.push([...this.spots.mast, d]); this.spots.mast = null }
    if (o.first && top) this.put(pixels('crown'), top[0] - 8, top[1] - 18, d + 2) // number one of the city
  }
  airfield({ k }) { // in four pieces
    const [x0, y0, x1, y1] = FIELD, lit = this.lampLit, wide = (x1 - x0) / 4, a = x0 + k * wide
    this.flat(a, y0, a + wide, y1, 0, (m, q, X, Y) => {
      const p = m + k * wide
      if (q < 4.8) return p < 0.25 || q < 0.25 ? T.curb : p % 2.4 < 0.05 || q % 2.4 < 0.05 ? '#1b1f1f' : '#262b2b'
      if (q > 6 && q < 9.4 && p > 0.4) return Math.abs(q - 6.2) < 0.05 || Math.abs(q - 9.2) < 0.05 ? T.low : p > 0.7 && p < 2 && Math.abs(q - 7.7) < 1.3 ? (Math.floor(q * 4) % 2 ? T.soft : T.road) : Math.abs(q - 7.7) < 0.06 && Math.floor(p * 0.8) % 2 ? T.mid : T.road
      return noise(X, Y, 8) < 0.12 ? '#34423a' : '#1f2822'
    })
    if (k) return
    if (lit) for (let x = x0 + 1; x < x1; x += 1.2) for (const y of [y0 + 5.9, y0 + 9.5]) { const [X, Y] = this.at(x, y); this.px(X, Y, '#fff6da', x + y); this.px(X, Y - 1, T.lit, x + y) }
    this.box(x0 + 0.5, y0 + 0.4, x0 + 3, y0 + 2.6, 0, 17, (i, k, n) => (i > 5 && i < n - 5 && k < 12 ? (i % 6 < 5 ? '#141616' : T.dark) : T.left), (i, k) => (k % 5 === 4 ? '#191c1c' : T.right), '#565c5c') // the hangar
    const [X, Y] = this.at(x0 + 3.6, y0 + 0.7), d = x0 + y0 + 4.3
    for (let k = 0; k < 24; k++) this.px(X, Y - k, T.mid, d)
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4 - (i >> 2); j++) this.px(X + 1 + i, Y - 23 + j + (i >> 2), i % 4 < 2 ? '#e08a3c' : '#f4f1e8', d) // the windsock
  }
  sightly({ make }) { make(this) }
  parking({ x0, y0, x1, y1 }) { this.flat(x0, y0, x1, y1, 0, (p, q) => (p < 0.12 || q < 0.12 || p > LOTS - 0.12 || q > LOTS - 0.12 ? T.curb : Math.abs((p - 0.34) % 0.82) < 0.05 && Math.abs(q - 2.55) > 0.35 ? T.mid : Math.abs(q - 2.55) < 0.04 ? T.mid : T.road)) }
  dressed({ it }) { // in the colour its owner picked and in the light of the hour
    wear(it, this.pics, this.lampLit, this.next.lut, !it.who)
  }
  cut({ it }) { const to = this.next; cutOut(it, this.W, this.H, to.deep, (n) => to.ids[n] <= to.count || to.ids[n] === to.ours, (n) => { to.ids[n] = it.who }) }
  pier({ y }) { this.box(SAND + 0.3, y - 0.3, 22.4, y + 0.3, 0, 4, (i, k) => (k < 3 ? (i % 14 < 2 ? '#5f381d' : null) : '#7a5230'), '#5f381d', (p) => (Math.floor(p * 16) % 4 ? '#8a6038' : '#6d4a2b'), null) }

  // ---- everything that moves --------------------------------------------------------------------------------------------------------------------------
  // People stroll from corner to corner, always on the pavements, and look into the shops on their way. Only around the screen: whoever is far away is
  // forgotten, and others come in from the side.
  come(anywhere = false) {
    const { ox, oy, left, top, w, h } = this
    for (let n = anywhere ? 120 : 5; n && this.walkers.length < this.many; n--) {
      const X = Math.random() * (w + 100) - 50, Y = Math.random() * (h + 70) - 25
      if (!anywhere && X > -10 && Y > -2 && X < w + 10 && Y < h + 18) continue // nobody appears out of nothing
      const u = (X + left - ox) / 16, v = (Y + top - oy) / 8, way = Math.random() < 0.5 ? 'x' : 'y', x = (u + v) / 2, y = (v - u) / 2
      const o = { id: Math.floor(Math.random() * 9999), mind: Math.floor(Math.random() * 4), x: way === 'x' ? x : line(x), y: way === 'x' ? line(y) : y, v: 1 + Math.random() * 0.8, way, s: Math.random() < 0.5 ? 1 : -1, joy: 0, inside: 0 }
      if (this.off(o.x, o.y)) continue
      if (this.on(o)) this.walkers.push(o)
    }
  }
  off(x, y) { const at = this.site; return (at && x > at[0] + EDGE && x < at[2] - EDGE && y > at[1] + EDGE && y < at[3] - EDGE) || (this.sea && x > SAND) || (y > FIELD[1] && y < FIELD[3] + 2 && x > FIELD[0] - 1 && x < FIELD[2]) || Math.max(Math.abs(x), Math.abs(y)) > this.far } // in the water, on the runway, or out of the world
  on(o) { // from here to the next corner, maybe with a look into a shop. false: water or runway on both sides
    const { way } = o, side = way === 'x' ? 'y' : 'x', free = () => { o.to = corner(o[way], o.s); return !this.off(way === 'x' ? o.to : o.x, way === 'x' ? o.y : o.to) }
    if (!free()) { o.s = -o.s; if (!free()) return false }
    const door = this.doors.find((d) => d.way === way && Math.abs(d.on - o[side]) < 0.1 && (d.at - o[way]) * o.s > 0.3 && (o.to - d.at) * o.s > 0.3)
    o.door = door && Math.random() < 0.6 ? door.at : null
    return true
  }
  move(dt) {
    for (const o of this.walkers) {
      if (o.joy > 0) o.joy -= dt
      if (o.inside > 0) { if ((o.inside -= dt) <= 0) { o.joy = 1; o.happy = true; for (let i = 0; i < 2; i++) this.goods.push({ x: o.x, y: o.y, t: -i * 0.12, s: Math.random() - 0.5 }) } continue }
      const goal = o.door ?? o.to, far = Math.abs(goal - o[o.way]), step = Math.min(far, o.v * dt)
      o[o.way] += o.s * step
      if (step < far) continue
      o[o.way] = goal
      if (o.door !== null) { o.door = null; o.inside = 0.8 + Math.random() * 1.6; continue }
      const turn = Math.random()
      if (turn < 0.5) { o.way = o.way === 'x' ? 'y' : 'x'; o.s = turn < 0.25 ? 1 : -1 }
      if (!this.on(o)) { o.way = o.way === 'x' ? 'y' : 'x'; o.gone = !this.on(o) }
    }
    this.walkers = this.walkers.filter((o) => !o.gone && this.sees(o.x, o.y, 64))
    this.goods = this.goods.filter((c) => (c.t += dt) < 1)
    this.come(this.moved); this.moved = false // while the picture moves they may be anywhere
  }
  frame(g, t, dt, { rain = false, happy = false } = {}) { // t: seconds; dt 0: motion is switched off
    this.work(8); this.now = t
    this.glide(dt)
    this.begin()
    if (dt) this.move(dt)
    const list = [], at = (d, draw) => list.push([d, draw]), stamp = (rows, x, y, dy = 0) => this.sees(x, y) && at(x + y, () => this.stamp(rows, x, y, 0, { d: x + y, dy })), step = Math.floor(t * 7)
    if (this.sea) for (let i = 0; i < 46; i++) { const k = Math.floor(t * 0.45 + i * 0.37), X = this.left + Math.floor(noise(i, k, 3) * this.w), Y = this.top + Math.floor(noise(i, k, 4) * this.h), x = ((X - this.ox) / 16 + (Y - this.oy) / 8) / 2; if (x > WATER + 0.5) for (let n = 0; n < 6; n++) this.px(X + n, Y, '#4f8aa3') }
    const { far, site } = this
    if (site) { const cx = (site[0] + site[2]) / 2, cy = (site[1] + site[3]) / 2; for (const [u, v, pic, z = 0, more = 0] of DISTRICTS[this.sight].live(t)) if (this.sees(cx + u, cy + v, 60)) at(cx + u + cy + v, () => this.stamp(pic, cx + u, cy + v, z, { d: cx + u + cy + v + 0.35 + more, dy: pic.length > 24 && pic[0].length > 30 ? 6 : 0 })) }
    for (let r = -8 * Math.floor(far / 11); r <= 32; r += 8) for (const way of ['x', 'y']) for (let n = 0; n < 2 * this.big; n++) { // there on the left, a turn where the road ends, and back on the other side
      if (this.sea && way === 'y' && r > 16) continue
      if (way === 'x' && r > 16) continue
      const q = noise(r, n, way === 'x' ? 71 : 72), last = (way === 'x' ? (this.sea ? 16 : far) : r === 0 || r === 8 ? 16 : far), cut = site && !DISTRICTS[this.sight].sea && (way === 'x' ? r > site[1] && r < site[3] : r > site[0] && r < site[2]), from = !cut ? -far : way === 'y' || site[2] < 8 ? site[way === 'x' ? 2 : 3] : -far, end = cut && way === 'x' && site[2] > 8 ? site[0] : last, L = end - from, p = (t * (1.7 + 1.5 * noise(r, n, 73)) + q * 997) % (2 * L + 3), b = Math.max(0, (p - 2 * L - 1.5) / 1.5), k = Math.min(1, Math.max(0, (p - L) / 1.5)), a = (way === 'x' ? -0.45 : 0.45) * Math.cos((k + b) * Math.PI)
      if (L < 4) continue
      const pos = p < L ? from + p : b > 0 ? from - 0.45 * Math.sin(b * Math.PI) : k < 1 ? end + 0.45 * Math.sin(k * Math.PI) : end - (p - L - 1.5), [x, y] = way === 'x' ? [pos, r + a] : [r + a, pos]
      stamp(ride(...(q < 0.42 ? ['auto', way] : q > 0.88 ? ['bus', way] : ['car', way, PAINT[Math.floor(q * 97) % 5]])), x, y, 6)
    }
    stamp(COW[Math.floor(t * 2) % 2], ((t * 0.22 + this.seed * 3) % 30) - 15, 1.24); stamp(DOG[Math.floor(t * 5) % 2], ((t * 0.9 + this.seed * 7) % 40) - 20, -1.5) // every town has one
    for (const o of this.walkers) if (!(o.inside > 0) && this.sees(o.x, o.y)) at(o.x + o.y, () => {
      this.stamp(person({ id: o.id, mind: o.mind, step: dt ? step + o.id : 0, mood: o.happy ? 'happy' : '', carry: o.happy, back: o.s < 0 }), o.x, o.y)
      if (o.joy > 0) this.stamp(HEART, o.x, o.y, 15 + Math.round((1 - o.joy) * 7), { d: 1e6 })
    })
    const door = this.homes.door, jump = happy ? Math.round(Math.abs(Math.sin(t * 9)) * 3) : 0 // Dot minds your shop
    if (door) at(door[0] + door[1], () => this.stamp(dotRows({ arms: happy ? 'up' : 'down', eyes: happy ? 'happy' : 'n', blink: Math.floor(t * 5) % 17 === 0, look: Math.floor(t / 2) % 3 === 0 ? 1 : 0 }), ...door, jump))
    list.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]())
    for (const c of this.goods) if (c.t > 0) this.stamp(BILL, c.x + c.s * c.t, c.y, Math.round(14 + 52 * c.t - 38 * c.t * c.t), { d: 1e6 })
    const to = this.homes[this.sought] // this one they are looking for
    if (to?.[2]) this.put(MARK, Math.round(to[0]) - 3, Math.round(to[1] - to[3] / 2) - 7 - Math.round(1.5 + 1.5 * Math.sin(t * 4)), 1e6)
    if (Math.floor(t * 2) % 2) for (const [X, Y, d] of this.masts) for (let i = 0; i < 4; i++) this.px(X + (i & 1), Y + (i >> 1), T.alert, d)
    if (rain) for (let i = 0; i < this.w / 5; i++) { const X = this.left + Math.floor(noise(i, 1) * this.w), Y = this.top + Math.floor((noise(i, 2) * this.h + t * 170) % this.h); for (let k = 0; k < 4; k++) this.px(X - (k >> 1), Y + k, '#5f8ba6', 1e6) }
    this.show(g)
  }
}
