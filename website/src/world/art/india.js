// startsy world: India made of dots, one small square for each of 5,000 people where people really live. No land, no borders, no
// colours (founder, 2026-12-25). Green dots are startups, white dots are your customers, grey ones have not heard of you yet. All of
// them stand on one grid, so that none touches another and none needs an outline (founder, 2026-12-26).
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { india } from '../../lib/india'
import { dotRows } from './dot'

export const PLACE = Object.fromEntries(CITIES.map((c) => [c.id, c]))
const near = (p) => { let best = null, far = 2.4; for (const c of CITIES) { const d = Math.hypot(c.lat - p.lat, (c.lon - p.lon) * 0.92); if (d < far) { far = d; best = c.id } } return best }
let people = null
const everybody = () => (people ||= india(5000).map((p) => ({ lat: p.lat, lon: p.lon, city: near(p), n: ((p.i * 7919) % 1009) / 1009 }))) // n: when this one is won over
const GREEN = '#00de62', GREY = '#6f7575', DIM = '#3d4242'
// Where a place is on a picture of w x h CSS pixels: for the dots, the names and the taps. k: how many of them one degree has.
export function project(w, h, { zoom = 1, dx = 0, dy = 0, pad = 14 } = {}) {
  const k = Math.min((w - 2 * pad) / 27.2, (h - 2 * pad) / 29.2) * zoom, X = w / 2 + dx * zoom, Y = h / 2 + dy * zoom
  return Object.assign((p) => [X + ((p.lon - 68.2) * 0.92 - 12.51) * k, Y + (36.2 - p.lat - 14.6) * k], { k })
}

// ---- the grid: about a fifth of a degree from dot to dot, always a whole number of screen pixels, or the gaps would differ ----------------------
const AROUND = Array.from({ length: 121 }, (_, i) => [(i % 11) - 5, Math.floor(i / 11) - 5]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
const key = (i, j) => i * 1000 + j
const cellOf = (p, cell) => [Math.round((p.lon * 0.92) / cell), Math.round(-p.lat / cell)], placeOf = (i, j, cell) => ({ lon: (i * cell) / 0.92, lat: -j * cell })
let grid = { cell: 0 }
function gridOf(cell) { // everybody on the free place nearest to where they live; where a crowd has filled every place around, the last ones are left out
  if (grid.cell === cell) return grid.all
  const taken = new Set(), all = []
  for (const p of everybody()) {
    const [i, j] = cellOf(p, cell), free = AROUND.slice(0, 9).find(([a, b]) => !taken.has(key(i + a, j + b)))
    if (!free) continue
    const [x, y] = [i + free[0], j + free[1]]
    taken.add(key(x, y)); all.push({ ...placeOf(x, y, cell), at: key(x, y), city: p.city, n: p.n })
  }
  grid = { cell, all }
  return all
}
const orders = {} // every city has its startups in other places around the middle, or they would all look the same
const orderOf = (id) => (orders[id] ||= [...AROUND].map((o) => [o, Math.hypot(...o) + ((Math.abs(o[0] * 7 + o[1] * 13 + id.charCodeAt(0) * 3 + id.length) % 5) * 0.5)]).sort((a, b) => a[1] - b[1]).map(([o]) => o))
// ---- Dot at home: two or three screen pixels for each of his own, his feet a little above the middle of the city, on his startup --------------------
export const FEET = 6
export const dotSize = (at) => (at.k > 20 ? 3 : 2)

// Draws on g, which is w x h CSS pixels at `scale`. mine: which part of a city buys from you; cities: who builds there (map.js); home: the
// city where Dot stands: nobody shows behind him.
export function drawDots(g, w, h, scale, at, { zoom = 1, mine = {}, cities = {}, picked = null, lit = 1, home = null } = {}) {
  const k = (at.k / zoom) * scale, pitch = Math.max(3, Math.round(0.2 * k)), cell = pitch / k, gap = Math.max(1, Math.round(pitch * 0.3)), grow = Math.sqrt(zoom)
  const [hx, hy] = home ? at(PLACE[home]) : [], u = dotSize(at)
  const dot = (p, wide = 1) => { // wide: so many places
    const [x, y] = at(p), n = Math.max(1, Math.round((pitch * wide - gap) * grow)), r = n / 2 / scale
    if (x < -r || y < -r || x > w + r || y > h + r || (home && Math.abs(x - hx) < 7 * u + r && y > hy - FEET - 18 * u - r && y < hy - FEET + r)) return
    g.fillRect(Math.round(x * scale - n / 2), Math.round(y * scale - n / 2), n, n)
  }
  const green = new Set(), taken = new Set(), startups = []
  g.clearRect(0, 0, w * scale, h * scale)
  if (lit >= 1) for (const [id, c] of Object.entries(cities)) { // the startups: one green dot each, bigger the more they are worth, never side by side
    const [i, j] = cellOf(PLACE[id], cell), show = 3 + Math.round(9 * Math.min(1, zoom / 3))
    for (let s = 0; s < Math.min(12, c.n); s++) {
      const worth = c.top[s]?.value || 0, n = worth >= 1e9 ? 3 : worth >= 1e7 ? 2 : 1, area = (x, y, more) => Array.from({ length: (n + 2 * more) ** 2 }, (_, q) => key(x - more + (q % (n + 2 * more)), y - more + Math.floor(q / (n + 2 * more))))
      const free = orderOf(id).find(([a, b]) => !area(i + a - (n >> 1), j + b - (n >> 1), 1).some((q) => green.has(q)))
      if (!free) break
      const [x, y] = [i + free[0] - (n >> 1), j + free[1] - (n >> 1)]
      for (const q of area(x, y, 0)) { green.add(q); if (s < show) taken.add(q) }
      if (s < show) startups.push([placeOf(x + (n - 1) / 2, y + (n - 1) / 2, cell), n])
    }
  }
  for (const white of [false, true]) for (const p of gridOf(cell)) {
    if ((p.n < (mine[p.city] || 0)) !== white || (lit < 1 && p.n > lit) || taken.has(p.at)) continue
    g.fillStyle = white ? '#ffffff' : picked && p.city !== picked ? DIM : GREY
    dot(p)
  }
  g.fillStyle = GREEN
  for (const [p, n] of startups) dot(p, n)
}
// What moves on top: goods on their way between your cities, a ring where something has just happened, and Dot at home.
export function drawLife(g, w, h, scale, at, t, { cities = [], news = null, picked = null, still = false } = {}) {
  g.clearRect(0, 0, w * scale, h * scale)
  const dot = (x, y, s, c) => { g.fillStyle = c; g.fillRect(Math.round((x - s / 2) * scale), Math.round((y - s / 2) * scale), Math.round(s * scale), Math.round(s * scale)) }
  const ring = (id, r, c) => { const p = PLACE[id]; if (!p) return; const [x, y] = at(p), n = Math.max(12, Math.round(r * 1.1)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 2, c) } }
  if (picked) ring(picked, 18, '#ffffff')
  if (cities.length) {
    const [hx, hy] = at(PLACE[cities[0]])
    g.strokeStyle = '#087a3c'; g.lineWidth = Math.max(1, Math.round(scale)); g.beginPath()
    for (const id of cities.slice(1)) { const [x, y] = at(PLACE[id]); g.moveTo(hx * scale, hy * scale); g.lineTo(x * scale, y * scale) }
    g.stroke()
    if (!still) cities.slice(1).forEach((id, i) => { // what you sell goes out along the lines
      const [x, y] = at(PLACE[id]), q = (t * (0.1 + 12 / (Math.hypot(x - hx, y - hy) + 60)) + i * 0.31) % 1
      dot(hx + (x - hx) * q, hy + (y - hy) * q, 4, '#c8ffe0')
    })
    const beat = t % 5, hop = still || beat > 1.2 ? 0 : Math.round(Math.abs(Math.sin(beat * 5.24)) * 3), u = dotSize(at) * scale // two hops, then he looks around
    dotRows({ arms: hop ? 'up' : 'down', eyes: hop ? 'happy' : 'n', look: beat > 3 ? -1 : 1, blink: !still && Math.floor(t * 5) % 19 === 0 })
      .forEach((row, j) => row.forEach((c, i) => { if (c) { g.fillStyle = c; g.fillRect(Math.round(hx * scale + (i - 11) * u), Math.round((hy - FEET - hop) * scale + (j - 24) * u), Math.ceil(u), Math.ceil(u)) } }))
  }
  if (news && !still) for (const k of [0, 0.35]) { const q = (t * 0.7 + k) % 1; g.globalAlpha = 1 - q; ring(news, 4 + q * 26, GREEN); g.globalAlpha = 1 }
}
