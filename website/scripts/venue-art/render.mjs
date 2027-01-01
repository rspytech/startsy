// Renders a place (scene.glsl with the shapes of one .glsl beside it) on the graphics card, in a browser nobody sees. Gives a WebP with a clear background.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const text = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
let shop
async function open() {
  const b = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog']  }), p = await b.newPage()
  await p.setContent('<canvas></canvas>')
  await p.evaluate(() => {
    const g = document.querySelector('canvas').getContext('webgl2'); for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) g.getExtension(e)
    const made = {}; let P, u
    window.place = (name, src, plan) => {
      if (!made[name]) {
        P = g.createProgram(); const add = (type, s) => { const x = g.createShader(type); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(P, x) }
        add(g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}'); add(g.FRAGMENT_SHADER, src); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P)); made[name] = P
      }
      P = made[name]; g.useProgram(P); u = (n) => g.getUniformLocation(P, n); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, g.createTexture())
      const a = plan ? new Float32Array(Uint8Array.from(atob(plan), (c) => c.charCodeAt(0)).buffer) : new Float32Array(4), n = Math.sqrt(a.length / 4); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, n, n, 0, g.RGBA, g.FLOAT, a)
      for (const k of ['MIN', 'MAG']) g.texParameteri(g.TEXTURE_2D, g[`TEXTURE_${k}_FILTER`], g.LINEAR); for (const k of ['S', 'T']) g.texParameteri(g.TEXTURE_2D, g[`TEXTURE_WRAP_${k}`], g.CLAMP_TO_EDGE); g.uniform1i(u('plan'), 0)
    }
    window.size = (w, h) => { g.canvas.width = w; g.canvas.height = h }
    window.some = async ({ w, h, from, rays, tile: T = 125, ...o }) => { // so many rays for every point, added up. Long pieces of work are forgotten by the graphics card without a word, so they come in short ones, and an empty one is done again
      const f = g.createFramebuffer(), x = g.createTexture(); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, x); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, w, h); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x, 0)
      g.viewport(0, 0, w, h); g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.enable(g.SCISSOR_TEST); g.uniform2f(u('res'), w, h); g.uniform1i(u('spp'), 1)
      for (const k in o) { const v = o[k]; if (Array.isArray(v)) g[`uniform${v.length}fv`](u(k), v); else if (['lens', 'room', 'pat'].includes(k)) g.uniform1i(u(k), v); else g.uniform1f(u(k), v) }
      for (let n = 0; n < rays; n++) { g.uniform1f(u('seed'), from + n + 1); for (let y = 0; y < h; y += T) for (let a = 0; a < w; a += T) { g.scissor(a, y, T, T); g.drawArrays(g.TRIANGLES, 0, 3); g.finish() } await new Promise((r) => setTimeout(r)) }
      const a = new Float32Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.FLOAT, a); g.deleteTexture(x); g.deleteFramebuffer(f)
      let top = 0; for (let k = 3; k < a.length; k += 4) top = Math.max(top, a[k]); return top > rays * 0.9 ? a : null
    }
    window.shoot = async ({ w, h, rays, smaller = [], expo = 0.72, quality = 0.9, band = 0, ...o }) => {
      const a = new Float32Array(w * h * 4), EACH = 10; window.size(w, h)
      for (let n = 0, bad = 0, each = EACH; n < rays;) { const k = Math.min(each, rays - n), got = await window.some({ w, h, from: n, rays: k, ...o }); if (!got) { each = Math.max(1, each >> 1); if (g.isContextLost()) throw new Error('the graphics card gave up: a smaller `tile`'); if (++bad > 20) { if (band && !n) break /* only sky in this band */; throw new Error('nothing in the picture') } continue } for (let i = 0; i < a.length; i++) a[i] += got[i]; n += k }
      const tone = (v) => { const q = v * expo; return 255 * Math.min(1, ((q * (2.51 * q + 0.03)) / (q * (2.43 * q + 0.59) + 0.14)) ** (1 / 2.2)) }, out = new ImageData(w, h)
      for (let y = 0; y < h; y++) for (let c = 0; c < w; c++) { const s = ((h - 1 - y) * w + c) * 4, d = (y * w + c) * 4, k = a[s + 3] / rays; if (k > 0.004) { for (let n = 0; n < 3; n++) out.data[d + n] = tone(a[s + n] / rays / k); out.data[d + 3] = 255 * Math.min(1, k) } }
      const C = new OffscreenCanvas(w, h); C.getContext('2d').putImageData(out, 0, 0)
      const pack = async (to) => { let S = C; for (let k = w; k / 2 >= to; k /= 2) { const q = new OffscreenCanvas(Math.round(S.width / 2), Math.round(S.height / 2)), r = q.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(S, 0, 0, q.width, q.height); S = q } if (S.width !== to) { const q = new OffscreenCanvas(to, Math.round((h * to) / w)), r = q.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(S, 0, 0, q.width, q.height); S = q }
        const b = new Uint8Array(await (await S.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let r = ''; for (let k = 0; k < b.length; k += 32768) r += String.fromCharCode(...b.subarray(k, k + 32768)); return btoa(r) }
      const all = []; for (const to of [w, ...smaller]) all.push(await pack(to)); return all
    }
  })
  return { b, p }
}
const DAY = { sun: [0.25, -0.72, 0.62], sunlight: [3.5, 2.95, 2.2], skyTop: [0.34, 0.52, 0.86], skyLow: [0.82, 0.86, 0.92], room: 0, lens: 0, far: 30, turn: 0, size: 1 }
export async function shoot(name, o, plan) { // o: w, h, rays, smaller: [other widths], and what scene.glsl asks for. plan: a square of numbers (Float32Array, 4 to a point)
  shop ??= await open(); const s = { ...DAY, ...o }, n = Math.hypot(...s.sun); s.sun = s.sun.map((v) => v / n)
  await shop.p.evaluate(([name, src, plan]) => window.place(name, src, plan), [name, text('scene.glsl').replace('//PLACE', text(`${name}.glsl`)), plan && Buffer.from(plan.buffer).toString('base64')])
  const done = (all) => all.map((x) => Buffer.from(x, 'base64')), { split, smaller = [], quality = 0.9, ...one } = s
  if (!split) return done(await shop.p.evaluate((x) => window.shoot(x), s))
  if (one.h % split) throw new Error('`split` has to divide the height')
  const parts = [], high = one.h / split // a heavy place in bands, each in a browser of its own, because the card gives up on the whole
  for (let k = 0; k < split; k++) { if (k) { await close(); shop = null; await shoot(name, { ...o, split: 0, w: 8, h: 8, rays: 1, smaller: [] }, plan).catch(() => {}) } parts.push((await shop.p.evaluate((x) => window.shoot(x), { ...one, h: high, at: [one.at[0], one.at[1] - k * high], quality: 1, band: 1 }))[0]) }
  return done(await shop.p.evaluate(async ({ parts, w, h, high, smaller, quality }) => {
    const C = new OffscreenCanvas(w, h), g = C.getContext('2d'), out = []; for (const [k, x] of parts.entries()) g.drawImage(await createImageBitmap(await (await fetch(`data:image/webp;base64,${x}`)).blob()), 0, k * high)
    for (const to of [w, ...smaller]) { const q = new OffscreenCanvas(to, Math.round((h * to) / w)), c = q.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(C, 0, 0, q.width, q.height); const b = new Uint8Array(await (await q.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let r = ''; for (let n = 0; n < b.length; n += 32768) r += String.fromCharCode(...b.subarray(n, n + 32768)); out.push(btoa(r)) }
    return out
  }, { parts, w: one.w, h: one.h, high, smaller, quality }))
}
export const close = () => shop?.b.close()
