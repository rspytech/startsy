// Everything on the water; z = 0 is the waterline. x runs to the bow, y across, z up; 16 units are one tile of the city.
import { make as fly } from './air.mjs'
import { C, Lot } from './parts.mjs'
import { Vox, mat } from './voxel.mjs'

const PAINT = mat('#ffffff', { paint: 1, gloss: 0.6 }), TONE = mat('#ffffff', { paint: 0.62, gloss: 0.4 }), WHITE = mat('#f3f4f0', { gloss: 0.6 }), CREAM = mat('#ece3cd', { gloss: 0.2 }), GREY = mat('#c4cac9', { gloss: 0.4 }), GLASS = mat('#1f3440', { gloss: 0.9, glass: 1 }), CLEAR = mat('#8fbccb', { gloss: 0.9, glass: 1 }), CHROME = mat('#d5dadb', { gloss: 0.9 }), STEEL = mat('#8c9394', { gloss: 0.5 }), BLACK = mat('#1b1e1f', { gloss: 0.3 }), RED = mat('#c8443f', { gloss: 0.3 }), ORANGE = mat('#e5823a', { gloss: 0.3 }), LAMP = mat('#fff3c8', { glow: 1.1, pane: 1 }), NAVY = mat('#24394a', { gloss: 0.5 })
const TEAK = mat('#c08a52', { gloss: 0.15 }), TEAK2 = mat('#9d6c3c'), MAHOGANY = mat('#8c4526', { gloss: 0.75 }), MAHOGANY2 = mat('#6f3219', { gloss: 0.6 }), STRAW = mat('#c9a463'), STRAW2 = mat('#a98549'), STRAW3 = mat('#8a6a38'), HULL = mat('#4a3122', { gloss: 0.25 }), HULL2 = mat('#6a4730'), POOL = mat('#45b6cc', { gloss: 0.8 }), POOL2 = mat('#8fdbe6', { gloss: 0.8 }), LEAF = mat('#5fa659'), LEAF2 = mat('#3f7f46'), CLOTH = mat('#f7f5ec'), SHADE = mat('#dcdad0'), RUBBER = mat('#2a2e30')
const boards = (x, y) => (Math.abs(y * 0.9 - Math.round(y * 0.9)) < 0.16 ? TEAK2 : Math.floor(x / 9 + Math.floor(y * 0.9) * 0.37) * 9 - x > -0.25 ? TEAK2 : TEAK)
// the hull: full in the middle, pointed at the bow, wider the higher; how: { L, W, h: height in the middle, rise: how much higher the bow, rake: how far it leans out }
const hull = ({ L, W, h, rise = 2, rake = 5, full = 0.55, stern = 0.12, sharp = 2.1, flare = 0.3 }) => {
  const deck = (x) => h + rise * Math.max(0, (x / L - 0.35) / 0.65) ** 1.9, end = (x, z) => L - rake * Math.max(0, 1 - z / deck(x)) ** 1.2
  const half = (x, z) => { const t = x / end(x, z); return t > 1 || t < 0 ? 0 : (W / 2) * (t > full ? 1 - ((t - full) / (1 - full)) ** sharp : 1 - stern * (1 - t / full) ** 2) * (1 - flare * Math.max(0, 1 - z / deck(x)) ** 1.6) }
  return { deck, half }
}
const rail = (V, half, c, x0, x1, z, tall, apart, inset = 0.5) => { let last; for (let x = x0; x <= x1 + 0.01; x += apart) { const now = [x, half(Math.min(x, x1)) - inset, z(x)]; for (const s of [-1, 1]) { V.rod([now[0], c + s * now[1], now[2]], [now[0], c + s * now[1], now[2] + tall], 0.14, CHROME); if (last) for (const k of [1, 0.55]) V.rod([last[0], c + s * last[1], last[2] + tall * k], [now[0], c + s * now[1], now[2] + tall * k], 0.13, CHROME) } last = now } }
const flag = (V, x, y, z, tall = 5) => { V.rod([x, y, z], [x - 1, y, z + tall], 0.16, CHROME); V.fill(x - 6, y - 0.6, z + tall - 3.2, x - 1, y + 0.6, z + tall, (a, b) => (Math.abs(b - y - 0.35 * Math.sin((a - x) * 1.3)) < 0.22 ? PAINT : undefined)) }
const lounger = (V, x, y, z, m = CLOTH) => { V.fill(x, y, z, x + 5, y + 2, z + 0.7, STEEL); V.fill(x, y, z + 0.7, x + 5, y + 2, z + 1.2, m); V.fill(x, y, z + 1.2, x + 1.7, y + 2, z + 2.8, (a, b, k) => (k - z - 1.2 < (x + 1.7 - a) * 0.95 && k - z - 1.2 > (x + 1.1 - a) * 0.95 ? m : undefined)) }
const parasol = (V, x, y, z, r = 3.6) => { V.rod([x, y, z], [x, y, z + 6], 0.2, CHROME); V.fill(x - r, y - r, z + 4.6, x + r, y + r, z + 7, (a, b, k) => { const d = Math.hypot(a - x, b - y); return d < r && Math.abs(k - (z + 6.6 - d * 0.5)) < 0.32 ? (Math.floor((Math.atan2(b - y, a - x) / Math.PI) * 4 + 8) % 2 ? PAINT : CLOTH) : undefined }) }
const plant = (V, x, y, z) => { V.fill(x - 0.9, y - 0.9, z, x + 0.9, y + 0.9, z + 1.6, CREAM); V.lump(x, y, z + 2.8, 1.5, 1.5, 1.7, (a, b, k) => (Math.floor(a * 2 + b * 3 + k * 2) % 3 ? LEAF : LEAF2)) }
const dish = (V, x, y, z, r) => { V.rod([x, y, z - r - 1.2], [x, y, z], 0.35, WHITE); V.lump(x, y, z, r, r, r, WHITE) }

const BOATS = {
  speed(q = 5) { // a runabout of polished wood
    const L = 37, W = 13.4, c = 7.4, h = 4.6, V = new Vox(L + 2, 2 * c, 17, q), { deck, half } = hull({ L, W, h, rise: 1.7, rake: 6, full: 0.42, stern: 0.2, sharp: 2 })
    V.fill(0, 0, 0, L, 2 * c, 8, (x, y, z) => {
      const f = Math.abs(y - c), w = half(x, z), d = deck(x) + 0.35 * (1 - (f / 6) ** 2)
      if (z > d || f > w) return
      if (z > d - 0.8 && f < w - 0.35) { // the deck
        if ((x > 8.4 && x < 14.6) || (x > 16.6 && x < 23)) if (f < 4.7) return 0
        return f < 0.24 || f > w - 0.9 ? MAHOGANY2 : Math.abs(((f * 1.35) % 1) - 0.5) < 0.12 ? CREAM : MAHOGANY
      }
      if (f < w - 0.9 && z > 1) return ((x > 8.4 && x < 14.6) || (x > 16.6 && x < 23)) && f < 4.7 ? (z < 1.6 ? TEAK2 : 0) : MAHOGANY2
      return z < 0.7 ? CREAM : z < 1.15 ? PAINT : z > d - 1 && z < d - 0.55 ? CHROME : MAHOGANY
    })
    for (const [x, m] of [[9.6, CREAM], [18, CREAM]]) { V.fill(x - 0.4, c - 4.4, 1.6, x + 3, c + 4.4, 3, m); V.fill(x - 1.1, c - 4.4, 1.6, x + 0.5, c + 4.4, 5.6, (a, y, z) => (z < 5.5 - Math.abs(a - x + 0.3) * 0.6 ? (Math.abs(((y - c) * 0.8 + 20) % 1 - 0.5) < 0.12 ? PAINT : m) : undefined)) }
    V.fill(22.2, c - 4.7, 3, 23, c + 4.7, 5, MAHOGANY); V.fill(20.6, c + 0.6, 3.6, 22.2, c + 3.4, 6, (x, y, z) => { const r = Math.hypot(y - c - 2, z - 4.8), p = x - 21.4 + (z - 4.8) * 0.4; return Math.abs(p) < 0.2 && r < 1.2 && (r > 0.85 || Math.abs(y - c - 2) < 0.16) ? CREAM : undefined })
    V.fill(21.5, c - 6, 4.9, 26.5, c + 6, 8.8, (x, y, z) => { const f = Math.abs(y - c), p = x - (25.6 - (f / 5.4) ** 2 * 2.6 - (z - 4.9) * 0.62); return f < 5.4 && Math.abs(p) < 0.24 && z > 4.8 ? (z > 8.3 || f < 0.18 || f > 5.1 ? CHROME : CLEAR) : undefined })
    V.rod([L - 3.4, c, 6.3], [L - 6.2, c, 6.3], 0.25, CHROME); for (const s of [-1, 1]) { V.lump(29.5, c + s * 2.6, 6, 0.8, 0.4, 0.35, CHROME); V.lump(4, c + s * 3.4, 5.2, 0.8, 0.35, 0.35, CHROME) }
    V.lump(L - 2.6, c, 6.9, 0.7, 0.4, 0.5, (x, y) => (y > c ? RED : LEAF)); flag(V, 1.6, c, 5, 5.4); V.fill(3.2, c - 2, 4.8, 7.4, c + 2, 5.4, (x) => (Math.floor(x * 2.4) % 2 ? MAHOGANY2 : MAHOGANY))
    return V
  },
  house(q = 3) { // a houseboat with a straw roof
    const L = 72, W = 17.6, c = 10, V = new Vox(L + 2, 2 * c, 32, q), { half } = hull({ L, W, h: 6, rise: 0, rake: 9, full: 0.66, stern: 0.46, sharp: 1.9, flare: 0.34 }), deck = (x) => 4.4 + 6.5 * Math.max(0, (x / L - 0.74) / 0.26) ** 2.2 + 4 * Math.max(0, 0.12 - x / L) * 9
    V.fill(0, 0, 0, L, 2 * c, 13, (x, y, z) => { const f = Math.abs(y - c), d = deck(x), w = half(x, Math.min(6, z * 6 / d)); if (z > d || f > w) return; if (z > d - 0.7 && f < w - 0.8) return boards(x, y); return z > d - 0.9 ? STRAW2 : Math.abs(z - 2.6) < 0.2 ? HULL2 : Math.abs((x * 0.35) % 1 - 0.5) < 0.05 && Math.abs(z - 1.4) < 0.3 ? STRAW3 : HULL })
    const roof = (x) => 20.5 + 2.2 * Math.sin(((x - 11) / 40) * 3.1416) // three rooms under a bent roof of mats, then an open place in front
    V.fill(9, 0, 4, 57, 2 * c, 26, (x, y, z) => {
      const f = Math.abs(y - c), t = roof(x), arch = 7.9 * Math.sqrt(Math.max(0, 1 - ((z - 9) / (t - 9)) ** 2.4)), open = x > 45
      if (z >= 9 && z < t && f < arch) {
        if (f < arch - 0.9 && z < t - 1) return !open && x > 10 ? 0 : 0
        if (z < 12.4 && open) return
        for (const w of [17, 27.5, 38]) if (Math.abs(x - w) < 3 && z > 10 && z < 15.6 && f > 4) return Math.abs(x - w) > 2.5 || z < 10.5 || z > 15.1 ? STRAW3 : Math.abs(x - w) < 0.25 ? STRAW3 : LAMP
        if (Math.abs((x - 9) % 12) < 0.7) return STRAW3
        return (Math.floor(x * 1.3) + Math.floor((f > 5 ? z : y) * 1.3)) % 2 ? STRAW : STRAW2
      }
      if (z < 9 && !open && x > 10) { if (f < 7.9 && f > 7.2) return Math.abs((x * 0.5) % 1 - 0.5) < 0.08 ? HULL2 : TEAK; if (x < 10.8 && f < 7.4) return TEAK2 }
    })
    V.fill(44.4, c - 7.2, 4.4, 45.2, c + 7.2, 19, (x, y, z) => (Math.abs(y - c) < 6.6 * Math.sqrt(Math.max(0, 1 - Math.max(0, (z - 9) / 11) ** 2.4)) ? (Math.abs(y - c) < 2.2 && z < 14.6 ? (Math.abs(y - c) > 1.8 || z > 14.2 ? STRAW3 : HULL2) : Math.floor(y * 1.3) % 2 ? STRAW : STRAW2) : undefined))
    for (const x of [46, 56.4]) for (const s of [-1, 1]) V.rod([x, c + s * 7.2, 4.6], [x, c + s * 7.1, 12.6], 0.4, TEAK2) // the open place: chairs, a table, plants
    V.fill(47.6, c - 4.4, 4.6, 50.4, c - 1, 6.6, STRAW2); V.fill(47.4, c - 4.4, 6.6, 48.2, c - 1, 9.6, STRAW2); V.fill(48.2, c - 4.1, 6.6, 50.2, c - 1.3, 7.1, PAINT); V.fill(47.6, c + 1, 4.6, 50.4, c + 4.4, 6.6, STRAW2); V.fill(47.4, c + 1, 6.6, 48.2, c + 4.4, 9.6, STRAW2); V.fill(48.2, c + 1.3, 6.6, 50.2, c + 4.1, 7.1, PAINT)
    V.rod([53.6, c, 4.6], [53.6, c, 7], 0.4, TEAK2); V.fill(51.8, c - 1.8, 7, 55.4, c + 1.8, 7.4, TEAK); V.lump(53.6, c, 8, 0.7, 0.7, 0.8, CREAM); plant(V, 56.6, c - 5.2, 4.7); plant(V, 56.6, c + 5.2, 4.7)
    for (const s of [-1, 1]) { V.rod([45.6, c + s * 6.6, 12.2], [56.8, c + s * 6.6, 12.6], 0.12, STRAW3); for (const x of [48, 51, 54]) V.lump(x, c + s * 6.6, 11.6, 0.4, 0.4, 0.55, LAMP) }
    V.fill(2.4, c - 3, 5.4, 6.4, c + 3, 6, TEAK2); V.rod([3.4, c + 4, 5], [1.6, c + 7, 17], 0.28, STRAW2); flag(V, 66.5, c, 8.4, 6)
    return V
  },
  sail(q = 4) {
    const L = 53, W = 15.4, c = 8.4, h = 5, V = new Vox(L + 3, 2 * c, 100, q), { deck, half } = hull({ L, W, h, rise: 1.5, rake: 5, full: 0.45, stern: 0.3, sharp: 1.9, flare: 0.42 }), mast = 29, top = 97
    V.fill(0, 0, 0, L, 2 * c, 10, (x, y, z) => { const f = Math.abs(y - c), d = deck(x), w = half(x, z); if (z > d || f > w) return; if (z > d - 0.6 && f < w - 0.5) return x > 3 && x < 14 && f < 4.2 ? 0 : boards(x, y); if (x > 3 && x < 14 && f < 4.2 && z > 2.2) return z < 2.8 ? boards(x, y) : 0; return z < 0.9 ? NAVY : z < 1.4 ? PAINT : z > d - 1.3 && z < d - 0.8 ? PAINT : x > 18 && x < 34 && z > 3 && z < 3.9 && f > w - 0.5 && (x % 5) < 3 ? GLASS : WHITE })
    V.fill(14, c - 5, 5, 38, c + 5, 9.4, (x, y, z) => { const f = Math.abs(y - c), t = 5.4 + 3 * Math.min(1, (38 - x) / 9), w = 4.4 - Math.max(0, x - 28) * 0.22; if (z > t || f > w) return; return f > w - 0.5 && z > 6.2 && z < 7.6 && x > 16 && x < 33 && (x - 16) % 4.4 > 0.8 ? GLASS : x < 14.8 && f < 1.3 ? TEAK2 : z > t - 0.5 && f < 1.7 && x > 26 && x < 29.6 ? CLEAR : WHITE }) // the cabin
    for (const s of [-1, 1]) { V.fill(4, c + s * 3.4 - 0.9, 2.8, 13.6, c + s * 3.4 + 0.9, 4.2, CREAM); V.fill(3.4, c + s * 2.1 - 1.6, 5, 4, c + s * 2.1 + 1.6, 8.2, (x, y, z) => { const r = Math.hypot(y - c - s * 2.1, z - 6.6); return r < 1.55 && (r > 1.2 || Math.abs(y - c - s * 2.1) < 0.17 || Math.abs(z - 6.6) < 0.17) ? CHROME : undefined }) }
    V.rod([mast, c, 5], [mast, c, top], 0.55, GREY); V.rod([mast - 0.4, c, 12.4], [5.4, c, 11.6], 0.5, GREY); V.rod([mast, c, 68], [mast, c - 4, 68], 0.22, GREY); V.rod([mast, c, 68], [mast, c + 4, 68], 0.22, GREY); V.rod([mast, c, 40], [mast, c - 5, 40], 0.22, GREY); V.rod([mast, c, 40], [mast, c + 5, 40], 0.22, GREY)
    for (const s of [-1, 1]) { V.rod([mast, c + s * 7, 5.4], [mast, c + s * 5, 40], 0.1, STEEL); V.rod([mast, c + s * 5, 40], [mast, c + s * 4, 68], 0.1, STEEL); V.rod([mast, c + s * 4, 68], [mast, c, top], 0.1, STEEL) } V.rod([1, c, 5.4], [mast, c, top], 0.1, STEEL)
    V.fill(4, 0, 13, mast, 2 * c, 95, (x, y, z) => { const p = (z - 13) / 82, back = mast - 0.8 - (mast - 6.4) * (1 - p) ** 0.86, u = (mast - 0.8 - x) / (mast - 0.8 - back); if (u < 0 || u > 1) return; const belly = 2.6 * Math.sin(u * 3.1416) * (1 - p * 0.6); return Math.abs(y - c - belly) < 0.44 ? (Math.abs(((z - 13) % 13.6) - 6.8) < 0.18 && u > 0.35 ? GREY : Math.abs((z + (mast - x) * 0.2) % 9) < 0.2 ? SHADE : z > 66 && z < 72 && u > 0.3 && u < 0.62 ? PAINT : CLOTH) : undefined }) // the big sail with Dot's square
    V.fill(mast, 0, 6, L, 2 * c, 84, (x, y, z) => { const p = (z - 7) / 74, front = L - 1.4 - (L - 1.4 - mast - 0.6) * p, back = mast + 0.4 + (1 - p) * 0.6, u = (front - x) / (front - back); if (p < 0 || p > 1 || u < 0 || u > 1) return; const belly = 3.4 * Math.sin(u * 3.1416) * (1 - p * 0.5) + 0.6 * u; return Math.abs(y - c - belly) < 0.44 ? (Math.abs((z - x * 0.3) % 10) < 0.2 ? TONE : PAINT) : undefined })
    rail(V, (x) => half(x, 5), c, 2, 50, (x) => deck(x) - 0.2, 2.6, 6); flag(V, 0.9, c + 3.4, 5, 5.4); V.lump(L - 1.2, c, 6.8, 0.7, 0.4, 0.5, CHROME)
    return V
  },
  yacht(q = 2.8) {
    const L = 88, W = 23.4, c = 12.6, h = 9, V = new Vox(L + 2, 2 * c, 41, q), { deck, half } = hull({ L, W, h, rise: 3.4, rake: 11, full: 0.5, stern: 0.1, sharp: 2.1, flare: 0.36 })
    V.fill(0, 0, 0, L, 2 * c, 14, (x, y, z) => {
      const f = Math.abs(y - c), d = x < 7 ? 2.6 : x < 11 ? 2.6 + (x - 7) * 1.6 : deck(x), w = half(x, Math.max(z, 1)); if (z > d || f > w) return
      if (z > d - 0.7 && f < w - 0.7) return x < 11 && x > 7 && f < 7 ? WHITE : boards(x, y)
      if (z < 0.9) return NAVY; if (z < 1.7) return PAINT
      if (f > w - 0.8 && x > 20 && x < 60 && z > 4 && z < 6.6 + (x - 20) * 0.012 && x + z * 0.8 > 25) return (x - 20) % 10 < 0.5 ? WHITE : GLASS
      return f > w - 0.8 && z > d - 1.5 && z < d - 1 ? GREY : WHITE
    })
    const tier = (x0, x1, z0, z1, w, lean, back = 0.3) => V.fill(x0 - 2, c - w, z0, x1 + 1, c + w, z1, (x, y, z) => { const f = Math.abs(y - c), p = (z - z0) / (z1 - z0), front = x1 - p * lean, bow = w * (1 - 0.5 * Math.max(0, (x - x0) / (front - x0) - 0.55) ** 1.5 * 2); if (x < x0 + p * back || x > front || f > bow - p * 0.8) return; const glass = p > 0.26 && p < 0.86, edge = f > bow - p * 0.8 - 0.8 || x > front - 1; if (!edge) return p > 0.93 ? WHITE : x < x0 + 1 ? GLASS : 0; return glass && !((x - x0) % 9 < 0.6 && f > 2) ? GLASS : WHITE })
    tier(22, 64, 9, 17.4, 8.6, 13); V.fill(14, c - 8.8, 17, 58, c + 8.8, 18.2, (x, y) => (Math.abs(y - c) < 8.8 - Math.max(0, x - 40) * 0.12 ? (Math.abs(y - c) < 7.6 && x < 30 ? boards(x, y) : WHITE) : undefined)) // the deck above reaches over the sitting place behind
    tier(31, 53, 18.2, 25, 6.8, 9); V.fill(26, c - 7, 24.6, 47, c + 7, 25.6, (x, y) => (Math.abs(y - c) < 7 - Math.max(0, x - 38) * 0.2 ? WHITE : undefined))
    for (const s of [-1, 1]) { V.rod([15, c + s * 7.8, 9.4], [15.6, c + s * 8, 17], 0.4, CHROME); V.fill(33, c + s * 5.6 - 0.5, 25.6, 39, c + s * 5.6 + 0.5, 33, (x, y, z) => (x > 33.6 + (z - 25.6) * 0.32 && x < 36.8 + (z - 25.6) * 0.3 ? WHITE : undefined)) }
    V.fill(35.4, c - 6.1, 32, 39.4, c + 6.1, 33.4, WHITE); dish(V, 37.4, c - 3.8, 35.6, 1.5); dish(V, 37.4, c + 3.8, 35.6, 1.5); V.fill(36.4, c - 2.6, 35, 38.4, c + 2.6, 35.8, WHITE); V.rod([37.4, c, 33], [37.4, c, 39.6], 0.25, WHITE); V.lump(37.4, c, 40, 0.5, 0.5, 0.5, LAMP)
    V.fill(41, c - 5, 25.6, 43, c + 5, 28, (x, y, z) => (Math.abs(x - 42 + (z - 25.6) * 0.3) < 0.3 ? CLEAR : undefined)); V.fill(27.6, c - 5.4, 25.6, 30.4, c + 5.4, 27.4, CREAM); V.fill(27.2, c - 5.4, 27.4, 28.2, c + 5.4, 29, CREAM)
    V.fill(12.4, c - 6.4, 9, 14.6, c + 6.4, 11, CREAM); V.fill(11.6, c - 6.4, 11, 12.6, c + 6.4, 12.8, CREAM); V.rod([18, c, 9], [18, c, 11.4], 0.4, CHROME); V.fill(16, c - 2.6, 11.4, 20, c + 2.6, 11.9, TEAK2) // a sofa and a table behind
    lounger(V, 66, c - 3.4, deck(68)); lounger(V, 66, c + 1.2, deck(68)); V.fill(17, c - 5.4, 18.2, 21, c - 2, 19.8, CREAM); V.fill(17, c + 2, 18.2, 21, c + 5.4, 19.8, CREAM); parasol(V, 24.6, c, 18.2, 3.8)
    rail(V, (x) => half(x, 9), c, 22, 85, (x) => deck(x) - 0.2, 3, 5.6); V.rod([L - 5, c, 12.4], [L - 3, c, 12.4], 0.5, CHROME); flag(V, 2.6, c, 2.6, 7)
    V.fill(1.4, c + 5, 2.6, 7, c + 8.4, 5.6, (x, y, z) => { const f = Math.abs(y - c - 6.7); return z < 3.8 + (x < 4 ? 0.9 : 0) - Math.max(0, x - 5) * 0.4 && f < 1.5 - Math.max(0, x - 4.6) * 0.45 ? (z > 3.9 ? BLACK : PAINT) : undefined }); V.rod([4.6, c + 5.8, 5.4], [4.6, c + 7.6, 5.4], 0.2, BLACK) // the water scooter
    return V
  },
  super(q = 2.6) {
    const L = 138, W = 32, c = 17, h = 13, V = new Vox(L + 2, 2 * c, 62, q), { deck, half } = hull({ L, W, h, rise: 4.6, rake: 16, full: 0.56, stern: 0.1, sharp: 2.2, flare: 0.38 })
    V.fill(0, 0, 0, L, 2 * c, 19, (x, y, z) => {
      const f = Math.abs(y - c), d = x < 9 ? 3.4 : x < 14 ? 3.4 + (x - 9) * 1.92 : deck(x), w = half(x, Math.max(z, 1)); if (z > d || f > w) return
      if (x > 17 && x < 32 && f < 6 && z > d - 2.4) return x < 17.8 || x > 31.2 || f > 5.2 ? WHITE : z < d - 1 ? ((Math.sin(x * 1.4 + y) + Math.sin(y * 1.7 - x * 0.6)) > 1 ? POOL2 : POOL) : 0 // the pool
      if (z > d - 0.8 && f < w - 0.9) return x < 14 && x > 9 && f < 9 ? WHITE : boards(x, y)
      if (z < 1.2) return NAVY; if (z < 2.3) return PAINT
      if (f > w - 1) { if (z > 4.4 && z < 6 && x > 22 && x < 112 && x % 5 < 1.7) return LAMP; if (z > 8 && z < 10.8 && x > 30 && x < 98 && x + z > 41) return x % 12 < 0.7 ? WHITE : GLASS; if (z > d - 1.8 && z < d - 1.1) return PAINT }
      return WHITE
    })
    const tier = (x0, x1, z0, z1, w, lean, back = 1) => V.fill(x0 - 1, c - w, z0, x1 + 1, c + w, z1, (x, y, z) => { const f = Math.abs(y - c), p = (z - z0) / (z1 - z0), front = x1 - p * lean, bow = w * (1 - 0.8 * Math.max(0, (x - x0) / (front - x0) - 0.6) ** 1.6) - p * 0.9; if (x < x0 + p * back || x > front || f > bow) return; const edge = f > bow - 1 || x > front - 1.2 || x < x0 + p * back + 1; if (!edge) return p > 0.92 ? WHITE : 0; return p > 0.22 && p < 0.84 ? (f > 3 && (x - x0) % 7 < 0.7 ? WHITE : (Math.floor(x / 7) * 7 + Math.floor(z0)) % 5 === 0 ? LAMP : GLASS) : WHITE })
    const floor = (x0, x1, z, w) => V.fill(x0, c - w, z, x1, c + w, z + 1.4, (x, y, k) => { const f = Math.abs(y - c), b = w - Math.max(0, x - x1 + 22) * 0.16; return f < b ? (k > z + 0.7 && f < b - 1 ? boards(x, y) : f > b - 0.6 && k > z + 0.4 && k < z + 0.9 ? PAINT : WHITE) : undefined })
    tier(38, 100, 13, 23, 12.4, 14); floor(28, 94, 22.6, 13); tier(46, 90, 24, 33, 10.6, 13); floor(38, 84, 32.6, 11.2); tier(54, 79, 34, 42, 8, 11); floor(50, 73, 41.6, 8.6)
    V.fill(57, c - 1.6, 43, 66, c + 1.6, 55, (x, y, z) => (x > 58 + (z - 43) * 0.34 && x < 64.4 + (z - 43) * 0.12 ? WHITE : undefined)); V.fill(59.6, c - 6, 48.6, 65, c + 6, 49.8, WHITE); for (const s of [-1, 1]) { dish(V, 62.4, c + s * 4.8, 52.4, 2); dish(V, 55, c + s * 5, 46, 1.6) } V.fill(63.6, c - 3.4, 54, 65.4, c + 3.4, 55, WHITE); V.rod([64.4, c, 55], [64.4, c, 60], 0.3, WHITE); V.lump(64.4, c, 60.4, 0.6, 0.6, 0.6, LAMP)
    for (const s of [-1, 1]) for (const x of [52, 66]) { V.fill(x, c + s * 11.6 - 1.5, 25.2, x + 9, c + s * 11.6 + 1.5, 28.6, (a, y, z) => { const p = Math.abs(a - x - 4.5) / 4.5; return Math.abs(y - c - s * 11.6) < 1.5 * Math.sqrt(1 - p ** 3) && z > 25.2 + p * p * 1.2 ? (z > 27.4 ? CLOTH : ORANGE) : undefined }); for (const a of [x + 1.4, x + 7.6]) V.rod([a, c + s * 10.6, 24], [a, c + s * 11.6, 30], 0.25, WHITE) } // lifeboats
    V.fill(98, c - 9.6, 17.2, 117.2, c + 9.6, 18.2, (x, y) => { const r = Math.hypot(x - 107.6, y - c); return r < 9.6 ? (r > 8.6 ? PAINT : (Math.abs(y - c) > 2 && Math.abs(y - c) < 3 && Math.abs(x - 107.6) < 3.4) || (Math.abs(x - 107.6) < 0.5 && Math.abs(y - c) < 3) ? WHITE : STEEL) : undefined }); V.fill(104, c - 4, 13, 111, c + 4, 17.2, WHITE)
    V.paste(fly('heli', 5), 91, c - 9.6, 18.2, 2.4)
    for (const y of [-9.4, -6.6, 7, 9.8]) lounger(V, 33.6, c + y - 1, deck(33) + 0.1); lounger(V, 40, c - 8, 34); lounger(V, 40, c - 5, 34); lounger(V, 40, c + 3, 34); lounger(V, 40, c + 6, 34); parasol(V, 47.6, c - 5, 34, 3.6); parasol(V, 47.6, c + 5, 34, 3.6); parasol(V, 32, c - 7.6, 24, 3.6); parasol(V, 32, c + 7.6, 24, 3.6); V.fill(30, c - 3, 24, 34, c + 3, 26.4, CREAM)
    for (const [x, y] of [[36.6, -10.8], [36.6, 10.8]]) plant(V, x, c + y, 24)
    rail(V, (x) => half(x, 13), c, 15, 134, (x) => deck(x) - 0.3, 3.4, 7); flag(V, 3.4, c, 3.4, 9); V.rod([L - 8, c, 17.4], [L - 5, c, 17.6], 0.7, CHROME)
    return V
  },
  swan(q = 5) { // two seats, pedals, and a swan around them
    const L = 34, V = new Lot(q, 27, L, 17), c = 8.5, DOWN = mat('#fbfbf6', { gloss: 0.25 }), DOWN2 = mat('#e4e6e2', { gloss: 0.2 }), BEAK = mat('#e5823a', { gloss: 0.5 }), INK = mat('#1b1e1f', { gloss: 0.6 })
    V.fill(0, 0, 0, L, 17, 11, (x, y, z) => { // the body: a tail that turns up, a breast in front
      const f = Math.abs(y - c), t = (x - 14) / (x > 14 ? 12.4 : 13.4), w = 7.2 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.5)) * (0.78 + 0.22 * Math.min(1, z / 3)), top = 5.4 + (x < 6 ? (6 - x) ** 1.3 * 0.62 : 0) + (x > 20 ? Math.min(2.4, (x - 20) * 0.5) : 0)
      if (f >= w || z > top) return
      if (x > 6.6 && x < 19.6 && f < 4.9 && z > 1.6) return z < 2.2 ? (Math.floor(x * 1.4) % 2 ? TEAK2 : TEAK) : 0
      return z < 1 ? PAINT : f > w - 0.7 && x > 3 && x < 21 && Math.abs(((x + z * 0.9) % 4) - 2) < 0.22 && z > 2 && z < 5 ? DOWN2 : DOWN
    })
    for (const s of [-1, 1]) V.fill(3, c + s * 6.6 - 1.4, 2.6, 20, c + s * 6.6 + 1.4, 11, (x, y, z) => { const u = (x - 4) / 15, t = 5.4 + 4.6 * Math.sin(Math.min(1, u * 1.1) * 2.2) * (1 - 0.5 * u), e = Math.abs(y - c - s * (6.2 + 0.5 * Math.sin(u * 3))); return u > 0 && u < 1 && z < t && z > 2.8 + u && e < 0.9 ? (Math.abs(((x * 0.9 - z * 0.5 + 40) % 2.6) - 1.3) < 0.2 || z < 4.4 ? DOWN2 : DOWN) : undefined }) // wings along the sides
    let last = [23.4, c, 6]; for (let k = 1; k <= 22; k++) { const t = k / 22, p = [23.4 + 4.6 * Math.sin(t * 2.5) - 3.2 * t * t, c, 6 + 15.6 * t]; V.rod(last, p, 2.1 - 0.9 * t, DOWN); last = p } // the neck
    V.lump(26, c, 22.4, 2.5, 1.75, 1.7, DOWN); V.fill(27.4, c - 1.2, 20.8, 32, c + 1.2, 23, (x, y, z) => { const p = (x - 27.4) / 4; return p < 1 && Math.abs(y - c) < 1.05 * (1 - p * 0.55) && Math.abs(z - 21.9 + p * 0.5) < 0.95 * (1 - p * 0.6) ? (p < 0.16 || (p < 0.4 && z > 22.1) ? INK : BEAK) : undefined }); for (const s of [-1, 1]) V.lump(27, c + s * 1.5, 23, 0.42, 0.4, 0.42, INK)
    for (const s of [-1, 1]) { V.fill(8, c + s * 2.4 - 1.9, 2.2, 11.6, c + s * 2.4 + 1.9, 4, PAINT); V.fill(7.4, c + s * 2.4 - 1.9, 4, 8.4, c + s * 2.4 + 1.9, 8, PAINT); V.rod([16.4, c + s * 2.4, 3.2], [16.4, c + s * 3.4, 3.2], 0.5, STEEL); V.rod([16.4, c + s * 1.4, 3.8], [16.4, c + s * 2, 3.8], 0.4, STEEL) }
    V.person(9.8, c + 2.4, 1.6, C.ROSE, 0.86); V.person(9.8, c - 2.4, 1.6, C.BLUE, 0.9); for (const s of [-1, 1]) V.fill(10.4, c + s * 2.4 - 0.9, 4, 15.8, c + s * 2.4 + 0.9, 5, (x, y) => (Math.abs(y - c - s * 2.4) > 0.16 ? C.DARK : undefined))
    V.rod([18.4, c, 2.4], [17.2, c, 6.6], 0.3, CHROME); V.rod([17.2, c - 1.4, 6.6], [17.2, c + 1.4, 6.6], 0.28, INK)
    for (const [x, y] of [[6.8, 5.2], [6.8, -5.2], [19.4, 5], [19.4, -5]]) V.rod([x, c + y, 5], [x, c + y, 15.6], 0.26, CHROME); V.fill(5, c - 6.4, 15.2, 21.2, c + 6.4, 18.4, (x, y, z) => { const f = Math.abs(y - c), t = 17.8 - 0.045 * f * f - 0.012 * (x - 13) ** 2; return z < t && z > t - 0.7 ? (Math.floor((x - 5) / 2.04) % 2 ? CLOTH : PAINT) : (f > 5.9 || x < 5.5 || x > 20.7) && z < t && z > t - 1.5 && Math.floor((f > 5.9 ? x : y) * 0.9) % 2 ? PAINT : undefined })
    return V
  },
  dhow(q = 3) { // a trading ship as they are still built by hand on the west coast
    const L = 84, W = 23, c = 12.5, V = new Lot(q, 94, L + 14, 2 * c), x0 = 2, WOODS = [mat('#8a5a33', { gloss: 0.2 }), mat('#7a4d2a', { gloss: 0.2 }), mat('#95653b', { gloss: 0.2 })], SAIL = mat('#f3ead2'), SAIL2 = mat('#e2d6b6'), ROPE = mat('#c9b68c'), { half } = hull({ L, W, h: 11, rise: 0, rake: 22, full: 0.42, stern: 0.16, sharp: 1.7, flare: 0.46 })
    const deck = (x) => 9.4 + 9.4 * Math.max(0, (x - 52) / 32) ** 2 + (x < 24 ? 7.4 : 0) + (x < 24 ? 2 * Math.max(0, (24 - x) / 24) : 0), side = (x) => (x < 25.6 ? 19 + 3 * ((25.6 - x) / 25.6) ** 1.4 : 11.4 + 9.6 * Math.max(0, (x - 48) / 36) ** 2)
    V.fill(0, 0, 0, L + 2, 2 * c, 34, (a, y, z) => {
      const x = a - x0, f = Math.abs(y - c); if (x < 0) return; const s = side(x), w = half(x, Math.min(11, (z / s) * 11)); if (f >= w || z > s) return
      const skin = f > w - 0.9 || x < 0.9; if (!skin) return z < deck(x) - 0.8 ? (z > deck(x) - 1.8 ? HULL2 : 0) : z < deck(x) ? boards(a, y) : 0
      if (z < 1.6) return CLOTH; if (z > s - 0.9) return HULL2; if (z > s - 2.8 && z < s - 1.8) return PAINT; if (z > s - 4 && z < s - 3.4) return SAIL
      if (x < 1.4 && f < 7.4 && z > 11 && z < 17) return f % 3.4 > 0.8 && z > 12 && z < 16 ? LAMP : TONE // the carved stern with its windows
      return (z * 0.72) % 1 < 0.14 ? HULL : WOODS[Math.floor(((Math.sin(Math.floor(z * 0.72) * 7.3 + Math.floor(x / 11 + Math.floor(z * 0.72) * 0.4) * 3.1) + 1) / 2) * 2.99)]
    })
    V.fill(x0 + 24, c - 9.6, 9, x0 + 25.2, c + 9.6, 17.4, (x, y, z) => (Math.abs(y - c) < 8.6 ? (Math.abs(y - c) < 2 && z < 15.4 ? (Math.abs(y - c) > 1.5 || z > 14.9 ? HULL2 : HULL) : Math.abs(Math.abs(y - c) - 5) < 1.2 && z > 11.4 && z < 14.4 ? LAMP : WOODS[Math.floor(y * 0.7) % 2]) : undefined)) // the wall of the cabin
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const x = x0 + 2.4 + k * 3.4, w = half(x - x0, 11) - 0.7; V.rod([x, c + s * w, deck(x - x0) - 0.4], [x, c + s * w, side(x - x0) + 2.4], 0.34, HULL2); if (k) V.rod([x - 3.4, c + s * (half(x - 3.4 - x0, 11) - 0.7), side(x - 3.4 - x0) + 2.4], [x, c + s * w, side(x - x0) + 2.4], 0.36, PAINT) }
    V.rod([x0 + L - 1.4, c, 19.4], [L + 13, c, 25], 0.8, HULL2); const mast = x0 + 45; V.rod([mast, c, 9], [mast + 4.6, c, 78], 1.15, WOODS[0]); V.rod([x0 + 16, c, 17], [x0 + 18.4, c, 48], 0.8, WOODS[0])
    // two slanting sails: a triangle under a long yard from low in front to high behind
    const sail = (px, pz, len, up, foot, belly) => { const A = [px + len * 0.52, pz - up * 0.3], Z = [px - len * 0.6, pz + up * 0.52], B = [px - len * 0.52, foot]; V.fill(px - len, 0, foot - 1, px + len, 2 * c, pz + up, (x, y, z) => { const T = (p, q2) => (x - q2[0]) * (p[1] - q2[1]) - (p[0] - q2[0]) * (z - q2[1]), d1 = T(A, Z), d2 = T(Z, B), d3 = T(B, A), full2 = Math.abs((A[0] - B[0]) * (Z[1] - B[1]) - (Z[0] - B[0]) * (A[1] - B[1])); if (!((d1 < 0 && d2 < 0 && d3 < 0) || (d1 > 0 && d2 > 0 && d3 > 0))) return; const e = (27 * Math.abs(d1 * d2 * d3)) / full2 ** 3, off = belly * Math.sqrt(e), s = (Math.abs(d1) / full2) * 13; return Math.abs(y - c - off) < 0.42 ? (s > 3 && s < 5.2 ? PAINT : Math.abs((s % 1) - 0.5) > 0.44 ? SAIL2 : SAIL) : undefined }); V.rod([A[0] + 1.4, c, A[1] - 1], [Z[0] - 1.6, c, Z[1] + 1.2], 0.62, WOODS[2]); V.rod([B[0], c, B[1]], [B[0] - 3, c, B[1] - 5], 0.16, ROPE) }
    sail(mast + 3.4, 62, 33, 46, 20, 7); sail(x0 + 17.6, 42, 16, 22, 27, 4)
    for (const s of [-1, 1]) { V.rod([mast + 4.4, c, 74], [mast - 3, c + s * 10, 11], 0.14, ROPE); V.rod([mast + 4.4, c, 74], [mast + 4, c + s * 10, 12], 0.14, ROPE) } V.rod([mast + 4.6, c, 76], [L + 12, c, 25], 0.14, ROPE); V.fill(mast - 4, c - 0.6, 79, mast + 4.6, c + 0.6, 83, (x, y, z) => (Math.abs(y - c - 0.35 * Math.sin(x)) < 0.24 && Math.abs(z - 81) < 2 * ((x - mast + 4) / 8.6) ? PAINT : undefined))
    const crate = (x, y, z, w, m) => V.fill(x, y, z, x + w, y + w, z + w * 0.8, (a, b, k) => (Math.min((a - x) % w, (b - y) % w, k - z) < 0.35 || a > x + w - 0.35 || b > y + w - 0.35 || k > z + w * 0.8 - 0.35 ? HULL2 : m)); crate(x0 + 29, c + 1.6, 9.4, 4.6, TEAK); crate(x0 + 29, c - 5.6, 9.4, 4.6, TEAK); crate(x0 + 34, c + 2.6, 9.4, 4, TEAK); crate(x0 + 29.4, c + 1.8, 13.1, 3.6, C.STRAW); for (const [x, y] of [[36, -4.6], [54, 3.4], [56.6, 1], [54.6, -4]]) { V.lump(x0 + x, c + y, 11.4, 2, 1.8, 2, C.STRAW); V.lump(x0 + x, c + y, 13.2, 0.7, 0.7, 0.6, C.STRAW2) }
    V.person(x0 + 9, c + 2, 18, PAINT, 0.84, CLOTH); V.rod([x0 + 6.4, c + 2, 18.6], [x0 + 3.6, c, 20.6], 0.3, HULL2); V.person(x0 + 62, c + 2.6, 11, C.ORANGE, 0.84, CLOTH); V.person(x0 + 41, c - 5, 9.4, CLOTH, 0.84, C.BLUE); V.person(x0 + 48, c + 6, 9.4, C.YELLOW, 0.84, CLOTH)
    V.lump(x0 + 1.4, c - 6, 24, 0.8, 0.8, 1, LAMP); V.lump(x0 + 1.4, c + 6, 24, 0.8, 0.8, 1, LAMP); V.rod([x0 + 1.4, c, 19], [x0 - 1.4, c, 34], 0.26, HULL2)
    return V
  },
  sub(q = 3.4) { // half under water: what is below the line nobody draws
    const L = 74, c = 13, V = new Lot(q, 38, L, 2 * c), R = 9.4, z0 = 1.6, HAT = mat('#6d9fb0', { gloss: 0.95, glass: 1 }), BOLT = mat('#5b6466', { gloss: 0.5 }), fat = (x) => (x > 50 ? Math.sqrt(Math.max(0, 1 - ((x - 50) / 14.6) ** 2)) : x > 18 ? 1 : Math.max(0, x / 18) ** 0.62)
    V.fill(0, 0, 0, L, 2 * c, 13, (x, y, z) => {
      const f = Math.abs(y - c), h = z - z0, w = R * fat(x), d = Math.hypot(f, h); if (d > w) return
      if (x > 53 && Math.hypot(x - 55.6, f, (h - 0.6) * 1.1) < 9) return // the big window in front
      if (z < 0.8) return NAVY; if (z < 1.8) return CLOTH
      const u = Math.atan2(h, f) * R
      if (x > 16 && x < 46 && Math.abs(((x - 16) % 7.4) - 3.7) < 1.7 && Math.hypot(((x - 16) % 7.4) - 3.7, u - 3.6) < 1.7) return Math.hypot(((x - 16) % 7.4) - 3.7, u - 3.6) < 1.15 ? LAMP : CHROME
      if (Math.abs((x % 12) - 6) < 0.2) return TONE
      return h > R * 0.93 && x > 12 && x < 50 ? (Math.floor(x * 1.2) % 2 ? TONE : BOLT) : PAINT
    })
    V.fill(44, 0, 0, L, 2 * c, 13, (x, y, z) => { const r = Math.hypot(x - 55.6, y - c, (z - z0 - 0.6) * 1.1); if (r > 9.4 || x < 52.6) return; if (x < 53.6) return CHROME; if (r > 8.6) return z < 1 ? NAVY : Math.abs(Math.atan2(z - z0, Math.hypot(x - 55.6, y - c)) - 0.5) < 0.035 || Math.abs(Math.atan2(y - c, x - 55.6)) < 0.03 ? CHROME : HAT; return z < 2 ? TEAK : undefined })
    for (const s of [-1, 1]) { V.fill(55, c + s * 3 - 1.3, 2, 57.4, c + s * 3 + 1.3, 3.8, CREAM); V.person(56.4, c + s * 3, 1.8, s > 0 ? C.RED : C.BLUE, 0.7) } V.rod([60, c, 2], [59, c, 4.4], 0.4, BLACK)
    V.fill(24, c - 4.6, 9, 42, c + 4.6, 20, (x, y, z) => { const f = Math.abs(y - c), t = (x - 33) / 8.4, w = 4 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.6)) * (1 - (z - 10) * 0.012); if (f > w || w === 0) return; if (z > 18.8) return f > w - 0.7 ? TONE : z < 19.2 ? BOLT : undefined; return f > w - 0.8 && Math.abs(z - 14.6) < 1.6 && Math.abs(x - 33) < 1.7 && Math.hypot(x - 33, z - 14.6) < 1.7 ? (Math.hypot(x - 33, z - 14.6) < 1.1 ? LAMP : CHROME) : z > 16.6 && z < 17.6 ? CLOTH : PAINT }) // the tower
    V.rod([30, c, 18.6], [30, c, 33], 0.55, CHROME); V.rod([30, c, 33], [33, c, 33], 0.75, CHROME); V.lump(33.4, c, 33, 0.7, 0.7, 0.7, HAT); V.rod([27.4, c, 18.6], [27.4, c, 28], 0.24, STEEL); V.lump(27.4, c, 28.4, 0.5, 0.5, 0.5, RED); V.person(35.6, c, 14.6, CLOTH, 0.94); V.lump(35.6, c, 23.6, 1.3, 1.2, 0.5, NAVY)
    for (const s of [-1, 1]) { let l; for (let x = 12; x <= 50; x += 4.2) if (x < 23 || x > 43) { const p = [x, c + s * 3.4, 10.2]; V.rod(p, [x, c + s * 3.4, 13.6], 0.17, CHROME); if (l && x - l[0] < 5) V.rod([l[0], l[1], 13.6], [x, p[1], 13.6], 0.17, CHROME); l = p } V.fill(19, c + s * 9 - 0.5 - (s < 0 ? 4 : 0), 2.4, 26, c + s * 9 + 0.5 + (s > 0 ? 4 : 0), 3.2, (x, y) => (Math.abs(y - c) < 13 - Math.abs(x - 23) * 0.5 ? PAINT : undefined)) }
    V.fill(2, c - 0.6, 3, 11, c + 0.6, 17, (x, y, z) => (x > 2 + Math.max(0, 9 - z) * 0.2 && x < 10.6 - (z - 4) * 0.42 ? (z > 13 ? CLOTH : PAINT) : undefined)); V.fill(0, c - 5.4, 0, 1.4, c + 5.4, 5.4, (x, y, z) => { const r = Math.hypot(y - c, z - 0.6); return r < 5 && Math.abs(((Math.atan2(z - 0.6, y - c) / 6.2832) * 5 + 5.2) % 1 - 0.5) < 0.22 ? C.GOLD : undefined })
    return V
  },
  cruise(q = 2.4) { // a town that travels
    const L = 226, W = 40, c = 21, h = 17, V = new Lot(q, 86, L + 2, 2 * c), { deck, half } = hull({ L, W, h, rise: 6, rake: 20, full: 0.62, stern: 0.08, sharp: 2.3, flare: 0.36 }), cabin = (k, n) => ((Math.imul(k + 3, 73) + Math.imul(n + 7, 151)) % 11) < 6
    V.fill(0, 0, 0, L, 2 * c, 25, (x, y, z) => { const f = Math.abs(y - c), d = deck(x), w = half(x, Math.max(z, 1)); if (z > d || f > w) return; if (z > d - 0.9 && f < w - 1) return boards(x, y); if (z < 1.6) return NAVY; if (z < 5) return PAINT; if (z < 5.8) return CLOTH; if (f > w - 1 || x < 1) { if (z > 7.6 && z < 9.6 && x > 14 && x < 196 && x % 5 < 2) return cabin(Math.floor(x / 5), 1) ? LAMP : GLASS; if (z > 12 && z < 14.4 && x > 14 && x < 190 && x % 5 < 3) return cabin(Math.floor(x / 5), 2) ? LAMP : GLASS; const wave = 15.6 + 1.2 * Math.sin(x * 0.055); if (z > wave - 0.9 && z < wave + 0.5) return TONE } return WHITE })
    const T = 6.2, decks = 5, zt = h + decks * T // rows of cabins with balconies
    V.fill(12, 0, h - 1, 184, 2 * c, zt + 0.1, (x, y, z) => { const f = Math.abs(y - c), n = Math.floor((z - h) / T), k = (z - h) - n * T, back = 13 + n * 5, front = 182 - n * 2.6, w = 17.4 * (1 - Math.max(0, (x - 156) / 40) ** 2 * 0.9); if (x < back || x > front - k * 0.2 || f > w) return; if (z > zt - 0.9) return boards(x, y); const nose = x > front - 6 || w - f > 2.4 && x > front - 8, u = x % 5.4; if (k < 0.9) return WHITE; if (nose) return f > w - 1 || x > front - 1.4 - k * 0.2 ? (k > 2 && k < 5 ? GLASS : WHITE) : 0; if (x < back + 1.6) return x < back + 0.8 ? (k < 3 ? CLEAR : undefined) : GLASS; if (f > w - 2) return u < 0.5 ? WHITE : f > w - 0.5 && k < 2.8 ? (k > 2.4 ? CHROME : CLEAR) : 0; return f > w - 2.7 ? (u < 0.5 ? WHITE : cabin(Math.floor(x / 5.4), n + 3) ? LAMP : GLASS) : WHITE })
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const x = 34 + k * 13; V.fill(x, c + s * 18.6 - 1.9, h + 0.6, x + 9.6, c + s * 18.6 + 1.9, h + 4.8, (a, y, z) => { const p = Math.abs(a - x - 4.8) / 4.8; return Math.abs(y - c - s * 18.6) < 1.8 * Math.sqrt(1 - p ** 3) && z > h + 0.8 + p * p * 1.4 ? (z > h + 3.2 ? CLOTH : ORANGE) : undefined }) } // lifeboats
    const box = (x0, x1, z0, z1, w, glass = 1) => V.fill(x0, c - w, z0, x1, c + w, z1, (x, y, z) => { const f = Math.abs(y - c), p = (z - z0) / (z1 - z0), bow = w * (1 - 0.7 * Math.max(0, (x - x0) / (x1 - x0) - 0.7) ** 1.4); if (f > bow || x > x1 - p * 3) return; const e = f > bow - 1 || x < x0 + 1 || x > x1 - 1.6 - p * 3; return !e ? (p > 0.9 ? WHITE : 0) : glass && p > 0.24 && p < 0.84 ? (f > 3 && x % 6 < 0.7 ? WHITE : GLASS) : WHITE })
    box(124, 170, zt, zt + 8, 14); box(132, 164, zt + 8, zt + 14.6, 11); box(36, 62, zt, zt + 7, 12); V.fill(130, c - 18.6, zt + 8, 142, c + 18.6, zt + 13, (x, y, z) => (Math.abs(y - c) > 10 && x < 141 - (z - zt - 8) * 0.3 ? (z > zt + 9.4 && z < zt + 12 && x > 139 - (z - zt - 8) * 0.3 ? GLASS : z > zt + 9.4 && z < zt + 12 && Math.abs(y - c) > 17.6 ? GLASS : WHITE) : undefined)) // the bridge with its two arms
    V.fill(40, c - 6, zt + 7, 58, c + 6, zt + 30, (x, y, z) => { const p = z - zt - 7, m = 50.6 - p * 0.42, a = Math.hypot((x - m) / 7, (y - c) / 4.6); return a < 1 - p * 0.008 && p < 22 ? (p > 20 ? BLACK : p > 13.6 ? PAINT : p > 12.4 ? WHITE : p > 11 ? TONE : p > 3 && p < 9.4 && Math.abs(y - c) > 2.6 && Math.abs(x - m) < 3.2 ? (Math.abs(p - 6.8) < 1 && Math.abs(Math.abs(x - m) - 1.4) < 0.7 ? BLACK : C.LEAF3) : WHITE) : undefined }) // the funnel
    V.pool(76, c - 6.6, 104, c + 6.6, { round: 1, z: zt }); V.pool(110, c - 4, 118, c + 4, { round: 1, z: zt, rim: CREAM }); const slide = [[72, -8, 19], [66, -4, 17.6], [66, 4, 16], [73, 8, 14], [80, 6, 11.6], [79, -1, 9], [73, -4, 6.4], [70, 1, 4], [76, 3.4, 1.8]]; for (let k = 1; k < slide.length; k++) { const [a, b, d] = slide[k - 1], [e, f, g] = slide[k]; V.rod([a, c + b, zt + d], [e, c + f, zt + g], 1.5, k % 2 ? C.YELLOW : C.ROSE) } V.rod([72, c - 8, zt], [72, c - 8, zt + 19], 0.8, STEEL); V.rod([66, c + 4, zt], [66, c + 4, zt + 15], 0.6, STEEL); V.rod([80, c + 6, zt], [80, c + 6, zt + 11], 0.6, STEEL); V.fill(69, c - 11, zt + 17.6, 75, c - 5, zt + 18.6, WHITE)
    for (let x = 80; x < 120; x += 7.4) for (const s of [-1, 1]) { lounger(V, x, c + s * 11 - 1, zt); lounger(V, x, c + s * 14.4 - 1, zt) } for (const x of [84, 99, 114]) for (const s of [-1, 1]) parasol(V, x, c + s * 12.8, zt, 3.8); for (const [x, y, m] of [[90, -8.6, C.RED], [102, 8.8, C.BLUE], [107, -9, C.YELLOW], [111, 7.4, PAINT], [78, 9, C.ORANGE]]) V.person(x, c + y, zt, m, 0.72)
    V.pool(16, c - 5, 27, c + 5, { round: 1, z: h, rim: CREAM }); V.fill(202, c - 6.6, 20, 215, c + 6.6, 24.4, (x, y, z) => { const r = Math.hypot(x - 208.6, y - c); return r < 6.4 && z > 23.4 ? (r > 5.5 ? PAINT : (Math.abs(y - c) > 1.5 && Math.abs(y - c) < 2.4 && Math.abs(x - 208.6) < 2.6) || (Math.abs(x - 208.6) < 0.5 && Math.abs(y - c) < 2) ? WHITE : STEEL) : r < 3 ? WHITE : undefined })
    for (const s of [-1, 1]) { dish(V, 146, c + s * 7, zt + 18, 2.4); V.rod([150, c, zt + 14], [150, c + s * 4, zt + 24], 0.3, WHITE) } V.rod([150, c, zt + 14], [150, c, zt + 30], 0.5, WHITE); V.lump(150, c, zt + 30.6, 0.8, 0.8, 0.8, RED); for (const s of [-1, 1]) { let l; for (let x = 186; x <= 222; x += 6) { const p = [x, c + s * (half(x, h) - 0.8), deck(x) + 2.8]; V.rod([p[0], p[1], p[2] - 3], p, 0.36, CHROME); if (l) V.rod(l, p, 0.36, CHROME); l = p } } V.rod([5, c, h], [4, c, h + 14], 0.42, CHROME); V.fill(4, c - 1, h + 8.6, 14, c + 1, h + 14, (x, y) => (Math.abs(y - c - 0.5 * Math.sin(x)) < 0.4 ? PAINT : undefined))
    for (let k = 0; k < 34; k++) { const t = k / 33, z = zt + 29 + (h + 12 - zt - 29) * t - 11 * Math.sin(t * 3.1416); V.lump(150 + t * 72, c, z, 0.6, 0.6, 0.6, k % 2 ? LAMP : PAINT) } // lights from the mast to the bow
    return V
  },
}
export const make = (id, q) => BOATS[id](q)
export const names = Object.keys(BOATS)
