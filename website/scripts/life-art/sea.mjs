// Everything on the water; z = 0 is the waterline. x runs to the bow, y across, z up; 16 units are one tile of the city.
import { make as fly } from './air.mjs'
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
  super(q = 2) {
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
}
export const make = (id, q) => BOATS[id](q)
export const names = Object.keys(BOATS)
