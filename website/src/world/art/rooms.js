// startsy world: the four rooms behind the pages. Workshop (what you make), Street (how people hear of you), Vault (your money) and
// Office (your team). Each is built once from what your startup has, then the people, parcels and S bills in it move.
import { BANG, BILL, BILL2, HEART, HUES, SPARK, Stage, T, isDark, noise, person } from './iso'
import { dotRows } from './dot'
import { faceOf } from '../steps'

const sky = (h) => (isDark(h) ? ['#141c2c', '#1b2740'] : h < 9 || h >= 17 ? ['#e9b27c', '#d98a5b'] : ['#a9dcf0', '#7fbcd8'])

class Room extends Stage {
  constructor(W, H, w, d, h) { super(W, H, W / 2 - (w - d) * 8, Math.max(h + 2, (H - (w + d) * 8 - h) / 2 + h)); Object.assign(this, { w, d, h, loose: [] }) }
  redo(state) { const key = JSON.stringify(state); if (key === this.key) return; Object.assign(this, state, { key }); this.live = false; this.base.fill(0); this.deep.fill(-1e9); this.build() }
  shell(floor, left, right, windows = 2) { // two walls at the back, a floor, and the edge we look over
    const { w, d, h } = this, [a, b] = sky(this.hour)
    this.bias = -40
    const wall = (tone, n0, side) => (i, k, n) => {
      if (k > h - 2) return T.edge
      if (k < 3) return '#0d0e0e'
      for (let j = 0; j < windows; j++) { const c = ((j + 0.5) / windows) * n + (side ? 6 : -6), x = i - c + 7; if (x >= 0 && x < 14 && k > h - 21 && k < h - 5) return x < 1 || x > 12 || k === h - 20 || k === h - 6 || x === 6 ? '#0d0e0e' : k > h - 12 ? b : a }
      return tone(i, k)
    }
    this.wall('l', 0, w, 0, 0, h, wall(right, w * 16, 1)); this.wall('r', 0, d, 0, 0, h, wall(left, d * 16, 0))
    this.bias = 0
    this.flat(0, 0, w, d, 0, floor)
    this.wall('l', 0, w, d, -5, 0, (i, k) => (k > 3 ? T.curb : '#141616')); this.wall('r', 0, d, w, -5, 0, (i, k) => (k > 3 ? T.curb : '#101212'))
  }
  bar(x, y, z, k, c) { const [X, Y] = this.at(x, y, z); for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) this.px(X - 8 + i, Y + j, i === 0 || i === 15 || j === 0 || j === 2 ? '#0a0a0a' : i <= k * 14 ? c : '#3a3f3f', 300) }
  plant(x, y, s = 1) { this.box(x - 0.14, y - 0.14, x + 0.14, y + 0.14, 0, 5, '#9a5b2e', '#5f381d', '#33241b', null); const [X, Y] = this.at(x, y, 5); for (let i = 0; i < 26 * s; i++) { const a = noise(i, 3) * 6.3, r = noise(i, 4) * 5 * s; this.px(Math.round(X + Math.cos(a) * r), Math.round(Y - 4 * s + Math.sin(a) * r), i % 3 ? '#37783f' : '#6cbb62', x + y + 0.2) } }
  fly(dt, most = 1) { this.loose = this.loose.filter((c) => (c.t += dt) < most) }
}

// ---- Product / Service: one station for each of the six products, and a belt that carries off what is ready -------------------------------------
export class Workshop extends Room {
  constructor(W, H) { super(W, H, 7.4, 5.7, 44); this.made = 0 }
  spot(i) { return [1.2 + (i % 3) * 2.25, i < 3 ? 1.1 : 3.05] }
  build() { // { hue, hour, lines: [{ icon, on, open }] }
    const [a, b] = HUES[this.hue], { w } = this
    this.shell((x, y) => ((Math.floor(x * 2) + Math.floor(y * 2)) % 2 ? '#3a4140' : '#333a39'), (i, k) => (k > 14 && k < 17 ? b : k < 15 ? '#39403f' : '#485150'), (i, k) => (k > 14 && k < 17 ? a : k < 15 ? '#434b4a' : '#566160'))
    this.lines.forEach((l, i) => {
      const [x, y] = this.spot(i)
      this.dim = l.on ? 0 : 1
      this.bias = -3
      this.box(x - 0.68, y - 0.6, x + 0.68, y - 0.12, 0, 15, (p, k) => (k > 10 && k < 13 && p > 2 && p < 14 ? (p % 4 < 2 ? '#00de62' : '#f4c64f') : k < 3 ? '#4b5252' : '#a9adac'), (p, k) => (k < 3 ? '#33393a' : '#7b8080'), '#c8cccb', '#dfe2e1')
      this.bias = 0
      if (l.on || l.open) this.icon(l.icon, x, y - 0.3, 15, { d: x + y - 3 }); else this.icon('lock', x, y - 0.3, 14, { d: x + y - 3 })
      this.box(x - 0.68, y + 0.3, x + 0.68, y + 0.62, 0, 7, (p, k) => (k > 4 ? a : k === 4 ? '#0d0e0e' : p % 8 === 0 ? '#1b1e1e' : '#4b4f4b'), (p, k) => (k > 4 ? b : '#33393a'), '#e9e2c4', null)
      this.dim = 0
    })
    this.box(0.2, 4.55, w, 5.15, 0, 5, (i, k) => (k === 4 ? '#7b8080' : k > 1 ? '#33393a' : i % 14 < 3 ? '#4b5252' : '#141616'), '#2b3030', '#4b5252', '#7b8080')
    this.box(0.2, 4.4, 0.85, 5.3, 0, 13, '#7b8080', '#4b5252', '#a9adac') // where the belt begins
  }
  frame(g, t, dt, { lines = [], cheer = false } = {}) { // lines: [{ pace: 0 to 1, full: 0 to 1 }]
    this.begin()
    const C = HUES[this.hue]
    for (let x = 0.9 + ((t * 0.7) % 0.3); x < this.w; x += 0.3) { const [X, Y] = this.at(x, 4.6, 5); for (let k = 0; k < 9; k++) this.px(X - k, Y + (k >> 1), '#33393a', x + 4.9) } // the belt runs
    this.fly(dt, 9)
    lines.forEach((l, i) => {
      if (!l) return
      const [x, y] = this.spot(i), d = x + y - 2, s = Math.floor(t * (2 + l.pace * 5) + i)
      this.stamp(person({ id: 31 + i * 5, apron: C, step: s % 2, mood: cheer ? 'happy' : '' }), x + (i % 2 ? 0.24 : -0.24), y + 0.14, cheer ? Math.abs(Math.round(Math.sin(t * 9 + i) * 3)) : 0, { d })
      const p = (t * (0.35 + l.pace * 0.9) + i * 0.37) % 1 // what is ready jumps over the counter
      this.stamp(PARCEL(C), x + (i % 2 ? -0.3 : 0.3), y + 0.2 + p * 0.5, Math.round(8 + 12 * p * (1 - p) * 2), { d: x + y + 1 })
      this.bar(x, y - 0.3, 38, l.full, l.full > 0.94 ? '#f26d6d' : '#00de62')
      if ((this.next ??= [])[i] === undefined || t > this.next[i]) { this.next[i] = t + 2.6 - l.pace * 1.9; if (this.loose.length < 26) this.loose.push({ t: 0, x: 0.95 + noise(i, Math.floor(t)) * 0.4, i }) }
    })
    for (const c of this.loose) { const x = c.x + c.t * 0.75; if (x < this.w - 0.2) this.stamp(PARCEL(C), x, 4.86, 5, { d: x + 5.2 }) }
    this.show(g)
  }
}
const parcels = {}
const PARCEL = ([a, b]) => (parcels[a] ??= ['.oooo.', 'oaaaao', 'oawbao', 'oabbao', '.oooo.'].map((r) => [...r].map((c) => ({ o: '#0a0a0a', a, b, w: '#f4f1e8' })[c] || null)))

// ---- Marketing: a street on which every way of being heard has its place, and lights up once you use it --------------------------------------------
const SPOTS = [[2.75, 0.95], [4.75, 3.1], [0.95, 3.1], [2.85, 3.1], [6.6, 3.1], [0.95, 0.95], [4.7, 0.95], [6.6, 0.9]] // posters, social, seminars, search, creators, press, hoardings, cricket
export class Street extends Room {
  constructor(W, H) { super(W, H, 7.6, 5.7, 46) }
  build() { // { hue, hour, sign: the picture of the business, chans: [true when in use] }
    const [a, b] = HUES[this.hue], { w, d } = this, night = isDark(this.hour)
    const house = (x0, y0, x1, y1, h, s) => this.box(x0, y0, x1, y1, 0, h, (i, k) => (i % 6 > 1 && i % 6 < 5 && k % 9 > 3 && k % 9 < 8 && noise(s, (i / 6) | 0, (k / 9) | 0) < (night ? 0.6 : 0.2) ? T.lit : T.left), (i, k) => (i % 6 > 1 && i % 6 < 5 && k % 9 > 3 && k % 9 < 8 && noise(s + 4, (i / 6) | 0, (k / 9) | 0) < (night ? 0.6 : 0.2) ? T.tan : T.right), T.roof)
    this.bias = -40
    for (let i = 0; i < 5; i++) { house(-0.5, 0.2 + i * 1.1, 0.02, 1.2 + i * 1.1, 24 + 20 * noise(i, 2), i); house(0.3 + i * 1.5, -0.5, 1.65 + i * 1.5, 0.02, 26 + 20 * noise(i, 7), i + 9) }
    this.bias = 0
    this.flat(0, 0, w, d, 0, (x, y) => (y > 4.3 && y < 5.45 ? (Math.abs(y - 4.88) < 0.05 && Math.floor(x * 1.6) % 2 ? '#5b6161' : '#1c1f1f') : (y > 4.2 && y <= 4.3) || (y >= 5.45 && y < 5.52) ? T.curb : (Math.floor(x * 2) + Math.floor(y * 2)) % 2 ? '#3a4140' : '#343b3a'))
    this.wall('l', 0, w, d, -5, 0, (i, k) => (k > 3 ? T.curb : '#141616')); this.wall('r', 0, d, w, -5, 0, (i, k) => (k > 3 ? T.curb : '#101212'))
    const face = (name, x, y, z, more) => this.icon(name, x, y, z, more)
    const draw = [
      (x, y) => { this.box(x - 0.75, y - 0.1, x + 0.75, y + 0.1, 0, 21, (i, k) => (k > 18 ? '#7a452e' : (i + (k >> 2) * 3) % 7 === 0 || k % 4 === 0 ? '#5f381d' : '#8a5636'), '#5f381d', '#9a5b2e', null); face('posters', x - 0.35, y + 0.1, 2, { d: x + y + 0.2 }); face('posters', x + 0.45, y + 0.1, 2, { d: x + y + 0.9 }) },
      (x, y) => { this.box(x - 0.55, y - 0.12, x + 0.55, y + 0.1, 0, 34, (i, k) => (i < 1 || i > 15 || k < 3 || k > 31 ? '#4b5252' : k > 26 ? a : (k % 9 === 0 ? '#2b3950' : '#8fd0ea')), '#33393a', '#5b6161', null); face('heart', x + 0.1, y + 0.1, 7, { d: x + y + 0.8 }) },
      (x, y) => { this.box(x - 0.8, y - 0.75, x + 0.75, y - 0.45, 0, 20, (i, k) => (i < 1 || i > 23 || k < 2 || k > 18 ? '#5f381d' : k > 12 && i > 3 && i < 18 ? '#f4f1e8' : '#37783f'), '#5f381d', '#9a5b2e', null); this.box(x + 0.25, y - 0.3, x + 0.65, y, 0, 7, '#9a5b2e', '#5f381d', '#e08a3c', null); for (let i = 0; i < 4; i++) this.stamp(person({ id: 60 + i, mind: 3, back: true }), x - 0.7 + (i % 2) * 0.45, y + 0.3 + (i >> 1) * 0.42, 0) },
      (x, y) => { this.box(x - 0.1, y - 0.1, x + 0.05, y + 0.05, 0, 12, '#7b8080', '#4b5252', '#a9adac', null); this.box(x - 0.6, y - 0.12, x + 0.6, y + 0.08, 12, 23, (i, k) => (i < 1 || i > 17 || k < 1 || k > 9 ? '#c8cccb' : i > 2 && i < 12 && k > 3 && k < 6 ? '#8d9392' : '#f4f1e8'), '#8d9392', '#dfe2e1', null); face('search', x + 0.45, y + 0.12, 8, { d: x + y + 1 }) },
      (x, y) => { face('creators', x - 0.2, y - 0.1, 0); this.box(x + 0.2, y - 0.5, x + 0.9, y - 0.35, 0, 22, a, b, a, null) },
      (x, y) => { this.box(x - 0.6, y - 0.5, x + 0.6, y + 0.3, 0, 12, (i, k) => (k > 6 ? (i % 5 < 4 ? '#f4f1e8' : '#8d9392') : '#a03c3f'), (i, k) => (k > 6 ? '#c8cccb' : '#7a2d30'), '#5f381d', null); this.box(x - 0.72, y - 0.6, x + 0.72, y + 0.45, 19, 22, (i) => (i % 6 < 3 ? '#e4605e' : '#f4f1e8'), (i) => (i % 6 < 3 ? '#a03c3f' : '#a9adac'), '#c8cccb', null); face('press', x + 0.1, y - 0.1, 22, { d: x + y + 1 }) },
      (x, y) => { for (const q of [-0.6, 0.55]) this.box(x + q, y - 0.1, x + q + 0.12, y, 0, 19, '#7b8080', '#4b5252', '#a9adac', null); this.box(x - 0.85, y - 0.12, x + 0.85, y + 0.06, 17, 40, (i, k) => (i < 1 || i > 25 || k < 1 || k > 21 ? '#f4f1e8' : i > 19 ? b : a), '#8d9392', '#f4f1e8', null); face(this.sign, x - 0.1, y + 0.06, 13, { d: x + y + 1 }) },
      (x, y) => { this.box(x - 0.75, y - 0.35, x + 0.75, y, 0, 5, '#5b6161', '#33393a', '#7b8080', null); this.box(x - 0.8, y - 0.35, x + 0.8, y - 0.15, 7, 31, (i, k) => (i < 1 || i > 24 || k < 1 || k > 22 ? '#0d0e0e' : k > 17 ? '#2b3950' : k > 5 ? '#6cbb62' : '#37783f'), '#1b1e1e', '#4b5252', null); face('match', x, y - 0.1, 9, { d: x + y + 1 }); for (const q of [-0.8, 0.8]) { const [X, Y] = this.at(x + q, y - 0.3, 31); for (let i = -2; i < 3; i++) for (let j = 0; j < 3; j++) this.px(X + i, Y - j - 1, '#fff6da', x + y + 1) } },
    ]
    SPOTS.map((p, i) => [i, p]).sort((p, q) => p[1][0] + p[1][1] - q[1][0] - q[1][1]).forEach(([i, [x, y]]) => { this.dim = this.chans[i] ? 0 : 1; draw[i](x, y) })
    this.dim = 0
  }
  frame(g, t, dt, { minds = [1, 1, 1, 1], pace = 0.4, cheer = false } = {}) { // pace: how many people come because of all this, 0 to 1
    this.begin()
    const on = this.chans.flatMap((v, i) => (v ? [i] : [])), total = minds.reduce((p, q) => p + q, 0)
    for (let i = 0; i < 9; i++) { // people walk by; whoever is caught turns towards your shop with a heart
      const run = t * 0.055 * (1 + noise(i, 1) * 0.5) + i / 9, n = Math.floor(run), k = run - n, id = n * 9 + i, left = noise(id, 6) < 0.5
      let mind = 0, r = noise(id, 5) * total; while (mind < 3 && (r -= minds[mind]) > 0) mind++
      const x = left ? k * (this.w + 1) - 0.5 : (1 - k) * (this.w + 1) - 0.5, y = 4.5 + noise(id, 8) * 0.8, won = on.length && noise(id, 9) < 0.25 + pace * 0.7
      if (x < 0.05 || x > this.w - 0.1) continue
      this.stamp(person({ id, mind, step: Math.floor(t * 6) + i, mood: won && k > 0.4 ? 'happy' : '' }), x, y, 0, { d: x + y })
      if (won && k > 0.4 && k < 0.6) this.stamp(HEART, x, y, 15 + Math.round((k - 0.4) * 40), { d: 60 })
    }
    on.forEach((i, n) => { const [x, y] = SPOTS[i], k = (t * 0.5 + n * 0.31) % 1; if (k < 0.7) this.stamp(i % 3 ? HEART : SPARK, x + Math.sin(t * 2 + n) * 0.2, y, Math.round(34 + k * 18), { d: 90 }) })
    if (on.includes(4)) this.stamp(person({ id: 44, mind: 2, step: Math.floor(t * 3) % 2, mood: 'happy' }), 6.95, 3.35, 0)
    if (on.includes(2)) this.stamp(dotRows({ arms: Math.floor(t) % 3 ? 'point' : 'up', eyes: 'happy', mouth: Math.floor(t * 4) % 2 ? 'open' : 'smile' }), 0.95, 2.62, 0, { d: 5.2 })
    if (cheer) for (let i = 0; i < 10; i++) { const k = (t * 1.3 + i / 10) % 1; this.stamp(SPARK, noise(i, 3) * this.w, 1 + noise(i, 4) * 3, Math.round(k * 50), { d: 60 }) }
    this.show(g)
  }
}

// ---- Finance: a vault that fills up, a screen with the profit of the last days, and whoever wants to invest ------------------------------------------
export class Vault extends Room {
  constructor(W, H) { super(W, H, 7.2, 5.7, 46) }
  build() { // { hue, hour, piles: 0 to 40 bundles of S bills, days: [-1 to 1], guest: somebody wants to invest }
    this.shell((x, y) => ((Math.floor(x) + Math.floor(y)) % 2 ? '#23282b' : '#1e2326'), (i, k) => (k % 11 === 0 || (i + ((k / 11) | 0) * 9) % 18 === 0 ? '#2a3033' : '#343c40'), (i, k) => (k % 11 === 0 || (i + ((k / 11) | 0) * 9) % 18 === 0 ? '#333b3f' : '#3f484c'), 0)
    this.bias = -30
    // the vault's door on the left wall
    this.wall('r', 1.3, 3.5, 0.01, 4, 39, (i, k) => { const d = Math.hypot(i - 17, k - 17); return d < 16.5 && d > 14.5 ? '#c8cccb' : d <= 14.5 ? (Math.abs(d - 9) < 1 ? '#f4c64f' : (Math.abs(i - 17) < 1 || Math.abs(k - 17) < 1) && d > 3 && d < 9 ? '#dfe2e1' : d < 3 ? '#f4c64f' : i + k > 36 ? '#6b7374' : '#8d9596') : null })
    // the screen: what was left at the end of each day
    const days = this.days.slice(-12)
    this.wall('l', 0.9, 6.5, 0.01, 11, 40, (i, k, n, h) => {
      if (i < 1 || i > n - 2 || k < 1 || k > h - 2) return '#5b6161'
      const c = Math.floor((i - 4) / 7), v = days[c], mid = days.some((x) => x < 0) ? 9 : 3, y = k - mid
      if (y === 0 && i > 2 && i < n - 3) return '#5b6161'
      return v !== undefined && c >= 0 && (i - 4) % 7 < 5 && (v > 0 ? y > 0 && y <= Math.max(1, v * (h - mid - 5)) : y < 0 && -y <= -v * 7) ? (v < 0 ? '#f26d6d' : c === days.length - 1 ? '#00de62' : '#00994a') : '#0d1210'
    })
    this.bias = 0
    // bundles of S bills, the first ones at the back
    const [a] = ['#00de62']
    for (let n = 0; n < this.piles; n++) {
      const c = n % 20, z = Math.floor(n / 20) * 5, x = 1.2 + (c % 5) * 0.95, y = 1.55 + Math.floor(c / 5) * 0.72
      this.box(x, y, x + 0.72, y + 0.44, z, z + 5, (i, k) => (i > 4 && i < 8 ? '#f4f1e8' : k % 2 ? '#009a46' : '#00b850'), (i, k) => (k % 2 ? '#00753a' : '#008a42'), (p, q) => (p > 0.28 && p < 0.44 ? '#f4f1e8' : p < 0.05 || q < 0.05 ? '#7dffb4' : a), null)
    }
    this.box(6.15, 1.6, 6.85, 3.6, 0, 8, '#9a5b2e', '#5f381d', '#e08a3c', null) // the table where money is talked about
    this.plant(0.6, 5.1, 1.2); this.plant(6.8, 5.2, 0.9)
    if (this.guest) this.icon('case', 6.5, 2.2, 8, { d: 9 })
  }
  frame(g, t, dt, { flow = 0, guest = false, cheer = false } = {}) { // flow: -1 to 1, how much comes in (or goes out) every hour
    this.begin(); this.fly(dt, 1.3)
    if (t > (this.next || 0) && Math.abs(flow) > 0.02) { this.next = t + 0.9 - Math.abs(flow) * 0.75; if (this.loose.length < 24) this.loose.push({ t: 0, x: 1.4 + Math.random() * 4.4, y: 1.8 + Math.random() * 2.4, out: flow < 0 }) }
    for (const c of this.loose) { const k = c.t / 1.3, z = c.out ? 14 + k * 46 : 14 + (1 - k * k) * 46; this.stamp(Math.floor(c.t * 9 + c.x * 5) % 3 ? BILL : BILL2, c.x + Math.sin(c.t * 5 + c.x) * 0.1, c.y, Math.round(z), { d: 50 }) }
    this.stamp(dotRows({ arms: cheer ? 'up' : flow < 0 ? 'hips' : 'down', eyes: cheer ? 'happy' : flow < 0 ? 'worried' : 'n', look: Math.floor(t / 2) % 2 ? -1 : 1, blink: Math.floor(t * 5) % 19 === 0 }), 5.7, 4.75, cheer ? Math.round(Math.abs(Math.sin(t * 9)) * 4) : 0)
    if (guest) { this.stamp(person({ id: 71, apron: ['#2b3950', '#1d2739'], step: 0 }), 6.95, 2.9, 0, { d: 7.6 }); if (Math.floor(t * 2) % 2) this.stamp(BANG, 6.95, 2.9, 15, { d: 60 }) }
    this.show(g)
  }
}

// ---- Admin: the office. A desk for each department, the papers on one wall, the badges on the other -----------------------------------------------------
const DESKS = [[1.35, 1.75], [3.6, 1.75], [5.85, 1.75], [2.2, 3.95], [4.7, 3.95]]
export class Office extends Room {
  constructor(W, H) { super(W, H, 7.2, 5.7, 46) }
  build() { // { hue, hour, level: 0 to 6, team: [level of each head], papers: [0 none, 1 on its way, 2 done], badges: how many }
    const [a, b] = HUES[this.hue], fine = this.level
    const floor = [(x, y, X, Y) => (noise(X, Y, 2) < 0.06 ? '#2b2f2e' : '#25292a'), (x, y) => ((Math.floor(x * 2) + Math.floor(y * 2)) % 2 ? '#2a2f2e' : '#252a29'), (x) => (Math.floor(x * 5) % 2 ? '#5a3f2c' : '#523927'), (x) => (Math.floor(x * 5) % 2 ? '#6a4a33' : '#604330'), (x, y) => ((Math.floor(x) + Math.floor(y)) % 2 ? '#3b4448' : '#343c40'), (x, y) => ((Math.floor(x) + Math.floor(y)) % 2 ? '#454f54' : '#3b4448'), (x, y, X, Y) => (noise(X >> 1, Y, 4) < 0.08 ? '#8d9596' : '#59646a')][fine]
    this.shell(floor, (i, k) => (k < 5 && fine > 1 ? b : '#303635'), (i, k) => (k < 5 && fine > 1 ? a : '#3b4241'), 0)
    this.bias = -30
    const [p, q] = sky(this.hour)
    if (fine > 2) this.wall('r', 0.4, 5.4, 0.01, 21, 42, (i, k, n, h) => (i % 16 === 0 || k === 0 || k === h - 1 ? '#0d0e0e' : k > 11 ? q : p)) // a view
    this.papers.forEach((v, i) => this.wall('l', 0.5 + i * 0.92, 1.24 + i * 0.92, 0.01, 23, 36, (x, k, n, h) => (x < 1 || x > n - 2 || k < 1 || k > h - 2 ? (v === 2 ? '#f4c64f' : v ? '#8d9392' : '#4b5252') : v === 2 ? (k > 8 ? '#f4f1e8' : k === 7 || k === 5 ? '#8d9392' : x > 6 && x < 10 && k < 5 ? '#e4605e' : '#f4f1e8') : v ? '#5b6161' : '#262b2b')))
    if (fine < 3) for (let i = 0; i < 29; i++) { const c = i % 10, r = Math.floor(i / 10); this.wall('r', 0.7 + c * 0.45, 0.95 + c * 0.45, 0.01, 34 - r * 6, 38 - r * 6, i < this.badges ? '#f4c64f' : '#262b2b') } // a shelf for what you have achieved
    this.bias = 0
    DESKS.forEach(([x, y], i) => {
      const on = this.team[i] > 0
      this.dim = on ? 0 : 1
      this.box(x - 0.62, y - 0.05, x + 0.62, y + 0.45, 0, 8, (n, k) => (k > 6 ? '#e9e2c4' : on ? (n < 2 || n > 17 ? '#5f381d' : '#9a5b2e') : '#5b6161'), '#5f381d', '#e08a3c', null)
      this.box(x - 0.1, y + 0.12, x + 0.42, y + 0.24, 9, 17, '#33393a', '#1b1e1e', '#4b5252', null)
      this.dim = 0
    })
    for (let i = 0; i < Math.min(5, fine); i++) this.plant(...[[0.45, 5.2], [6.8, 5.2], [6.8, 0.5], [0.45, 0.55], [3.4, 5.35]][i], 1 + (i % 2) * 0.3)
    this.box(6.2, 4.1, 6.9, 4.7, 0, 12, '#7b8080', '#4b5252', '#a9adac') // the cabinet with the files
  }
  frame(g, t, dt, { cheer = false } = {}) {
    this.begin()
    const C = HUES[this.hue], looks = ['clip', 'horn', 'chart', 'wrench', 'heart']
    DESKS.forEach(([x, y], i) => {
      if (!this.team[i]) return
      this.stamp(person({ id: faceOf(i, this.who?.[i] || 0), apron: i ? null : C, mind: i === 4 ? 2 : -1, step: Math.floor(t * 4 + i * 1.7) % 5 === 0 ? 1 : 0, mood: cheer ? 'happy' : '' }), x - 0.3, y - 0.12, cheer ? Math.round(Math.abs(Math.sin(t * 9 + i)) * 4) : 2, { d: x + y - 0.75 })
      const [X, Y] = this.at(x - 0.1, y + 0.24, 16); for (let k = 0; k < 7; k++) if ((k + Math.floor(t * 3) + i) % 3) this.px(X + 1 + k, Y + 1 + (k >> 1) + (k % 3), '#00de62', x + y + 1)
      const s = (t * 0.33 + i * 0.21) % 1; if (s < 0.4) this.stamp(looks[i] === 'heart' ? HEART : SPARK, x - 0.3, y - 0.12, Math.round(18 + s * 26), { d: 60 })
    })
    this.papers.forEach((v, i) => { if (v === 1 && Math.floor(t * 2 + i) % 2) { const [X, Y] = this.at(0.87 + i * 0.92, 0.01, 30); for (let k = 0; k < 3; k++) this.px(X - 1 + k * 2, Y, '#f4c64f', 60) } })
    const walk = (t * 0.35) % 11, x = walk < 5.5 ? 0.9 + walk : 11.9 - walk // Dot looks after everybody
    this.stamp(dotRows({ walk: Math.floor(t * 5) % 2, look: walk < 5.5 ? 1 : -1, eyes: cheer ? 'happy' : 'n', arms: cheer ? 'up' : 'down' }), x, 3.02, 0, { d: x + 3.02 })
    this.show(g)
  }
}
