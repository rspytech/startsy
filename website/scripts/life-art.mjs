// Draws what a founder can buy in startsy world: node scripts/life-art.mjs [id ...]
// Large pictures for the shop: public/world/life/<id>.png. All small ones for the living city: city.png there, and where each is in src/world/art/life.json.
// Pixels with alpha 254 take the buyer's colour, 253 are windows (lit at night): see colour() and painted() in life-art/voxel.mjs.
import { mkdirSync, writeFileSync } from 'node:fs'
import { png } from './life-art/voxel.mjs'

const FINE = 4, WIDE = 1024, dir = new URL('../public/world/life/', import.meta.url), only = process.argv.slice(2)
// the size of the city, one pixel a unit: drawn four times finer, then averaged; what most of the sixteen are decides
function small(p) {
  const w = Math.ceil(p.w / FINE) + 2, h = Math.ceil(p.h / FINE) + 2, ax = Math.floor(p.at[0] / FINE) + 1, ay = Math.floor(p.at[1] / FINE) + 1, ox = Math.round(p.at[0]) - ax * FINE, oy = Math.round(p.at[1]) - ay * FINE, data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sum = { 253: [0, 0, 0, 0], 254: [0, 0, 0, 0], 255: [0, 0, 0, 0] }; let dark = 0, solid = 0
    for (let n = 0; n < FINE * FINE; n++) { const a = x * FINE + ox + (n % FINE), b = y * FINE + oy + Math.floor(n / FINE); if (a < 0 || b < 0 || a >= p.w || b >= p.h) continue; const i = (b * p.w + a) * 4, k = p.data[i + 3]; if (k < 253) { dark += k; continue } solid++; for (let m = 0; m < 3; m++) sum[k][m] += p.data[i + m]; sum[k][3]++ }
    const i = (y * w + x) * 4
    if (solid * 2 >= FINE * FINE) { const k = [255, 254, 253].reduce((m, v) => (sum[v][3] > sum[m][3] ? v : m)); data.set([0, 1, 2].map((m) => sum[k][m] / sum[k][3]).concat(k), i) } else data[i + 3] = dark / Math.max(1, FINE * FINE - solid)
  }
  return { w, h, data, at: [ax, ay] }
}
mkdirSync(dir, { recursive: true })
const sheet = [], where = {}
for (const [kind, way] of [['wheels', 1], ['air', 1], ['sea', 0], ['homes', 0], ['isles', 0], ['gifts', 0]]) {
  const F = await import(`./life-art/${kind}.mjs`), ground = F.ground ?? true
  for (const name of F.names) {
    const id = kind === 'sea' && name === 'house' ? 'houseboat' : name
    if (only.length && !only.includes(id)) continue
    writeFileSync(new URL(`${id}.png`, dir), png(F.make(name).picture(0, { ground })))
    if (!only.length) sheet.push([id, small(F.make(name, FINE).picture(way, { ground }))])
  }
}
if (sheet.length) {
  let x = 0, y = 0, tall = 0
  for (const [id, p] of sheet.sort((a, b) => b[1].h - a[1].h)) { if (x + p.w > WIDE) { x = 0; y += tall; tall = 0 } where[id] = [x, y, p.w, p.h, ...p.at]; x += p.w; tall = Math.max(tall, p.h) }
  const all = { w: WIDE, h: y + tall, data: new Uint8ClampedArray(WIDE * (y + tall) * 4) }
  for (const [id, p] of sheet) for (let r = 0; r < p.h; r++) all.data.set(p.data.subarray(r * p.w * 4, (r + 1) * p.w * 4), ((where[id][1] + r) * WIDE + where[id][0]) * 4)
  writeFileSync(new URL('city.png', dir), png(all)); writeFileSync(new URL('../src/world/art/life.json', import.meta.url), JSON.stringify(where) + '\n')
}
