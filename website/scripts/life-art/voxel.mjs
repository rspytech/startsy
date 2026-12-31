// The drawing table for what a founder can buy (node scripts/life-art.mjs): things are built out of tiny cubes, lit by one sun from the upper left
// and written as PNG files. Only the pictures reach the website, never this code. One unit is one pixel of the living city, 16 units are one tile.
import { crc32, deflateSync } from 'node:zlib'

const list = [null], known = new Map()
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
// A material: gloss (0 to 1), glow (shines by itself), paint (takes the colour the buyer picks: 1 the colour, 0.6 a darker tone of it), pane (lit at night)
export function mat(c, o = {}) { const key = c + JSON.stringify(o); if (!known.has(key)) { known.set(key, list.length); list.push({ rgb: rgb(c), gloss: 0, glow: 0, ...o }) } return known.get(key) }

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) }
const SUN = norm([-0.3, 0.55, 0.8]), EYE = [0.612, 0.612, 0.5], HALF = norm(SUN.map((v, i) => v + EYE[i]))
const ball = (r) => { const out = []; for (let k = -r; k <= r; k++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if ((i || j || k) && i * i + j * j + k * k <= (r + 0.3) ** 2) out.push([i, j, k]); return out }
const SKY = Array.from({ length: 22 }, (_, n) => { const z = 0.12 + (0.86 * n) / 21, a = n * 2.399963, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z] })

export class Vox {
  constructor(L, B, H, q) { this.q = q; this.n = [L, B, H].map((v) => Math.ceil(v * q)); this.size = [L, B, H]; this.g = new Uint16Array(this.n[0] * this.n[1] * this.n[2]) }
  // everything between two corners: one material, or a rule (x, y, z) that gives one, 0 to take away, nothing to leave it as it is
  fill(x0, y0, z0, x1, y1, z1, f) {
    const { q, g, n: [a, b, c] } = this, lo = (v) => Math.max(0, Math.round(v * q)), hi = (v, m) => Math.min(m, Math.round(v * q))
    for (let k = lo(z0); k < hi(z1, c); k++) for (let j = lo(y0); j < hi(y1, b); j++) for (let i = lo(x0); i < hi(x1, a); i++) { const v = typeof f === 'number' ? f : f((i + 0.5) / q, (j + 0.5) / q, (k + 0.5) / q); if (v !== undefined) g[(k * b + j) * a + i] = v }
    return this
  }
  // a round rod from one point to another, and a lump: its middle and how far it reaches each way
  rod([x0, y0, z0], [x1, y1, z1], r, m) {
    const [a, b, c] = [x1 - x0, y1 - y0, z1 - z0], l = a * a + b * b + c * c || 1
    return this.fill(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.min(z0, z1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, Math.max(z0, z1) + r, (x, y, z) => { const t = Math.min(1, Math.max(0, ((x - x0) * a + (y - y0) * b + (z - z0) * c) / l)); return Math.hypot(x - x0 - a * t, y - y0 - b * t, z - z0 - c * t) <= r ? m : undefined })
  }
  lump(x, y, z, a, b, c, m) { return this.fill(x - a, y - b, z - c, x + a, y + b, z + c, (p, r, s) => (((p - x) / a) ** 2 + ((r - y) / b) ** 2 + ((s - z) / c) ** 2 <= 1 ? (typeof m === 'function' ? m(p, r, s) : m) : undefined)) }
  // another model put into this one: its near corner at x, y, z, so many times smaller, turned by quarter turns
  paste(from, x, y, z, small = 1, turn = 0) {
    const [L, B, H] = from.n.map((v) => v / from.q), s = small, [w, d] = turn % 2 ? [B, L] : [L, B]
    return this.fill(x, y, z, x + w / s, y + d / s, z + H / s, (a, b, c) => {
      const p = (a - x) * s, r = (b - y) * s, [i, j] = turn === 0 ? [p, r] : turn === 1 ? [r, B - p] : turn === 2 ? [L - p, B - r] : [L - r, p], q = from.q, [n, m] = from.n
      const u = Math.floor(i * q), v = Math.floor(j * q), k = Math.floor((c - z) * s * q)
      return u < 0 || v < 0 || u >= n || v >= m || k >= from.n[2] ? undefined : from.g[(k * m + v) * n + u] || undefined
    })
  }
  // seen from one of four sides (way 0: x runs to the lower right). Gives { w, h, data, at }: at is where the middle of its ground is
  picture(way = 0, { soft = Math.max(2, Math.round(this.q * 1.1)), ground = true } = {}) {
    const [L, B, H] = this.n, w = way % 2 ? B : L, d = way % 2 ? L : B, src = this.g, g = new Uint16Array(w * d * H)
    for (let k = 0; k < H; k++) for (let j = 0; j < B; j++) for (let i = 0; i < L; i++) { const v = src[(k * B + j) * L + i]; if (v) g[(k * d + (way === 0 ? j : way === 1 ? i : way === 2 ? B - 1 - j : L - 1 - i)) * w + (way === 0 ? i : way === 1 ? B - 1 - j : way === 2 ? L - 1 - i : j)] = v }
    const is = (x, y, k) => (x < 0 || y < 0 || k < 0 || x >= w || y >= d || k >= H ? 0 : g[(k * d + y) * w + x])
    const hit = (x, y, z, [a, b, c], far) => { for (let s = 0; s < far; s++) { x += a; y += b; z += c; if (z >= H || x < 0 || y < 0 || x >= w || y >= d) return false; if (z >= 0 && g[((z | 0) * d + (y | 0)) * w + (x | 0)]) return true } return false }
    const near = ball(soft), pad = ground ? Math.ceil(H * 0.5) + 4 : 2, W = w + d + 2 * pad, all = ((w + d) >> 1) + H + 2 * pad, data = new Uint8ClampedArray(W * all * 4), far = Math.max(w, d, H)
    const put = (X, Y, c) => { const i = (Y * W + X) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = c[3] }
    if (ground) for (let y = -pad; y < d + pad; y++) for (let x = -pad; x < w + pad; x++) { // the shadow on the ground
      let k = hit(x + 0.5, y + 0.5, 0, SUN, far) ? 0.42 : 0, dark = 0
      for (const s of SKY) if (hit(x + 0.5, y + 0.5, 0, s, 14)) dark++
      k = Math.round(Math.min(0.62, k + (dark / SKY.length) * 0.5) * 10) / 10
      if (k < 0.1) continue
      const X = d + x - y - 1 + pad, Y = H + ((x + y + 1) >> 1) + pad
      if (X >= 0 && X < W - 1 && Y > 0 && Y < all) for (const [p, r] of [[0, -1], [1, -1], [0, 0], [1, 0]]) put(X + p, Y + r, [0, 0, 0, Math.round(k * 200)])
    }
    for (let k = 0; k < H; k++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
      const v = g[(k * d + y) * w + x]
      if (!v) continue
      const a = !is(x, y + 1, k), b = !is(x + 1, y, k), t = !is(x, y, k + 1)
      if (!a && !b && !t) continue
      let nx = 0, ny = 0, nz = 0, full = 0
      for (const [p, r, s] of near) if (is(x + p, y + r, k + s)) { nx -= p; ny -= r; nz -= s; full++ }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
      const M = list[v], sun = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), shade = sun > 0 && hit(x + 0.5 + nx * 2, y + 0.5 + ny * 2, k + 0.5 + nz * 2, SUN, far)
      let open = 0
      for (const s of SKY) if (!hit(x + 0.5 + nx * 1.5, y + 0.5 + ny * 1.5, k + 0.5 + nz * 1.5, s, 12)) open++
      const deep = Math.max(0, full / near.length - 0.54), light = (0.5 + 0.24 * (open / SKY.length) + 0.5 * sun * (shade ? 0.12 : 1)) * (1 - 1.1 * deep)
      const c = colour(M, light, nx, ny, nz, shade, M.glass && ((x - y * 0.55 + k * 1.7) / this.q + 40) % 7.5 < 1.5), X = d + x - y - 1 + pad, Y = H + ((x + y + 1) >> 1) - k + pad
      if (a) put(X, Y, c)
      if (b) put(X + 1, Y, c)
      if (t) { put(X, Y - 1, c); put(X + 1, Y - 1, c) }
    }
    return trim({ w: W, h: all, data, at: [d + pad + (w - d) / 2, H + pad + (w + d) / 4] })
  }
}
const step = (v, n) => Math.round(v * n) / n
// alpha 255: a colour as it is. 254: the buyer's paint, red says how light, green how much it shines, blue how dark a tone of it. 253: a window, for the night
function colour(M, light, nx, ny, nz, shade, streak) {
  const spec = M.gloss ? Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]) ** (12 + 60 * M.gloss) * M.gloss * (shade ? 0.1 : 1) : 0, up = 2 * (nx * EYE[0] + ny * EYE[1] + nz * EYE[2]) * nz - EYE[2], sky = M.gloss ? Math.max(0, up) ** 1.5 * 0.42 * M.gloss : 0
  const l = M.glow ? Math.max(light, M.glow) : step(light, 20), s = step(Math.min(1, spec * 0.8 + sky + (streak ? 0.16 : 0)), 12)
  if (M.paint) return [Math.min(255, l * 150), s * 255, M.paint * 200, 254]
  return [...M.rgb.map((v) => v * l * (1 - s) + 246 * s), M.pane ? 253 : 255]
}
export function trim({ w, h, data, at }) {
  let l = w, r = 0, t = h, b = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1) }
  const out = new Uint8ClampedArray((r - l) * (b - t) * 4)
  for (let y = t; y < b; y++) out.set(data.subarray((y * w + l) * 4, (y * w + r) * 4), (y - t) * (r - l) * 4)
  return { w: r - l, h: b - t, data: out, at: [at[0] - l, at[1] - t] }
}
// The buyer's colour into the picture, as the website does it too (src/world/art/life.js): [light, shade] of HUES
export function painted({ w, h, data }, [a, b], deep) { // deep: the same for cars out of the studio (blue is 201)
  const out = new Uint8ClampedArray(data), A = rgb(a), C = rgb(b), D = (deep || [a, b]).map(rgb)
  for (let i = 0; i < out.length; i += 4) if (out[i + 3] === 254) { const l = out[i] / 150, s = out[i + 1] / 255, own = out[i + 2] > 200, k = own ? 1 : out[i + 2] / 200, m = Math.min(1, Math.max(0, (l - 0.62) / 0.4)); for (let n = 0; n < 3; n++) out[i + n] = ((own ? D[1] : C)[n] * (1 - m) * Math.min(1, l / 0.66) + (own ? D[0] : A)[n] * m * Math.max(1, l)) * k * (1 - s) + 246 * s; out[i + 3] = 255 } else if (out[i + 3] === 253) out[i + 3] = 255
  return { w, h, data: out }
}
export function png({ w, h, data }, photo) { // photo: every point is kept as how it differs from its neighbours, which packs photographs twice as small
  const raw = Buffer.alloc(h * (w * 4 + 1)), part = (type, body) => { const b = Buffer.alloc(body.length + 12); b.writeUInt32BE(body.length); b.write(type, 4, 'latin1'); body.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + body.length)), 8 + body.length); return b }, head = Buffer.alloc(13)
  for (let y = 0; y < h; y++) Buffer.from(data.buffer, data.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1)
  if (photo) for (let y = h - 1; y >= 0; y--) { const o = y * (w * 4 + 1); raw[o] = 4; for (let i = w * 4; i > 0; i--) { const a = i > 4 ? raw[o + i - 4] : 0, b = y ? raw[o + i - w * 4 - 1] : 0, c = y && i > 4 ? raw[o + i - w * 4 - 5] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); raw[o + i] -= pa <= pb && pa <= pc ? a : pb <= pc ? b : c } }
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))])
}
export { list as MATS }
