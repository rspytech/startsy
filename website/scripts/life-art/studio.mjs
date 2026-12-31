// The photo studio for cars (node scripts/life-art.mjs): takes the drawing of a car (cars.mjs) and photographs it with studio.glsl on the graphics card, in a browser
// nobody sees. What a drawing adds with rods, lumps and boxes (bumpers, pipes, wings) is built out of small cubes and smoothed; the rest has no steps at all.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { MATS, Vox } from './voxel.mjs'

const ZS = 0.8165, Q = 12 // pictures show heights a little smaller than they are drawn (voxel.mjs): this is how high they are then
class Parts extends Vox { fill(x0, y0, z0, x1, y1, z1, f) { return super.fill(x0 + 1, y0, z0, x1 + 1, y1, z1, typeof f === 'function' ? (x, y, z) => f(x - 1, y, z) : f) } }
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
// a smooth line through points, without waves between them
const smooth = (pts, soft) => {
  const n = pts.length, m = pts.slice(1).map(([x, z], i) => (z - pts[i][1]) / (x - pts[i][0])), k = pts.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i])))
  const at = (x) => { if (x <= pts[0][0]) return pts[0][1] + (x - pts[0][0]) * k[0]; if (x >= pts[n - 1][0]) return pts[n - 1][1] + (x - pts[n - 1][0]) * k[n - 1]; const i = pts.findIndex((p) => p[0] >= x) - 1 < 0 ? 0 : pts.findIndex((p) => p[0] >= x) - 1, h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h; return (2 * t ** 3 - 3 * t * t + 1) * pts[i][1] + (t ** 3 - 2 * t * t + t) * h * k[i] + (3 * t * t - 2 * t ** 3) * pts[i + 1][1] + (t ** 3 - t * t) * h * k[i + 1] }
  return (x) => { let s = 0, w = 0; for (let i = -6; i <= 6; i++) { const g = Math.exp(-((i / 3) ** 2)); s += g * at(x + (i / 3) * soft); w += g } return s / w }
}
function distance(g, [a, b, c]) { // how far every point is from the parts, in cubes; inside of them it is below zero
  const N = a * b * c, pass = (want) => {
    const d = new Float32Array(N); for (let i = 0; i < N; i++) d[i] = (g[i] > 0) === want ? 0 : 1e6
    const line = (off, step, n) => { const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; for (let i = 0; i < n; i++) f[i] = d[off + i * step]; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let q = 1; q < n; q++) { let s; for (;;) { s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k] && k > 0) k--; else break } k++; v[k] = q; z[k] = s; z[k + 1] = 1e9 } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[off + q * step] = (q - v[k]) ** 2 + f[v[k]] } }
    for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) line((k * b + j) * a, 1, a)
    for (let k = 0; k < c; k++) for (let i = 0; i < a; i++) line(k * a * b + i, a, b)
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) line(j * a + i, a * b, c)
    return d
  }
  const out = pass(true), into = pass(false); for (let i = 0; i < N; i++) out[i] = Math.min(Math.sqrt(out[i]), 60) - Math.min(Math.sqrt(into[i]), 60) + (g[i] > 0 ? 0.5 : -0.5)
  for (let n = 0; n < 2; n++) for (const s of [1, a, a * b]) { const p = Float32Array.from(out); for (let i = s; i < N - s; i++) out[i] = (p[i - s] + 2 * p[i] + p[i + s]) / 4 }
  return out
}
function sheet(o) { // everything the picture needs to know about one car
  const c = o.W / 2 + 1.6, half = (o.W / 2) * 0.97, H = Math.max(...o.roof.map((p) => p[1]), ...o.body.map((p) => p[1])) + (o.up || 3), V = new Parts(o.L + 2.6, 2 * c, H, Q), S = (v) => v * ZS, wide = (x) => half * (1 - 0.75 * o.nose * Math.max(0, (x - o.L * 0.7) / (o.L * 0.3)) ** 2.2 - 0.75 * o.tail * Math.max(0, (o.L * 0.22 - x) / (o.L * 0.22)) ** 2.2)
  o.extra?.(V, { c, wide, H })
  for (const [x, z] of o.handles || []) for (const s of [-1, 1]) V.fill(x, c + s * wide(x) - 0.22, z, x + 1, c + s * wide(x) + 0.22, z + 0.3, o.grip)
  const belt = smooth(o.body, 0.55), over = smooth([[o.roof[0][0] - 1.5, o.roof[0][1] - 4], ...o.roof, [o.roof.at(-1)[0] + 1.5, o.roof.at(-1)[1] - 2.4]], 0.3), curves = new Float32Array(1280 * 4)
  for (let i = 0; i < 1280; i++) { const x = i / 32 - 2; curves.set([S(belt(Math.max(-0.5, Math.min(o.L + 0.5, x)))), S(over(x)), wide(Math.min(o.L, Math.max(0, x))), 0], i * 4) }
  const rows = [], put = (part, [a, b, z0, z1, m, deep = part === 1 ? 0.9 : 0.7, k = 0], id = m) => { const p = typeof m === 'function' ? m.is : [0, 0, 0, id, 0]; if (!p) throw new Error('this material is not one the studio knows'); rows.push([a, b, z0, z1, p[3], p[0], deep + (part === 0 ? 0.35 : 0.2), k, part, 0, -1, 0, p[1], p[2], p[4], 0]) }, look = o.look
  rows.push([0, 1.25, o.low + 0.35 > (o.plate ?? 9) ? o.plate : (o.plate || o.low + 0.7), 0, 0, 5, 9, 0, 0, 0, -1, 0, 0, 0, 0, 0], [0, 1.25, o.plate2 ?? 3.4, 0, 0, 5, 9, 0, 1, 0, -1, 0, 0, 0, 0, 0]); if (o.plate === 0) rows.shift(); for (const r of rows) r[3] = r[2] + 0.62
  for (const [f, z, r, m, ring] of look.dots || []) rows.push([f, z, 0, 0, m, 0, 9, 0, 4, 0, ring ?? -1, r, 0, 0, 0, 0])
  for (const [f, z, r, m] of look.tails || []) rows.push([f, z, 0, 0, m, 0, 1.4, 0, 1, 0, 2, r, 0, 0, 0, 0])
  for (const r of look.front || []) put(0, r); for (const r of look.back || []) put(1, r)
  for (const [a, b, z0, z1, m, k] of look.sides || []) put(2, [a, b, z0, z1, m, 9, k]); for (const [a, b, z0, z1, m] of look.hood || []) put(3, [a, b, z0, z1, m, 9])
  const bits = new Float32Array(16 * 3 * 4); (o.pillars || []).forEach(([x, k = 0, w = 0.34], i) => bits.set([x, k, w, 0], i * 4)); (o.doors || []).forEach((x, i) => bits.set([x, 0, 0, 0], (16 + i) * 4)); o.panes.forEach(([a, b], i) => bits.set([a, b, 0, 0], (32 + i) * 4))
  const kinds = new Float32Array(128 * 2 * 4), lin = (v) => (v / 255) ** 2.2
  MATS.forEach((m, i) => { if (!m) return; const [r, g, b] = m.rgb, grey = Math.max(r, g, b) - Math.min(r, g, b) < 24, paint = m.paint, kind = paint === 1 ? 1 : paint > 0.5 ? 2 : paint ? 3 : m.glass ? 6 : m.glow && r > 200 && g < 100 ? 8 : m.glow && r > 80 ? 7 : m.gloss >= 0.5 && (grey ? r > 60 && r < 235 : g > 120 && b < 100) ? 5 : 4
    kinds.set([...(kind === 8 ? [0.75, 0.012, 0.01] : m.rgb.map(lin)), kind], i * 4); kinds.set([kind === 5 ? (m.gloss > 0.8 ? 0.06 : 0.22) : 0.25 + 0.4 * (1 - m.gloss), kind === 4 ? Math.min(1, m.gloss * 1.6) : kind > 5 ? 1 : 0, kind === 7 ? 1.7 : kind === 8 ? 0.95 : 0, 0], (128 + i) * 4) })
  const n = V.n, sharp = o.sharp ?? 1
  return { n, parts: b64(distance(V.g, n).map((v) => v / Q - 0.03)), partMat: b64(Uint8Array.from(V.g)), curves: b64(curves), rects: b64(Float32Array.from(rows.flat())), bits: b64(bits), mats: b64(kinds), W: o.W,
    f: { L: o.L, low: S(o.low), R: S(o.R) * 0.94, tyre: o.tyre * 0.82, chin: o.chin ?? 0.5, brow: (o.brow ?? 1.2) * 1.1, bow: o.bow ?? 1.5, bowBack: o.bowBack ?? 0.9, round_: 1.05 * sharp, roundRoof: 0.75 * sharp, tum: o.tum, high: S(Math.max(...o.roof.map((p) => p[1]))), x0: o.roof[0][0], x1: o.roof.at(-1)[0], sill: look.sill || 0, crown: o.crown ?? 0.4 },
    v: { partSize: n.map((v) => v / Q), wheels: o.wheels, mirror: o.mirror ? [o.mirror[0], S(o.mirror[1]), 0].toSpliced(1, 2, 0, S(o.mirror[1])) : [-1, 0, 0], arc: o.arc || [0, 0, 0], open_: o.open ? [o.open[0], o.open[1], o.open[2], S(o.open[3])] : [0, 0, 0, 0] },
    i: { spokes: o.spokes ?? 5, white: o.white ? 1 : 0, nRects: rows.length, nPillars: o.pillars?.length || 0, nDoors: o.doors?.length || 0, nPanes: o.panes.length, mPaint: o.paint, mTop: o.top, mFrame: o.frame, mCap: o.cap, mRim: o.rim, seats: (o.doors?.length || 0) > 2 ? 2 : 1 } }
}
let shop
async function open() { // the browser with the graphics card
  const b = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage()
  await p.setContent('<canvas></canvas>')
  const card = await p.evaluate((src) => {
    const g = document.querySelector('canvas').getContext('webgl2'); for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) g.getExtension(e)
    const P = g.createProgram(), add = (type, s) => { const x = g.createShader(type); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(P, x) }
    add(g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}'); add(g.FRAGMENT_SHADER, src); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P)); g.useProgram(P)
    const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, u = (n) => g.getUniformLocation(P, n), i = g.getExtension('WEBGL_debug_renderer_info')
    window.load = (o) => {
      const tex = (unit, name, three, w, h, d, inner, form, type, data, linear) => { const T = three ? g.TEXTURE_3D : g.TEXTURE_2D; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(T, g.createTexture()); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); if (three) g.texImage3D(T, 0, inner, w, h, d, 0, form, type, data); else g.texImage2D(T, 0, inner, w, h, 0, form, type, data); for (const k of ['MIN', 'MAG']) g.texParameteri(T, g[`TEXTURE_${k}_FILTER`], linear ? g.LINEAR : g.NEAREST); for (const k of ['S', 'T', 'R']) g.texParameteri(T, g[`TEXTURE_WRAP_${k}`], g.CLAMP_TO_EDGE); g.uniform1i(u(name), unit) }
      const F = (s) => new Float32Array(raw(s)), [a, b, c] = o.n
      tex(0, 'curves', 0, 1280, 1, 0, g.RGBA32F, g.RGBA, g.FLOAT, F(o.curves)); tex(1, 'rects', 0, 4, Math.max(1, o.i.nRects), 0, g.RGBA32F, g.RGBA, g.FLOAT, o.i.nRects ? F(o.rects) : new Float32Array(16)); tex(2, 'mats', 0, 128, 2, 0, g.RGBA32F, g.RGBA, g.FLOAT, F(o.mats)); tex(3, 'bits', 0, 16, 3, 0, g.RGBA32F, g.RGBA, g.FLOAT, F(o.bits))
      tex(4, 'parts', 1, a, b, c, g.R16F, g.RED, g.FLOAT, F(o.parts), 1); tex(5, 'partMat', 1, a, b, c, g.R8UI, g.RED_INTEGER, g.UNSIGNED_BYTE, new Uint8Array(raw(o.partMat)))
      for (const k in o.f) g.uniform1f(u(k), o.f[k]); for (const k in o.i) g.uniform1i(u(k), o.i[k]); for (const k in o.v) g[`uniform${o.v[k].length}fv`](u(k), o.v[k])
    }
    window.shoot = async ({ w, h, at, px, way, rays }) => {
      g.canvas.width = w; g.canvas.height = h; const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.activeTexture(g.TEXTURE9)
      const t = [0, 1, 2].map((n) => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, w, h); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + n, g.TEXTURE_2D, x, 0); return x }); g.drawBuffers(t.map((_, n) => g.COLOR_ATTACHMENT0 + n)); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.enable(g.SCISSOR_TEST)
      g.uniform2f(u('res'), w, h); g.uniform2f(u('at'), ...at); g.uniform1f(u('px'), px); g.uniform1i(u('way'), way); g.uniform1i(u('spp'), 4)
      for (let n = 0; n < rays / 4; n++) { g.uniform1f(u('seed'), n + 1); for (let y = 0; y < h; y += 90) { g.scissor(0, y, w, 90); g.drawArrays(g.TRIANGLES, 0, 3); g.finish() } if (n % 4 === 3) await new Promise((r) => setTimeout(r)) }
      const got = t.map((x, n) => { const a = new Float32Array(w * h * 4); g.readBuffer(g.COLOR_ATTACHMENT0 + n); g.readPixels(0, 0, w, h, g.RGBA, g.FLOAT, a); return a }), out = new Uint8Array(w * h * 4); t.forEach((x) => g.deleteTexture(x)); g.deleteFramebuffer(f)
      const tone = (v) => { const x = v * 1.05; return Math.min(1, ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)) ** (1 / 2.2)) }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, [A, B, C] = got, all = A[s + 3] + B[s + 3] + C[s + 1]; if (!all) continue
        if ((A[s + 3] + B[s + 3]) * 2 < all) { const v = Math.min(0.72, C[s] / C[s + 1]); out[d + 3] = v < 0.05 ? 0 : Math.min(150, Math.round((v - 0.03) * 50) * 5); continue }
        if (B[s + 3] >= A[s + 3]) { const D = B[s] / B[s + 3], S = B[s + 1] / B[s + 3]; out[d] = Math.round(Math.min(1.02, tone(D * 0.27) * 1.16) * 50) * 3; out[d + 1] = Math.round(Math.min(0.94, tone(S * 0.75) * (1 - 0.25 * tone(D * 0.3))) * 51) * 5; out[d + 2] = 201; out[d + 3] = 254 }
        else { for (let n = 0; n < 3; n++) out[d + n] = Math.round(tone((A[s + n] / A[s + 3]) * 0.7) * 51) * 5; out[d + 3] = 255 }
      }
      let r = ''; for (let k = 0; k < out.length; k += 32768) r += String.fromCharCode(...out.subarray(k, k + 32768)); return btoa(r)
    }
    return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : '?'
  }, readFileSync(new URL('./studio.glsl', import.meta.url), 'utf8'))
  console.log(card); return { b, p }
}
export async function photo(o, ways, px, rays) { // one { w, h, data, at } for each way, as Vox.picture() gives it
  shop ??= await open(); const s = sheet(o), H = s.n[2] / Q, w = Math.ceil((o.L + o.W + 12) * px), h = Math.ceil(((o.L + o.W) / 2 + H + 6) * px), at = [w / 2, h - ((o.L + o.W) / 4 + 3) * px]
  await shop.p.evaluate((x) => window.load(x), s)
  const out = []; for (const way of ways) out.push({ w, h, at, data: new Uint8ClampedArray(Buffer.from(await shop.p.evaluate((x) => window.shoot(x), { w, h, at, px, way, rays }), 'base64')) })
  return out
}
export const close = () => shop?.b.close()
