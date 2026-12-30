// startsy world: the drawing table. Everything stands on tiles seen from above: x runs to the lower right, y to the lower left, z up,
// one tile is 32 x 16 pixels. What never moves (houses, roads, machines) is drawn once, and every pixel remembers how far to the front
// it is; then people, cars and coins can be drawn on top many times a second and still walk behind a house. No images, no packages.
// Show every canvas with image-rendering: pixelated.
import { pixels } from './icons'

export const T = {
  ground: '#111313', path: '#1b1e1e', path2: '#191b1b', curb: '#2a2e2e', road: '#0c0d0d', dash: '#3a3e3e', zebra: '#474c4c', pool: '#262a28', roof: '#3a3f3f', left: '#2b2f2f', right: '#1e2121', edge: '#5b6161', dark: '#0d0e0e', lit: '#d9d2b4', warm: '#e9e2c4', tan: '#a49e86',
  dim: '#141616', ink: '#ffffff', soft: '#d4d4d4', mid: '#8a8f8f', low: '#5b6161', go: '#00de62', go2: '#00a84a', gold: '#f0bf45', gold2: '#8a6c22', alert: '#f26d6d', tree: '#2c322f',
}
// The colours a startup can have: [light, shade]
export const HUES = [['#00de62', '#00a84a'], ['#f4c64f', '#b27e2b'], ['#e4605e', '#a03c3f'], ['#8fd0ea', '#4583ad'], ['#f4f1e8', '#a9adac'], ['#e08a3c', '#9a5b2e'], ['#f2a7b0', '#b0636f'], ['#6cbb62', '#37783f']]
export const noise = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const known = {}
export const rgb = (c) => (known[c] ??= ((255 << 24) | (parseInt(c.slice(5, 7), 16) << 16) | (parseInt(c.slice(3, 5), 16) << 8) | parseInt(c.slice(1, 3), 16)) >>> 0)
const dimmed = (c, k) => { const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255, m = (r * 0.3 + g * 0.55 + b * 0.15) * 0.45 + 12, f = (v) => Math.round(v * 0.55 * (1 - k) + m * k); return ((255 << 24) | (f(b) << 16) | (f(g) << 8) | f(r)) >>> 0 } // not open yet: grey and dark
const val = (p, ...a) => (typeof p === 'function' ? p(...a) : p)
const GROUND = -1e8

export class Stage {
  constructor(W, H, ox = W / 2, oy = H / 2) {
    Object.assign(this, { W, H, ox: Math.round(ox), oy: Math.round(oy), base: new Uint32Array(W * H), deep: new Float32Array(W * H).fill(-1e9), buf: new Uint32Array(W * H), raw: null, live: false, sink: 0, bias: 0, dim: 0 })
    this.img = new ImageData(new Uint8ClampedArray(this.buf.buffer), W, H)
  }
  at(x, y, z = 0) { return [Math.round(this.ox + (x - y) * 16), Math.round(this.oy + (x + y) * 8 - (z > 0 ? Math.max(0, z - this.sink) : z))] }
  // d: how far to the front. While building, the last one wins; in a moving picture whatever is further to the front stays.
  px(X, Y, c, d = GROUND) {
    if (!c || X < 0 || Y < 0 || X >= this.W || Y >= this.H) return
    const i = (Y | 0) * this.W + (X | 0)
    if (!this.live) { this.base[i] = this.dim ? dimmed(typeof c === 'number' ? c : rgb(c), this.dim) : typeof c === 'number' ? c : rgb(c); this.deep[i] = d + this.bias } else if (d >= this.deep[i]) this.buf[i] = typeof c === 'number' ? c : rgb(c)
  }
  flat(x0, y0, x1, y1, z, paint) { // ground or roof: paint(x, y, X, Y)
    if (this.sink && z > 0) { z = Math.round(z - this.sink); if (z <= 0) return }
    const { ox, oy } = this, top = Math.max(0, this.at(x0, y0)[1] - z - 1), low = Math.min(this.H - 1, this.at(x1, y1)[1] - z + 1), l = Math.max(0, this.at(x0, y1)[0] - 1), r = Math.min(this.W - 1, this.at(x1, y0)[0] + 1)
    for (let Y = top; Y <= low; Y++) for (let X = l; X <= r; X++) { const u = (X + 0.5 - ox) / 16, v = (Y + 0.5 - oy + z) / 8, x = (u + v) / 2, y = (v - u) / 2; if (x >= x0 && x < x1 && y >= y0 && y < y1) this.px(X, Y, val(paint, x - x0, y - y0, X, Y), z > 0 ? x + y : GROUND) }
  }
  wall(side, a, b, c, z0, z1, paint) { // the two walls we can see: paint(column, height, columns, full height)
    const n = Math.round((b - a) * 16), [sx, sy] = side === 'l' ? this.at(a, c) : this.at(c, b), deep = Math.round(this.sink)
    for (let i = 0; i < n; i++) for (let h = deep ? Math.max(z0, deep) : z0; h < z1; h++) this.px(sx + i, sy + (side === 'l' ? i >> 1 : -((i + 1) >> 1)) - h + deep - 1, val(paint, i, h - z0, n, z1 - z0), side === 'l' ? a + i / 16 + c : c + b - i / 16)
  }
  box(x0, y0, x1, y1, z0, z1, l = T.left, r = T.right, t = T.roof, edge = T.edge) {
    this.wall('l', x0, x1, y1, z0, z1, l); this.wall('r', y0, y1, x1, z0, z1, r); this.flat(x0, y0, x1, y1, z1, t)
    if (edge) { this.wall('l', x0, x1, y1, z1, z1 + 1, edge); this.wall('r', y0, y1, x1, z1, z1 + 1, edge) }
  }
  // A picture standing upright: rows of colours, its feet in the middle of the lowest row
  stamp(rows, x, y, z = 0, { d = x + y, scale = 1, dx = 0, dy = 0 } = {}) {
    const [X, Y] = this.at(x, y, z)
    this.put(rows, X - Math.floor((rows[0].length * scale) / 2) + dx, Y - rows.length * scale + dy, d, scale)
  }
  put(rows, X, Y, d = 1e9, scale = 1) { // the same, by its top left corner in pixels
    for (let j = 0; j < rows.length; j++) { const row = rows[j]; for (let i = 0; i < row.length; i++) if (row[i]) for (let b = 0; b < scale; b++) for (let a = 0; a < scale; a++) this.px(X + i * scale + a, Y + j * scale + b, row[i], d) }
  }
  icon(name, x, y, z = 0, opts) { this.stamp(pixels(name), x, y, z, opts) }
  // The light of the hour: noon is bright, morning and evening are warm, the night is the night
  light(hour) {
    const lut = lutOf(hour), a = this.base, from = (this.raw ||= a.slice())
    for (let i = 0; i < a.length; i++) a[i] = under(from[i], lut)
  }
  begin() { this.buf.set(this.base); this.live = true }
  show(g) { g.putImageData(this.img, 0, 0) }
}
const HOURS = [[0, 1, 0.92, 0.98, 1.1], [5, 1, 0.95, 0.98, 1.08], [7, 0.8, 1.08, 1, 0.94], [9, 0.68, 1.02, 1.02, 0.98], [13, 0.64, 1, 1.02, 1], [16, 0.68, 1.03, 1.01, 0.95], [18, 0.78, 1.16, 0.98, 0.84], [20, 0.95, 1.02, 0.97, 1.02], [24, 1, 0.92, 0.98, 1.1]]
function lightAt(h) { let i = 1; while (HOURS[i][0] < h) i++; const [a, ...p] = HOURS[i - 1], [b, ...q] = HOURS[i], k = (h - a) / (b - a); return p.map((v, n) => v + (q[n] - v) * k) }
export const lit = (hour) => lightAt(hour)
export const lutOf = (hour) => { const [gamma, ...tint] = lightAt(hour); return tint.map((k) => Uint8Array.from({ length: 256 }, (_, v) => Math.min(255, Math.round(255 * (v / 255) ** gamma * k)))) }
const under = (c, lut) => ((c & 0xff000000) | (lut[2][(c >> 16) & 255] << 16) | (lut[1][(c >> 8) & 255] << 8) | lut[0][c & 255]) >>> 0
export const toner = (hour) => { const lut = lutOf(hour), known = new Map(); return (c) => { let v = known.get(c); if (v === undefined) known.set(c, (v = under(typeof c === 'number' ? c : rgb(c), lut))); return v } } // one colour in that light, each worked out once
export const isDark = (hour) => hour < 6.5 || hour >= 18.5

// Something drawn with boxes, kept as rows of colours, so that it can move: a car, a drone
const kept = new Map()
export function asRows(key, W, H, draw) {
  if (!kept.has(key)) { const S = new Stage(W, H, W / 2, H - 6); draw(S); kept.set(key, Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => S.base[y * W + x] || null))) }
  return kept.get(key)
}

// ---- people: a small square, like Dot, with a face, clothes and legs. The same number always gives the same person. -----------------------
const SKIN = ['#f0c493', '#dba36c', '#b97b4e', '#8a5636'], HAIR = ['#1b1e1e', '#33241b', '#4d3320', '#26282c'], SHIRT = ['#4583ad', '#e4605e', '#f4c64f', '#f4f1e8', '#6cbb62', '#f2a7b0', '#e08a3c', '#8fd0ea'], LEGS = ['#2b3950', '#4b5252', '#5f381d', '#3a3f3f']
// mind: 0 looks at the price (a shopping bag), 1 compares (glasses), 2 follows the trend (headphones), 3 wants to trust (grey hair, a shawl); apron: works for somebody with these colours
export function person({ id = 1, step = 0, mind = -1, apron = null, mood = '', carry = false, back = false }) {
  step %= 4 // four pictures are a walk. Without this every step of everybody was kept for good, and a phone ran out of memory after some hours
  const key = [id, step, mind, apron, mood, carry, back].join()
  if (kept.has(key)) return kept.get(key)
  if (kept.size > 2500) kept.clear() // a game that is open all day meets thousands of people
  const n = (k) => noise(id, k, 5), skin = SKIN[Math.floor(n(1) * 4)], hair = mind === 3 ? '#b9bdbd' : HAIR[Math.floor(n(2) * 4)], shirt = apron ? apron[0] : SHIRT[Math.floor(n(3) * 8)], shade = apron ? apron[1] : null, legs = LEGS[Math.floor(n(4) * 4)], long = n(5) < 0.45, k = '#0d0e0e'
  const g = Array.from({ length: 12 }, () => Array(9).fill(null)), r = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (g[y + j]) g[y + j][x + i] = c }
  const up = step % 2 // the whole body bobs a little while walking
  r(1, up, 6, 2, hair); r(1, 2 + up, 6, 3, skin); r(1, 2 + up, 1, long ? 4 : 1, hair); r(6, 2 + up, 1, long ? 4 : 1, hair)
  if (back) r(1, 1 + up, 6, 4, hair); else if (mood === 'happy') { r(2, 3 + up, 1, 1, k); r(5, 3 + up, 1, 1, k); r(3, 4 + up, 2, 1, '#a03c3f') } else { r(2, 3 + up, 1, 1, k); r(5, 3 + up, 1, 1, k) }
  r(1, 5 + up, 6, 4, shirt); if (shade) { r(6, 5 + up, 1, 4, shade); r(2, 6 + up, 4, 3, '#f4f1e8') } else r(6, 5 + up, 1, 4, '#1b1e1e')
  if (!shade) for (let j = 0; j < 4; j++) g[5 + up + j][6] = darker(shirt)
  if (mind === 1 && !back) { r(2, 3 + up, 1, 1, '#ffffff'); r(3, 3 + up, 2, 1, k); r(5, 3 + up, 1, 1, '#ffffff') }
  if (mind === 2) { r(0, 2 + up, 1, 2, '#e4605e'); r(7, 2 + up, 1, 2, '#e4605e'); r(1, up, 6, 1, '#e4605e') }
  if (mind === 3) r(1, 5 + up, 6, 1, '#a03c3f')
  if (mind === 0 || carry) r(7, 7 + up, 2, 3, mind === 0 ? '#dccba2' : '#9a5b2e')
  const a = step % 4 < 2
  r(2, 9 + up, 1, a ? 2 : 3 - up, legs); r(5, 9 + up, 1, a ? 3 - up : 2, legs)
  kept.set(key, g)
  return g
}
const darker = (c) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.74).toString(16).padStart(2, '0')).join('')
const PAL = { 1: '#f4f1e8', 2: '#0d0e0e', g: '#00de62', G: '#009a46', b: '#9a5b2e', B: '#5f381d', p: '#f2a7b0', w: '#f4f1e8', s: '#a9adac', o: '#e08a3c', O: '#9a5b2e', r: '#e4605e' }
const small = (s, c) => s.split('/').map((r) => [...r].map((v) => (v === '1' ? c || PAL[1] : PAL[v] || null)))
export const BILL = small('GGGGGGGGG/Gggwwwggg/Gggwggggg/Gggwwwggg/Gggggwggg/Gggwwwggg/GGGGGGGGG'), BILL2 = small('GGGGG/GgwgG/GgwgG/GgwgG/GgwgG/GgwgG/GGGGG') // an S bill, and one turning in the air
export const COW = [small('.........2.2/.ssss...www/wwwbbwwwwww/wwwbbwwww2w/wwwwwwwwwpp/.w.w..w.w../.w.w..w.w..'), small('.........2.2/.ssss...www/wwwbbwwwwww/wwwbbwwww2w/wwwwwwwwwpp/..ww..ww.../..ww..ww...')]
export const DOG = [small('.....o./o...oo2/oooooo./.ooooo./.o..o../.o..o..'), small('.....o./o...oo2/oooooo./.ooooo./..oo.../..oo...')]
export const HEART = small('0101/1111/0110', '#e4605e'), BANG = small('1/1/1/0/1', '#f26d6d'), NOTE = small('0110/0101/0100/1100', '#f4f1e8'), PUFF = small('0110/1111/0110', '#5b6161'), SPARK = small('010/111/010', '#fff0c2')
