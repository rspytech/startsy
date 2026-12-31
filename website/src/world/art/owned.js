// startsy world: what founders own, wherever a town is shown: its fine picture over the town's own pixels, cut where a house stands in front of
// it, and the username of its owner above it (founder, 2026-12-31). Used by the living city (city.js) and by the street (street.js).
import { AT, dress, picture } from './life'

export const nameOf = (what) => (AT[what][5] ? `${what}-1` : what)
export const sheetOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
export function fetchPics(pics, things, then) { // the pictures that are still missing; without its picture a town is still a town
  const need = [...new Set(things.filter((o) => AT[o.what]).map((o) => nameOf(o.what)))].filter((n) => pics[n] === undefined)
  if (need.length) Promise.all(need.map((n) => picture(n).then((x) => { pics[n] = x }, () => { pics[n] = null }))).then(then)
  return need.length > 0
}
export function wear(it, pics, lit, lut, flies) { // in the colour its owner picked and in the light of the hour
  const p = pics[nameOf(it.what)], img = dress(p, it.hue, lit, lut, flies)
  it.sheet = sheetOf(p.width, p.height); it.sheet.getContext('2d').putImageData(img, 0, 0)
  if (!flies) it.img = img
}
export function cutOut(it, W, H, deep, house, mark) { // the houses in front of it take their part away; the rest belongs to it: whoever walks by is in front of it or behind
  const { x, y, wide, high, q, d, img } = it, { width, height } = img, all = new Uint32Array(img.data.buffer), e = Math.fround(d)
  for (let v = Math.max(0, Math.floor(y)); v < Math.min(H, y + high); v++) for (let u = Math.max(0, Math.floor(x)); u < Math.min(W, x + wide); u++) {
    const n = v * W + u, a0 = Math.max(0, Math.round((u - x) * q)), a1 = Math.min(width, Math.round((u + 1 - x) * q)), b0 = Math.max(0, Math.round((v - y) * q)), b1 = Math.min(height, Math.round((v + 1 - y) * q)), gone = house(n) && deep[n] > e
    let full = 0
    for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) if (gone) all[b * width + a] = 0; else if (all[b * width + a] >>> 24 === 255) full++
    if (!gone && full * 2 >= (a1 - a0) * (b1 - b0) && full && e >= deep[n]) { deep[n] = e; mark(n) }
  }
  it.sheet.getContext('2d').putImageData(img, 0, 0); it.img = null
}
// T: the town, with k points of the screen to one of its pixels, left and top: its first pixel on the screen, slip: how far that one is cut off
export function lay(T, g, sheet, img) { sheet.getContext('2d').putImageData(img, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(sheet, T.slip[0], T.slip[1], T.w * T.k, T.h * T.k) }
export function paste(T, g, { sheet, wide, high, q }, X, Y) {
  const { k, slip: [sx, sy] } = T, x = Math.round(sx + (X - T.left) * k), y = Math.round(sy + (Y - T.top) * k)
  if (!sheet || x > T.Wd || y > T.Hd || x + wide * k < 0 || y + high * k < 0) return null
  g.imageSmoothingEnabled = k / q < (T.dpr < 2 ? 1.8 : 1.15); g.imageSmoothingQuality = 'medium'
  g.drawImage(sheet, x, y, Math.round(wide * k), Math.round(high * k))
  return [x + (wide * k) / 2, y]
}
export function tags(T, g, list) { // list: [the thing, the middle of its upper edge]. The dearest first; a name that would cover another one waits until one comes closer, and what stands together says it once
  const s = T.dpr, high = 18 * s, taken = []
  g.font = `500 ${11 * s}px Roboto, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center'
  for (const [o, [mid, top]] of list) {
    if (!o.username) continue
    const text = `@${o.username.length > 16 ? `${o.username.slice(0, 15)}…` : o.username}`, wide = g.measureText(text).width + 12 * s, x = Math.min(T.Wd - wide - 4 * s, Math.max(4 * s, mid - wide / 2)), y = Math.max(4 * s, top - high - 2 * s)
    if (Math.abs(x + wide / 2 - mid) > wide || taken.some(([a, b, w, who]) => (who === o.id && Math.hypot(a + w / 2 - mid, b - y) < 90 * s) || (x < a + w + 2 * s && a < x + wide + 2 * s && y < b + high + 2 * s && b < y + high + 2 * s))) continue
    taken.push([x, y, wide, o.id])
    g.fillStyle = 'rgba(10,10,10,0.82)'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, wide, high, 5 * s); else g.rect(x, y, wide, high); g.fill()
    g.fillStyle = o.mine ? '#00de62' : '#ffffff'; g.fillText(text, x + wide / 2, y + high / 2 + 0.5 * s)
  }
}
