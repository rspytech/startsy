// startsy world: India made of dots, one small square for each of 5,000 people where people really live. No land, no borders, no
// colours (founder, 2026-12-25). Green dots are startups, white dots are your customers, grey ones have not heard of you yet.
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { calm } from '../../../../web-backend/src/world/engine.js'
import { india } from '../../lib/india'

export const PLACE = Object.fromEntries(CITIES.map((c) => [c.id, c]))
const near = (p) => { let best = null, far = 2.4; for (const c of CITIES) { const d = Math.hypot(c.lat - p.lat, (c.lon - p.lon) * 0.92); if (d < far) { far = d; best = c.id } } return best }
let people = null
const everybody = () => (people ||= india(5000).map((p) => ({ lat: p.lat, lon: p.lon, city: near(p), n: ((p.i * 7919) % 1009) / 1009 }))) // n: when this one is won over
// Which part of a city buys from you: more dots turn white with every step, never all at once.
export const reach = (s) => { const k = Math.min(0.95, Math.max(0.08, Math.log10(1 + calm(s).served / 60) / 4.6)); return Object.fromEntries(s.at.map((id, i) => [id, i ? k * 0.8 : k])) }

const GREEN = '#00de62', GREY = '#6f7575', DIM = '#3d4242'
// Where the startups of a city stand: a small swirl around its middle, the biggest one first.
const around = (i, r) => { const a = i * 2.4 + 0.6, d = i ? r * Math.sqrt(i) : 0; return [Math.cos(a) * d, Math.sin(a) * d] }
// Where a place is on a picture of w x h CSS pixels: for the dots, the names and the taps.
export function project(w, h, { zoom = 1, dx = 0, dy = 0, pad = 14 } = {}) {
  const k = Math.min((w - 2 * pad) / 27.2, (h - 2 * pad) / 29.2) * zoom, X = w / 2 + dx * zoom, Y = h / 2 + dy * zoom
  return (p) => [X + ((p.lon - 68.2) * 0.92 - 12.51) * k, Y + (36.2 - p.lat - 14.6) * k]
}
// Draws on g, which is w x h CSS pixels at `scale`. mine: which part of a city buys from you; cities: who builds there (map.js).
export function drawDots(g, w, h, scale, at, { zoom = 1, mine = {}, cities = {}, picked = null, lit = 1 } = {}) {
  const grow = Math.sqrt(zoom) * Math.max(1, Math.min(w / 27.2, h / 29.2) / 13)
  const dot = (x, y, s, c) => { const n = Math.max(1, Math.round(s * scale)); g.fillStyle = c; g.fillRect(Math.round(x * scale - n / 2), Math.round(y * scale - n / 2), n, n) }
  g.clearRect(0, 0, w * scale, h * scale)
  for (const white of [false, true]) for (const p of everybody()) {
    if ((p.n < (mine[p.city] || 0)) !== white || (lit < 1 && p.n > lit)) continue
    const [x, y] = at(p)
    if (x > -4 && y > -4 && x < w + 4 && y < h + 4) dot(x, y, (white ? 2.2 : 1.6) * grow, white ? '#ffffff' : picked && p.city !== picked ? DIM : GREY)
  }
  if (lit >= 1) for (const [id, c] of Object.entries(cities)) { // the startups: one green dot each, bigger the more they are worth
    const [x, y] = at(PLACE[id]), n = Math.min(c.n, 3 + Math.round(9 * Math.min(1, zoom / 3)))
    for (let i = n - 1; i >= 0; i--) { const [a, b] = around(i, 3.4 * grow), s = (2.4 + Math.min(2.4, Math.log10(1 + (c.top[i]?.value || 0) / 1e6) * 0.62)) * grow; dot(x + a, y + b, s + 1.6, '#0a0a0a'); dot(x + a, y + b, s, GREEN) }
  }
}
// What moves on top: goods on their way between your cities, a ring where something has just happened, and Dot at home.
const DOTTY = ['1111111', '1011101', '1011101', '1111111', '1100011', '1111111', '.1...1.']
export function drawLife(g, w, h, scale, at, t, { cities = [], news = null, picked = null, still = false } = {}) {
  g.clearRect(0, 0, w * scale, h * scale)
  const dot = (x, y, s, c) => { g.fillStyle = c; g.fillRect(Math.round((x - s / 2) * scale), Math.round((y - s / 2) * scale), Math.round(s * scale), Math.round(s * scale)) }
  const ring = (id, r, c) => { const p = PLACE[id]; if (!p) return; const [x, y] = at(p), n = Math.max(12, Math.round(r * 1.1)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 2, c) } }
  if (picked) ring(picked, 18, '#ffffff')
  if (cities.length) {
    const [hx, hy] = at(PLACE[cities[0]])
    cities.slice(1).forEach((id, i) => {
      const [x, y] = at(PLACE[id]), far = Math.hypot(x - hx, y - hy)
      for (let d = 6; d < far; d += 6) dot(hx + ((x - hx) * d) / far, hy + ((y - hy) * d) / far, 1, '#007a36')
      if (still) return
      for (const back of [0, 1]) { const q = (t * (0.1 + 12 / (far + 60)) + i * 0.31 + back * 0.5) % 1, m = back ? 1 - q : q; dot(hx + (x - hx) * m, hy + (y - hy) * m, 3, back ? '#ffffff' : GREEN) } // parcels go out, customers come back
    })
    const up = still ? 0 : Math.abs(Math.round(Math.sin(t * 3.2) * 4))
    DOTTY.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') { g.fillStyle = c === '1' ? GREEN : '#0a0a0a'; g.fillRect(Math.round((hx - 7 + i * 2) * scale), Math.round((hy - 22 - up + j * 2) * scale), Math.ceil(2 * scale), Math.ceil(2 * scale)) } }))
  }
  if (news && !still) for (const k of [0, 0.35]) { const q = (t * 0.7 + k) % 1; g.globalAlpha = 1 - q; ring(news, 4 + q * 26, GREEN); g.globalAlpha = 1 }
}
