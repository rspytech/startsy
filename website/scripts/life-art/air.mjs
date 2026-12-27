// Everything that flies. x runs to the nose, y across, z up; 16 units are one tile of the city.
import { Vox, mat } from './voxel.mjs'

const PAINT = mat('#ffffff', { paint: 1, gloss: 0.6 }), TONE = mat('#ffffff', { paint: 0.62, gloss: 0.4 }), SKIN = mat('#f1f2ee', { gloss: 0.6 }), GREY = mat('#cfd4d3', { gloss: 0.4 }), WING = mat('#dfe3e1', { gloss: 0.35 }), LEAD = mat('#b9c0c1', { gloss: 0.7 }), LINE = mat('#aab1b1'), DARK = mat('#202a31', { gloss: 0.8 }), PANE = mat('#2c3f4a', { gloss: 0.8 }), RUBBER = mat('#1b1d1e'), STEEL = mat('#8c9394', { gloss: 0.5 }), CHROME = mat('#d5dadb', { gloss: 0.9 }), FAN = mat('#3a4043', { gloss: 0.4 }), HOLE = mat('#0c0e0f'), RED = mat('#f04a45', { glow: 1.1 }), GREEN = mat('#4be08a', { glow: 1.1 }), WHITE = mat('#ffffff', { glow: 1.1 }), YELLOW = mat('#f4c64f', { gloss: 0.3 }), GLASS = mat('#35525f', { gloss: 0.9, glass: 1 }), CARPET = mat('#b8413c'), WICKER = mat('#b07b43'), WICKER2 = mat('#8a5c2f'), ROPE = mat('#c9b68c'), IVORY = mat('#f1ead8', { gloss: 0.15 })
// r: the body's radius, kc: how high its middle is; wing: [middle, chord at the body, at the tip, how far swept back, height, thickness]; tail the same and how wide;
// fin: [chord, height]; engines: [front, how far out, height, radius, length]; windows: [from, to, apart, height over the middle]
const PLANES = {
  prop: { q: 3.5, L: 40, span: 52, H: 23, r: 3.7, kc: 7.4, nose: 7, cone: 18, wing: [24, 9.4, 8, 0, 11.4, 1.1], tail: [3.6, 6.4, 4.4, 1.6, 8.4, 9.5], fin: [8.6, 9.5], engines: [], windows: null, legs: 4.4, doors: [[23.4, 27]] },
  jet: { q: 3, L: 55, span: 53, H: 27, r: 3.9, kc: 8.2, nose: 12, cone: 17, wing: [28, 14, 4.2, 8, 5.4, 1.2], tail: [2.6, 7, 3.4, 4.6, 20, 10.5], fin: [11.5, 13], engines: [[14.6, 6.4, 10, 2.5, 10.5]], windows: [21.5, 37, 3.2, 0.9], legs: 5, doors: [[38.4, 41]], tips: 3 },
  long: { q: 2.5, L: 75, span: 69, H: 33, r: 4.8, kc: 10, nose: 14, cone: 21, wing: [37, 20, 5, 13, 6.4, 1.4], tail: [3, 9.4, 4.4, 6.4, 24, 13.5], fin: [14.5, 16.5], engines: [[19, 7.9, 12, 3.2, 14]], windows: [21, 55, 3.1, 1.1], legs: 6, doors: [[56, 59]], tips: 5.5 },
  liner: { q: 2, L: 105, span: 97, H: 44, r: 7.2, kc: 15.4, nose: 14, cone: 30, wing: [53, 27, 7, 21, 10.4, 1.7], tail: [4, 13, 6, 8.6, 18, 17.5], fin: [21, 24], engines: [[61, 15.5, 6.2, 4.3, 15], [51.5, 30, 7.4, 4.1, 14]], windows: [24, 91, 2.6, 1.3], legs: 6, doors: [[86.6, 89.4], [27, 29.8]], tips: 6, decks: 1 },
}
function plane(id, q0) {
  const o = PLANES[id], q = q0 || o.q, { L, span, H, r, kc, nose, cone, wing, tail, fin, engines, windows, legs, doors, tips, decks } = o, c = span / 2 + 1, V = new Vox(L + 2, span + 2, H + 2, q), thin = 0.55 / q, prop = id === 'prop'
  const blade = ([x, root, tip, back], half, i, f) => { const t = f / half, front = x + root / 2 - back * t, chord = root + (tip - root) * t; return t <= 1 && i <= front && i > front - chord ? (front - i) / chord : -1 } // 0 at the front edge, 1 at the back
  V.fill(0, 0, 0, L + 2, span + 2, H + 2, (x, y, z) => {
    const f = Math.abs(y - c), n = x - (L - nose), up = x < cone ? 1 - x / cone : 0, R = n > 0 ? r * Math.max(0, 1 - (n / nose) ** 2.2) ** 0.55 : r * (1 - 0.74 * up ** 1.15), mid = kc + r * 0.66 * up - (n > 0 ? (n / nose) ** 2 * r * 0.24 : 0), d2 = f * f + (z - mid) ** 2
    if (x <= L && d2 <= R * R) {
      const skin = Math.sqrt(d2) > R - 0.9
      if (!skin) return SKIN
      if (prop && n > nose - 2.6) return CHROME
      if (n > nose * 0.1 && z > kc + r * 0.24 && z < kc + r * 0.62) return f < 0.3 || Math.abs(n - nose * 0.3) < 0.3 || Math.abs(f - r * 0.52) < 0.28 || Math.abs(n - nose * 0.12) < 0.25 ? SKIN : DARK // the cockpit
      for (const [a, b] of doors) if (f > R * 0.6 && x > a - thin && x < b + thin && z > mid - r * 0.5 && z < mid + r * 0.62 && (y > c || id === 'liner')) { const e = x < a + thin || x > b - thin || z < mid - r * 0.5 + 2 * thin || z > mid + r * 0.62 - 2 * thin; if (e) return LINE; if (prop) return z > mid + 0.4 ? DARK : SKIN; if (Math.abs(x - (a + b) / 2) < 0.6 && Math.abs(z - mid - 1.2) < 0.7) return PANE }
      if (prop && f > R * 0.5 && x > 15.6 && x < 22.6 && z > mid + 0.5 && z < mid + 2.9) return DARK
      if (windows && f > R * 0.6 && x > windows[0] && x < windows[1]) { const s = ((x - windows[0]) % windows[2]) / windows[2]; if (s > 0.22 && s < 0.72 && Math.abs(z - mid - windows[3]) < 0.75) return PANE; if (decks && x > 58 && s > 0.22 && s < 0.72 && Math.abs(z - mid - 4.6) < 0.7) return PANE }
      const k = (z - mid) / r
      if (id !== 'liner' ? k < -0.3 + 0.35 * up && k > -0.52 + 0.35 * up : k < -0.24 && k > -0.36) return PAINT
      if (id !== 'liner' ? k < -0.58 + 0.35 * up && k > -0.66 + 0.35 * up : k < -0.42 && k > -0.48) return TONE
      if (x < cone * 0.55 && k > 0.2 - (cone * 0.55 - x) * 0.09 && id !== 'jet') return PAINT
      return k < -0.7 ? GREY : SKIN
    }
    for (const [front, out, h, e, len] of engines) { // the engines
      const d = Math.sqrt((f - out) ** 2 + (z - h) ** 2), t = (front - x) / len
      if (t >= 0 && t <= 1 && d < e * (t < 0.12 ? 0.9 + t * 0.85 : t > 0.6 ? 1 - (t - 0.6) * 0.75 : 1)) {
        if (t < 0.14 && d < e * 0.8) return t < 0.09 ? (d < e * (0.1 + t * 2) ? (Math.atan2(z - h, y - (y > c ? c + out : c - out)) > 1.2 ? WHITE : FAN) : 0) : Math.floor(((Math.atan2(z - h, y - (y > c ? c + out : c - out)) + d * 0.18) / (2 * Math.PI)) * 22 + 22) % 2 ? FAN : HOLE
        if (t < 0.13) return CHROME
        return t > 0.94 ? HOLE : t > 0.8 ? STEEL : id === 'liner' ? (t < 0.5 ? PAINT : SKIN) : t > 0.3 && t < 0.36 ? PAINT : SKIN
      }
      if (id === 'liner') { if (Math.abs(f - out) < 0.45 && z > h && z < wing[4] + 0.6 && x < front - len * 0.3 && x > front - len * 1.05) return GREY } else if (f < out && f > R - 0.5 && Math.abs(z - h + (out - f) * 0.1) < 0.5 && x < front - len * 0.32 && x > front - len * 0.82) return WING
    }
    const w = blade(wing, span / 2, x, f), lift = wing[4] + (prop ? 0 : f * 0.045), thick = wing[5] * (1 - 0.55 * (f / (span / 2))) * (w < 0.25 ? 0.55 + 1.8 * w : 1.1 - 0.75 * (w - 0.25))
    if (w >= 0 && Math.abs(z - lift) < thick) {
      if (f > span / 2 - 1.1 && w > 0.1 && w < 0.4) return y > c ? RED : GREEN
      if (prop && f > span / 2 - 7) return f < span / 2 - 6 ? TONE : PAINT
      return w < 0.07 ? LEAD : w > 0.72 && (Math.abs(w - 0.74) < thin * 0.12 || (Math.abs(f - span * 0.2) < thin && w > 0.74) || (Math.abs(f - span * 0.33) < thin && w > 0.74)) ? LINE : WING
    }
    if (tips && f > span / 2 - 1 && f <= span / 2 + 0.2) { const base = wing[0] + wing[1] / 2 - wing[3], h = z - lift; if (h > 0 && h < tips && x < base - h * 0.9 && x > base - wing[2] - h * 0.55) return PAINT }
    const t = blade(tail, tail[5], x, f)
    if (t >= 0 && Math.abs(z - tail[4]) < 0.55) return t < 0.1 ? LEAD : Math.abs(t - 0.66) < thin * 0.2 ? LINE : id === 'liner' ? WING : t > 0.66 && prop ? PAINT : SKIN
    const h = z - (kc + r * 0.62)
    if (h > 0 && h <= fin[1] && f < (id === 'liner' ? 0.95 : 0.6)) {
      const p = h / fin[1], front = fin[0] + 3.4 - p * fin[0] * 0.95, back = Math.max(0.3, 1.8 - p * 1.6)
      if (x <= front && x >= back) { const m = (front - x) / (front - back), S = Math.abs(p - 0.62) < 0.17 && Math.abs(m - 0.42) < 0.24; return S ? SKIN : Math.abs(m - 0.72) < thin * 0.16 ? TONE : p < 0.06 ? TONE : PAINT } // Dot's square on the tail
    }
  })
  for (const s of [-1, 1]) { // wheels
    const x = wing[0] - 2.4, y = c + s * legs, n = id === 'liner' ? 2 : 1
    V.rod([x, y, 1.6], [x + 0.6, c + s * (legs - (prop ? 2.4 : 0.6)), kc - r * (prop ? 0.8 : 0.4)], 0.34, STEEL)
    for (let k = 0; k < n; k++) for (const e of id === 'prop' ? [0] : [-0.62, 0.62]) tyre(x + (k - (n - 1) / 2) * 3.4, y + e, 1.5)
  }
  { const x = L - nose - (prop ? -1.6 : 1.4); V.rod([x, c, 1.3], [x - 0.6, c, kc - r * 0.7], 0.32, STEEL); for (const e of prop ? [0] : [-0.5, 0.5]) tyre(x, c + e, 1.25) }
  function tyre(x, y, R) { V.fill(x - R, y - 0.42, 0, x + R, y + 0.42, 2 * R, (a, b, k) => { const d = Math.hypot(a - x, k - R); return d > R ? undefined : d < R * 0.45 ? CHROME : RUBBER }) }
  if (prop) { // the propeller, two struts, a step
    const x = L - 0.2; V.lump(x, c, kc - 0.9, 1.4, 1.1, 1.1, CHROME)
    V.fill(x - 0.3, c - 7, kc - 8, x + 0.4, c + 7, kc + 6.2, (a, y, z) => { const p = (y - c) * 0.42 + (z - kc + 0.9) * 0.91, m = (y - c) * 0.91 - (z - kc + 0.9) * 0.42; return Math.abs(m) < 0.75 - Math.abs(p) * 0.05 && Math.abs(p) < 6.6 && Math.abs(p) > 0.9 ? (Math.abs(p) > 5.6 ? YELLOW : FAN) : undefined })
    for (const s of [-1, 1]) V.rod([23.4, c + s * 3.2, kc - 2.6], [24, c + s * 14.6, 11], 0.3, STEEL)
    V.lump(24, c, 13, 0.4, 0.4, 0.8, RED)
  }
  if (id === 'jet' || id === 'long') { // the door is open: steps and a carpet
    const [a, b] = doors[0], y0 = c + r * 0.86, z0 = kc - r * 0.5
    V.fill(a + 0.2, c + r * 0.4, z0, b - 0.2, c + r + 1, kc + r * 0.6, (x, y, z) => ((y - c) ** 2 + (z - kc) ** 2 <= (r + 0.1) ** 2 ? HOLE : undefined))
    const n = 5; for (let k = 0; k < n; k++) V.fill(a + 0.1, y0 + k * 1.15, 0, b - 0.1, y0 + (k + 1) * 1.15, z0 * (1 - k / n), (x, y, z) => (z > z0 * (1 - k / n) - 0.5 ? WING : x < a + 0.6 || x > b - 0.6 ? GREY : undefined))
    for (const x of [a + 0.3, b - 0.3]) V.rod([x, y0, z0 + 2.4], [x, y0 + n * 1.15, 2.6], 0.17, CHROME), V.rod([x, y0 + n * 1.15, 0], [x, y0 + n * 1.15, 2.6], 0.17, CHROME)
    V.fill(a - 0.1, y0 + n * 1.15, 0, b + 0.1, y0 + n * 1.15 + 7, 0.35, CARPET)
  }
  V.lump(L * 0.55, c, kc + r + 0.4, 0.7, 0.3, 0.7, RED)
  return V
}
function heli(q = 3.5) {
  const L = 53, B = 46, c = B / 2, V = new Vox(L, B, 24, q), m = 34, z0 = 9.6
  const belly = (x) => (x > m ? 10.4 : 13)
  V.fill(0, 0, 0, L, B, 24, (x, y, z) => {
    const f = Math.abs(y - c), n = (x - m) / belly(x), t = Math.hypot(n, f / 5.7, (z - z0) / (z > z0 ? 6 : 5.4))
    if (t <= 1) {
      if (t < 0.88) return HOLE
      if (x > m + 0.6 && z > z0 - 1.7 - (x - m) * 0.22) return f < 0.32 || Math.abs(x - m - 1.3) < 0.36 || Math.abs(z - z0 - 3.9) < 0.3 ? PAINT : GLASS // the big front window
      if (f > 2.6 && z > z0 - 0.2 && z < z0 + 3.4 && ((x > m - 4.6 && x < m + 0.2) || (x > m - 9.2 && x < m - 5.4))) return GLASS
      if (f > 3 && Math.abs(x - m + 5) < 0.2 && z > z0 - 3.8 && z < z0 + 3.4) return LINE
      if (f > 4 && x > m - 4.2 && x < m - 3 && Math.abs(z - z0 + 1) < 0.25) return CHROME
      return z < z0 - 2.6 ? SKIN : Math.abs(z - z0 + 2.4 - (m - x) * 0.05) < 0.45 ? TONE : PAINT
    }
    if (x >= 3 && x < m - 7) { const R = 0.75 + (x - 3) * 0.062, mid = 11.6 + (m - x) * 0.035; if (f * f + (z - mid) ** 2 < R * R) return x < 9 && x > 7.4 ? SKIN : x > 14 && x < 15 ? TONE : PAINT } // the tail
    if (f < 0.55) { const r = Math.hypot(x - 3.8, z - 13.6); if (r < 3.5 && r > 2.8) return PAINT; if (r <= 2.8) return Math.floor((Math.atan2(z - 13.6, x - 3.8) / (2 * Math.PI)) * 10 + 10.3) % 2 && f < 0.3 ? FAN : r < 0.7 ? CHROME : undefined; if (x < 6.4 && z > 15.6 && z < 20.4 && x > 0.6 + (20.4 - z) * 0.25 && x < 3 + (20.4 - z) * 0.75) return z > 19.2 ? SKIN : TONE }
    if (Math.abs(z - 12.4) < 0.35 && x > 9 && x < 12.4 && f < 5.4) return f > 4.8 ? SKIN : PAINT
    if (x > m - 9 && x < m + 1 && f < 2.6 && z > 14 && z < 17.4 - Math.abs(x - m + 4) * 0.28) return x < m - 7.4 ? HOLE : Math.floor(x * 1.6) % 4 === 0 && f > 1.6 ? TONE : PAINT // the turbine
  })
  V.rod([m - 3, c, 17], [m - 3, c, 19.8], 0.6, STEEL); V.lump(m - 3, c, 19.8, 1.5, 1.5, 0.7, FAN)
  V.fill(m - 24, 0, 19.4, m + 18, B, 20.1, (x, y) => { const a = x - m + 3, b = y - c, p = a * 0.86 + b * 0.51, s = b * 0.86 - a * 0.51, r = Math.max(Math.abs(p), Math.abs(s)); return r < 20.6 && (Math.abs(p) < 0.85 || Math.abs(s) < 0.85) ? (r > 18.6 ? YELLOW : r > 17.8 ? FAN : FAN) : undefined })
  for (const s of [-1, 1]) { V.rod([m - 13, c + s * 5.6, 0.7], [m + 8, c + s * 5.6, 0.7], 0.42, STEEL); V.rod([m + 8, c + s * 5.6, 0.7], [m + 10.4, c + s * 5.6, 2.1], 0.42, STEEL); for (const x of [m - 7, m + 3]) V.rod([x, c + s * 5.6, 0.8], [x, c + s * 3, 5], 0.4, STEEL); V.fill(m - 3, c + s * 5.6 - 0.5, 2.4, m + 1, c + s * 5.6 + 0.5, 2.8, STEEL) }
  V.lump(m + 7.4, c, 4.9, 0.9, 0.9, 0.9, (x) => (x > m + 7.7 ? WHITE : FAN)); V.lump(m - 9, c + 5.4, 9, 0.4, 0.4, 0.4, RED)
  return V
}
function balloon(q = 4) { // with Dot in the basket
  const c = 16, V = new Vox(32, 32, 50, q), GREEN2 = mat('#00de62'), EYE = mat('#0a0a0a'), FIRE = mat('#ffb23c', { glow: 1.25 }), FIRE2 = mat('#fff3c4', { glow: 1.35 })
  V.fill(0, 0, 13, 32, 32, 50, (x, y, z) => {
    const r = Math.hypot(x - c, y - c), h = z - 13, R = z > 32 ? 15.4 * Math.sqrt(Math.max(0, 1 - ((z - 32) / 17) ** 2)) : 3.6 + 11.8 * Math.sin((h / 19) * 1.5708) ** 1.1
    if (r > R || r < R - 1.2) return
    const a = (Math.atan2(y - c, x - c) / (2 * Math.PI)) * 16 + 16, g = Math.floor(a), p = Math.abs(a - g - 0.5)
    if (z > 26 && z < 31.4) { const t = Math.abs(z - 28.7) / 2.7; return Math.abs(z - 28.7) > 2.3 ? TONE : p < 0.42 * (1 - t) ? PAINT : IVORY }
    return z > 47.4 ? TONE : p > 0.485 ? TONE : g % 2 ? PAINT : IVORY
  })
  V.fill(0, 0, 11, 32, 32, 14, (x, y, z) => { const r = Math.hypot(x - c, y - c), R = 3.1 + (z - 11) * 0.22; return r < R && r > R - 0.5 ? TONE : undefined })
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { V.rod([c + a * 3, c + b * 3, 5.4], [c + a * 2.5, c + b * 2.5, 12], 0.2, ROPE); V.rod([c + a * 3.2, c + b * 1, 5.4], [c + a * 2.8, c + b * 0.8, 12], 0.13, ROPE); V.lump(c + a * 3.9, c + b * 1.2, 3.2, 0.6, 0.6, 0.9, ROPE) }
  V.fill(c - 3.6, c - 3.6, 0, c + 3.6, c + 3.6, 6, (x, y, z) => { const e = Math.max(Math.abs(x - c), Math.abs(y - c)); if (e < 2.9 && z > 0.8) return 0; return z > 5.3 ? WICKER2 : z < 0.7 ? WICKER2 : (Math.floor((Math.abs(x - c) > Math.abs(y - c) ? y : x) * 1.7) + Math.floor(z * 1.7)) % 2 ? WICKER : WICKER2 })
  V.fill(c - 2, c - 2, 3, c + 2, c + 2, 8.6, (x, y, z) => { const front = x > c + 1.6 || y > c + 1.6, p = x > c + 1.6 ? c - y : x - c; return front && z > 6.4 && z < 7.7 && (Math.abs(p - 0.75) < 0.35 || Math.abs(p + 0.75) < 0.35) ? EYE : GREEN2 })
  V.fill(c - 1.4, c - 1.4, 10.4, c + 1.4, c + 1.4, 11, STEEL); V.lump(c, c, 12.6, 0.9, 0.9, 1.7, FIRE); V.lump(c, c, 12.2, 0.5, 0.5, 1, FIRE2)
  return V
}
export const make = (id, q) => (id === 'heli' ? heli(q) : id === 'balloon' ? balloon(q) : plane(id, q))
export const names = ['balloon', 'prop', 'heli', 'jet', 'long', 'liner']
