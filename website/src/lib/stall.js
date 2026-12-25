// Dot's chai stall: the small game for whoever has to wait for the server (components/Waiting.jsx). Only the rules are here; the
// picture and the clock are in components/Stall.jsx. Everything runs in the browser: while people play, nothing is asked of the
// server. Three spots at the counter. Everybody wants one thing, later sometimes two. Three who walk off end the round.
export const GOODS = [
  { id: 'chai', name: 'Chai', price: 10 },
  { id: 'samosa', name: 'Samosa', price: 15 },
  { id: 'paper', name: 'Newspaper', price: 5 },
  { id: 'coconut', name: 'Coconut', price: 50 },
]
export const TIP = 5 // for whoever got everything in the first third of their patience
export const MOST_LOST = 3
const STAY = 0.6 // seconds somebody can still be seen after paying or walking off

// How it gets harder: seconds between two people, and how long somebody waits. Tried with simulated players: at 1.3 seconds a tap
// a round takes about a minute, as long as the server needs to wake up; at 0.6 seconds a tap not quite two.
const gap = (at) => Math.max(0.35, 1.8 - at * 0.017)
const patience = (at, things) => Math.max(1.4, 7 - at * 0.055) + (things - 1) * 1.2

export const open = () => ({ at: 0, next: 0.5, n: 0, spots: [null, null, null], sold: 0, tips: 0, served: 0, lost: 0 })
export const over = (s) => s.lost >= MOST_LOST

// `dt` seconds go by: some have waited too long, somebody new comes to a free spot.
export function pass(s, dt, random = Math.random) {
  if (over(s)) return s
  const at = s.at + dt
  let { next, n, lost } = s
  const spots = s.spots.map((p) => {
    if (!p) return null
    if (p.gone) return at < p.until ? p : null
    if (at - p.since < p.patience) return p
    lost++
    return { ...p, gone: 'lost', until: at + STAY }
  })
  const free = spots.flatMap((p, i) => (p ? [] : [i]))
  if (at >= next && free.length) {
    const pick = (k) => Math.floor(random() * k)
    const things = random() < Math.min(0.4, (at - 15) * 0.012) ? 2 : 1
    const wants = Array.from({ length: things }, () => GOODS[pick(GOODS.length)].id)
    spots[free[pick(free.length)]] = { key: ++n, who: { id: pick(1000), gender: pick(2) ? 'F' : 'M', age: 16 + pick(60) }, wants, got: 0, since: at, patience: patience(at, things) }
    next = at + gap(at)
  }
  return { ...s, at, next, n, lost, spots }
}

// One thing goes over the counter, to whoever has been waiting for it the longest. The same state comes back if nobody wants it.
export function hand(s, good) {
  const waiting = s.spots.filter((p) => p && !p.gone && p.wants[p.got] === good).sort((a, b) => a.since - b.since)[0]
  if (!waiting || over(s)) return s
  const got = waiting.got + 1
  const done = got === waiting.wants.length
  const tip = done && s.at - waiting.since < waiting.patience / 3 ? TIP : 0
  const paid = done ? waiting.wants.reduce((sum, id) => sum + GOODS.find((g) => g.id === id).price, 0) + tip : 0
  return {
    ...s, sold: s.sold + paid, tips: s.tips + tip, served: s.served + done,
    spots: s.spots.map((p) => (p !== waiting ? p : { ...p, got, ...(done && { gone: 'paid', paid, until: s.at + STAY }) })),
  }
}

// How somebody looks while they wait: a smile, then none, then not amused.
export const mood = (p, at) => { const w = (at - p.since) / p.patience; return w < 0.5 ? '' : w < 0.8 ? 'flat' : 'sad' }
