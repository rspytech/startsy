// Small helpers for startsy world (docs/WORLD.md): money in words, what the colours and buildings mean, the player's
// own Dot, and a made-up town for people who don't play yet (the real one needs the server).
import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { drawDot } from './dot'

export const rupees = (n) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`
export const inWords = (n) => {
  const a = Math.abs(n)
  const cut = (x) => String(Math.round(x * 10) / 10)
  return a >= 1e7 ? `${n < 0 ? '−' : ''}₹${cut(a / 1e7)} crore` : a >= 1e5 ? `${n < 0 ? '−' : ''}₹${cut(a / 1e5)} lakh` : rupees(n)
}
export const post = (path, body = {}) => api(path, { method: 'POST', body }).catch((e) => {
  if (e.status === 428) window.dispatchEvent(new Event('startsy:player')) // no player yet: AppLayout leads there and back
  throw e
})
export const often = (uses) => (uses >= 1.5 ? `about ${Math.round(uses)} times a month` : uses >= 0.75 ? 'about once a month' : `about once in ${Math.round(1 / uses)} months`)
// Round sums of money for a slider.
const NICE = [1000, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 80000, 100000, 125000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000, 7500000, 10000000]
export const amounts = (low, high) => { const l = NICE.filter((n) => n >= low && n <= high); return l.length ? l : [low] }
export const many = (n, one, more = `${one}s`) => `${Number(n).toLocaleString('en-IN')} ${n === 1 ? one : more}`

export const moreOrLess = (v) => (v === 1 ? 'as usual' : `${Math.abs(Math.round((v - 1) * 100))}% ${v > 1 ? 'more' : 'less'}`)
// World days in the player's own time.
export const when = (t) => { const h = (new Date(t) - Date.now()) / 36e5; return h < 1 ? 'in less than an hour' : h < 36 ? `in about ${many(Math.round(h), 'hour')}` : `in about ${many(Math.round(h / 24), 'day')}` }

// What the founder of `s` should do next, as Dot sees it: { move, why }. Tried on 32 startups in 4 worlds: opened while still
// rough, or built for months without telling anyone, half never had a customer; this way the first came after 4 or 5 real days.
export function nextMove({ launched, full: f }) {
  if (!launched) return { move: f.made.step < 2 ? 'build' : 'launch' }
  const work = f.jobs.filter((j) => ['working', 'done'].includes(j.status))
  if (work[0]?.kind !== 'tell' && !work.some((j) => j.kind === 'tell' && j.status === 'working')) return { move: 'tell' }
  const why = f.whys.find((w) => (w.move === 'price' ? !f.priceWait : f.moves.some((m) => m.kind === w.move)))
  return why ? { move: why.move, why } : { move: 'build' }
}

export const lasts = (days) => (days > 365 ? 'over a year' : many(days, 'day')) // how long the money is enough

// A person's colour (the same four in every picture): grey, white, green, hollow red.
export const STATE = {
  '': { name: 'Someone you have not met', dot: 'bg-[#8a8f8f]' },
  met: { name: 'You have met', dot: 'bg-ink' },
  mine: { name: 'Your customer', dot: 'bg-go' },
  left: { name: 'Unhappy, or left you', dot: 'border-2 border-alert' },
}

// What each building does, and who feels it first.
export const BUILDING = {
  bank: 'Lends money to startups. The more you sell, the more it lends.',
  fuel: 'Vans, bikes and tractors run on it. When petrol gets dearer, deliveries feel it first, and then every price in town.',
  phone: 'Carries calls and data. While it is down, apps and online startups hardly sell.',
  power: 'Keeps kitchens, shops and phones running. It is on the monthly bill of every startup.',
  road: 'Buses, trains and parcels. Whatever you send to customers pays for it.',
  mandi: 'Vegetables, cloth, boxes and parts come from here. Kitchens and makers feel its prices first.',
  rent: 'Every shop and kitchen pays for its floor. In villages it is nearly nothing.',
  office: 'Registers new startups. While it is closed, nobody can open one.',
  public: 'Keeps people healthy and teaches them. A visit costs nothing.',
}

// How to be heard, whom to aim at: the choices of "Tell people".
export const WORK = [['', 'Everyone'], ['student', 'Students'], ['farmer', 'Farmers'], ['labourer', 'Daily-wage workers'], ['business', 'People with a small business'], ['salaried', 'People with a salaried job'], ['driver', 'Drivers'], ['professional', 'Professionals'], ['homemaker', 'Homemakers'], ['retired', 'Retired people'], ['jobseeker', 'People looking for work']]
export const PLACE_KINDS = [['M', 'Metros'], ['C', 'Cities'], ['T', 'Towns'], ['V', 'Villages']]

// What one page hands to the next (open this form, the shop just opened) counts once: a reload doesn't repeat it.
export const forget = () => window.history.replaceState({ ...window.history.state, usr: null }, '')

// ---------- the player's Dot ----------
// How the player's Dot looks, for the pages that don't ask the server about it.
export const lookNow = () => localStorage.getItem('startsy.look') || ''
export const keepLook = (look) => localStorage.setItem('startsy.look', look || '')
export const LOOKS = [['', 'Just Dot'], ['cap', 'Cap'], ['glasses', 'Glasses'], ['scarf', 'Scarf'], ['headphones', 'Headset']]
const EXTRA = { // [x, y, width, height, colour] on Dot's 32 x 24 grid, standing still
  cap: [[17, 9, 5, 1, '#f2f2f2'], [15, 10, 9, 1, '#f2f2f2'], [14, 11, 10, 2, '#f2f2f2'], [14, 12, 10, 1, '#a3a3a3'], [24, 12, 4, 1, '#a3a3a3']],
  glasses: [[14, 14, 5, 1, '#0a0a0a'], [14, 17, 5, 1, '#0a0a0a'], [14, 15, 1, 2, '#0a0a0a'], [18, 15, 1, 2, '#0a0a0a'], [19, 14, 5, 1, '#0a0a0a'], [19, 17, 5, 1, '#0a0a0a'], [23, 15, 1, 2, '#0a0a0a'], [15, 15, 1, 1, '#f2f2f2'], [20, 15, 1, 1, '#f2f2f2']],
  scarf: [[13, 19, 12, 2, '#f2f2f2'], [15, 19, 2, 2, '#a3a3a3'], [19, 19, 2, 2, '#a3a3a3'], [23, 19, 1, 2, '#a3a3a3'], [21, 21, 2, 3, '#f2f2f2'], [21, 22, 2, 1, '#a3a3a3']],
  headphones: [[15, 10, 8, 1, '#f2f2f2'], [14, 11, 1, 1, '#f2f2f2'], [23, 11, 1, 1, '#f2f2f2'], [13, 12, 1, 2, '#f2f2f2'], [24, 12, 1, 2, '#f2f2f2'], [12, 14, 2, 4, '#5b6161'], [24, 14, 2, 4, '#5b6161'], [12, 14, 1, 4, '#f2f2f2'], [25, 14, 1, 4, '#f2f2f2']],
}
export function drawYou(canvas, look = '', pose = { eyes: 'n' }) {
  if (canvas.width !== 32) { canvas.width = 32; canvas.height = 24 }
  const g = canvas.getContext('2d', { willReadFrequently: true })
  drawDot(g, pose)
  for (const [x, y, w, h, c] of EXTRA[look] || []) { g.fillStyle = c; g.fillRect(x, y, w, h) }
  return canvas
}

// ---------- pictures: size and beat ----------
// How many screen pixels one drawn pixel takes, so every square is equally big on every screen (about `want` CSS pixels).
export const crisp = (want = 1.5) => { const r = window.devicePixelRatio || 1; return Math.max(want > 1 ? 2 : 1, Math.round(want * r)) / r }

// The same for a picture that must fit: at most `room` CSS pixels each, in whole screen pixels.
export const fit = (room, most = 1.5) => { const r = window.devicePixelRatio || 1; return Math.max(1, Math.floor(Math.min(room, most) * r + 0.02)) / r }

// The width an element has right now.
export function useWidth(ref) {
  const [w, setW] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])
  return w
}

// Runs fn twice a second while the element is on screen and the tab is open. Never with reduced motion.
export function useBeat(ref, fn, ms = 500) {
  const f = useRef(fn)
  useEffect(() => { f.current = fn })
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let t = null
    let inView = false
    const go = () => { clearInterval(t); t = inView && !document.hidden ? setInterval(() => f.current(), ms) : null }
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; go() })
    io.observe(ref.current)
    document.addEventListener('visibilitychange', go)
    return () => { clearInterval(t); io.disconnect(); document.removeEventListener('visibilitychange', go) }
  }, [ref, ms])
}

// Everybody on the map of India: 5,000 people come once (about 45 KB), then only what changed.
let lights = null
export async function getLights() {
  const d = await api(`/world/lights${lights ? `?at=${lights.at}` : ''}`)
  const people = d.people?.map(([id, lat, lon, place]) => ({ id, lat, lon, place })) || lights.people
  lights = { at: d.at, people, states: new Map(d.states), shops: d.shops }
  return lights
}

// Your own town as you last saw it, for the waiting place: it rises again while the server wakes up.
export const keepTown = (town) => localStorage.setItem('startsy.town', JSON.stringify(town))
export const lastTown = () => { try { return JSON.parse(localStorage.getItem('startsy.town')) || SAMPLE } catch { return SAMPLE } }

// ---------- a made-up town, for people who don't play yet ----------
export const SAMPLE = {
  place: { id: 12, name: 'Kota', kind: 'C' }, festival: false,
  shops: [{ id: 'you', name: 'Your startup', mark: 'food', mine: true, open: true }, { id: 'b', name: '', mark: 'learn', open: true }, { id: 'c', name: '', mark: 'carry', open: true }],
  people: Array.from({ length: 44 }, (_, i) => [900 + i, i < 6 ? 'mine' : i < 11 ? 'met' : i === 11 ? 'left' : '', i === 8 || i === 20 ? 1 : 0]),
}
