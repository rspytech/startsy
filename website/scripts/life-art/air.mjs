// Everything that flies. x runs to the nose, y across, z up; 16 units are one tile of the city.
import { C, Lot } from './parts.mjs'
import { Vox, mat } from './voxel.mjs'

const PAINT = mat('#ffffff', { paint: 1, gloss: 0.6 }), TONE = mat('#ffffff', { paint: 0.62, gloss: 0.4 }), SKIN = mat('#f1f2ee', { gloss: 0.6 }), GREY = mat('#cfd4d3', { gloss: 0.4 }), WING = mat('#dfe3e1', { gloss: 0.35 }), LEAD = mat('#b9c0c1', { gloss: 0.7 }), LINE = mat('#aab1b1'), DARK = mat('#202a31', { gloss: 0.8 }), PANE = mat('#2c3f4a', { gloss: 0.8 }), RUBBER = mat('#1b1d1e'), STEEL = mat('#8c9394', { gloss: 0.5 }), CHROME = mat('#d5dadb', { gloss: 0.9 }), FAN = mat('#3a4043', { gloss: 0.4 }), HOLE = mat('#0c0e0f'), RED = mat('#f04a45', { glow: 1.1 }), GREEN = mat('#4be08a', { glow: 1.1 }), WHITE = mat('#ffffff', { glow: 1.1 }), YELLOW = mat('#f4c64f', { gloss: 0.3 }), GLASS = mat('#35525f', { gloss: 0.9, glass: 1 }), CARPET = mat('#b8413c'), WICKER = mat('#b07b43'), WICKER2 = mat('#8a5c2f'), ROPE = mat('#c9b68c'), IVORY = mat('#f1ead8', { gloss: 0.15 }), DOT = mat('#00de62', { glow: 0.92 }), DARKDOT = mat('#00a84a', { glow: 0.9 })
// r: the body's radius, kc: how high its middle is; wing: [middle, chord at the body, at the tip, how far swept back, height, thickness]; tail the same and how wide;
// fin: [chord, height]; engines: [front, how far out, height, radius, length]; windows: [from, to, apart, height over the middle]
const PLANES = {
  prop: { q: 3.5, L: 40, span: 52, H: 23, r: 3.7, kc: 7.4, nose: 7, cone: 18, wing: [24, 9.4, 8, 0, 11.4, 1.1], tail: [3.6, 6.4, 4.4, 1.6, 8.4, 9.5], fin: [8.6, 9.5], engines: [], windows: null, legs: 4.4, doors: [[23.4, 27]] },
  jet: { q: 3, L: 55, span: 53, H: 27, r: 3.9, kc: 8.2, nose: 12, cone: 17, wing: [28, 14, 4.2, 8, 5.4, 1.2], tail: [2.6, 7, 3.4, 4.6, 20, 10.5], fin: [11.5, 13], engines: [[14.6, 6.4, 10, 2.5, 10.5]], windows: [21.5, 37, 3.2, 0.9], legs: 5, doors: [[38.4, 41]], tips: 3 },
  long: { q: 2.8, L: 75, span: 69, H: 33, r: 4.8, kc: 10, nose: 14, cone: 21, wing: [37, 20, 5, 13, 6.4, 1.4], tail: [3, 9.4, 4.4, 6.4, 24, 13.5], fin: [14.5, 16.5], engines: [[19, 7.9, 12, 3.2, 14]], windows: [21, 55, 3.1, 1.1], legs: 6, doors: [[56, 59]], tips: 5.5 },
  liner: { q: 2.6, L: 105, span: 97, H: 44, r: 7.2, kc: 15.4, nose: 14, cone: 30, wing: [53, 27, 7, 21, 10.4, 1.7], tail: [4, 13, 6, 8.6, 18, 17.5], fin: [21, 24], engines: [[61, 15.5, 6.2, 4.3, 15], [51.5, 30, 7.4, 4.1, 14]], windows: [24, 91, 2.6, 1.3], legs: 6, doors: [[86.6, 89.4], [27, 29.8]], tips: 6, decks: 1 },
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
// a paraglider: a wing of cloth, its lines, and somebody sitting below it
function glider(q = 4.4) {
  const B = 46, c = B / 2, m = 11, V = new Lot(q, 48, 22, B), R = 22.4, z0 = 22, wing = (a) => [c + R * Math.sin(a), z0 + R * Math.cos(a)] // it bends down on both sides
  V.fill(0, 0, z0, 22, B, 48, (x, y, z) => {
    const r = Math.hypot(y - c, z - z0), a = Math.atan2(y - c, z - z0), t = Math.abs(a) / 1.12; if (t > 1) return
    const chord = 11.4 * Math.sqrt(Math.max(0, 1 - t ** 2.6)), front = m + chord * 0.46 - t * t * 1.4, u = (front - x) / chord; if (u < 0 || u > 1) return
    const thick = 0.42 + 1.05 * Math.sqrt(u) * (1 - u) * 2.2, cell = Math.floor(((a + 1.12) / 2.24) * 26), seam = Math.abs(((((a + 1.12) / 2.24) * 26) % 1) - 0.5) > 0.44
    if (Math.abs(r - R - 0.5) > thick) return
    if (u < 0.09) return cell % 2 ? HOLE : TONE
    return seam ? TONE : t > 0.86 ? TONE : Math.abs(t - 0.62) < 0.1 ? IVORY : u > 0.78 ? IVORY : Math.abs(a) < 0.16 && u > 0.24 && u < 0.62 ? IVORY : PAINT
  })
  for (const s of [-1, 1]) for (const a of [0.12, 0.34, 0.56, 0.78, 1]) { const [y, z] = wing(a * s); for (const e of [2.4, -2.6]) V.rod([m + e * (1 - a * 0.4), y, z], [m + e * 0.12, c + s * 1.3, 12.4], 0.13, ROPE); V.rod([m, c + s * 1.3, 12.4], [m, c + s * 1.2, 8.6], 0.16, FAN) }
  V.fill(m - 2.2, c - 1.7, 4.4, m + 1.6, c + 1.7, 8, (x, y, z) => (x < m - 1.2 || z < 5.8 ? TONE : undefined)); V.fill(m - 1, c - 1.3, 5.8, m + 0.9, c + 1.3, 9.6, PAINT) // the seat and who sits in it
  V.fill(m - 0.6, c - 1.1, 5, m + 5, c + 1.1, 6.6, (x, y) => (Math.abs(y - c) > 0.18 ? FAN : undefined)); V.fill(m + 4.4, c - 1.1, 4.4, m + 5.8, c + 1.1, 6.4, (x, y) => (Math.abs(y - c) > 0.18 ? YELLOW : undefined))
  V.fill(m - 1.1, c - 1.1, 9.6, m + 1, c + 1.1, 11.8, (x, y, z) => (z > 10.7 ? RED : x > m + 0.5 && z > 10.2 ? DARK : C.SKIN)); for (const s of [-1, 1]) { V.rod([m, c + s * 1.4, 9], [m + 0.7, c + s * 2, 11.6], 0.34, C.SKIN) }
  return V
}
// a flying taxi: four doors less, six rotors more
function taxi(q = 4.2) {
  const L = 42, B = 44, c = B / 2, V = new Lot(q, 21, L, B), m = 21, z0 = 8.6, FOIL = mat('#eef0ec', { gloss: 0.7 })
  V.fill(0, 0, 0, L, B, 21, (x, y, z) => {
    const f = Math.abs(y - c), n = (x - m - 2) / (x > m + 2 ? 10.6 : 15.6), t = Math.hypot(n, f / (5 - Math.max(0, m - x) * 0.13), (z - z0) / (z > z0 ? 5.2 : 4.4))
    if (t > 1) return
    if (t < 0.88) return HOLE
    if (x > m - 6 && z > z0 + 0.1 - (x > m + 5 ? (x - m - 5) * 0.34 : 0) && z < z0 + 4.4) return Math.abs(f) < 0.26 && x > m + 4 ? FOIL : Math.abs(x - m - 0.4) < 0.36 || Math.abs(z - z0 - 0.3 + (x > m + 5 ? (x - m - 5) * 0.34 : 0)) < 0.24 ? FOIL : GLASS
    if (f > 2.6 && Math.abs(x - m + 5.6) < 0.18 && z > z0 - 3.4) return LINE
    return Math.abs(z - z0 + 1.6) < 0.42 ? TONE : z < z0 - 1.6 ? FOIL : PAINT
  })
  const arm = [[m + 7, 12, 14.4], [m - 1.4, 18, 14.8], [m - 10, 12, 15.2]]
  for (const s of [-1, 1]) for (const [x, out, z] of arm) {
    V.rod([m - 1 + (x - m) * 0.32, c + s * 3, z0 + 3.4], [x, c + s * out, z - 1.4], 0.62, FOIL); V.rod([x, c + s * out, z - 2.6], [x, c + s * out, z], 0.95, PAINT); V.lump(x, c + s * out, z - 2.8, 0.95, 0.95, 0.7, TONE); V.lump(x, c + s * out, z + 0.4, 0.8, 0.8, 0.5, CHROME)
    V.fill(x - 6, c + s * out - 6, z + 0.1, x + 6, c + s * out + 6, z + 0.6, (a, b) => { const p = a - x, r = b - c - s * out, w = 0.6 + s * 0.5 + x, u = p * Math.cos(w) + r * Math.sin(w), v = Math.abs(r * Math.cos(w) - p * Math.sin(w)); return Math.abs(u) < 5.8 && v < 0.62 - Math.abs(u) * 0.04 ? (Math.abs(u) > 4.9 ? YELLOW : FAN) : undefined })
  }
  for (const s of [-1, 1]) { V.rod([5.4, c + s * 0.8, z0 + 1.4], [1.8, c + s * 5.4, z0 + 7.6], 0.5, PAINT); V.fill(0, c + s * 0.4 - 6, z0 + 1, 7, c + s * 0.4 + 6, z0 + 8.4, (x, y, z) => { const o = (y - c) * s, h = z - z0 - 1; return o > 0 && Math.abs(o - 0.6 - h * 0.74) < 0.5 && x < 6.4 - h * 0.44 && x > 2.6 - h * 0.34 ? (h > 6 ? TONE : PAINT) : undefined }) } // the tail like a V
  for (const s of [-1, 1]) { V.rod([m - 9, c + s * 4.6, 0.6], [m + 8.4, c + s * 4.6, 0.6], 0.42, STEEL); V.rod([m + 8.4, c + s * 4.6, 0.6], [m + 10, c + s * 4.6, 1.7], 0.42, STEEL); for (const x of [m - 5, m + 4]) V.rod([x, c + s * 4.6, 0.7], [x, c + s * 2.6, z0 - 3.4], 0.38, STEEL) }
  V.lump(m + 12.2, c, z0 - 0.8, 0.5, 1.3, 0.5, WHITE); V.lump(m - 1, c, z0 + 5.4, 0.4, 0.4, 0.4, RED)
  return V
}
function airship(q = 2.8) {
  const L = 112, W = 40, c = W / 2, V = new Vox(L, W, 48, q), z0 = 27, R = 14.2, m = 60, fat = (x) => { const t = x > m ? (x - m) / (L - 4 - m) : (m - x) / (m - 3); return t >= 1 ? 0 : R * Math.sqrt(1 - t ** (x > m ? 2.3 : 1.9)) }
  V.fill(0, 0, 0, L, W, 48, (x, y, z) => {
    const f = y - c, h = z - z0, r = Math.hypot(f, h), w = fat(x)
    if (r <= w && w > 0) {
      if (r < w - 1.4) return
      const a = Math.atan2(h, Math.abs(f)), rib = Math.abs((((a / 3.1416) * 11 + 40) % 1) - 0.5) > 0.46, ring = Math.abs(((x - 6) % 17) - 0.4) < 0.24
      if (x > L - 9) return x > L - 6 ? TONE : PAINT
      const p = Math.abs(x - m - 4), k = h + 0.6 // Dot's face on its side
      if (Math.abs(f) > w * 0.55 && p < 6.4 && Math.abs(k) < 6.4) return Math.abs(k - 1.4) < 1.5 && Math.abs(p - 2.3) < 1.2 ? FAN : p > 5.8 || Math.abs(k) > 5.8 ? DARKDOT : DOT
      if (h < -w * 0.42 && h > -w * 0.6) return TONE
      return h < -w * 0.42 || x < 24 ? PAINT : rib || ring ? GREY : SKIN
    }
    const g = 27 - x // four fins at the back
    if (g > 0 && g < 24) for (const [u, v] of [[Math.abs(f), h], [h, f], [-h, f]]) if (Math.abs(v) < 0.75 && u > fat(x) - 1 && u < 14.8 - Math.max(0, 9 - g) * 1.3 && x > 3.4 + Math.max(0, u - 11) * 0.4) return g < 6.4 + Math.max(0, u - 9) * 0.2 ? PAINT : x < 7.6 ? TONE : PAINT
  })
  V.fill(44, c - 4.6, 5.4, 78, c + 4.6, 14.4, (x, y, z) => { const f = Math.abs(y - c), p = Math.abs(x - 61) / 17, w = 4.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, p - 0.6) ** 2 * 5.6)), low = 6 + Math.max(0, p - 0.55) * 7; if (f > w || z < low) return; const skin = f > w - 0.8 || p > 0.86 || z < low + 0.8; return !skin ? HOLE : z > 8.6 && z < 11.8 ? ((x - 44) % 4.4 < 0.7 && x < 74 ? SKIN : x > 74 ? GLASS : PANE) : z < 7.4 ? TONE : z > 12.8 ? GREY : SKIN }) // where one sits
  for (const s of [-1, 1]) for (const x of [38, 72]) { const y = c + s * 12.4; V.rod([x, c + s * 7, 15], [x, y, 12.4], 0.5, STEEL); V.fill(x - 4, y - 2, 10, x + 4, y + 2, 14.8, (a, b, z) => { const r = Math.hypot(b - y, z - 12.4), t = (a - x + 4) / 8; return r < 1.8 * Math.sin(Math.min(1, t * 1.3 + 0.2) * 1.9) ? (t > 0.86 ? FAN : PAINT) : undefined }); V.fill(x + 4, y - 4.4, 8, x + 4.6, y + 4.4, 16.8, (a, b, z) => { const u = (b - y) * 0.8 + (z - 12.4) * 0.6, v = (b - y) * 0.6 - (z - 12.4) * 0.8; return Math.abs(v) < 0.55 && Math.abs(u) < 4.2 ? (Math.abs(u) > 3.4 ? YELLOW : FAN) : undefined }) }
  V.lump(m, c, z0 + R + 0.5, 0.6, 0.6, 0.6, RED); V.lump(61, c, 5.8, 0.5, 0.5, 0.5, RED); V.rod([L - 5, c, z0], [L - 0.6, c, z0], 0.5, STEEL)
  return V
}
// a rocket on its pad, with the tower one goes up
function rocket(q = 2.7) {
  const V = new Lot(q, 128, 54, 54), cx = 31, cy = 29, r = 5.4, z0 = 13, body = 74, nose = 17, ORANGE = mat('#e5823a', { gloss: 0.2 }), ORANGE2 = mat('#b9602a'), CON = mat('#b9b6aa'), CON2 = mat('#a19e93'), SMOKE = [mat('#eef0ee'), mat('#dfe3e1'), mat('#cbd1cf')]
  V.fill(2, 4, 0, 52, 52, 4, (x, y, z) => { const e = Math.min(x - 2, 52 - x, y - 4, 52 - y); return z > 3 && e < 0.8 ? YELLOW : (x % 8 < 0.4 || y % 8 < 0.4) && z > 3.5 ? CON2 : e < 0.8 && z < 3 ? (Math.floor((x + y) / 2) % 2 ? YELLOW : FAN) : CON }); V.fill(cx - 9, cy - 9, 1, cx + 9, cy + 9, 4, (x, y) => (Math.hypot(x - cx, y - cy) < 8.4 ? HOLE : undefined))
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { V.rod([cx + a * 8, cy + b * 8, 4], [cx + a * 5, cy + b * 5, z0 + 3], 0.9, STEEL); V.fill(cx + a * 8 - 1.4, cy + b * 8 - 1.4, 3.6, cx + a * 8 + 1.4, cy + b * 8 + 1.4, 6, STEEL) }
  V.fill(cx - r - 1, cy - r - 1, z0 - 6, cx + r + 1, cy + r + 1, z0 + body + nose + 2, (x, y, z) => {
    const d = Math.hypot(x - cx, y - cy), h = z - z0, a = Math.atan2(y - cy, x - cx)
    if (h < 0) { const n = 2.4 + 1.9 * Math.sqrt(-h / 6) ** 1.1; return d < n && d > n - 1 ? (h < -5 ? FAN : STEEL) : undefined }
    const w = h < body ? r : r * Math.sqrt(Math.max(0, 1 - ((h - body) / nose) ** 1.7)); if (d > w || d < w - 1.5) return
    if (h > body + nose - 5) return PAINT
    if (h > body) { const o = [[0.785, 5.4]].some(([k, u]) => Math.hypot((a - k) * r, h - body - u) < 1.9); return o ? (Math.hypot((a - 0.785) * r, h - body - 5.4) < 1.3 ? PANE : CHROME) : SKIN }
    if (h < 7) return Math.floor(((a / 6.2832) * 8 + 8)) % 2 ? FAN : SKIN
    if (h > 50 && h < 56) return PAINT
    if (Math.abs(h - 28) < 0.5 || Math.abs(h - 49) < 0.4 || Math.abs(h - 57) < 0.4) return FAN
    const u = (a - 0.785) * r, k = h - 38 // Dot's square on it
    if (Math.abs(u) < 3 && Math.abs(k) < 3) return Math.abs(k - 0.7) < 0.75 && Math.abs(Math.abs(u) - 1.15) < 0.62 ? FAN : DOT
    return h < 27 && h > 24 ? PAINT : SKIN
  })
  for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) V.fill(cx - 12, cy - 12, z0 - 5, cx + 12, cy + 12, z0 + 17, (x, y, z) => { const u = (x - cx) * a + (y - cy) * b, v = Math.abs((x - cx) * b + (y - cy) * a), h = z - z0; return v < 0.75 && u > r - 0.6 && u < r + 6 * Math.min(1, (17 - h) / 13) && h > -5 + (r + 6 - u) * 0.55 ? (h < -1 + (r + 6 - u) * 0.3 ? TONE : PAINT) : undefined }) // fins
  const tx = 13, ty = 24, top = z0 + 80 // the tower
  for (const [x, y] of [[tx - 4, ty - 4], [tx + 4, ty - 4], [tx - 4, ty + 4], [tx + 4, ty + 4]]) V.fill(x - 0.7, y - 0.7, 4, x + 0.7, y + 0.7, top, ORANGE)
  for (let z = 4; z < top - 2; z += 10) { V.fill(tx - 4.6, ty - 4.6, z + 9, tx + 4.6, ty + 4.6, z + 10, (x, y) => (Math.max(Math.abs(x - tx), Math.abs(y - ty)) > 3.4 ? ORANGE : STEEL)); for (const [p, s] of [[[tx - 4, ty + 4], [tx + 4, ty + 4]], [[tx + 4, ty - 4], [tx + 4, ty + 4]]]) { V.rod([...p, z], [...s, z + 9.4], 0.36, ORANGE2); V.rod([...s, z], [...p, z + 9.4], 0.36, ORANGE2) } }
  V.fill(tx + 4, ty - 1, z0 + body + 2, cx - 1, ty + 3, z0 + body + 3, STEEL); for (const y of [ty - 1, ty + 2.6]) V.fill(tx + 4, y, z0 + body + 3, cx - 3, y + 0.4, z0 + body + 6, (x, a, z) => (z > z0 + body + 5.6 || x % 2 < 0.4 ? ORANGE : undefined)); V.fill(cx - 5, ty - 2, z0 + body + 3, cx - 2, ty + 4, z0 + body + 9, (x, y, z) => (Math.hypot(x - cx, y - cy) > 4.6 ? (z > z0 + body + 8 ? ORANGE : SKIN) : undefined)); V.fill(tx + 4, ty, z0 + 40, cx - r + 0.6, ty + 1.4, z0 + 41.4, ORANGE)
  V.rod([tx, ty, top], [tx, ty, top + 11], 0.5, STEEL); V.lump(tx, ty, top + 11.4, 0.8, 0.8, 0.8, RED); V.fill(tx - 5.4, ty - 5.4, top, tx + 5.4, ty + 5.4, top + 1, ORANGE2)
  for (const [x, y, s] of [[cx + 12, cy + 8, 4], [cx + 5, cy + 14, 4.6], [cx + 13, cy + 1, 3], [cx - 3, cy + 13, 3.4], [cx + 9, cy + 13, 3.2]]) V.lump(x, y, 4 + s * 0.5, s, s, s * 0.8, (a, b, k) => SMOKE[Math.floor(Math.abs(Math.sin(Math.floor(a * 1.3) * 12.9 + Math.floor(b * 1.3) * 78.2 + Math.floor(k * 1.3) * 37.7) * 43758.5) * 3) % 3])
  V.person(46, 40, 4, SKIN); V.person(47.6, 45, 4, ORANGE); V.fill(5, 41, 4, 15, 48, 9, (x, y, z) => (z > 8.2 ? PAINT : x > 14.2 && z > 5 && z < 7.6 ? PANE : y > 47.2 && z > 5 && z < 7.6 && x % 3 > 0.8 ? PANE : SKIN))
  return V
}
const OWN = { heli, balloon, glider, taxi, airship, rocket }
export const make = (id, q) => (OWN[id] ? OWN[id](q) : plane(id, q))
export const names = ['glider', 'balloon', 'prop', 'taxi', 'heli', 'jet', 'airship', 'long', 'liner', 'rocket']
