// startsy world: the picture of a startup, a small piece of its town as a pixel model. Used as the picture of a post ("I have opened
// a startup"), on a profile and in the celebrations.
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { CITY } from '../../../../web-backend/src/world/engine.js'
import { VENUES } from '../../../../web-backend/src/world/venues.js'
import { thing } from '../../../../web-backend/src/world/life.js'
import { paint } from './life'
import { modelOf, tierOf } from './town'
import { HUES, noise } from './iso'
import { dotRows } from './dot'

export const meOf = (s) => ({ tier: tierOf(s.stage), hue: s.hue, icon: BUSINESSES[s.biz].icon, name: s.name })

const HEAD = { opened: 'Now open', deal: 'New deal', raise: 'Funded', cofounder: 'Co-founder', firm: 'Bought', top: 'Number one', rich: 'Richest', badge: 'New badge', city: 'New city' } // over the picture, beside the sign, so short; anything else: the stage
const OVER = { broke: 'Bankrupt', ipo: 'On the S Exchange' }
// 1080 x 1080, as a PNG. what: see saying() in share.js
export async function pictureOf(s, what = 'opened') {
  const kind = what.what || what
  if (kind === 'thing' || kind === 'gift') return ownPicture(s, what)
  if (kind === 'race' || kind === 'sight') return teamPicture(s, what)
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
  const T = modelOf(meOf(s), s.city, W, H), sheet = document.createElement('canvas')
  sheet.width = W; sheet.height = H
  T.arrive(T.room + (tier ? 2 : 0), CITY[s.city].mix, true)
  for (let i = 0; i < 4; i++) T.goods.push({ t: 0.25 + i * 0.13, x: -1.4 + i * 0.12, y: -1.8 - i * 0.2, v: 0.9 + (i % 2) * 0.3, s: i % 2 ? 0.7 : -0.6 })
  T.frame(sheet.getContext('2d'), 3.4, 0, { staff: tier ? 2 : 0, happy: true })
  g.drawImage(sheet, 0, 0, W * P, H * P)
  dotRows({ arms: 'up', eyes: 'happy' }).forEach((row, y) => row.forEach((v, x) => { if (v) { g.fillStyle = v; g.fillRect(884 + x * 6, 118 + y * 6, 6, 6) } }))
  const text = (t, x, y, font, colour, most = 960) => { g.font = font; g.fillStyle = colour; g.fillText(t, x, y, most) }
  g.textBaseline = 'alphabetic'
  g.fillStyle = light; g.fillRect(60, 30, 14, 44)
  text(kind === 'exit' ? OVER[s.over.how] || 'Sold' : HEAD[kind] || STAGES[s.stage].name, 92, 68, '400 48px Alata', '#ffffff', 700)
  let size = 96; do { g.font = `400 ${size}px Alata` } while (g.measureText(s.name).width > 960 && (size -= 4) > 40)
  text(s.name, 60, 922, `400 ${size}px Alata`, light)
  text(`${biz.name}, ${CITY[s.city].name}`, 60, 984, '400 42px Roboto', '#d4d4d4')
  text('startsy world', 60, 1042, '400 34px Alata', '#00de62'); const w = g.measureText('startsy world').width
  text('startsy.in', 60 + w + 20, 1042, '400 30px Roboto', '#a3a3a3')
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
async function teamPicture(s, { v, team, name, place, head }) { // a team that came among the first three, or something somebody has in an attraction (head: what about it), over its home
  const c = document.createElement('canvas'), g = c.getContext('2d'), load = async (n) => { const i = new Image(); i.src = `${import.meta.env.BASE_URL}world/venue/${n}.webp`; await i.decode(); return i }
  c.width = c.height = 1080
  const [home, car] = await Promise.all([load(v), load(`${head ? 'it' : 'car'}-${team}`), ...['400 72px Alata', '400 40px Roboto'].map((f) => document.fonts?.load(f).catch(() => {}))])
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 1080, 1080); g.imageSmoothingQuality = 'high'
  g.drawImage(home, 90, 0, 900, (900 * home.height) / home.width); if (v === 'track') g.drawImage(car, 90, 400, 900, 450); else g.drawImage(car, 290, 400, 500, 450)
  const text = (t, y, font, colour) => { g.font = font; g.fillStyle = colour; g.fillText(t, 60, y, 960) }
  text(head ? `${head}: ${name}` : VENUES[v].solo ? `${['First', 'Second', 'Third'][place - 1]}: ${name}` : `Won: ${name}`, 916, '400 72px Alata', place === 1 ? '#f0bf45' : '#ffffff')
  text(`${VENUES[v].name}, ${CITY[VENUES[v].city].name}`, 976, '400 40px Roboto', '#d4d4d4')
  text('startsy world', 1040, '400 34px Alata', '#00de62'); const w = g.measureText('startsy world').width
  g.font = '400 30px Roboto'; g.fillStyle = '#a3a3a3'; g.fillText('startsy.in', 60 + w + 20, 1040)
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
async function ownPicture(s, { id, city, hue }) { // something the founder has bought, large, on a dark card
  const c = document.createElement('canvas'), g = c.getContext('2d'), it = document.createElement('canvas'), x = thing(id)
  c.width = c.height = 1080
  await Promise.all([paint(it, id, hue), ...['400 72px Alata', '400 40px Roboto'].map((f) => document.fonts?.load(f).catch(() => {}))])
  const fits = Math.min(960 / it.width, 740 / it.height), k = fits < 1 ? fits : Math.floor(fits)
  g.imageSmoothingEnabled = fits < 1
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 1080, 1080); g.fillStyle = '#141515'; g.fillRect(40, 40, 1000, 780)
  g.drawImage(it, Math.round((1080 - it.width * k) / 2), Math.round(430 - (it.height * k) / 2), it.width * k, it.height * k)
  const text = (t, y, font, colour) => { g.font = font; g.fillStyle = colour; g.fillText(t, 60, y, 960) }
  text(x.name, 916, '400 72px Alata', '#ffffff')
  text(`${CITY[city].name}, ${x.kind === 'gifts' ? 'from' : 'paid by'} ${s.name}`, 976, '400 40px Roboto', '#d4d4d4')
  text('startsy world', 1040, '400 34px Alata', '#00de62'); const w = g.measureText('startsy world').width
  g.font = '400 30px Roboto'; g.fillStyle = '#a3a3a3'; g.fillText('startsy.in', 60 + w + 20, 1040)
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
