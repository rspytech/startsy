// startsy world: the picture of a startup, a small piece of its town as a pixel model. Used as the picture of a post ("I have opened
// a startup"), on a profile and in the celebrations.
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { CITY } from '../../../../web-backend/src/world/engine.js'
import { Town, tierOf } from './town'
import { HUES, noise } from './iso'
import { dotRows } from './dot'

export const hashOf = (text) => { let h = 7; for (const c of String(text)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h % 9973 }
export const meOf = (s) => ({ tier: tierOf(s.stage), hue: s.hue, icon: BUSINESSES[s.biz].icon, name: s.name })
const SIDE = [3.8, 4.3, 4.7, 5.1, 5.4, 5.7] // how much of the town belongs to it
export const wideOf = (tier) => Math.ceil((SIDE[tier] + 0.95) * 32) + 4
export function model(s, W, H, hour = 13) { // the building with the pavement around it, on nothing, standing at the lower edge of the picture
  const tier = tierOf(s.stage)
  return new Town(W, H, { seed: hashOf(s.city), hour, me: meOf(s), slab: SIDE[tier], near: 0.95, ox: W / 2, oy: H - 26 })
}

// 1080 x 1080, as a PNG. what: "opened" or the stage it has just reached
export async function pictureOf(s, what = 'opened') {
  const c = document.createElement('canvas'), g = c.getContext('2d'), [light, shade] = HUES[s.hue], biz = BUSINESSES[s.biz], tier = tierOf(s.stage), P = [6, 6, 5, 5, 4, 4][tier], W = Math.floor(1080 / P), H = Math.floor(836 / P), cx = W / 2, cy = H * 0.62
  c.width = c.height = 1080
  await Promise.all(['400 90px Alata', '400 40px Roboto', '500 40px Roboto'].map((f) => document.fonts?.load(f).catch(() => {})))
  g.imageSmoothingEnabled = false
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 1080, 1080)
  // the sky behind the model: rays in the colour of the startup, drawn in big pixels
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.atan2(y - cy, (x - cx) * 0.8), r = Math.hypot(y - cy, (x - cx) * 0.8), ray = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 24) % 2
    if (r < W * (0.55 - noise(x >> 1, y >> 1) * 0.2) && (ray || (x + y) % 2)) { g.globalAlpha = ray ? 0.3 : 0.14; g.fillStyle = shade; g.fillRect(x * P, y * P, P, P) }
  }
  g.globalAlpha = 1
  const T = model(s, W, H), sheet = document.createElement('canvas')
  sheet.width = W; sheet.height = H
  T.arrive(T.room + (tier ? 2 : 0), CITY[s.city].mix, true)
  for (let i = 0; i < 4; i++) T.goods.push({ t: 0.25 + i * 0.13, x: -1.4 + i * 0.12, y: -1.8 - i * 0.2, v: 0.9 + (i % 2) * 0.3, s: i % 2 ? 0.7 : -0.6 })
  T.frame(sheet.getContext('2d'), 3.4, 0, { staff: tier ? 2 : 0, happy: true })
  g.drawImage(sheet, 0, 0, W * P, H * P)
  dotRows({ arms: 'up', eyes: 'happy' }).forEach((row, y) => row.forEach((v, x) => { if (v) { g.fillStyle = v; g.fillRect(884 + x * 6, 118 + y * 6, 6, 6) } }))
  const text = (t, x, y, font, colour, most = 960) => { g.font = font; g.fillStyle = colour; g.fillText(t, x, y, most) }
  g.textBaseline = 'alphabetic'
  g.fillStyle = light; g.fillRect(60, 62, 14, 44)
  text(what === 'opened' ? 'Now open' : STAGES[s.stage].name, 92, 100, '400 48px Alata', '#ffffff', 700)
  let size = 96; do { g.font = `400 ${size}px Alata` } while (g.measureText(s.name).width > 960 && (size -= 4) > 40)
  text(s.name, 60, 922, `400 ${size}px Alata`, light)
  text(`${biz.name}, ${CITY[s.city].name}`, 60, 984, '400 42px Roboto', '#d4d4d4')
  text('startsy world', 60, 1042, '400 34px Alata', '#00de62'); const w = g.measureText('startsy world').width
  text('startsy.in', 60 + w + 20, 1042, '400 30px Roboto', '#a3a3a3')
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
