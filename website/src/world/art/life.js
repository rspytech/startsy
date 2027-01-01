// startsy world: the pictures of what founders own (web-backend/src/world/life.js). They are drawn once on a PC (scripts/life-art.mjs), one of each for the
// shop and for the living city, which only loads what stands there.
// How transparent a point is says what it is: 255 as it is, 254 the buyer's colour, 253 a window (lit at night), less than that a shadow.
import { HUES } from './iso'
import AT from './life.json' // its picture in the city: [width, height, where the middle of its ground is (x, y), points to a unit of the city, 1 if it is another one than in the shop]

// The attractions of India stand in their cities like everything else (web-backend/src/world/venues.js); their pictures are photographs (scripts/venue-art.mjs).
const PLACES = { track: [480, 326, 240, 190, 2.75], cricket: [480, 336, 240, 205, 2.75], football: [480, 336, 240, 205, 2.75], zoo: [480, 346, 240, 190, 2.75], casino: [480, 374, 240, 218, 2.75], ...Object.fromEntries(['film', 'space', 'dives', 'gems', 'art'].map((v) => [v, [480, 374, 240, 211, 2.75]])), boats: [480, 341, 240, 185, 2.75], rally: [480, 398, 240, 252, 2.75] }
Object.assign(AT, PLACES)
export { AT }
const RGB = HUES.map((pair) => pair.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))))
const PAINTS = [['#0b9a52', '#04361f'], ['#f0b400', '#8a5a00'], ['#cf1219', '#520308'], ['#3d8fd6', '#0c3560'], ['#f3f4f2', '#83898c'], ['#ea6410', '#702604'], ['#e27d93', '#7d2f42'], ['#5d9440', '#1f3b14']].map((pair) => pair.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))) // the same colours as real car paint, for the cars that were photographed (scripts/life-art/studio.mjs)
const loaded = new Map()
export const picture = (name) => { // name: an id of life.js, or with "-1" at the end: turned, as it parks in the city
  if (!loaded.has(name)) loaded.set(name, (async () => {
    const img = new Image(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
    img.src = `${import.meta.env.BASE_URL}world/${PLACES[name] ? `venue/${name}-s.webp` : `life/${name}.png`}`; await img.decode()
    c.width = img.naturalWidth; c.height = img.naturalHeight; g.drawImage(img, 0, 0)
    const p = g.getImageData(0, 0, c.width, c.height)
    if (PLACES[name]) for (let i = 3; i < p.data.length; i += 4) p.data[i] = p.data[i] > 127 ? 255 : 0
    return p
  })().catch((e) => { loaded.delete(name); throw e }))
  return loaded.get(name)
}
export function tint(data, i, hue, lit) { // one point in its colour, as a Stage keeps it (iso.js)
  let r = data[i], g = data[i + 1], b = data[i + 2]
  if (data[i + 3] === 254) { // the same as painted() in scripts/life-art/voxel.mjs
    const l = r / 150, s = g / 255, own = b > 200, k = own ? 1 : b / 200, m = Math.min(1, Math.max(0, (l - 0.62) / 0.4)), [A, C] = (own ? PAINTS : RGB)[hue], low = (1 - m) * Math.min(1, l / 0.66) * k * (1 - s), high = m * Math.max(1, l) * k * (1 - s), at = (n) => Math.min(255, Math.round(C[n] * low + A[n] * high + 246 * s))
    r = at(0); g = at(1); b = at(2)
  } else if (lit && data[i + 3] === 253) { r = 255; g = 217; b = 138 }
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
}
export function dress(p, hue, lit, [R, G, B], flies) { // one for the city: in its colour and in the light of the hour, on a canvas, and which points are solid. What flies has no shadow under it
  const out = new ImageData(p.width, p.height), to = new Uint32Array(out.data.buffer)
  for (let i = 0; i < to.length; i++) { const a = p.data[i * 4 + 3]; if (a > 252) { const c = tint(p.data, i * 4, hue, lit); to[i] = ((255 << 24) | (B[(c >> 16) & 255] << 16) | (G[(c >> 8) & 255] << 8) | R[c & 255]) >>> 0 } else if (a && !flies) out.data[i * 4 + 3] = a }
  return out
}
export async function paint(canvas, id, hue = 0) { // the large one, for the shop
  const p = await picture(id), out = new ImageData(p.width, p.height), to = new Uint32Array(out.data.buffer)
  for (let i = 0; i < to.length; i++) { const a = p.data[i * 4 + 3]; if (a > 252) to[i] = tint(p.data, i * 4, hue); else out.data[i * 4 + 3] = a }
  canvas.width = p.width; canvas.height = p.height; canvas.getContext('2d').putImageData(out, 0, 0)
  if (canvas.clientHeight) canvas.style.imageRendering = AT[id]?.[4] === 7 || canvas.clientHeight * (window.devicePixelRatio || 1) < p.height * 1.5 ? 'auto' : '' // a photograph (life-art.mjs takes only those with 7 points to a unit) is always smooth. Smaller than it is: every point counts a little, instead of some of them not at all
}
