// Everything on wheels. x runs to the front, y across, z up; one unit is about 20 cm, heights a little more than real, or it looks flat.
import { C, Lot } from './parts.mjs'
import { Vox, mat } from './voxel.mjs'

const PAINT = mat('#ffffff', { paint: 1, gloss: 0.75 }), TONE = mat('#ffffff', { paint: 0.62, gloss: 0.5 }), SEAM = mat('#ffffff', { paint: 0.42 })
const BLACK = mat('#1b1e1f', { gloss: 0.35 }), MATT = mat('#141617'), TYRE = mat('#1e2021'), CHROME = mat('#d5dadb', { gloss: 0.9 }), RIM = mat('#c2c7c8', { gloss: 0.6 }), DARKRIM = mat('#565c5d', { gloss: 0.5 }), GOLD = mat('#d9a93c', { gloss: 0.8 }), DISC = mat('#6d7273'), GLASS = mat('#263842', { gloss: 0.9, glass: 1 }), LAMP = mat('#fff6dc', { glow: 1.05, gloss: 0.6 }), RED = mat('#e0322f', { glow: 0.95, gloss: 0.5 }), AMBER = mat('#f0a03c', { glow: 0.9 }), PLATE = mat('#f4f4ee', { glow: 0.9 }), INK = mat('#23272a'), HOLE = mat('#090a0a')
const TAN = mat('#b9763f', { gloss: 0.2 }), TAN2 = mat('#8f5830'), IVORY = mat('#efe6cf', { gloss: 0.4 }), STEEL = mat('#8c9394', { gloss: 0.5 }), WOOD = mat('#a5713f')
// a line through points [x, z], rounded at the points
const line = (pts) => (x) => {
  if (x <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, r] = pts[i], t = (x - a) / (b - a); return p + (r - p) * (0.5 * t + 0.5 * t * t * (3 - 2 * t)) }
  return pts.at(-1)[1]
}
// body: how high it is from the back to the front; roof: the same for the windows and the roof above it. The rest are the parts a car has.
function car(o) {
  const { q = 5, L, W, low = 1.5, body, roof, wheels, R, tyre = 2, nose = 0.2, tail = 0.12, tum = 0.2, doors = [], pillars = [], spokes = 5, rim = RIM, top = PAINT, paint = PAINT, frame } = o
  const H = Math.max(...(roof || body).map((p) => p[1])) + (o.up || 3), c = W / 2 + 1.6, V = new Vox(L + 1.5, W + 3.2, H, q), belt = line(body), over = roof && line(roof), high = roof && Math.max(...roof.map((p) => p[1])), thin = 0.55 / q
  const wide = (x) => (W / 2) * (1 - nose * Math.max(0, (x - L * 0.72) / (L * 0.28)) ** 2.4 - tail * Math.max(0, (L * 0.2 - x) / (L * 0.2)) ** 2.4)
  V.fill(0, 0, low, L + 1, 2 * c, H, (x, y, z) => {
    const f = Math.abs(y - c), w = wide(x), in0 = W / 2 - tyre - 0.9, over0 = wheels.reduce((m, p) => Math.max(m, Math.abs(x - p) < R + 1 ? R + Math.sqrt((R + 1) ** 2 - (x - p) ** 2) : 0), 0) // the wings arch over the wheels
    const line0 = belt(x), b = over0 > line0 && f > in0 - 1.4 ? line0 + (over0 - line0) * Math.min(1, (f - in0 + 1.4) / 1.4) ** 2 * (3 - 2 * Math.min(1, (f - in0 + 1.4) / 1.4)) : line0, h = (z - low) / (b - low)
    if (z <= b) { // the body, a little fuller at half its height
      const s = w * (1 - 0.05 * (2 * h - 0.9) ** 2 - (h > 0.86 ? (h - 0.86) * 0.5 : 0)), end = L - (o.chin ?? 0.5) * Math.max(0, 1 - h * 2.4) - (o.brow ?? 1.2) * Math.max(0, h - 0.55) ** 1.5, start = 0.35 * Math.max(0, 1 - h * 2) + 0.5 * Math.max(0, h - 0.6), side = f > s - 0.45
      if (f > s || x > end || x < start) return
      if (f > W / 2 - tyre - 0.6) for (const p of wheels) if (Math.hypot(x - p, z - R) < R + 0.45) return HOLE
      const own = o.skin?.(x, f, z, { s, end, b, h, side })
      if (own) return own
      if (z < low + 0.55) return MATT
      if (side && z < b - 0.3) for (const p of doors) if (Math.abs(x - p) < thin) return SEAM
      return side && o.rib && Math.abs(z - o.rib) < thin ? TONE : paint
    }
    if (!roof || x < roof[0][0] || x > roof.at(-1)[0]) return
    const t = over(x), g = w * (0.95 - tum * Math.max(0, (z - b) / (high - b)) ** 1.25)
    if (z > t || f > g) return
    const steep = o.panes ? o.panes.some(([a, e]) => x > a && x < e) : Math.abs(over(x + 0.3) - over(x - 0.3)) > 0.24, edge = f > g - 0.62
    if (!steep && z > t - 0.75) return edge ? frame ?? paint : top // the roof
    if (edge && (z > t - 0.6 || (steep && z > t - 1.3))) return frame ?? paint
    if (edge && !steep) for (const [p, k = 0, wide = 0.34] of pillars) if (Math.abs(x - p - k * (z - b)) < wide) return frame ?? paint
    return z < b + 0.25 ? BLACK : GLASS
  })
  for (const p of wheels) for (const s of [-1, 1]) wheel(V, p, c + s * (W / 2 - tyre / 2 + 0.05), R, tyre, s, spokes, rim, o.white)
  if (o.mirror) for (const s of [-1, 1]) { const [x, z] = o.mirror; V.lump(x, c + s * (wide(x) + 0.6), z, 0.6, 0.8, 0.55, (a) => (a < x - 0.3 ? GLASS : o.cap ?? paint)) }
  for (const [x, z] of o.handles || []) for (const s of [-1, 1]) { const w = wide(x) * 0.985; V.fill(x, c + s * w - 0.3, z, x + 1.1, c + s * w + 0.3, z + 0.35, o.grip ?? CHROME) }
  o.more?.(V, { c, wide, belt, H })
  return V
}
function wheel(V, x, y, R, T, s, spokes, rim, white) {
  V.fill(x - R, y - T / 2, 0, x + R, y + T / 2, 2 * R, (a, b, k) => {
    const r = Math.hypot(a - x, k - R), out = (b - y) * s + T / 2 // how far from the inner side
    if (r > R) return
    if (r > R * 0.7) return white && r < R * 0.88 && out > T - 0.3 ? IVORY : out > T - 0.25 && r > R - 0.22 ? undefined : TYRE
    if (out > T - 0.35) return 0
    const t = Math.atan2(k - R, a - x), on = out > T - 0.75 && (r < R * 0.16 || r > R * 0.6 || Math.abs((((t / (2 * Math.PI)) * spokes + 10.25) % 1) - 0.5) < 0.17 + 0.1 * (1 - r / R))
    return on ? (r < R * 0.1 ? CHROME : rim) : r < R * 0.52 ? DISC : MATT
  })
}
// a thin one, for what has two of them
function hoop(V, x, y, R, T, { spokes = 0, rim = STEEL, disc = 0 } = {}) {
  V.fill(x - R, y - T, 0, x + R, y + T, 2 * R, (a, b, k) => {
    const r = Math.hypot(a - x, k - R), f = Math.abs(b - y)
    if (r > R || f > T * (r > R - 0.35 ? 0.55 : 1)) return
    if (r > R - Math.max(0.5, T * 0.9)) return TYRE
    if (r > R - Math.max(0.5, T * 0.9) - 0.32) return rim
    if (f > T * 0.5) return
    if (r < 0.5) return CHROME
    if (disc && r < disc && r > disc * 0.55 && f > T * 0.2) return DISC
    const t = Math.atan2(k - R, a - x) / (2 * Math.PI)
    return Math.abs(((t * spokes + 10) % 1) - 0.5) * ((2 * Math.PI * r) / spokes) < (spokes > 9 ? 0.11 : 0.34) ? rim : undefined
  })
}
const plate = (V, x0, x1, c, z) => V.fill(x0, c - 1.5, z, x1, c + 1.5, z + 0.9, (x, y, k) => (k > z + 0.2 && k < z + 0.7 && Math.abs(y - c) < 1.2 && Math.floor((y - c + 9) * 3) % 2 ? INK : PLATE))
const wipers = (V, c, x, z, k, w) => { for (const y of [c - w, c + w * 0.15]) V.rod([x, y, z], [x - 1.9, y + w * 0.7, z + 1.9 * k], 0.13, MATT) }
const seat = (V, x, y, z, m = TAN, m2 = TAN2) => { V.lump(x + 0.8, y, z + 0.5, 1.6, 1.5, 0.8, m); V.lump(x - 0.6, y, z + 2, 0.75, 1.5, 2, m); V.lump(x - 0.75, y, z + 4, 0.5, 0.8, 0.6, m2) }
const steer = (V, x, y, z) => V.fill(x - 0.8, y - 1.2, z - 1.2, x + 0.8, y + 1.2, z + 1.2, (a, b, k) => { const r = Math.hypot(b - y, k - z), p = a - x + (k - z) * 0.4; return Math.abs(p) < 0.2 && ((r < 1.15 && r > 0.8) || (r < 1 && Math.abs(k - z) < 0.18)) ? MATT : undefined })

const CARS = {
  hatch: { L: 21, W: 9.4, R: 2.5, wheels: [4.1, 16.4], nose: 0.24, tail: 0.16, body: [[0, 5.6], [2, 6.1], [6, 6.2], [14, 5.9], [17, 5.5], [21, 4.4]], roof: [[0.7, 6], [2.6, 8.9], [6, 9.7], [10, 9.6], [12.5, 8.9], [17, 5.6]], pillars: [[2.6, 0.4, 0.6], [8.2, 0.02], [13.6, -0.55]], doors: [4.6, 8.3, 13.8], handles: [[6.4, 5.1], [11.6, 5.1]], mirror: [13.6, 6.5], rib: 4,
    skin: (x, f, z, { end, s }) => (x > end - 0.8 && z > 3.7 && z < 4.9 && f > s - 2.1 ? LAMP : x > end - 0.7 && z > 1.7 && z < 3.1 && f < 3.2 ? (Math.floor(z * 4) % 2 ? MATT : STEEL) : x > end - 0.5 && z > 3.8 && z < 4.5 && f < 0.5 ? CHROME : x > end - 0.6 && z > 2 && z < 2.8 && f > s - 1.3 ? AMBER : x < 0.9 && z > 3.8 && z < 5.5 && f > s - 1.6 ? RED : 0),
    more(V, { c }) { plate(V, 20.5, 21.1, c, 2.6); plate(V, 0, 0.3, c, 3.6); V.fill(1.1, c - 3.2, 8.8, 2.9, c + 3.2, 9.15, TONE); wipers(V, c, 16.6, 6.1, 0.72, 2.6); V.rod([4.5, c, 9.6], [3.4, c, 11.2], 0.12, MATT) } },
  rover: { L: 22, W: 10.4, up: 4, R: 3.2, tyre: 2.5, low: 2.6, wheels: [4.6, 17.4], nose: 0.05, tail: 0.04, tum: 0.07, chin: 0.2, brow: 0.3, body: [[0, 7.6], [14.8, 7.6], [15.4, 7.2], [21, 7], [22, 6.6]], roof: [[0.4, 12.7], [13, 12.9], [13.9, 12.6], [15.3, 7.6]], top: IVORY, frame: IVORY, pillars: [[0.8, 0, 0.5], [5, 0], [9.6, 0], [14, -0.14, 0.5]], doors: [5, 9.6, 14.4], handles: [[5.8, 6.2], [10.4, 6.2]], mirror: [14.6, 8.6], cap: BLACK, spokes: 6, rim: IVORY, rib: 4.7,
    skin: (x, f, z, { end, s, side }) => { const r = Math.hypot(f - s + 1.75, z - 5.4); return x > end - 0.7 && r < 1.15 ? (r < 0.85 ? LAMP : CHROME) : x > end - 0.6 && z > 4 && z < 6.4 && f < s - 0.5 ? (Math.floor(f * 1.6) % 2 && z > 4.4 && z < 6 ? MATT : BLACK) : x > end - 0.5 && z > 4 && z < 4.5 && f > s - 1.2 ? AMBER : x < 0.7 && z > 4.6 && z < 6.4 && f > s - 1.1 ? (z > 5.5 ? RED : AMBER) : side && z < 3.7 ? BLACK : 0 },
    more(V, { c }) {
      V.fill(21.2, c - 5, 2.8, 22.9, c + 5, 4, BLACK); V.fill(-0.2, c - 5, 2.8, 0.7, c + 5, 3.8, BLACK); V.fill(7.8, c - 6, 2.4, 14.4, c - 4.9, 2.9, STEEL); V.fill(7.8, c + 4.9, 2.4, 14.4, c + 6, 2.9, STEEL) // bumpers, steps
      for (const y of [c - 4.1, c + 4.1]) V.rod([1.2, y, 13.6], [12.6, y, 13.6], 0.22, MATT); for (const x of [1.4, 4.2, 7, 9.8, 12.5]) V.rod([x, c - 4.1, 13.6], [x, c + 4.1, 13.6], 0.2, MATT) // the rack
      V.fill(2, c - 3.1, 13.8, 7, c + 1.4, 15.6, (x) => (Math.abs(x - 3.4) < 0.25 || Math.abs(x - 5.8) < 0.25 ? MATT : mat('#6d7a4d'))); V.rod([8.4, c + 2.6, 14.4], [12, c + 2.6, 14.4], 0.7, mat('#c0564f')) // a chest and a bedroll
      plate(V, 22.7, 23.1, c, 3); wipers(V, c, 15.4, 8, 2.4, 2.8); V.rod([16, c + 5.3, 5.5], [15.4, c + 5.3, 13.4], 0.3, MATT); V.rod([15.4, c + 5.3, 13.4], [16.4, c + 5.3, 13.4], 0.42, MATT) } },
  electric: { L: 24.5, W: 10, R: 2.7, wheels: [4.9, 19.2], nose: 0.27, tail: 0.17, tum: 0.24, body: [[0, 6.1], [3, 6.3], [10, 6.1], [17, 5.6], [21, 4.9], [24.5, 3.7]], roof: [[2, 6.2], [6, 8.5], [10.5, 9.5], [14, 9.2], [16.8, 7.7], [20.2, 5.1]], top: GLASS, frame: BLACK, pillars: [[4.4, 0.7, 0.4], [10.6, 0, 0.3], [16.8, -0.6, 0.25]], doors: [6.2, 10.6, 16.6], mirror: [16.4, 6.4], cap: BLACK, spokes: 9, rim: DARKRIM,
    skin: (x, f, z, { end, s, side, h }) => (x > end - 1.9 && z > 3.35 && z < 4.05 && f > s - 2.6 ? (z > 3.7 ? LAMP : BLACK) : x > end - 0.8 && z > 1.7 && z < 2.7 && f < 3.9 ? MATT : x > end - 0.5 && z > 2 && z < 3.1 && f > 4 ? BLACK : h > 0.9 && x > 17.6 && Math.abs(f - 3.1 - (x - 17.6) * 0.06) < 0.13 ? SEAM : x < 1.1 && z > 4.9 && z < 5.4 ? RED : side && Math.abs(z - 5) < 0.13 && ((x > 7 && x < 8.6) || (x > 11.6 && x < 13.2)) ? SEAM : side && z < 2.5 ? BLACK : 0),
    more(V, { c }) { plate(V, 0, 0.45, c, 3.1); V.lump(23.6, c, 3.95, 0.5, 0.5, 0.35, CHROME); wipers(V, c, 19.8, 5.5, 0.72, 2.7) } },
  classic: { L: 27, W: 10.6, up: 5.4, R: 2.7, white: 1, wheels: [5.4, 21], nose: 0.1, tail: 0.1, brow: 0.6, body: [[0, 6.6], [4, 6.4], [8, 5.9], [14, 5.8], [18, 6], [27, 5.4]], doors: [10.6, 16.4], handles: [[11.4, 4.9]], spokes: 16, rim: CHROME, grip: CHROME,
    skin: (x, f, z, { end, s, side, b }) => { const r = Math.hypot(f - s + 1.35, z - 4.4); return x > end - 0.8 && r < 1.1 ? (r < 0.8 ? LAMP : CHROME) : x > end - 0.6 && z > 2.9 && z < 4.6 && f < s - 2.6 ? (Math.floor(z * 3) % 2 || Math.floor(f * 2) % 3 === 0 ? CHROME : MATT) : side && z < 4.6 - 0.07 * (18 - x) && z > 4.35 - 0.07 * (18 - x) && x < 18 ? CHROME : side && z <= 4.35 - 0.07 * (18 - x) && x < 18 ? IVORY : x < 0.9 && z > 4.6 && z < 5.6 && f > s - 1.4 ? RED : f > 0.12 || z < b - 0.4 || x < 18 ? 0 : CHROME },
    more(V, { c }) {
      for (const s of [-1, 1]) V.fill(0.3, c + s * 4.9 - 0.45, 5.5, 8.5, c + s * 4.9 + 0.45, 8.6, (x, y, z) => (z < 5.8 + 2.4 * (1 - (x - 0.3) / 8.2) ** 1.3 ? (x < 0.75 && z > 6.2 && z < 7.6 ? RED : PAINT) : undefined)) // fins
      V.fill(8, c - 3.9, 2.6, 17, c + 3.9, 7, 0); V.fill(8, c - 3.9, 2.4, 17, c + 3.9, 2.8, TAN2) // open: one looks into it
      for (const y of [c - 1.95, c + 1.95]) { seat(V, 13.3, y, 2.9); seat(V, 9.4, y, 2.9) }
      V.fill(16, c - 3.9, 4, 17.3, c + 3.9, 6.1, (x, y, z) => (z > 5.6 ? PAINT : IVORY)); steer(V, 15.4, c + 1.95, 5.5)
      V.fill(16.6, c - 4.3, 6, 18.6, c + 4.3, 9.2, (x, y, z) => { const p = x - (18.2 - (z - 6) * 0.42), f = Math.abs(y - c); return Math.abs(p) < 0.24 ? (f > 3.9 || z > 8.8 ? CHROME : (Math.floor((y + z) * 1.2) % 5 === 0 ? mat('#dcf1f8', { gloss: 0.8 }) : mat('#a9d3e2', { gloss: 0.8 }))) : undefined })
      V.fill(6.6, c - 3.8, 6, 8.4, c + 3.8, 7.2, (x, y, z) => (Math.hypot(x - 7.5, (z - 6.3) * 1.1) < 0.95 ? IVORY : undefined)) // the folded roof
      for (const [x0, x1] of [[26.3, 27.7], [-0.1, 0.9]]) V.fill(x0, c - 5.2, 2, x1, c + 5.2, 3, (x, y) => (Math.abs(y - c) < 5.2 - Math.abs(x - (x0 + x1) / 2) * 0.6 ? CHROME : undefined))
      V.lump(27.6, c - 2.4, 2.9, 0.6, 0.6, 0.7, CHROME); V.lump(27.6, c + 2.4, 2.9, 0.6, 0.6, 0.7, CHROME); plate(V, 27.6, 28, c, 2.1); V.rod([26.2, c, 5.6], [24.8, c, 6.3], 0.2, CHROME)
      for (const s of [-1, 1]) { V.rod([17.6, c + s * 4.9, 6], [17.6, c + s * 5.3, 6.9], 0.15, CHROME); V.lump(17.5, c + s * 5.4, 7.1, 0.3, 0.6, 0.5, CHROME) } } },
  sport: { L: 24, W: 10.8, R: 2.75, tyre: 2.3, low: 1.2, wheels: [5, 19], nose: 0.26, tail: 0.1, tum: 0.3, chin: 1, brow: 2, body: [[0, 5.9], [3, 6.3], [8, 5.7], [13, 5.1], [18.8, 5], [22, 4.1], [24, 3.1]], roof: [[2.6, 5.9], [7.4, 7.9], [10.5, 8.4], [13, 7.9], [17.4, 5]], pillars: [[7, 0.5, 1.1], [14.2, -0.8, 0.3]], doors: [8.6, 14.8], mirror: [14.6, 6.4], cap: BLACK, spokes: 5, rim: DARKRIM,
    skin: (x, f, z, { end, s, side, h }) => (x > end - 1.7 && z > 3 && z < 4 && f > s - 1.7 ? (z > 3.45 ? LAMP : BLACK) : x > end - 0.9 && z > 1.4 && z < 2.6 && f > 1.3 && f < 4.4 ? MATT : side && x > 6.9 && x < 9 && z > 2.9 && z < 5 && x + z * 0.8 > 10.2 ? MATT : side && z < 2 ? BLACK : x < 0.8 && Math.hypot(f - s + 1.8, z - 4.7) < 0.7 ? RED : x < 0.6 && z < 3.2 ? MATT : f > 1.4 && f < 3.2 && x > 19 && x < 21 && h > 0.9 && Math.floor(x * 2.2) % 2 ? SEAM : 0),
    more(V, { c }) { V.fill(0, c - 4.2, 6.1, 1.9, c + 4.2, 6.7, (x) => (x > 0.2 ? PAINT : undefined)); for (const y of [c - 1.3, c + 1.3]) V.rod([-0.1, y, 2.3], [1.4, y, 2.3], 0.5, CHROME); wipers(V, c, 17.2, 5.4, 0.72, 2.6); V.fill(23, c - 4.6, 1.1, 24.8, c + 4.6, 1.5, (x, y) => (x < 24.7 - ((y - c) / 4.6) ** 2 * 1.5 ? MATT : undefined)); for (const x of [5.6, 6.4, 7.2]) V.fill(x, c - 2.2, 6.5, x + 0.3, c + 2.2, 7.9, (a, b, z) => (z < 7.7 && z > 6.9 + (x - 5.6) * 0.28 ? MATT : undefined)) } },
  limo: { L: 30.5, W: 11.2, R: 3, tyre: 2.2, low: 1.7, wheels: [5.9, 24.2], nose: 0.07, tail: 0.14, tum: 0.19, chin: 0.2, brow: 0.3, body: [[0, 6.4], [4, 7.2], [18, 7.3], [22, 7.2], [30.5, 6.9]], roof: [[2.4, 7.2], [6.6, 10.6], [10, 11.5], [15, 11.4], [17.6, 10.6], [20.6, 7.3]], top: TONE, paint: PAINT, frame: TONE, pillars: [[5.8, 0.4, 0.9], [12, 0, 0.4], [18.6, -0.35, 0.35]], doors: [7, 12, 18.8], handles: [[10.6, 6.1], [12.4, 6.1]], mirror: [18.6, 7.9], cap: TONE, spokes: 11, rim: CHROME,
    skin: (x, f, z, { end, s, side, b }) => (x > end - 0.9 && f < 2.35 && z > 2.6 ? (f > 1.95 || z > 6.4 || z < 3 ? CHROME : Math.floor(f * 3.2) % 2 ? CHROME : MATT) : x > end - 0.8 && z > 4.5 && z < 5.9 && f > s - 2.1 && f < s - 0.3 ? LAMP : x > end - 0.6 && z > 2.6 && z < 3.4 && f > 2.8 && f < s - 0.6 ? MATT : side && Math.abs(z - 6.85) < 0.16 ? CHROME : x < 1 && z > 4 && z < 6 && f > s - 1.3 ? RED : z > b - 0.55 && x < 28 ? TONE : side && z < 2.6 ? TONE : f < 0.14 && z > b - 0.3 ? CHROME : 0),
    more(V, { c }) { V.fill(29.8, c - 5.1, 1.9, 31, c + 5.1, 2.6, CHROME); V.fill(0, c - 5, 1.9, 0.5, c + 5, 2.6, CHROME); V.lump(30, c, 7.4, 0.35, 0.35, 0.8, GOLD); plate(V, 30.8, 31.2, c, 2); wipers(V, c, 20.4, 7.7, 1.05, 3) } },
  camper: { L: 26, W: 10.8, up: 8.5, R: 2.5, low: 1.6, wheels: [5.2, 20.6], nose: 0.12, tail: 0.08, tum: 0.12, chin: 0.5, brow: 0.5, body: [[0, 6.8], [4, 7], [22, 7], [26, 5.6]], roof: [[0.5, 11.6], [2.4, 12.9], [6, 13.3], [17, 13.3], [20.4, 12.4], [24.2, 6.4]], top: IVORY, frame: IVORY, pillars: [[1, 0, 0.7], [6.6, 0, 0.4], [11.6, 0, 0.4], [16.6, 0, 0.5], [21.6, -0.5, 0.3]], doors: [11.4, 16.6, 21], handles: [[15.2, 6.2], [17.4, 6.2]], mirror: [21.4, 8.2], cap: IVORY, white: 1, spokes: 1, rim: IVORY,
    skin: (x, f, z, { end, s, side, b }) => { const r = Math.hypot(f - s + 1.7, z - 4.4), v = 5.9 - Math.max(0, 3.6 - f) * 0.75; return x > end - 0.7 && r < 1.05 ? (r < 0.8 ? LAMP : CHROME) : x > end - 0.6 && z > v ? IVORY : x > end - 0.5 && Math.hypot(f, z - 4.2) < 1.15 ? (Math.hypot(f, z - 4.2) < 0.7 ? PAINT : CHROME) : x > end - 0.5 && z > 2.4 && z < 3 && f > s - 1.6 ? AMBER : side && Math.abs(z - 6.1) < 0.17 ? CHROME : side && z > 6.2 ? IVORY : x < 0.9 && z > 3.6 && z < 5.4 && f > s - 1.3 ? RED : z > b - 0.3 ? IVORY : 0 },
    more(V, { c }) {
      V.fill(4.4, c - 3.8, 13.2, 17, c + 3.8, 18.4, (x, y, z) => { const t = 13.6 + (17 - x) * 0.36, f = Math.abs(y - c); return z > t || f > 3.7 ? undefined : z > t - 0.6 ? IVORY : f > 3.3 || x < 4.9 ? (Math.floor((f > 3.3 ? x : y) * 0.9) % 2 ? PAINT : IVORY) : 0 }) // the roof is up
      V.fill(25.4, c - 5.2, 1.7, 26.9, c + 5.2, 2.7, (x, y) => (x < 26.7 - ((y - c) / 5.2) ** 2 * 1.2 ? CHROME : undefined)); V.fill(-0.2, c - 5, 1.8, 0.6, c + 5, 2.6, CHROME); plate(V, 26.4, 26.9, c, 1.8); plate(V, 0, 0.4, c, 3.4); wipers(V, c, 24.4, 6.6, 1.5, 2.6)
      for (const y of [c - 3.4, c + 3.4]) V.rod([18.2, y, 13.6], [21, y, 12.9], 0.18, CHROME); V.fill(17.6, c - 3.6, 13.6, 21, c + 1, 14.8, (x) => (Math.abs(x - 19.3) < 0.24 ? TAN2 : TAN)); V.rod([18, c + 2.4, 14], [21, c + 2.4, 13.6], 0.75, mat('#5aa2cf')) // a case and a mat on top
      V.rod([1.2, c + 5.3, 2.6], [1.2, c + 5.3, 13], 0.14, CHROME); V.fill(3.4, c + 5, 11.6, 17.4, c + 6.3, 12.7, (x, y, z) => (Math.hypot(y - c - 5.6, z - 12.1) < 0.55 ? (Math.floor(x) % 2 ? PAINT : IVORY) : undefined)) } },
  hyper: { L: 26, W: 11.8, up: 5.5, R: 2.9, tyre: 2.6, low: 1, wheels: [5.4, 20.6], nose: 0.3, tail: 0.04, tum: 0.36, chin: 1.4, brow: 2.4, body: [[0, 6], [5, 6.4], [9, 5.4], [14, 4.4], [20.6, 5], [23.5, 3.7], [26, 2.5]], roof: [[3, 6.2], [8, 7.7], [12, 8.2], [14.5, 7.7], [19.6, 4.6]], top: BLACK, frame: BLACK, pillars: [[9.6, 0.8, 1.4], [16.4, -1.1, 0.25]], doors: [10, 16.6], mirror: [16.6, 6.2], cap: BLACK, spokes: 7, rim: GOLD,
    skin: (x, f, z, { end, s, side, b, h }) => (x > end - 2.6 && z > 2.9 && z < 3.6 && f > s - 2.2 ? LAMP : x > end - 1.6 && z < 2.4 && z > 1.2 && (f < 1.8 || f > 2.4) && f < s - 0.6 ? MATT : side && x > 7.5 && x < 13.4 && z > 1.9 && z < 4.6 && z > 5.2 - (x - 7.5) * 0.42 ? MATT : z < 2 ? BLACK : x < 0.8 && z > 4.7 && z < 5.2 ? RED : x < 0.7 && z < 4.7 ? (Math.floor(f * 1.7) % 2 ? MATT : BLACK) : f < 1.1 && x > 20 ? TONE : f < 2.3 && x < 8 && h > 0.86 ? (Math.floor(x * 1.8) % 2 ? MATT : BLACK) : side && Math.abs(z - b + 0.9) < 0.13 && x < 9 ? TONE : 0),
    more(V, { c }) {
      for (const s of [-1, 1]) { V.fill(1, c + s * 2.7 - 0.2, 6, 2.7, c + s * 2.7 + 0.2, 10.1, (x, y, z) => (x > 1 + (z - 6) * 0.06 && x < 2.4 + (z - 6) * 0.06 ? MATT : undefined)); V.fill(-0.1, c + s * 5.7 - 0.2, 9, 3.4, c + s * 5.7 + 0.2, 11.2, PAINT) } // the wing
      V.fill(0, c - 5.6, 9.9, 3.3, c + 5.6, 10.6, (x, y, z) => (z < 10.1 + (3.3 - x) * 0.13 && z > 9.75 + (3.3 - x) * 0.1 ? (x < 0.6 ? TONE : MATT) : undefined))
      V.lump(9.4, c, 8.1, 2.6, 0.9, 0.9, (x) => (x > 11 ? MATT : PAINT)); for (const y of [c - 0.8, c + 0.8]) V.rod([-0.1, y, 3.6], [1, y, 3.6], 0.6, CHROME)
      V.fill(24, c - 5.4, 0.9, 27.2, c + 5.4, 1.3, (x, y) => (x < 27 - ((y - c) / 5.4) ** 2 * 3 ? MATT : undefined)); V.rod([19.4, c - 0.4, 5], [17, c + 1.6, 6.4], 0.14, MATT) } },
}
const TWO = {
  cycle(q = 6) {
    const V = new Vox(18.5, 8, 13, q), c = 4, y = c, crank = [8, c, 3.2], post = [6.9, c, 8.8]
    hoop(V, 3.8, c, 3.6, 0.32, { spokes: 14 }); hoop(V, 14.6, c, 3.6, 0.32, { spokes: 14 })
    for (const [a, b] of [[crank, [12.9, c, 8]], [crank, post], [[6.95, c, 8.6], [12.7, c, 8.9]], [[13.2, c, 7.6], [12.6, c, 10]]]) V.rod(a, b, 0.34, PAINT)
    for (const s of [-0.45, 0.45]) { V.rod([3.8, y + s, 3.6], [8, y + s * 0.6, 3.2], 0.2, PAINT); V.rod([3.8, y + s, 3.6], [7, y + s * 0.4, 8.2], 0.18, PAINT); V.rod([13.2, y + s, 7.6], [14.6, y + s, 3.6], 0.22, CHROME) }
    V.rod(post, [6.8, c, 9.8], 0.2, CHROME); V.lump(6.7, c, 10.2, 1.5, 0.75, 0.42, TAN); V.lump(5.7, c, 10.3, 0.7, 1, 0.45, TAN)
    V.rod([12.6, c, 10], [12.9, c, 11.2], 0.2, CHROME); V.rod([12.9, c - 2.4, 11.6], [12.9, c + 2.4, 11.6], 0.2, CHROME); for (const s of [-1, 1]) V.rod([12.8, c + s * 2.2, 11.6], [11.8, c + s * 3, 11.3], 0.32, TAN)
    V.rod([8, c - 1, 3.2], [8, c + 1, 3.2], 0.25, CHROME); V.fill(6.9, c + 0.5, 2.1, 9.1, c + 0.8, 4.3, (x, b, z) => { const r = Math.hypot(x - 8, z - 3.2); return r < 1.05 && (r > 0.7 || r < 0.3 || Math.floor(Math.atan2(z - 3.2, x - 8) * 2.4) % 2) ? CHROME : undefined })
    V.rod([8, c + 0.9, 3.2], [9, c + 0.9, 1.6], 0.18, CHROME); V.rod([8, c - 0.9, 3.2], [7, c - 0.9, 4.8], 0.18, CHROME); V.fill(8.4, c + 0.8, 1.3, 9.7, c + 1.9, 1.7, MATT); V.fill(6.4, c - 1.9, 4.6, 7.6, c - 0.8, 5, MATT)
    for (const z of [2.3, 4.1]) V.rod([8, c + 0.65, z], [3.8, c + 0.65, z > 3 ? 4 : 3.1], 0.09, STEEL) // the chain
    V.fill(13.8, c - 1.7, 9.6, 16.4, c + 1.7, 11.8, (x, b, z) => { const e = z < 9.9 || x < 14.05 || x > 16.15 || Math.abs(b - c) > 1.45; return e ? ((Math.floor(x * 3) + Math.floor(b * 3) + Math.floor(z * 3)) % 2 ? mat('#c9a066') : mat('#9a7542')) : z > 11.4 ? mat('#6cbb62') : undefined }) // a basket with greens
    V.lump(13.4, c, 9.2, 0.4, 0.5, 0.5, LAMP); V.lump(1.1, c, 7.2, 0.25, 0.4, 0.4, RED)
    V.fill(0.4, c - 0.45, 3.6, 7.4, c + 0.45, 7.8, (x, b, z) => { const r = Math.hypot(x - 3.8, z - 3.6); return r > 3.85 && r < 4.1 && z > 5 ? PAINT : undefined }); V.fill(11, c - 0.45, 3.6, 18.3, c + 0.45, 7.8, (x, b, z) => { const r = Math.hypot(x - 14.6, z - 3.6); return r > 3.85 && r < 4.1 && z > 5 ? PAINT : undefined })
    return V
  },
  scooter(q = 6) {
    const V = new Vox(18, 9, 13.5, q), c = 4.5, body = (x) => 1.9 * Math.sqrt(Math.max(0, 1 - ((x - 4.6) / 4.7) ** 2)) + 0.4
    hoop(V, 3.6, c, 2.3, 0.75, { rim: CHROME, spokes: 6 }); hoop(V, 14.9, c, 2.3, 0.75, { rim: CHROME, spokes: 6 })
    V.fill(0.2, 0, 1.8, 9.4, 9, 7.6, (x, y, z) => { const f = Math.abs(y - c), top = 7 - 0.05 * (x - 5) ** 2, low = 2.4 + Math.max(0, 2.2 - Math.hypot(x - 3.6, z - 2.3)) * 9; return z < top && z > low && Math.hypot(x - 3.6, z - 2.3) > 2.75 && f < body(x) * (1 - 0.32 * Math.max(0, (z - 4.4) / 2.6)) ? (f > 0.6 && Math.abs(z - 5.7) < 0.12 && x > 2 ? CHROME : z > 5.75 && x < 1.2 && f < 1 ? RED : PAINT) : undefined })
    V.fill(7.8, c - 1.7, 2, 12.6, c + 1.7, 2.9, (x, y, z) => (z > 2.6 && Math.abs(y - c) < 1.3 ? (Math.floor(x * 3) % 2 ? MATT : BLACK) : PAINT)) // the floor for the feet
    V.fill(11.6, c - 2.5, 2, 15, c + 2.5, 9.2, (x, y, z) => { const p = x - (12.4 + (9 - z) * 0.18), f = Math.abs(y - c); return p > -0.1 && p < 0.75 + 0.5 * Math.max(0, 1 - f / 1.2) && f < 2.4 - Math.max(0, 4 - z) * 0.5 - Math.max(0, z - 7.4) * 0.6 ? (p < 0.15 ? TONE : Math.abs(f - 0.9) < 0.12 && z > 4 && z < 8 ? CHROME : PAINT) : undefined }) // the shield
    V.fill(12, c - 1.15, 2, 17.8, c + 1.15, 5.6, (x, y, z) => { const r = Math.hypot(x - 14.9, z - 2.3), f = Math.abs(y - c); return r > 2.55 && r < 3 && z > 2 ? PAINT : f > 0.9 && r < 2.6 && Math.abs(x - 14.9 + (z - 2.3) * 0.35) < 0.24 && z > 2.2 ? CHROME : undefined })
    V.rod([12.8, c, 8.6], [12.5, c, 10.4], 0.45, PAINT); V.lump(12.9, c, 10.9, 1.25, 1.5, 1.05, PAINT); V.fill(13.5, c - 1, 10.1, 14.6, c + 1, 11.8, (x, y, z) => (Math.hypot(y - c, z - 10.95) < 0.85 && x < 14.2 ? (Math.hypot(y - c, z - 10.95) < 0.62 ? LAMP : CHROME) : undefined))
    V.rod([12.5, c - 3.1, 11.2], [12.5, c + 3.1, 11.2], 0.25, CHROME); for (const s of [-1, 1]) { V.rod([12.4, c + s * 2, 11.2], [12.2, c + s * 3.4, 11.1], 0.36, MATT); V.rod([12.6, c + s * 2.2, 11.3], [12.9, c + s * 3, 12.9], 0.1, CHROME); V.lump(12.9, c + s * 3.1, 12.9, 0.22, 0.65, 0.6, CHROME) }
    V.fill(1.6, c - 1.5, 6.6, 9, c + 1.5, 8.6, (x, y, z) => (z < 8.3 - 0.06 * (x - 6) ** 2 + (x < 5 ? 0.3 : 0) - ((y - c) / 1.5) ** 4 * 0.5 ? (Math.abs(x - 5.1) < 0.12 ? TAN2 : z < 7.2 ? TAN2 : TAN) : undefined))
    for (const s of [-1, 1]) V.rod([0.4, c + s * 1, 7], [2.2, c + s * 1.2, 7.6], 0.15, CHROME); V.rod([0.4, c - 1, 7], [0.4, c + 1, 7], 0.15, CHROME); V.rod([3, c - 1.9, 1.9], [7, c - 1.8, 2.2], 0.45, CHROME); plate(V, 0, 0.35, c, 3.4)
    V.lump(9.4, c + 1.9, 1.2, 0.2, 0.2, 1.2, STEEL)
    return V
  },
  bike(q = 6) {
    const V = new Vox(21.5, 9.6, 12.5, q), c = 4.8
    hoop(V, 3.7, c, 3.3, 0.85, { rim: DARKRIM, spokes: 5, disc: 1.7 }); hoop(V, 17.2, c, 3.3, 0.7, { rim: DARKRIM, spokes: 5, disc: 1.9 })
    for (const s of [-1, 1]) { V.rod([3.7, c + s * 1.1, 3.3], [8.4, c + s * 1, 3.9], 0.35, STEEL); V.rod([17.2, c + s * 1.05, 3.3], [14.2, c + s * 1.05, 9.3], 0.36, s ? CHROME : STEEL); V.rod([4.6, c + s * 1.3, 3.7], [6, c + s * 1.3, 7.3], 0.3, CHROME) }
    V.fill(7.4, c - 1.7, 2.1, 12.4, c + 1.7, 6.2, (x, y, z) => { const f = Math.abs(y - c); if (z < 3.9) return f < 1.6 && x < 11.6 ? (Math.hypot(x - 9, z - 3) < 0.85 && f > 1.3 ? CHROME : DARKRIM) : undefined; const p = x - 9.2 - (z - 3.9) * 0.35; return p > 0 && p < 2 && f < 1.15 ? (Math.floor(z * 3.2) % 2 ? STEEL : DARKRIM) : p > -1.6 && p <= 0 && f < 0.9 ? BLACK : undefined }) // the engine with its fins
    V.rod([11.6, c + 0.9, 4.6], [12.7, c + 1, 2.3], 0.36, CHROME); V.rod([12.7, c + 1, 2.3], [7, c + 1.7, 1.9], 0.36, CHROME); V.rod([7, c + 1.7, 1.9], [1.8, c + 1.8, 2.9], 0.58, CHROME) // exhaust
    V.fill(7.2, c - 2, 6, 14, c + 2, 9.6, (x, y, z) => { const f = Math.abs(y - c), t = 9.2 - 0.06 * (x - 11.6) ** 2, w = 1.75 * Math.sqrt(Math.max(0, 1 - ((x - 10.8) / 3.5) ** 2)); return z < t && z > 6.2 + 0.25 * f && f < w + 0.15 ? (Math.abs(f - 0.6) < 0.16 && z > t - 0.7 ? IVORY : z < 6.9 ? TONE : PAINT) : undefined }) // the tank
    V.lump(11.2, c, 9.2, 0.5, 0.5, 0.3, CHROME)
    V.fill(1.6, c - 1.3, 6.8, 8.4, c + 1.3, 9, (x, y, z) => { const t = 7.9 + (x < 4 ? 0.5 : 0) - 0.03 * (x - 5.4) ** 2, f = Math.abs(y - c); return z < t && z > 7 && f < 1.2 - Math.max(0, 3 - x) * 0.25 ? (z > 7.3 ? TAN : BLACK) : undefined }); V.fill(0.7, c - 0.9, 6.3, 4, c + 0.9, 7.3, (x, y, z) => (z > 6.4 + (x - 0.7) * 0.05 ? (x < 1 ? RED : PAINT) : undefined))
    V.lump(14.9, c, 8.6, 1, 1.15, 1.15, (x) => (x > 15.35 ? LAMP : CHROME)); V.rod([13.8, c - 3.4, 10.2], [13.8, c + 3.4, 10.2], 0.25, CHROME); for (const s of [-1, 1]) { V.rod([13.7, c + s * 2.2, 10.2], [13.3, c + s * 3.9, 10], 0.38, MATT); V.rod([13.9, c + s * 2.4, 10.3], [13.6, c + s * 3.2, 11.7], 0.1, MATT); V.lump(13.6, c + s * 3.3, 11.8, 0.2, 0.7, 0.45, MATT); V.lump(15, c + s * 1.7, 7.7, 0.4, 0.35, 0.35, AMBER) }
    for (const y of [c - 0.7, c + 0.7]) V.lump(14.2, y, 10.4, 0.35, 0.6, 0.6, CHROME)
    V.fill(13.6, c - 0.95, 3.2, 21, c + 0.95, 7.4, (x, y, z) => { const r = Math.hypot(x - 17.2, z - 3.3); return r > 3.45 && r < 3.75 && z > 4.6 && x < 19.6 ? PAINT : undefined }); V.fill(0, c - 1, 3.2, 7, c + 1, 7.4, (x, y, z) => { const r = Math.hypot(x - 3.7, z - 3.3); return r > 3.45 && r < 3.75 && z > 4.4 && x < 6 ? PAINT : undefined })
    plate(V, 0, 0.4, c, 4.5); V.rod([8.8, c - 1.4, 2.4], [7.6, c - 2.6, 0.2], 0.18, STEEL)
    return V
  },
  auto(q = 6) { // an auto-rickshaw: three wheels, a soft roof, open at the sides
    const V = new Lot(q, 14.5, 22, 11.4), c = 5.7, HOOD = mat('#23292b', { gloss: 0.12 }), SEW = mat('#3a4245'), YEL = mat('#f0bf45', { gloss: 0.6 })
    for (const s of [-1, 1]) { V.fill(3.6 - 2, c + s * 4 - 0.8, 0, 3.6 + 2, c + s * 4 + 0.8, 4, (x, y, z) => { const r = Math.hypot(x - 3.6, z - 2); return r > 2 ? undefined : r > 1.35 ? TYRE : r > 1.1 ? RIM : r < 0.4 ? CHROME : DISC }) }
    hoop(V, 18.2, c, 2, 0.8, { rim: RIM, spokes: 6 })
    V.fill(0.4, 0, 1.6, 14, 2 * c, 7, (x, y, z) => { const f = Math.abs(y - c), w = 4.7 - 0.5 * Math.max(0, 2 - x); if (f > w || (x < 1.2 && z < 2.2)) return; if (f > 3 && Math.hypot(x - 3.6, z - 2) < 2.5) return HOLE; if (x < 8) return z < 2.2 ? MATT : z > 6.4 && f < w - 0.6 ? 0 : f > w - 0.5 && Math.abs(z - 5.4) < 0.25 ? YEL : PAINT; return z < 2.8 ? (z > 2.5 && f < w - 0.4 ? (Math.floor(x * 2.4) % 2 ? MATT : BLACK) : PAINT) : undefined })
    V.fill(12.2, 0, 1.8, 20, 2 * c, 8.6, (x, y, z) => { const f = Math.abs(y - c), w = 4.5 - 0.34 * Math.max(0, x - 12.4) ** 1.12, t = 8.4 - 0.05 * Math.max(0, x - 13) ** 2, low = 2.4 + 0.9 * Math.max(0, x - 15.4); if (x > 18.9 - 0.16 * f * f || f > w || z > t || z < low) return; if (x < 13.4 && z > 2.8 && f < w - 0.5) return 0; if (f < 1.3 && z < 4.4 && x > 15.6) return 0; return Math.abs(z - 5.2) < 0.3 && f > 0.9 ? YEL : z > t - 0.4 ? TONE : PAINT }) // the nose
    V.lump(18.6, c, 6.3, 0.8, 1.15, 1.1, (x) => (x > 18.9 ? LAMP : CHROME)); for (const s of [-1, 1]) V.lump(17, c + s * 2.6, 6, 0.6, 0.5, 0.5, AMBER); V.fill(16.4, c - 1.15, 4, 20.4, c + 1.15, 4.6, (x, y) => (Math.abs(y - c) < 1.1 ? PAINT : undefined)); V.rod([18.2, c + 0.9, 2], [16.9, c + 0.7, 5], 0.28, CHROME); V.rod([18.2, c - 0.9, 2], [16.9, c - 0.7, 5], 0.28, CHROME)
    V.fill(0.6, 0, 6.6, 15.6, 2 * c, 14, (x, y, z) => { const f = Math.abs(y - c), back = 0.9 + 0.1 * Math.max(0, z - 8) ** 1.5, front = 15.2 - (z - 7) * 0.24, t = 12.9 + 0.5 * Math.sin(Math.min(1, x / 14) * 3.1416) - 0.05 * f * f, w = 4.7; if (x < back || x > front || f > w || z > t) return; const rib = Math.abs((x - back) % 3.4 - 1.7) < 0.14; if (z > t - 0.8) return rib ? SEW : HOOD; if (x < back + 0.7) return Math.abs(z - 9.6) < 1.1 && f < 2.6 ? GLASS : HOOD; if (f > w - 0.5 && x < 4.2 - (z - 6.6) * 0.16) return HOOD; if (x > front - 0.5) return f > w - 0.5 || f < 0.18 || z > t - 1.5 || z < 8 ? (z > t - 1.5 ? PAINT : BLACK) : GLASS; return f > w - 0.45 && z > t - 1.9 ? HOOD : undefined }) // the roof and its window
    V.fill(2, c - 3.9, 5.6, 5.8, c + 3.9, 6.8, TAN); V.fill(1.8, c - 3.9, 6.8, 2.9, c + 3.9, 9.6, (x, y) => (Math.abs(y - c) < 0.16 ? TAN2 : TAN)); V.fill(8.4, c - 1.9, 2.8, 10.6, c + 1.9, 5, BLACK); V.fill(8.2, c - 1.9, 5, 10.8, c + 1.9, 5.8, TAN); V.fill(7.6, c - 4.5, 2.8, 8.1, c + 4.5, 7.6, (x, y, z) => (z > 7.1 || Math.abs(y - c) > 4.1 ? CHROME : z < 6 ? PAINT : undefined))
    V.rod([13.4, c, 7.2], [12.4, c, 8.2], 0.3, MATT); V.rod([12.4, c - 2.2, 8.3], [12.4, c + 2.2, 8.3], 0.24, MATT); for (const s of [-1, 1]) { V.rod([14.6, c + s * 4.4, 8.6], [15.4, c + s * 5.2, 9.6], 0.13, MATT); V.lump(15.4, c + s * 5.2, 10, 0.25, 0.5, 0.8, MATT) }
    V.person(9.7, c + 0.6, 5.2, mat('#c9b07c'), 0.72); V.rod([10.2, c - 0.8, 9.2], [12.3, c - 1.8, 8.4], 0.32, C.SKIN); V.rod([10.2, c + 2, 9.2], [12.3, c + 1.9, 8.4], 0.32, C.SKIN); V.fill(0.2, c - 4, 2.4, 0.9, c + 4, 3.2, CHROME); for (const s of [-1, 1]) V.fill(0.3, c + s * 3.9 - 0.6, 4, 0.9, c + s * 3.9 + 0.6, 5.2, RED); plate(V, 0.2, 0.6, c, 3.8)
    return V
  },
  truck(q = 5) { // a lorry painted all over, full of oranges
    const L = 38, V = new Lot(q, 23, L + 2, 15), c = 7.5, YEL = mat('#f0bf45', { gloss: 0.4 }), REDD = mat('#d9534f', { gloss: 0.4 }), BLU = mat('#3f86b5', { gloss: 0.4 }), GRE = mat('#4d9450', { gloss: 0.4 }), CRE = mat('#f7f0da', { gloss: 0.4 }), FRUIT = [mat('#ee8a2c', { gloss: 0.25 }), mat('#f3a13c', { gloss: 0.25 }), mat('#dd7420', { gloss: 0.25 })]
    const bloom = (u, z, cu, cz, R, m) => { const r = Math.hypot(u - cu, z - cz), a = Math.atan2(z - cz, u - cu), p = R * (0.78 + 0.22 * Math.cos(8 * a)); return r > p ? 0 : r < R * 0.26 ? YEL : r < R * 0.46 ? CRE : m }
    const band = (u, z, z0, h, a, b) => (z > z0 && z < z0 + h ? (Math.abs(((u * 0.62) % 1) - 0.5) * 2 < 1 - Math.abs((z - z0) / h - 0.5) * 2 ? a : b) : 0) // a row of diamonds
    V.fill(1, c - 4.4, 2.4, 36, c + 4.4, 3.6, MATT)
    V.fill(0.8, 0, 3.4, 24.2, 2 * c, 14, (x, y, z) => { const f = Math.abs(y - c), back = x < 1.8; if (f > 6.2) return; if (f > 3.4 && Math.hypot(x - 8.4, z - 2.9) < 3.5) return z < 4.6 ? 0 : HOLE; if (z > 4.6 && !back && f < 5.5 && x < 23.4) return 0; const u = back ? y : x, k = back ? 4.1 : 4.6, w = ((u - (back ? c - 6.15 : 1.2)) % k + k) % k; if (z > 13.3 || w < 0.45) return CRE; if (z < 5.2) return REDD; return band(u, z, 11.7, 1.4, YEL, REDD) || band(u, z, 5.3, 1.1, CRE, BLU) || bloom(w, z, k / 2 + 0.2, 9, 1.75, Math.floor((u + 40) / k) % 2 ? REDD : CRE) || PAINT }) // the box
    V.fill(1.9, c - 5.5, 4.6, 23.3, c + 5.5, 17.6, (x, y, z) => { const t = 12.4 + 3.4 * Math.sqrt(Math.max(0, 1 - ((x - 12.6) / 11.4) ** 2)) * Math.sqrt(Math.max(0, 1 - ((y - c) / 6.2) ** 2)), i = Math.floor(x / 1.7), j = Math.floor(y / 1.7 + (i % 2) * 0.5), n = (i * 7 + j * 13) % 11, h = t - 1.1 + Math.sqrt(Math.max(0, 1 - ((x / 1.7 - i - 0.5) ** 2 + (y / 1.7 + (i % 2) * 0.5 - j - 0.5) ** 2) * 3.6)) * 1.2; return z < h ? (n === 5 && z > h - 0.5 ? GRE : FRUIT[(i * 5 + j * 3) % 3]) : undefined })
    for (const s of [-1, 1]) for (const x of [6, 12.6, 19]) V.rod([x, c + s * 5.9, 14], [x + 1.6, c + s * 0.4, 16.8], 0.14, CRE)
    V.fill(25.2, 0, 3.2, L + 1, 2 * c, 16, (x, y, z) => { // the cab
      const f = Math.abs(y - c), front = L - 0.5 - 0.09 * Math.max(0, z - 8.6) ** 1.5, w = 6 - (x > L - 2 ? (x - L + 2) * 0.35 : 0); if (f > w || x > front) return
      if (f > 3.4 && Math.hypot(x - 30.4, z - 2.9) < 3.5) return HOLE
      const side = f > w - 0.5, nose = x > front - 0.6
      if (z > 9 && z < 14 && !side && !nose && x > 26) return 0
      if (nose) { if (z > 9.2 && z < 13.6) return f < 0.22 || f > w - 0.8 ? CRE : GLASS; if (z > 13.6) return band(y, z, 13.9, 1.4, CRE, REDD) || PAINT; const r = Math.hypot(f - 4.4, z - 6.3); if (r < 1.2) return r < 0.9 ? LAMP : CHROME; if (f < 3 && z > 5 && z < 8.2) return z > 7.9 || z < 5.3 || f > 2.7 ? CHROME : Math.floor(z * 2.4) % 2 ? CHROME : MATT; return z < 4.4 ? YEL : PAINT }
      if (side) { if (x > 28.4 && x < front - 1.2 && z > 9.2 && z < 13.4) return x < 28.8 || Math.abs(z - 9.2) < 0.2 ? CRE : x > 32.4 && x < 32.8 ? CRE : GLASS; if (Math.abs(x - 28.2) < 0.13 || Math.abs(x - 34) < 0.13) return SEAM; if (Math.abs(x - 33) < 0.6 && Math.abs(z - 8.3) < 0.2) return CHROME; return bloom(x, z, 31.6, 6.9, 1.5, REDD) || (z > 13.7 ? band(x, z, 13.9, 1.4, CRE, REDD) : 0) || PAINT }
      return z > 14 ? PAINT : x < 25.8 ? PAINT : 0
    })
    for (const p of [8.4, 30.4]) for (const s of [-1, 1]) wheel(V, p, c + s * 4.75, 2.9, 2.5, s, 8, REDD)
    V.fill(27, c - 4.6, 3.2, 28, c + 4.6, 9.4, TAN2); V.fill(26.6, c - 4.6, 7, 27.4, c + 4.6, 11, TAN); V.person(31, c + 2.6, 5.4, CRE, 0.76); V.person(31, c - 2.4, 5.4, BLU, 0.72); steer(V, 33.2, c + 2.6, 9)
    V.fill(23.4, 0, 15.4, L + 1.8, 2 * c, 23, (x, y, z) => { const f = Math.abs(y - c), t = 20.6 - 0.06 * f * f + (f < 1.6 ? 0.9 * Math.cos(f) : 0), p = x - 24.6; if (f > 6.5) return; if (z < 16.4) return x < L + 0.9 ? (z > 16 || f > 6.1 || x > L + 0.4 ? YEL : PAINT) : undefined; const on = x > L - 0.6 - (z - 16.4) * 0.14 && x < L + 0.3 - (z - 16.4) * 0.14; if (on && z < t) return z > t - 0.5 ? YEL : bloom(y, z, c, 18.6, 1.7, REDD) || bloom(y, z, c - 4, 18.1, 1.15, CRE) || bloom(y, z, c + 4, 18.1, 1.15, CRE) || band(y, z, 16.4, 0.9, CRE, BLU) || PAINT; return p > 0 && x < L - 0.6 && f > 5.9 && z < 16.4 + 3.6 * (p / 13.4) ** 1.4 ? (z > 16.1 + 3.6 * (p / 13.4) ** 1.4 ? YEL : REDD) : undefined }) // the crown
    for (const s of [-1, 1]) { V.rod([L - 2, c + s * 5.9, 13], [L + 0.6, c + s * 7, 12.6], 0.18, CHROME); V.fill(L + 0.4, c + s * 6.9 - 0.45, 9.8, L + 0.8, c + s * 6.9 + 0.45, 12.6, (x) => (x > L + 0.6 ? MATT : CHROME)); V.rod([29, c + s * 3, 16.6], [33, c + s * 3, 16.8], 0.3, GOLD); V.lump(33.4, c + s * 3, 16.9, 0.6, 0.85, 0.85, GOLD); V.fill(0.4, c + s * 5 - 0.7, 3.6, 1, c + s * 5 + 0.7, 4.6, RED) }
    V.fill(L - 1.6, c - 6.2, 2.6, L + 0.9, c + 6.2, 4, (x, y) => (Math.floor((y + x) / 1.5) % 2 ? YEL : MATT)); V.fill(0.4, c - 5.4, 2.6, 1.2, c + 5.4, 3.4, (x, y) => (Math.floor(y / 1.5) % 2 ? YEL : MATT)); plate(V, L + 0.8, L + 1.2, c, 2.8); plate(V, 0.2, 0.6, c, 3.8); wipers(V, c, L - 0.2, 9.4, 1.4, 2.4)
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) V.rod([L + 0.2, c + s * (1.4 + k), 4], [L + 0.4, c + s * (1.4 + k), 2 - (k % 2) * 0.5], 0.13, MATT)
    return V
  },
  bus(q = 4.6) { // two floors, open on top, for the day the team wins
    const L = 40, V = new Lot(q, 27, L + 2, 16), c = 8, w0 = 6, BAND = mat('#f7f0da', { gloss: 0.4 }), SEAT = mat('#c0564f'), SEAT2 = mat('#9c4540')
    V.fill(0.4, 0, 1.6, L + 0.6, 2 * c, 17, (x, y, z) => {
      const f = Math.abs(y - c), front = L - 0.35 * Math.max(0, z - 5.6) ** 0.8 * (z < 11.6 ? 0.55 : 0.62), round = Math.max(0, x - (front - 2.4)), w = w0 - round ** 2 * 0.13 - Math.max(0, 1.6 - x) ** 2 * 0.2
      if (f > w || x > front) return
      if (f > 3.4 && [8, 31].some((p) => Math.hypot(x - p, z - 2.7) < 3.2)) return HOLE
      const side = f > w - 0.5, nose = x > front - 0.6, tail = x < 1
      if (z > 11.4) { if (!side && !nose && !tail) return 0; const t = 14 + (x > L - 9 ? Math.min(2.6, (x - L + 9) * 1.1) : 0) + (nose ? 0.2 : 0); return z > t ? undefined : z > t - 0.35 ? CHROME : z > 14 ? (nose || side ? (Math.abs(y - c) < 0.2 ? CHROME : mat('#9cc7d4', { gloss: 0.9, glass: 1 })) : undefined) : Math.abs(z - 12.2) < 0.4 ? BAND : PAINT }
      if (!side && !nose && !tail) return z > 10.6 ? (Math.floor(x * 1.6) % 2 ? TAN2 : TAN) : z < 3.2 ? MATT : 0
      if (z > 10.4) return BAND
      if (nose) return z > 5.8 && z < 9.9 ? (f < 0.2 || f > w - 0.7 ? PAINT : GLASS) : Math.hypot(f - 4.2, z - 4.2) < 0.95 ? (Math.hypot(f - 4.2, z - 4.2) < 0.7 ? LAMP : CHROME) : f < 2.6 && z > 3 && z < 5 ? (Math.floor(z * 2.6) % 2 ? CHROME : MATT) : z < 2.4 ? MATT : PAINT
      if (tail) return z > 6 && z < 9.8 && f < 3.6 ? GLASS : f > 4.2 && z > 3.6 && z < 5 ? RED : z < 2.4 ? MATT : PAINT
      const u = (x - 3.2) % 4.8
      if (y > c && x > 33 && x < 36.4 && z > 2.4 && z < 9.9) return x < 33.3 || x > 36.1 || Math.abs(x - 34.7) < 0.17 || z > 9.6 ? BAND : GLASS // the door
      return z > 6 && z < 9.8 && x > 3 && x < 37 && u > 0.5 ? (Math.abs(z - 8.6) < 0.13 ? PAINT : GLASS) : Math.abs(z - 5) < 0.4 ? BAND : z < 2.4 ? MATT : PAINT
    })
    for (const p of [8, 31]) for (const s of [-1, 1]) wheel(V, p, c + s * 4.9, 2.7, 2.3, s, 7, RIM)
    const fans = [mat('#f4f1e8'), mat('#f0bf45'), mat('#5aa2cf'), mat('#ef9aa8'), PAINT, mat('#e5823a')]
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const x = 7 + k * 4.4, y = c + s * 2.9; V.fill(x - 1, y - 1.9, 11.4, x + 1.2, y + 1.9, 12.8, SEAT); V.fill(x - 1.4, y - 1.9, 12.8, x - 0.8, y + 1.9, 15.4, SEAT2); for (const e of [-0.95, 0.95]) if ((k * 5 + (s + 1) * 2 + (e > 0 ? 1 : 0)) % 7) { const n = (k * 3 + (s > 0 ? 2 : 0) + (e > 0 ? 1 : 0)) % 6; V.person(x + 0.2, y + e, 11.8, fans[n], 0.74); if (n % 2) V.rod([x + 0.2, y + e * 1.8, 15.8], [x + 1, y + e * 2, 18.8], 0.32, C.SKIN) } }
    V.person(L - 5, c + 0.4, 11.4, PAINT, 0.9); V.person(L - 5.4, c - 2.6, 11.4, fans[1], 0.84); V.person(L - 5.6, c + 3.2, 11.4, fans[2], 0.84); for (const s of [-1, 1]) V.rod([L - 4.8, c + 0.4 + s * 1.2, 16.8], [L - 4.4, c + 0.4 + s * 0.8, 20.4], 0.36, C.SKIN)
    V.fill(L - 5.8, c - 1.2, 20.2, L - 3, c + 2, 24.4, (x, y, z) => { const r = Math.hypot(x - L + 4.4, y - c - 0.4), h = z - 20.4; return r < (h < 0.6 ? 1 : h < 1.6 ? 0.35 : 0.7 + 0.42 * Math.sqrt(h - 1.5)) ? GOLD : undefined }); for (const s of [-1, 1]) V.fill(L - 4.7, c + 0.4 + s * 1.2 - 0.8, 21.8, L - 4.1, c + 0.4 + s * 1.2 + 0.8, 23.8, (x, y, z) => (Math.abs(Math.hypot(y - c - 0.4 - s * 1.1, z - 22.9) - 0.7) < 0.2 ? GOLD : undefined)) // the cup
    for (const s of [-1, 1]) for (let k = 0; k < 26; k++) { const x = 2.4 + k * 1.3, z = 13.4 - 0.9 * Math.abs(Math.sin(k * 0.52)); V.lump(x, c + s * (w0 + 0.1), z, 0.62, 0.42, 0.55, k % 2 ? mat('#ee8a2c') : mat('#f0bf45')) } // flowers along both sides
    V.rod([2.4, c, 11.4], [2.4, c, 24], 0.24, CHROME); V.fill(-3, c - 0.7, 20, 2.4, c + 0.7, 23.8, (x, y) => (Math.abs(y - c - 0.5 * Math.sin(x * 1.1)) < 0.24 ? PAINT : undefined)); for (const s of [-1, 1]) { V.rod([L - 2.6, c + s * 5.6, 8.6], [L - 1, c + s * 6.9, 8.6], 0.16, MATT); V.fill(L - 1.3, c + s * 6.9 - 0.4, 7, L - 0.8, c + s * 6.9 + 0.4, 9, MATT) }
    plate(V, L + 0.1, L + 0.5, c, 2.6); plate(V, 0, 0.5, c, 3); wipers(V, c, L - 0.4, 6, 1.2, 2.4)
    return V
  },
  race(q = 5.6) { // a racing car with open wheels
    const L = 33, V = new Vox(L + 1, 15, 11, q), c = 7.5, CARBON = mat('#25292b', { gloss: 0.3 }), WHT = mat('#f3f4f0', { gloss: 0.6 }), VISOR = mat('#1f3440', { gloss: 0.95 })
    for (const [p, R, T, y] of [[5.4, 2.75, 3.4, 5.1], [25.6, 2.6, 2.7, 5.4]]) for (const s of [-1, 1]) { V.fill(p - R, c + s * y - T / 2, 0, p + R, c + s * y + T / 2, 2 * R, (x, b, z) => { const r = Math.hypot(x - p, z - R), out = (b - c - s * y) * s + T / 2; return r > R || (r > R - 0.2 && (out < 0.25 || out > T - 0.25)) ? undefined : r > R * 0.66 ? (r > R * 0.84 && r < R * 0.91 && out > T - 0.3 ? mat('#f0bf45') : TYRE) : out > T - 0.4 ? 0 : r < R * 0.14 ? RED : Math.abs(((Math.atan2(z - R, x - p) / 6.2832) * 9 + 9.25) % 1 - 0.5) < 0.2 || r > R * 0.56 ? DARKRIM : MATT }); for (const [dx, z] of [[-1.6, 1.8], [1.6, 1.8], [0, 3.6]]) V.rod([p + dx * 1.3, c + s * (p < 10 ? 1.6 : 1), z * 0.9 + 0.3], [p, c + s * (y - T / 2), z], 0.17, CARBON) }
    const half = (x) => (x > 17 ? 1.9 - 0.95 * Math.min(1, (x - 17) / 13) : x > 6 ? 1.9 : 0.9 + (x / 6)), top = (x) => (x > 17 ? 4.4 - 2 * Math.min(1, (x - 17) / 14.6) ** 1.2 : x > 12.4 ? 4.6 : x > 9.6 ? 4.6 + 3 * ((12.4 - x) / 2.8) ** 0.5 : 7.6 - 4 * ((9.6 - x) / 9) ** 0.8)
    V.fill(0, 0, 0.8, L, 2 * c, 8.4, (x, y, z) => {
      const f = Math.abs(y - c), t = top(x), up = (z - 1) / (t - 1), w = half(x) * (x < 12.4 ? 1 - 0.62 * Math.max(0, (z - 4) / 3.6) : 1 - 0.22 * Math.max(0, up - 0.5) * 2)
      if (z < 1.5 && x > 4 && x < 21 && f < 5.4 - Math.max(0, x - 18) * 0.7) return z < 1.2 ? TAN2 : CARBON // the floor
      const low = x > 21 ? 1 + (x - 21) * 0.055 : 1
      if (f <= w && z <= t && z > low) { if (x > 13 && x < 16.8 && f < 1.35 && z > 2) return z > 4.4 ? 0 : MATT; if (x > 12 && x < 12.7 && z > 6 && z < 7.2 && f < 0.75) return MATT; return z < low + 0.4 ? CARBON : f < 0.4 && x > 17 && z > t - 0.5 ? WHT : x > 27.6 && x < 28.4 ? TONE : Math.abs(z - 2.6) < 0.24 && x < 27 ? WHT : PAINT }
      const p = f - 1.6, pod = x > 6.4 && x < 16 // the boxes at the sides
      if (pod && f < 4.7 - Math.max(0, 9.6 - x) * 0.7 && f > 1.4) { const h = 4.2 - 0.12 * p * p - Math.max(0, 9 - x) * 0.55; if (z < h && z > 1.4 + p * 0.12) return x > 15.5 && z > 1.9 && z < h - 0.4 && f > 2 && f < 4.3 ? MATT : z < 2.1 ? CARBON : Math.abs(z - 3) < 0.26 ? WHT : z > h - 0.5 && x > 9 && x < 13 && f > 2.4 && f < 3.8 && Math.floor(x * 2) % 2 ? CARBON : PAINT }
    })
    V.fill(26.8, 0, 0.7, L + 1, 2 * c, 3, (x, y, z) => { const f = Math.abs(y - c), lead = L - 0.4 - f * 0.3; if (f > 6.8) return; if (f > 6.35) return x < lead + 0.2 && x > 27.6 && z < 2.7 ? TONE : undefined; for (const [k, back, h] of [[0, 1.2, 1], [1, 2.4, 1.6], [2, 3.5, 2.2]]) if (x < lead - back + 1.4 && x > lead - back && Math.abs(z - h) < 0.16 + (lead - back + 1.4 - x) * 0.06 && (k === 0 || f > 1.5)) return k === 1 ? PAINT : k ? WHT : CARBON; return undefined }) // the front wing
    for (const s of [-1, 1]) V.fill(0, c + s * 4.5 - 0.17, 3.6, 4.4, c + s * 4.5 + 0.17, 8.6, (x, y, z) => (x > (8.6 - z) * 0.16 && x < 4.2 - (z - 3.6) * 0.1 ? (z > 5 && z < 7 && x > 1.2 && x < 3.2 ? WHT : PAINT) : undefined))
    V.fill(0, c - 4.5, 6.4, 4.2, c + 4.5, 8.6, (x, y, z) => (Math.abs(z - 7.1 - (4 - x) * 0.2) < 0.2 && x > 1.7 ? CARBON : Math.abs(z - 7.3 - (3 - x) * 0.36) < 0.2 && x < 1.6 ? TONE : undefined)); V.fill(0.4, c - 3.8, 3.4, 2, c + 3.8, 3.8, CARBON); V.fill(0.9, c - 0.3, 2.6, 2.4, c + 0.3, 7.2, CARBON); V.fill(0, c - 0.5, 2.2, 0.6, c + 0.5, 3.4, RED)
    V.lump(14.4, c, 5.5, 1.15, 1.05, 1.25, (x, y, z) => (x > 14.9 && z > 5 && z < 6 ? VISOR : z > 6.3 ? WHT : TONE)); V.rod([16.9, c, 4.4], [16.4, c, 6.6], 0.2, CARBON); for (const s of [-1, 1]) { V.rod([16.4, c, 6.6], [14.6, c + s * 1.45, 6.7], 0.22, CARBON); V.rod([14.6, c + s * 1.45, 6.7], [12.4, c + s * 1.4, 5.6], 0.22, CARBON); V.rod([17.4, c + s * 1.6, 4], [17.2, c + s * 3, 4.9], 0.12, CARBON); V.lump(17.2, c + s * 3.2, 5, 0.3, 0.7, 0.4, PAINT) }
    V.rod([20.4, c, 3.9], [20.4, c, 5.2], 0.1, CARBON)
    return V
  },
}
// the school's bus and the hospital's ambulance: boxes on wheels
export const wagon = (id, q) => { const bus = id === 'bus', L = bus ? 22 : 24, W = 10, YELLOW = mat('#f0bf45', { gloss: 0.4 }), WHITE = mat('#f3f4f0', { gloss: 0.4 }), GREEN = mat('#00c457', { gloss: 0.4 }), BLUE = mat('#5ab8ff', { glow: 1.2 }), skin = bus ? YELLOW : WHITE
  return car({ q, L, W, up: 2.4, R: 2.1, low: 1.4, wheels: [4.6, L - 4.4], nose: 0.08, tail: 0.02, tum: 0.05, brow: 0.2, chin: 0.1, paint: skin, top: skin, frame: skin, body: [[0, 6], [L, 5.6]], roof: bus ? [[0.4, 11.4], [L - 2.6, 11.4], [L - 0.6, 5.8]] : [[0.4, 11.6], [L - 7, 11.6], [L - 3.4, 6]], pillars: bus ? [[0.6, 0, 0.5], [4.6, 0, 0.3], [8.4, 0, 0.3], [12.2, 0, 0.3], [16, 0, 0.3], [L - 2.6, -0.2, 0.4]] : [[4.4, 0, 4.4], [12.4, 0, 3.6], [L - 7.4, 0, 0.5]], doors: bus ? [L - 6.4, L - 3] : [L - 9.4, L - 5], spokes: 6, rim: STEEL,
    skin: (x, f, z, { end, s, side }) => (x > end - 0.5 && z > 2.8 && z < 4.2 && f > s - 1.8 ? LAMP : x > end - 0.5 && z > 2.6 && z < 4.4 && f < 2.6 ? BLACK : side && z > 3.6 && z < 4.6 ? (bus ? BLACK : GREEN) : side && z < 2.2 ? BLACK : 0),
    more(V, { c }) { if (!bus) { V.fill(12, c - 3.4, 11.6, 14.6, c + 3.4, 12.8, BLUE); V.fill(4, c + W / 2 - 0.9, 6.6, 9.4, c + W / 2 + 0.2, 10.6, (x, y, z) => { const a = (x - 6.7) / 1.9, b = (z - 8.4) / 1.7; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0 ? GREEN : undefined }) } plate(V, L, L + 0.3, c, 1.7) } }) }
export const make = (id, q) => (TWO[id] ? TWO[id](q) : car({ ...CARS[id], ...(q && { q }) }))
export const names = [...Object.keys(TWO), ...Object.keys(CARS)]
export { car, plate, wipers, PAINT, TONE, SEAM, BLACK, MATT, CHROME, RIM, DARKRIM, GOLD, GLASS, LAMP, RED, AMBER, STEEL, IVORY }
