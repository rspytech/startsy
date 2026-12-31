// What homes, islands and gifts are put together from: windows, roofs, trees, pools, people. 16 units are one tile of the city, a floor is about 12 high.
import { Vox, mat } from './voxel.mjs'

export const C = {
  PAINT: mat('#ffffff', { paint: 1, gloss: 0.2 }), TONE: mat('#ffffff', { paint: 0.66 }), WHITE: mat('#f1f1ec', { gloss: 0.1 }), CREAM: mat('#ece0c4'), SAND: mat('#dcc79a'), OCHRE: mat('#d9b27a'), STONE: mat('#b9b6aa'), STONE2: mat('#a19e93'), GREY: mat('#8d9292'), DARK: mat('#3a4043', { gloss: 0.2 }), BLACK: mat('#1d2021', { gloss: 0.3 }), BRICK: mat('#b0604a'), BRICK2: mat('#97503d'), PINK: mat('#dba183'), PINK2: mat('#c98b6d'),
  PANE: mat('#2c4350', { gloss: 0.85, glass: 1, pane: 1 }), GLASS: mat('#2c4350', { gloss: 0.85, glass: 1 }), CLEAR: mat('#9cc7d4', { gloss: 0.9, glass: 1 }), LAMP: mat('#fff0c0', { glow: 1.05, pane: 1 }), CHROME: mat('#d5dadb', { gloss: 0.9 }), STEEL: mat('#8c9394', { gloss: 0.5 }), GOLD: mat('#e2b64a', { gloss: 0.8 }),
  WOOD: mat('#a8733f'), WOOD2: mat('#875a2f'), DARKWOOD: mat('#5c3d26'), TEAK: mat('#c08a52'), TEAK2: mat('#9d6c3c'), STRAW: mat('#d0ab69'), STRAW2: mat('#ab874a'), GRASS: mat('#69ad5b'), GRASS2: mat('#5da151'), GRASS3: mat('#7bbb68'), LEAF: mat('#4d9450'), LEAF2: mat('#3d7d45'), LEAF3: mat('#68ad58'), PATH: mat('#cbbf9f'), PATH2: mat('#b9ac8a'), PAVE: mat('#bdbcb2'), PAVE2: mat('#aaa99f'), ROAD: mat('#62686a'), EARTH: mat('#8a6844'), WATER: mat('#46b4ca', { gloss: 0.8 }), WATER2: mat('#8edbe5', { gloss: 0.8 }), TILE: mat('#e8f3f2', { gloss: 0.4 }), CLOTH: mat('#f7f5ec'), RED: mat('#d9534f'), YELLOW: mat('#f0bf45'), BLUE: mat('#5aa2cf'), ORANGE: mat('#e5823a'), ROSE: mat('#ef9aa8'), SKIN: mat('#b57f58'), HAIR: mat('#2a211d'),
}
export const LOT = 77 // the side of a lot: 4.8 tiles
export const noise = (a, b = 0, c = 0) => { let h = Math.imul(a + 1013, 374761393) + Math.imul(b + 71, 668265263) + Math.imul(c + 5, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const at = (v, n = 1) => Math.floor(v * n)
export const grass = (x, y) => { const n = noise(at(x, 1.2), at(y, 1.2)); return n > 0.985 ? (noise(at(x), at(y), 3) > 0.5 ? C.CLOTH : C.YELLOW) : n > 0.8 ? C.GRASS3 : n > 0.45 ? C.GRASS : C.GRASS2 }
export const slabs = (size = 5, a = C.PAVE, b = C.PAVE2) => (x, y) => ((x % size) < 0.45 || ((y + (at(x / size) % 2) * size * 0.5) % size) < 0.45 ? b : a)
export const gravel = (x, y) => (noise(at(x, 1.5), at(y, 1.5)) > 0.6 ? C.PATH2 : C.PATH)
export const planks = (x, y) => (Math.abs(((y * 0.5) % 1) - 0.5) > 0.42 ? C.TEAK2 : C.TEAK)
export const bricks = (u, h, a = C.BRICK, b = C.BRICK2) => ((h % 1.6) < 0.4 || ((u + (at(h / 1.6) % 2) * 1.6) % 3.2) < 0.4 ? b : a)

export class Lot extends Vox {
  constructor(q, H, L = LOT, B = LOT) { super(L, B, H, q) }
  ground(paint, x0 = 0, y0 = 0, x1 = this.size[0], y1 = this.size[1], z = 1) { return this.fill(x0, y0, 0, x1, y1, z, (x, y) => (typeof paint === 'function' ? paint(x, y) : paint)) }
  // land: f(x, y) gives [how high, what it is made of at (z)] for every column, or nothing
  land(f) { const { q, g, n: [a, b, c] } = this; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const v = f((i + 0.5) / q, (j + 0.5) / q); if (!v) continue; const top = Math.min(c, Math.max(1, Math.round(v[0] * q))); for (let k = 0; k < top; k++) g[(k * b + j) * a + i] = typeof v[1] === 'function' ? v[1]((k + 0.5) / q) : v[1] } return this }
  // along one of the two walls one sees: 'f' looks to the lower left (a runs along x), 'r' to the lower right (a runs along y); d is how deep behind the wall, below zero in front of it
  wall(side, p, a0, d0, z0, a1, d1, z1, f) { const g = typeof f === 'function' ? f : () => f; return side === 'f' ? this.fill(a0, p - d1, z0, a1, p - d0, z1, (x, y, z) => g(x, p - y, z)) : this.fill(p - d1, a0, z0, p - d0, a1, z1, (x, y, z) => g(y, p - x, z)) }
  win(side, p, a, z, w, h, { frame = C.WHITE, sill = C.WHITE, lit = 1, cross = 1, shutters, box, arch, curtain, deep = 1, hood } = {}) {
    const pane = lit ? C.PANE : C.GLASS, m = a + w / 2, inside = (u, k) => !arch || k < z + h - w / 2 || Math.hypot(u - m, k - (z + h - w / 2)) < w / 2
    this.wall(side, p, a, 0, z, a + w, deep + 0.8, z + h, (u, d, k) => (!inside(u, k) ? undefined : d < deep ? 0 : u < a + 0.5 || u > a + w - 0.5 || k < z + 0.5 || k > z + h - 0.5 || !inside(u - 0.5, k + 0.4) || !inside(u + 0.5, k + 0.4) || (cross && Math.abs(u - m) < 0.27) || (cross > 1 && Math.abs(k - z - h * 0.62) < 0.27) ? frame : curtain && k > z + h * 0.25 && (u - a < 1.5 || a + w - u < 1.5) ? C.CREAM : pane))
    if (sill) this.wall(side, p, a - 0.5, -0.6, z - 0.7, a + w + 0.5, 0.2, z, sill)
    if (hood) this.wall(side, p, a - 0.6, -0.7, z + h, a + w + 0.6, 0.2, z + h + 0.8, hood)
    if (shutters) for (const s of [a - 2.1, a + w + 0.2]) this.wall(side, p, s, -0.45, z, s + 1.9, 0.1, z + h, (u, d, k) => (((k * 1.4) % 1) < 0.25 ? C.TONE : shutters))
    if (box) { this.wall(side, p, a - 0.2, -1.9, z - 1.4, a + w + 0.2, -0.2, z - 0.1, box); this.wall(side, p, a, -2, z - 0.1, a + w, -0.3, z + 1.3, (u, d, k) => (noise(at(u, 1.4), at(k, 1.4), at(d)) > 0.45 ? (noise(at(u, 1.4), at(k), 9) > 0.55 ? C.ROSE : C.LEAF) : undefined)) }
    return this
  }
  door(side, p, a, z, w, h, { leaf = C.PAINT, frame = C.WHITE, two, steps = 0, glass } = {}) {
    this.wall(side, p, a - 0.7, -0.35, z, a + w + 0.7, 0.4, z + h + 0.7, frame)
    this.wall(side, p, a, -0.4, z, a + w, 1.4, z + h, (u, d, k) => (d < 0.6 ? 0 : two && Math.abs(u - a - w / 2) < 0.25 ? C.DARK : glass || k > z + h * 0.62 ? (Math.abs(((u - a) % 1.8) - 0.9) < 0.72 && k < z + h - 0.6 && k > z + (glass ? 0.8 : h * 0.66) ? C.PANE : leaf) : Math.abs(k - z - h * 0.5) < 0.35 && Math.abs(u - a - (two ? w * 0.42 : w * 0.82)) < 0.35 ? C.GOLD : leaf))
    for (let n = 0; n < steps; n++) this.wall(side, p, a - 1.5 - n * 0.9, -(n + 1) * 1.7, 1, a + w + 1.5 + n * 0.9, -n * 1.7 - 0.2, z - (n * (z - 1)) / steps, C.STONE)
    return this
  }
  balcony(side, p, a, z, w, deep, { slab = C.WHITE, bars = C.DARK, glass, plants = 0, laundry, chair } = {}) {
    this.wall(side, p, a, -deep, z - 1, a + w, 0, z, slab)
    const edge = (u, d, t) => u < a + t || u > a + w - t || d < -deep + t
    this.wall(side, p, a, -deep, z, a + w, 0, z + 4.4, (u, d, k) => (!edge(u, d, 0.5) ? undefined : k > z + 3.8 ? bars : glass ? glass : Math.abs(((u < a + 0.5 || u > a + w - 0.5 ? d : u) * 0.55 + 40) % 1 - 0.5) < 0.17 ? bars : undefined))
    for (let n = 0; n < plants; n++) { const u = a + 1.8 + n * 2.6; this.wall(side, p, u - 0.8, -deep + 0.7, z, u + 0.8, -deep + 2.2, z + 1.5, C.BRICK); this.wall(side, p, u - 1.3, -deep + 0.3, z + 1.5, u + 1.3, -deep + 2.7, z + 4.4, (q, d, k) => (noise(at(q, 1.5), at(k, 1.5), at(d, 1.5) + n) > 0.35 ? (noise(at(q, 1.5), at(k, 1.5), 4) > 0.8 ? C.ROSE : C.LEAF3) : undefined)) }
    if (laundry) this.wall(side, p, a + 1, -deep + 1.2, z + 3.4, a + w - 1, -deep + 1.6, z + 7.4, (u, d, k) => (k > z + 7.1 ? C.DARK : ((u - a) % 2.8) < 2.2 && k > z + 4 + 1.4 * noise(at((u - a) / 2.8), 7) ? [C.CLOTH, C.BLUE, C.ROSE, C.YELLOW][at(noise(at((u - a) / 2.8), z) * 4)] : undefined))
    if (chair) { this.wall(side, p, a + w - 4.2, -deep + 1.4, z, a + w - 1.8, -deep + 3.8, z + 1.8, C.WOOD); this.wall(side, p, a + w - 2.4, -deep + 1.4, z + 1.8, a + w - 1.8, -deep + 3.8, z + 3.8, C.WOOD) }
    return this
  }
  // a roof of tiles over a rectangle; ridge: how long the ridge is compared to the building (1 a gable, less: slanted on all sides); along: which way it runs
  roof(x0, y0, x1, y1, z, h, { over = 2, ridge = 1, along = 'x', tile = C.PAINT, tile2 = C.TONE, gable = C.WHITE } = {}) {
    const [a0, a1, b0, b1] = along === 'x' ? [x0, x1, y0, y1] : [y0, y1, x0, x1], mid = (b0 + b1) / 2, half = (b1 - b0) / 2 + over, slope = h / half, end = ridge === 1 ? Infinity : h / (((1 - ridge) * (a1 - a0)) / 2 + over)
    this.fill(x0 - over, y0 - over, z - 0.6, x1 + over, y1 + over, z + h + 1.6, (x, y, k) => {
      const [a, b] = along === 'x' ? [x, y] : [y, x], d1 = half - Math.abs(b - mid), d2 = Math.min(a - a0 + over, a1 + over - a), by1 = d1 * slope <= d2 * end, t = by1 ? d1 * slope : d2 * end, run = (by1 ? d1 : d2) * 0.62, row = at(run), side = by1 ? a : b
      const top = z + t + 0.55 * (1 - (run - row)) + (ridge === 1 && d1 > half - 0.7 ? 0.7 : 0)
      if (k > top || k < z - 0.5) return
      if (k > top - 1.5) { const u = side * 0.5 + (row % 2) * 0.5; return Math.min(d1, d2) < 0.5 && k < z + 0.6 ? C.WHITE : u - at(u) < 0.14 ? tile2 : noise(at(u), row, at(z)) > 0.72 ? tile2 : tile }
      return ridge === 1 && (a < a0 || a > a1) ? undefined : ridge === 1 ? gable : 0
    })
    return this
  }
  chimney(x, y, z, h, m = 0) { this.fill(x, y, z, x + 4, y + 4, z + h, (a, b, k) => m || bricks(a + b, k)); this.fill(x - 0.5, y - 0.5, z + h, x + 4.5, y + 4.5, z + h + 1, C.STONE); for (const s of [1.2, 2.8]) this.fill(x + s - 0.7, y + 1.3, z + h + 1, x + s + 0.7, y + 2.7, z + h + 2.6, C.BRICK); return this }
  tree(x, y, r = 6, tall = 9, z = 1, kind = 0) {
    this.rod([x, y, z], [x + 0.4, y, z + tall], r * 0.14 + 0.3, C.DARKWOOD); this.rod([x, y, z + tall * 0.6], [x + r * 0.4, y - r * 0.2, z + tall + 1], 0.45, C.DARKWOOD)
    const leaf = (a, b, k) => { const n = noise(at(a, 0.9), at(b, 0.9), at(k, 0.9)); return n < 0.13 ? undefined : n > 0.94 && kind ? [C.ROSE, C.ORANGE, C.YELLOW][kind - 1] : n > 0.66 ? C.LEAF3 : n > 0.36 ? C.LEAF : C.LEAF2 }
    const top = z + tall + r * 0.45
    this.lump(x, y, top, r, r, r * 0.82, leaf); this.lump(x - r * 0.45, y + r * 0.35, top - r * 0.25, r * 0.66, r * 0.66, r * 0.55, leaf); this.lump(x + r * 0.5, y + r * 0.2, top - r * 0.1, r * 0.62, r * 0.62, r * 0.56, leaf); this.lump(x - r * 0.1, y - r * 0.2, top + r * 0.42, r * 0.66, r * 0.66, r * 0.55, leaf)
    return this
  }
  palm(x, y, tall = 20, z = 1, lean = 2, r = 8) {
    let px = x, py = y; for (let n = 1; n <= 8; n++) { const t = n / 8, a = x + lean * t * t, b = y + lean * 0.3 * t * t; this.rod([px, py, z + tall * (t - 1 / 8)], [a, b, z + tall * t], 0.95 - 0.35 * t, n % 2 ? C.WOOD : C.WOOD2); px = a; py = b }
    const top = z + tall
    for (let n = 0; n < 10; n++) { const w = (n / 10) * 6.2832 + x, up = n % 2 ? 0.42 : 0.16; let last = [px, py, top]; for (let k = 1; k <= 7; k++) { const t = k / 7, s = r * t, now = [px + Math.cos(w) * s, py + Math.sin(w) * s, top + r * (up * t * 1.7 - t * t * 0.78)]; this.rod(last, now, 0.34, C.LEAF2); for (const e of [-1, 1]) this.rod(now, [now[0] - Math.sin(w) * e * 2.1 * (1.15 - t * 0.7) + Math.cos(w) * 0.8, now[1] + Math.cos(w) * e * 2.1 * (1.15 - t * 0.7) + Math.sin(w) * 0.8, now[2] - 1.3], 0.36, n % 3 ? C.LEAF3 : C.LEAF); last = now } }
    for (const [a, b] of [[0.9, 0.3], [-0.5, 0.9], [0.2, -0.9]]) this.lump(px + a, py + b, top - 0.9, 0.75, 0.75, 0.75, C.WOOD2)
    return this
  }
  hedge(x0, y0, x1, y1, h = 4, z = 1) { return this.fill(x0, y0, z, x1, y1, z + h, (x, y, k) => { const n = noise(at(x, 1.1), at(y, 1.1), at(k, 1.1)), e = Math.min(x - x0, x1 - x, y - y0, y1 - y, z + h - k); return e < 0.6 && n < 0.2 ? undefined : n > 0.7 ? C.LEAF3 : n > 0.35 ? C.LEAF : C.LEAF2 }) }
  bush(x, y, r = 2.4, z = 1, bloom = 0) { return this.lump(x, y, z + r * 0.6, r, r, r * 0.9, (a, b, k) => { const n = noise(at(a, 1.2), at(b, 1.2), at(k, 1.2)); return n < 0.12 ? undefined : bloom && n > 0.76 ? bloom : n > 0.55 ? C.LEAF3 : C.LEAF }) }
  bed(x0, y0, x1, y1, z = 1) { this.fill(x0, y0, z, x1, y1, z + 0.5, C.EARTH); return this.fill(x0 + 0.4, y0 + 0.4, z + 0.5, x1 - 0.4, y1 - 0.4, z + 2.6, (x, y, k) => { const n = noise(at(x, 0.9), at(y, 0.9)), h = 0.6 + n * 1.5; return k > z + 0.5 + h ? undefined : k > z + h - 0.2 && noise(at(x, 0.9), at(y, 0.9), 2) > 0.4 ? [C.ROSE, C.YELLOW, C.RED, C.CLOTH, C.ORANGE][at(noise(at(x, 0.9), at(y, 0.9), 5) * 5)] : C.LEAF3 }) }
  fence(x0, y0, x1, y1, h = 4, m = C.WHITE, z = 1) { const along = Math.abs(x1 - x0) > Math.abs(y1 - y0); return this.fill(Math.min(x0, x1), Math.min(y0, y1), z, Math.max(x0, x1) + (along ? 0 : 0.6), Math.max(y0, y1) + (along ? 0.6 : 0), z + h, (x, y, k) => { const u = ((along ? x : y) * 0.5) % 1; return (u < 0.52 && k < z + h - (Math.abs(u - 0.26) > 0.15 ? 0.5 : 0)) || Math.abs(k - z - h * 0.3) < 0.3 || Math.abs(k - z - h * 0.7) < 0.3 ? m : undefined }) }
  pool(x0, y0, x1, y1, { round, z = 1, rim = C.TILE } = {}) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = Math.min(x1 - x0, y1 - y0) / 2, out = (x, y, g) => { const e = round ? Math.max(0, Math.abs(x - mx) - (x1 - x0) / 2 + r) : 0, f = round ? Math.max(0, Math.abs(y - my) - (y1 - y0) / 2 + r) : 0; return round ? Math.hypot(e, f) > r + g : x < x0 - g || x > x1 + g || y < y0 - g || y > y1 + g }; return this.fill(x0 - 1.4, y0 - 1.4, z - 1, x1 + 1.4, y1 + 1.4, z + 0.5, (x, y, k) => (out(x, y, 1.2) ? undefined : out(x, y, 0) ? rim : k > z - 0.5 ? 0 : Math.sin(x * 0.9 + Math.sin(y * 0.8) * 1.6) + Math.sin(y * 1.1 - x * 0.35) > 1.05 ? C.WATER2 : C.WATER)) }
  lounger(x, y, z = 1, m = C.CLOTH, turn = 0) { const f = (a0, b0, c0, a1, b1, c1, p) => (turn ? this.fill(x + b0, y + a0, z + c0, x + b1, y + a1, z + c1, p && ((u, v, k) => p(v - y, k - z))) : this.fill(x + a0, y + b0, z + c0, x + a1, y + b1, z + c1, p && ((u, v, k) => p(u - x, k - z)))); f(0, 0, 0.4, 7, 2.6, 1, () => C.WOOD2); f(0, 0, 1, 7, 2.6, 1.6, () => m); return f(0, 0, 1.6, 2.6, 2.6, 4, (a, k) => (k - 1.4 < (2.6 - a) * 0.95 && k - 1.4 > (1.8 - a) * 0.95 ? m : undefined)) }
  parasol(x, y, z = 1, r = 4.6, tall = 8) { this.rod([x, y, z], [x, y, z + tall], 0.25, C.WOOD); return this.fill(x - r, y - r, z + tall - 2.4, x + r, y + r, z + tall + 1, (a, b, k) => { const d = Math.hypot(a - x, b - y); return d < r && Math.abs(k - (z + tall + 0.4 - d * 0.5)) < 0.4 ? (at((Math.atan2(b - y, a - x) / Math.PI) * 4 + 8) % 2 ? C.PAINT : C.CLOTH) : undefined }) }
  lamp(x, y, tall = 9, z = 1) { this.rod([x, y, z], [x, y, z + tall], 0.35, C.DARK); this.fill(x - 0.7, y - 0.7, z, x + 0.7, y + 0.7, z + 1, C.DARK); this.fill(x - 0.9, y - 0.9, z + tall, x + 0.9, y + 0.9, z + tall + 2, C.LAMP); return this.fill(x - 1.2, y - 1.2, z + tall + 2, x + 1.2, y + 1.2, z + tall + 2.6, C.DARK) }
  bench(x, y, z = 1, turn = 0) { const [w, d] = turn ? [2.4, 7] : [7, 2.4]; this.fill(x, y, z + 1.4, x + w, y + d, z + 2, C.WOOD); this.fill(x, y, z + 2, turn ? x + 0.6 : x + w, turn ? y + d : y + 0.6, z + 4, C.WOOD); return this.fill(x + 0.4, y + 0.4, z, x + w - 0.4, y + d - 0.4, z + 1.4, (a, b) => { const u = turn ? b - y : a - x; return u < 1.4 || u > 5.6 ? C.DARK : undefined }) }
  person(x, y, z = 1, shirt = C.BLUE, tall = 1, legs = C.DARK) { const s = tall; this.fill(x - 0.9 * s, y - 0.7 * s, z, x + 0.9 * s, y + 0.7 * s, z + 3.4 * s, (a) => (Math.abs(a - x) < 0.18 ? undefined : legs)); this.fill(x - 1.3 * s, y - 0.8 * s, z + 3.4 * s, x + 1.3 * s, y + 0.8 * s, z + 7 * s, shirt); this.fill(x - 1 * s, y - 1 * s, z + 7 * s, x + 1 * s, y + 1 * s, z + 9.4 * s, (a, b, k) => (k > z + 8.7 * s || (b < y - 0.2 && k > z + 7.6 * s) || (a < x - 0.5 && k > z + 7.8 * s) ? C.HAIR : C.SKIN)); return this }
  dome(x, y, z, r, h, m, rib = m, n = 16) { return this.fill(x - r, y - r, z, x + r, y + r, z + h, (a, b, k) => { const d = Math.hypot(a - x, b - y), e = r * Math.sqrt(Math.max(0, 1 - ((k - z) / h) ** 2)); if (d > e || d < e - 2.2) return; const u = (Math.atan2(b - y, a - x) / 6.2832) * n + n; return u - at(u) < 0.2 ? rib : m }) }
  pillar(x, y, z, h, r = 1, m = C.WHITE) { this.fill(x - r, y - r, z, x + r, y + r, z + h, (a, b) => (Math.hypot(a - x, b - y) < r ? m : undefined)); this.fill(x - r - 0.4, y - r - 0.4, z, x + r + 0.4, y + r + 0.4, z + 0.8, m); return this.fill(x - r - 0.5, y - r - 0.5, z + h - 1, x + r + 0.5, y + r + 0.5, z + h, m) }
  tank(x, y, z, r = 3, h = 6, m = C.BLACK) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.fill(x + a * r * 0.6 - 0.4, y + b * r * 0.6 - 0.4, z, x + a * r * 0.6 + 0.4, y + b * r * 0.6 + 0.4, z + 2, C.STEEL); return this.fill(x - r, y - r, z + 2, x + r, y + r, z + 2 + h, (a, b, k) => { const d = Math.hypot(a - x, b - y); return d < r - (((k - z) * 0.8) % 1 < 0.3 ? 0.3 : 0) && d < r - Math.max(0, k - z - h) * 0.9 ? m : undefined }) }
  aerial(x, y, z, s = 1) { this.rod([x, y, z], [x, y, z + 3 * s], 0.25, C.STEEL); return this.fill(x - 2 * s, y - 2 * s, z + 2 * s, x + 2 * s, y + 2 * s, z + 6.4 * s, (a, b, k) => { const p = (a - x) * 0.6 + (b - y) * 0.6 + (k - z - 4 * s) * 0.5, d = Math.hypot(a - x, b - y, k - z - 4 * s); return d < 2.3 * s && Math.abs(p - d * d * 0.09) < 0.35 ? C.WHITE : undefined }) }
  cooler(side, p, a, z) { this.wall(side, p, a, -2, z, a + 4.2, 0, z + 3.2, C.WHITE); return this.wall(side, p, a + 0.6, -2.1, z + 0.4, a + 3.4, -1.9, z + 2.8, (u, d, k) => { const r = Math.hypot(u - a - 2, k - z - 1.6); return r < 1.2 ? (r < 0.4 || at(r * 4) % 2 ? C.DARK : C.GREY) : undefined }) }
  flag(x, y, z, tall = 14, m = C.PAINT) { this.rod([x, y, z], [x, y, z + tall], 0.3, C.CHROME); this.lump(x, y, z + tall + 0.5, 0.6, 0.6, 0.6, C.GOLD); return this.fill(x, y - 1.6, z + tall - 5, x + 8, y + 1.6, z + tall - 0.4, (a, b, k) => (Math.abs(b - y - 0.7 * Math.sin((a - x) * 0.9)) < 0.35 ? (a - x < 4.6 && a - x > 2.4 && Math.abs(k - z - tall + 2.7) < 1.1 ? C.CLOTH : m) : undefined)) }
  // Dot from the front, s units a pixel, his left foot's corner at x, his front at y: ten by ten, two square eyes, the arrow on his head
  dot(x, y, z, s, { body = C.GOLD, dark = body, eye = C.BLACK, glint = C.CLOTH, arms = 'down', deep = 7 } = {}) {
    const px = (i, j, w, h, m, a = 0, b = deep) => this.fill(x + i * s, y - b * s, z + j * s, x + (i + w) * s, y - a * s, z + (j + h) * s, m), m = deep / 2
    for (const i of [2, 6]) px(i, 0, 2, 1, dark, 0.4, deep - 0.6); px(0, 1, 10, 10, body); for (const i of [2, 6]) { px(i, 6, 2, 2, eye, 0, 0.35); px(i + 1, 7, 1, 1, glint, 0, 0.2) }
    for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [0, 3], [1, 1], [2, 2], [3, 3], [4, 4]]) px(i, 15 - j, 1, 1, body, m - 1, m + 1)
    for (const [i, j] of arms === 'up' ? [[-1, 9], [-1, 10], [-2, 11], [10, 9], [10, 10], [11, 11]] : [[-1, 5], [-1, 4], [10, 5], [10, 4]]) px(i, j, 1, 1, body, m - 1, m + 1)
    return this
  }
}
