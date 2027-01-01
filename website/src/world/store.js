// startsy world: the game while it runs in this browser. The rules are the server's own (web-backend/src/world), so every tap counts
// at once; the server plays the same moves again every half minute and keeps the result. This browser remembers the game too, so it
// opens at once, also while the server is still waking up. With real builders in the startup it is the other way round: "Several people".
//   useWorld()       what a page shows; it looks again every second
//   play(kind, ...)  the player does something: null when it can't be done, else what happened
//   on(fn)           hears what happens (a badge, a surprise, an issue, a calamity), for the sounds and the notices
import { useSyncExternalStore } from 'react'
import * as E from '../../../web-backend/src/world/engine.js'
import { HARDER, VERSION } from '../../../web-backend/src/world/numbers.js'
import { renew } from '../../../web-backend/src/world/since.js'
import { api } from '../lib/api'
import { send } from '../lib/live'
import { meOf } from './art/picture'

const KEY = 'startsy.world', AWAY = 45, SYNC = 28_000, SEAL = 600, GUEST_PLAYS = 45 * 60
const sid = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join('') + '00' // this window
const blank = () => ({
  phase: 'loading', // loading, none (no startup yet), ready
  user: null, game: null, letters: [], asked: [], sent: [], mate: null, fund: null, pay: null, owners: [], garage: [], online: 0, news: [], me: {}, day: Math.floor((Date.now() + 5.5 * 36e5) / 864e5),
  report: null, // what happened while the player was away
  elsewhere: false, old: false, off: false, wall: false, // another window plays; the rules have changed; the server can't be reached; a guest must save now
  crew: null, seat: -1, here: [], last: null, // who runs this startup together (null: one alone), the player's own department (-1: the founder), who is here now, what somebody else has just done
  own: null, freed: false, firm: null, bids: 0, buyer: '', // whoever works for somebody: the name of their own startup, which sleeps as long; their job has ended a moment ago; a company they have just bought; who has bought theirs
})
export const S = Object.defineProperty(blank(), 'id', { get: () => S.crew?.[0].id ?? S.user }) // id: whose startup it is, for the map and the lists
// parts: moves in batches [[moves, second, mark]]; the first of them is number base + 1. acked: what the server has seen, kept (base): what it has saved
let L = null, tick = 0, timer = null, busy = false, nextSync = 0, nextNow = 0, fails = 0, savedAt = 0, taps = 0, mends = null, here = 0, hiddenAt = 0 // taps: served and not counted yet; mends: [an issue, taps to repair it that are not counted yet]
const subs = new Set(), ears = new Set(), read = new Set()

export const changed = () => { tick++; subs.forEach((f) => f()) }
const subscribe = (f) => (subs.add(f), () => subs.delete(f))
export const useWorld = () => { useSyncExternalStore(subscribe, () => tick); return S }
export const on = (f) => (ears.add(f), () => ears.delete(f))
export const tell = (kind, what) => ears.forEach((f) => f(kind, what))
export const mine = () => (S.seat < 0 && S.game && !S.game.over ? S.game.me : S.me) // what is the player's own, also of a co-founder: their account, their things, what they are known for
export async function life(...what) { // ('buy', id, city, colour), ('sell', which one) or ('send', which one, to whom): in the game, or at the server for whoever runs no startup at the moment. Resolves to { paid }, { got } or { sent }, or null
  if (S.game && S.seat < 0 && !S.game.over) return play(...what, ...(what[0] === 'sell' ? [] : [S.day]))
  const had = E.purseOf(S.me), { me } = await api('/world/life', { method: 'POST', body: { do: what } })
  S.me = me; changed()
  return { [{ buy: 'paid', sell: 'got', send: 'sent' }[what[0]]]: Math.abs(E.purseOf(me) - had) }
}
export async function venue(id, ...what) { // an attraction: what it looks like, or something done there. Money comes and goes as a letter if their game runs, and that is opened at once
  const x = await (what.length ? api('/world/venue', { method: 'POST', body: { id, do: what } }) : api(`/world/venue?id=${id}`, S.user ? {} : { auth: false }))
  for (const l of [x.letter, x.last?.letter]) if (l) S.letters = [...S.letters.filter((y) => y.id !== l.id), l]
  if (S.letters.some(sale)) sold()
  if (x.me && !(S.game && S.seat < 0 && !S.game.over)) { S.me = x.me; changed() }
  return x
}
export const guest = () => S.phase === 'ready' && !S.user

// ---- this browser's copy ----------------------------------------------------------------------------------------------------------------
function stored() { try { const x = JSON.parse(localStorage.getItem(KEY)); return x && (x.v === VERSION || !x.user) ? x : null } catch { return null } } // played with older rules: the server's copy counts, but a guest has only this one
function save() {
  savedAt = Date.now()
  if (!L) return
  try { if (!T) localStorage.setItem(KEY, JSON.stringify({ ...L, v: VERSION, sid, game: S.game })); localStorage.setItem('startsy.town', JSON.stringify({ ...meOf(S.game), city: S.game.city })) } catch { /* the browser keeps nothing: the server still does */ }
}
export function forget() { localStorage.removeItem(KEY); L = T = null }
export const kept = () => { const x = stored(); return x?.user ? x.game?.name : '' } // the startup of the member who was signed in here last
window.addEventListener('storage', (e) => { // another window of this browser has taken over
  if (e.key !== KEY || !L || !e.newValue) return
  try { if (JSON.parse(e.newValue).sid !== sid && timer) { S.elsewhere = true; changed() } } catch { /* not ours */ }
})

// ---- time -------------------------------------------------------------------------------------------------------------------------------------
const second = () => Math.floor((Date.now() - L.opened) / 1000) // of the startup, by the clock
function move(m) { // what the player has done, for the server. It puts in what it knows itself: the letter, how things are
  if (T) return tellCrew(m)
  L.log.push([S.game.t - L.last, ...(m[0] === 'mail' ? ['mail', m[1].id] : m[0] === 'env' ? ['env', m[1].n] : m)]); L.last = S.game.t
}
const look = (s) => ({ badges: s.me.badges.length, bad: s.bad.map((b) => b.k + b.at), ev: s.ev?.[2], env: E.around(s), hits: E.calamities(s), goods: E.crowd(s).goods })
function watch(f) { // whatever turns up while f runs is told
  const was = look(S.game), r = f(), s = S.game, env = E.around(s)
  for (const id of s.me.badges.slice(was.badges)) tell('badge', id)
  for (const b of s.bad) if (!was.bad.includes(b.k + b.at)) tell('bad', b)
  if (s.ev && s.ev[2] !== was.ev) tell('event', s.ev[0])
  if (env.n === was.env.n) return r
  const now = E.calamities(s), dearer = E.crowd(s).goods / was.goods - 1 // things around the startups have changed
  for (const c of now) if (!was.hits.some((x) => x.id === c.id)) tell('calamity', c)
  for (const c of was.hits) if (!now.some((x) => x.id === c.id)) tell('over', c)
  if (!was.env.n) return r
  if (Math.abs(dearer) >= 0.05) tell('goods', dearer)
  if (was.env.bank.open !== env.bank.open) tell('bank', env.bank.open)
  for (const [city, [, , n, name, , first]] of Object.entries(env.market || {})) { // who shares a city with us: the first thing that is new about it
    const old = was.env.market?.[city]
    if (!old || n > old[2]) { tell('rival', { city, n, name }); break }
    if (first !== old[5]) { tell('rival', { city, name, first }); break }
  }
  return r
}
function catchUp() {
  const s = S.game
  if (!s || s.over || S.elsewhere || S.wall) return
  const gap = second() - s.t
  if (gap <= 0) return
  if (T && gap > AWAY) { if (!S.off || Date.now() > nextSync) open(); return } // this window was asleep, and the others were not
  if (gap > AWAY) {
    const wait = s.t - L.last, r = E.act(s, ['away', gap])
    L.log.push([wait, 'away', gap]); L.last = s.t // the only move that lets time pass itself: it begins before it and the next one after it
    if (worthTelling(r)) S.report = r
  } else watch(() => {
    for (let i = 0; i < gap; i++) { flush(); E.step(s) }
    flush()
  })
  if (!S.user && s.tot.play > GUEST_PLAYS) S.wall = true
  if (!T && s.t - (L.from ?? 0) > SEAL) seal()
  if (s.over) finish() // bankrupt
  changed()
}
const worthTelling = (r) => r?.secs > 300 && (E.working(S.game) || S.game.stage + S.game.done.length > 0) // what happened while nobody was here
function loop() {
  if (document.hidden && Date.now() - hiddenAt > 40_000) return // nobody looks: that is being away, counted when they are back
  catchUp()
  if (!S.elsewhere && Date.now() - savedAt > 5000) save()
  if (T) { if (!S.elsewhere && (Date.now() > nextSync || T.open.some((x) => x[0] > T.sent && (!LIGHT.includes(x[2]) || Date.now() - T.at > 3000)))) post() }
  else if (!document.hidden && S.user && Date.now() > nextSync) sync()
  if (!document.hidden && !S.user && S.game && Date.now() > nextNow) askNow()
}
function onHide() {
  if (document.hidden) { hiddenAt = Date.now(); catchUp(); save(); sync(true) } else { catchUp(); if (Date.now() > nextSync - SYNC + 5000) nextSync = 0 }
}
export function run() { // while the game is on screen
  here++
  catchUp()
  if (!timer) { timer = setInterval(loop, 250); document.addEventListener('visibilitychange', onHide); window.addEventListener('pagehide', leave) }
  return () => { if (--here) return; clearInterval(timer); timer = null; document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', leave); leave() }
}
function leave() { if (!S.elsewhere && L) { catchUp(); save(); sync(true) } }
// How much money there is this very moment: between two seconds, and with the taps that are not counted yet.
export function cashNow() { const s = S.game; if (!s || !L) return 0; const part = Math.min(1, Math.max(0, (Date.now() - L.opened) / 1000 - s.t)); return s.cash + (E.working(s) && !s.over ? (E.live(s).net / 60) * part : 0) + (taps ? taps * tapWorth(s)[0] : 0) }
export const waitingNow = () => (S.game ? Math.max(0, Math.floor(S.game.q) - taps) : 0) // people in line before the first hire

// ---- the player does something ---------------------------------------------------------------------------------------------------------------
export function play(...m) {
  const s = S.game
  if (!s || s.over || S.elsewhere || S.wall) return null
  if (T && S.seat >= 0 && m[0] === 'seen') { const r = E.act(s, m); T.seen = s.seen; try { localStorage.setItem(TIPS, JSON.stringify(s.seen)) } catch { /* then he says it again */ } changed(); return r } // Dot's tips are the founder's own, and so are a builder's
  if (!can(...m)) { tell('theirs', m); return null }
  catchUp()
  const r = watch(() => E.act(s, m))
  if (!r) return null
  move(m)
  if (['goal', 'stage', 'ask', 'city', 'exit', 'head', 'fire', 'take', 'put', 'buy', 'sell', 'send'].includes(m[0])) { nextSync = Math.min(nextSync, Date.now() + 2500); save() }
  if (s.over) finish()
  changed()
  return r
}
// Tapping, to serve or to repair: many times a second, but the game counts once a second, with all the taps of that second.
const LIGHT = ['tap', 'mend']
export function tapWorth(s) { // what one tap brings: [money, whether anybody is there]
  const r = E.live(s), each = r.basket * r.tap
  return E.working(s) ? [Math.max(each, (r.gross * 0.1 * r.tap) / 60), true] : [each * s.line[0], s.q - taps >= 1]
}
function flush() {
  const s = S.game, count = (...m) => { if (T) m.push(1); const r = E.act(s, m); if (r) move(m); return r }
  if (taps && s.tapAt !== s.t) {
    const n = Math.min(12, taps); taps = 0
    if (count('tap', n)?.rush) tell('rush')
  }
  if (mends && s.mendAt !== s.t) { const [k, n] = mends; mends = null; if (count('mend', k, n)?.left === 0) tell('fixed') }
}
export function tap() {
  const s = S.game
  if (!s || s.over || S.elsewhere || S.wall) return null
  const [worth, somebody] = tapWorth(s)
  if (!somebody) return { empty: true }
  taps++
  if (s.tapAt !== s.t) { catchUp(); flush(); changed() }
  return { cash: worth }
}
export const tapsLeft = (b) => Math.max(0, b.left - (mends?.[0] === b.k ? mends[1] : 0)) // until an issue is repaired by hand
export function mend(b) { // one tap of that
  const s = S.game
  if (!s || s.over || S.elsewhere || S.wall || !tapsLeft(b)) return
  mends = [b.k, Math.min(12, (mends?.[0] === b.k ? mends[1] : 0) + 1)]
  if (s.mendAt !== s.t) { catchUp(); flush(); changed() }
}

// ---- the server -------------------------------------------------------------------------------------------------------------------------------
function seal() {
  if (!L.log.length && S.game.t === L.from) return
  L.parts.push([L.log, S.game.t, E.mark(S.game)])
  L.log = []; L.last = L.from = S.game.t
}
// When the startup's first second was, by this browser's clock. The answer took a moment to get here, so it is only known to lie
// between two points; as long as ours lies there too it stays, or the clock would jump with every answer.
const since = (age, sent) => { const late = Date.now() - age * 1000, early = sent - age * 1000 - 1000; return L && L.opened >= early && L.opened <= late ? L.opened : (early + late) / 2 }
function adopt(game, x, sent) { // the server's game is the one that counts
  T = null; Object.assign(S, { game, crew: null, seat: -1, here: [], last: null })
  L = { user: S.user, by: L?.by, base: x.rev, acked: x.rev, first: E.mark(game), parts: [], log: [], last: game.t, from: game.t, opened: L ? since(x.age, sent) : (sent + Date.now()) / 2 - x.age * 1000 - 500, seed: game.seed }
}
const hear = (env) => { if (S.game && env?.n > E.around(S.game).n) play('env', env) } // things around the startups have changed: the game goes on with them
function askNow() { // a guest has no account to save to, but the same world around them
  nextNow = Date.now() + 120_000
  api('/world/now', { auth: false }).then((x) => {
    if (S.user) return
    S.online = x.online; news(x.news); hear(x.env)
    nextNow = Math.min(nextNow, ...x.env.now.map((c) => c.to + 3000).filter((t) => t > Date.now())) // when something is over
    changed()
  }, () => {}) // no connection: the next one will do
}
function news(list) { for (const x of list || []) if (!S.news.some((n) => n.n === x.n)) S.news = [...S.news, x].slice(-12) }
let posted = false // the first letters of this visit have come
function take(x, sent) { // what every answer brings
  if (x.name && S.game) named(x.name)
  if (x.age && L) L.opened = since(x.age, sent)
  const old = posted && new Set([...S.letters, ...S.asked].map((y) => y.id)), fresh = (list) => old && list.find((y) => !old.has(y.id)) // what was there before the page opened only shows as a number
  if (x.letters) { posted = true; S.letters = x.letters.filter((l) => !read.has(l.id)); const one = fresh(S.letters); if (one) tell('letter', one) }
  if (x.asked) { S.asked = x.asked; const one = fresh(x.asked); if (one) tell('asked', one) }
  for (const k of ['sent', 'mate', 'fund', 'pay', 'owners', 'garage', 'me', 'online', 'day', 'here']) if (x[k] !== undefined) S[k] = x[k]
  news(x.news); hear(x.env)
  if (S.letters.some(sale)) setTimeout(sold, 0) // once the game stands
  S.off = false; fails = 0
}
const sale = (l) => ['firm', 'buy', 'stake', 'venue'].includes(l.kind) || (l.kind === 'fund' && l.what === 'back') // a company or a part of it has changed hands: such a letter opens by itself
function sold() {
  for (const l of S.letters.filter(sale)) if (S.phase === 'ready' && S.seat < 0 && S.game && !S.game.over && can('mail') && openLetter(l)) { if (l.kind === 'firm') S.firm = l.does[0]; else if (l.kind === 'buy') S.buyer = l.what; else if (l.kind !== 'venue') tell('toast', ['shake', `${Math.round(l.does[0][2] * 1000) / 10}% of ${S.game.name} is yours again.`]); changed() }
}
let opening = null
export function open() { // this window plays from now on
  const sent = Date.now()
  opening ||= api('/world/open', { method: 'POST', body: { sid } }).then((x) => {
    if (x.version !== VERSION) { S.old = true; if (S.phase === 'loading') S.phase = 'old'; return }
    const { crew, seat, phase } = S
    S.elsewhere = false; S.old = false; S.me = x.me || {}; S.own = x.own || null
    if (x.crew) join(x, sent)
    else if (!x.game) { if (L?.user) forget(); if (!S.game?.over) Object.assign(S, { game: null, phase: 'none', crew: null, seat: -1 }); take(x, sent) } // one that was sold stays on screen until the player goes on
    else alone(x, sent)
    if (seat >= 0 && S.seat < 0) S.freed = true
    else if (seat < 0 && S.seat < 0 && phase === 'ready') for (const [kind, one, other] of [['joined', S.crew, crew], ['gone', crew, S.crew]]) for (const p of one || []) if (p.h >= 0 && !other?.some((o) => o.id === p.id)) tell(kind, p) // the founder hears who has come and who has gone
  }).catch((e) => { trouble(e); if (S.phase === 'loading') setTimeout(() => { if (S.phase === 'loading' && S.user) open() }, 4000) }).finally(() => { opening = null; const log = late.splice(0); if (T && log.length) heard({ log }); changed() })
  return opening
}
const afresh = async () => { await opening; return open() } // after something the player has done: an answer that was on its way already doesn't know it yet
function alone(x, sent) { // nobody else plays this startup
  const n = L ? x.rev - L.base : -1, known = L && L.user === S.user && n >= 0 && n <= L.parts.length && (n ? L.parts[n - 1][2] : L.first) === E.mark(x.game)
  if (known) L.acked = x.rev; else adopt(x.game, x, sent) // the same game as here: what the server has not seen yet follows
  take(x, sent)
  S.phase = 'ready'
  nextSync = Date.now() + (known && L.parts.length > n ? 0 : 4000)
  catchUp(); save()
}
function trouble(e) { S.off = true; nextSync = Date.now() + Math.min(120_000, 8000 * 2 ** Math.min(4, fails++)); if (e?.status === 401) S.phase = 'loading' }
const fitting = (parts) => { let n = 0, size = 0; while (n < parts.length && (!n || size < 60_000)) size += JSON.stringify(parts[n++]).length; return parts.slice(0, n) } // after hours without a connection: not everything at once
export async function sync(last) {
  if (T) return post()
  if (busy || !S.user || !S.game || L?.user !== S.user || S.elsewhere || S.phase !== 'ready' || opening) return // a guest's startup has its own way there: saveGuest
  busy = true
  nextSync = Date.now() + SYNC
  try {
    catchUp(); seal(); save()
    const parts = fitting(L.parts.slice(L.acked - L.base, L.acked - L.base + 40)), upTo = L.acked + parts.length, mine = L, sent = Date.now()
    const x = await api('/world/sync', { method: 'POST', body: { sid, v: VERSION, rev: L.acked, parts, since: S.news.at(-1)?.n || Date.now() - 36e5 }, keepalive: last === true })
    if (mine !== L) return // the game was started over meanwhile
    if (x.other) { S.old = true; return }
    if (x.elsewhere) { S.elsewhere = true; return }
    if (x.none || x.moved) { busy = false; return void open() } // moved: somebody real works here now, or the player works for somebody else
    if (x.again !== undefined) { if (x.again < L.base) { busy = false; return void open() } L.acked = x.again; nextSync = 0; return }
    if (x.reset) { adopt(x.game, x, sent); S.phase = x.game ? 'ready' : 'none' } else {
      L.acked = Math.max(upTo, x.rev)
      const gone = Math.max(0, Math.min(L.parts.length, x.kept - L.base))
      if (gone) { L.first = L.parts[gone - 1][2]; L.parts.splice(0, gone); L.base += gone }
      if (L.parts.length > L.acked - L.base) nextSync = Date.now() + 500 // more to tell
    }
    take(x, sent); save()
  } catch (e) { trouble(e) } finally { busy = false; changed() }
}
export const soon = (e) => {
  if (e?.say) tell('toast', ['bill', e.say])
  if (S.phase === 'none') return void (e?.within === undefined && S.user && open()) // no startup yet: only what is meant for them, such as a job
  nextSync = Math.min(nextSync, Date.now() + Math.random() * (e?.within || 0) * 1000) // something has changed for everybody: ask, but not all in the same second
}

// ---- several people in one startup ---------------------------------------------------------------------------------------------------------------------
// With real builders in it only the server's game counts (web-backend/src/services/world/together.js). T.sure is that game as far as this
// browser has heard of it, T.open what this player has done and the server has not said yet: [their number for it, the second, the move ...].
// What is shown is both together, so a tap still counts at once.
let T = null, late = [] // late: what comes in while the game itself is on its way
const TIPS = 'startsy.tips', BEAT = 20_000, until = (s, t) => { while (s.t < t) E.step(s) }
export const can = (...m) => !T || S.seat < 0 || E.may(S.seat, m) // whether that is for this player to decide
export const whose = (...m) => S.crew.find((p) => p.h >= 0 && E.may(p.h, m)) || S.crew[0] // else for whom: the one who has that job, or the founder
function join(x, sent) {
  const { id } = x.crew[0], was = T?.boss === id ? T : { k: 0, open: [] }
  L = { user: S.user, opened: L ? since(x.age, sent) : (sent + Date.now()) / 2 - x.age * 1000 - 500 }
  T = { boss: id, sure: x.game, n: x.n, k: Math.max(was.k, x.k), sent: x.k, at: 0, open: was.open.filter((m) => m[0] > x.k), seen: tips() }
  Object.assign(S, { game: x.game, crew: x.crew, seat: x.seat, phase: 'ready' })
  if (worthTelling(x.report)) S.report = x.report
  localStorage.removeItem(KEY) // this browser can't know what the others do meanwhile
  nextSync = Date.now() + BEAT
  shown(); take(x, sent)
}
const tips = () => { try { return JSON.parse(localStorage.getItem(TIPS)) || [] } catch { return [] } }
function shown() { // the server's game, and on top of it what the player has done since
  watch(() => {
    const s = structuredClone(T.sure), now = Math.max(s.t, Math.min(second(), s.t + AWAY))
    if (S.seat >= 0) s.seen = T.seen
    for (const [, t, ...m] of T.open) { until(s, Math.min(t, now)); E.act(s, m) }
    until(s, now)
    S.game = s
  })
}
function tellCrew(m) {
  const last = T.open.at(-1), n = m.length - 2 // the taps stand before the last sign
  if (LIGHT.includes(m[0]) && last?.[0] > T.sent && last.slice(2, 2 + n).join() === m.slice(0, n).join()) last[2 + n] += m[n]
  else T.open.push([++T.k, S.game.t, ...m])
}
export function heard({ log, here: now }) { // what has happened in the startup, in its order; or who is here now
  if (now) { S.here = now; changed() }
  if (opening) return void late.push(...log)
  if (!T) return
  let up = false // somebody else has moved the startup up
  for (const [n, t, seat, k, ...m] of log) {
    if (n <= T.n) continue
    if (n !== T.n + 1 || (m[0] === 'mail' && m[1].does.some(([d]) => d === 'hire' || d === 'quit'))) return void open() // something got lost on the way; or somebody has come or gone
    until(T.sure, t); E.act(T.sure, m); T.n = n
    if (seat === S.seat) T.open = T.open.filter((x) => x[0] !== k)
    else if (seat !== null && !LIGHT.includes(m[0])) { S.last = { seat, m, at: Date.now() }; up ||= m[0] === 'stage' }
  }
  shown(); changed()
  if (up) tell('stage', S.game.stage)
}
async function post() { // tells the server what the player has done, and every now and then that they are still here
  if (T.busy || opening || Date.now() < T.wait) return
  const mine = T, sent = Date.now(), beat = sent > nextSync, moves = T.open.filter((x) => x[0] > T.sent).slice(0, 80).map(([k, , ...m]) => [k, ...(m[0] === 'mail' ? ['mail', m[1].id] : m)])
  Object.assign(T, { busy: true, sent: moves.at(-1)?.[0] ?? T.sent, at: sent })
  if (beat) nextSync = sent + BEAT
  const x = await send('play', { sid, moves, ...(beat && { since: S.news.at(-1)?.n || sent - 36e5 }) }).catch(() => null)
  if (mine !== T) return
  T.busy = false
  if (!x || x.busy) { T.sent = (T.open[0]?.[0] ?? T.k + 1) - 1; T.wait = Date.now() + 1500; if (beat) nextSync = 0; if (!x && ++fails > 2) S.off = true; return changed() } // not heard: the same again in a moment
  if (x.elsewhere) { S.elsewhere = true; return changed() }
  T.open = T.open.filter((m) => m[0] > x.k)
  if (x.moved ? !S.game.over : x.n > T.n) return void open()
  if (x.n === T.n) { until(T.sure, x.t); if (T.sure.t === x.t && E.mark(T.sure) !== x.mark) return void open() }
  take(x, sent); shown(); changed()
}
export const again = () => { if (T) nextSync = T.wait = 0; else soon({ within: 4 }) } // the connection is there (again): something may have happened meanwhile
export async function hire(id, h, share) { await api('/world/job', { method: 'POST', body: { id, h, share } }) } // share: percent of the company
export async function answerJob(a, how, share) { // a question about a co-founder: yes, no, or another number (share)
  const gone = () => { S.asked = S.asked.filter((x) => x.id !== a.id); changed() }
  if (how === 'yes') await sync() // what was done until now counts for the startup it was done in
  await api('/world/job/answer', { method: 'POST', body: { id: a.id, how, ...(how === 'share' && { share }) } }).catch((e) => { if ([404, 409].includes(e.status)) gone(); throw e }) // somebody else has the job by now
  gone()
  if (how === 'yes') { await new Promise((ok) => setTimeout(ok, 1500)); await afresh() } // the founder's browser first tells what it has done so far
}
// Paying out with co-founders: somebody asks, everybody else says yes or no (Payout.jsx). Whoever has asked takes it back with a no
export async function askPay(sum) { await api('/world/pay', { method: 'POST', body: { sum } }); return afresh() }
export async function answerPay(p, how) { try { await api('/world/pay/answer', { method: 'POST', body: { id: p.id, how } }) } finally { await afresh() } }
export async function endJob(id, price) { if (id && S.seat < 0) await sync(); await api('/world/job/end', { method: 'POST', body: id ? { id, price } : {} }); return afresh() } // the player lets somebody go, or leaves
export const home = () => { Object.assign(S, { game: null, phase: 'loading', seat: -1 }); changed(); return open() } // the startup they worked in is sold: back to their own, or to opening one

// ---- coming in, opening a startup, ending one ----------------------------------------------------------------------------------------------------
// Who plays: a member's id, or null for a guest. While the sign-in is still being checked (undefined), a member's startup kept in
// this browser goes on already: the server may need a minute to wake up.
let greeted = false // the server knows that this window plays
export function enter(user) {
  const x = stored(), known = L && S.game && S.user === user
  if (user === undefined) { if (!L && x?.game && x.user) wakeUp(x, x.user); return }
  if (!known) {
    Object.assign(S, blank(), { user })
    L = T = null; greeted = false
    if (x?.game && x.user === user) wakeUp(x, user)
    else if (user && x?.game && !x.user) { wakeUp(x, user); greeted = true; return void saveGuest() }
    else if (!user) S.phase = 'none'
  }
  if (user && !greeted) { greeted = true; open() }
  changed()
}
function wakeUp(x, user) {
  const { game, ...rest } = x
  L = rest; S.user = user; S.game = game; S.phase = 'ready'
  if (game.v < HARDER) { L.log.push([game.t - L.last, 'renew', Math.floor(game.cash), [...game.line], [...game.chan]]); L.last = game.t }
  renew(game) // a guest's startup from before the rules changed: the server hears later what they had
  catchUp(); save(); changed()
}
const fresh = (s, seed) => { S.game = s; S.phase = 'ready'; S.report = null; S.wall = false; L = { user: null, by: L?.by || by(), base: 0, acked: 0, first: '', parts: [], log: [], last: 0, from: 0, opened: Date.now(), seed } }
const BY = 'startsy.by'
export const by = (name) => { if (name) sessionStorage.setItem(BY, name); return name || sessionStorage.getItem(BY) || undefined } // who sent them here
export async function start({ biz, name, city, hue, capital }) { // capital: from the founder's own money. A guest has none: without an account nothing outlives a startup
  if (!S.user) {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1
    fresh(E.create({ biz, name, city, hue, seed }), seed)
    save(); changed()
    return
  }
  if (S.game?.over && S.phase === 'ready') { nextSync = 0; await sync() } // the one before must be closed first
  const sent = Date.now(), x = await api('/world/start', { method: 'POST', body: { sid, biz, name, city, hue, capital, by: by() } })
  L = null; adopt(x.game, x, sent); S.report = null; S.letters = []; S.freed = false; take(x, sent); S.phase = 'ready'; read.clear()
  save(); changed()
}
async function saveGuest() { // a guest has made an account: the startup comes along
  S.phase = 'ready'; S.wall = false
  const s = S.game, send = (name) => api('/world/start', { method: 'POST', body: { sid, biz: s.biz, name, city: s.city, hue: s.hue, by: L.by, guest: { seed: L.seed, parts: L.parts.slice(0, 6) } } })
  try {
    seal()
    const sent = Date.now(), x = await send(s.name).catch((e) => { if (e.status === 400) return send('My startup'); throw e }) // a name startsy doesn't allow must not cost them everything
    if (x.game) { L = null; adopt(x.game, x, sent); take(x, sent); S.saved = true } else { forget(); Object.assign(S, { game: null, phase: 'none', me: x.me }); take(x, sent) } // it was bankrupt already: what they are known for comes along
  } catch (e) {
    if (e.status === 409 || e.status === 400) { forget(); S.game = null; S.phase = 'loading'; open() } else { S.off = true; setTimeout(saveGuest, 5000) }
  }
  if (L?.user) save()
  changed()
}
function finish() { save(); if (S.user) sync() }
export async function over(how) { // restart: the startup goes, what you are known for stays. erase: everything goes
  const me = S.game?.me || S.me
  if (S.user) await api('/world/over', { method: 'POST', body: { how } })
  forget()
  Object.assign(S, { game: null, phase: 'none', report: null, letters: [], asked: [], sent: [], wall: false, me: how === 'erase' ? {} : me })
  changed()
}
export async function rename(name) {
  if (S.user) await api('/world/name', { method: 'POST', body: { name } })
  named(name); save(); changed()
}
const named = (name) => { for (const s of [S.game, T?.sure]) if (s) s.name = name }

// ---- with other people ------------------------------------------------------------------------------------------------------------------------------
export function openLetter(l) { // a present is unpacked
  const r = play('mail', l)
  if (!r) return null
  read.add(l.id); S.letters = S.letters.filter((x) => x.id !== l.id)
  nextSync = Math.min(nextSync, Date.now() + 4000)
  changed()
  return r
}
export async function cheer(id) { const { letter } = await api('/world/cheer', { method: 'POST', body: { id } }); return S.game && letter && can('mail') ? openLetter(letter) : null } // a builder's own letters wait with their own startup
// Deals (Deals.jsx). buys is always seen from here: 1 when this startup is the customer.
const offered = (who, more) => { S.sent = [...S.sent.filter((x) => x.to !== who.id), { to: who.id, at: Date.now(), ...more, who }] }
const signed = (letter, who) => { const l = { ...letter, who }; if (!S.letters.some((x) => x.id === l.id)) S.letters = [...S.letters, l]; return l } // both have one
export async function offerDeal(who, buys, rate, note) { // gives { say, rate, left } or { letter } from a startup run by the game
  const x = await api('/world/deal', { method: 'POST', body: { id: who.id, buys: !!buys, rate, ...(note && { note }) } })
  if (x.letter) { x.letter = signed(x.letter, null); nextSync = 0 } else if (!x.say) offered(who, { buys, rate })
  changed()
  return x
}
export async function answerDeal(a, how, rate, note) { // yes gives the letter; change: it goes back with another share
  const gone = () => { S.asked = S.asked.filter((x) => x.id !== a.id); changed() }
  const { letter } = await api('/world/deal/answer', { method: 'POST', body: { id: a.id, how, ...(rate && { rate }), ...(note && { note }) } }).catch((e) => { if (e.status === 404 || e.status === 409) gone(); throw e })
  if (how === 'change') offered(a.who, { buys: a.buys, rate, ...(a.c && { c: a.c }) }); else if (how === 'yes') nextSync = 0 // the deal comes with the next answer
  const l = letter && signed(letter, a.who)
  gone()
  return l
}
export async function repriceDeal(x, who, rate, note) { const r = await api('/world/deal/price', { method: 'POST', body: { c: x.c, rate, ...(note && { note }) } }); if (r.done) nextSync = 0; else offered(who, { buys: x.buys, rate, c: x.c }); changed(); return r }
export async function endDeal(x) { const { to } = await api('/world/deal/end', { method: 'POST', body: { c: x.c } }); nextSync = 0; changed(); return { now: to <= Date.now() + 6e4 } }
export async function askFirm(id, price, note, own) { // to buy a company (Firms.jsx). own: with the player's own money. One that is run by the game is theirs at once: the letter comes with the next answer
  await sync() // the server looks at its own copy
  const r = await api('/world/firm', { method: 'POST', body: { id, price, ...(note && { note }), ...(own && { own }) } })
  S.bids++; changed() // the list shows it
  if (id.startsWith('game-')) await afresh()
  return r // waits: their co-founders have to agree first
}
export async function takeBack() { // the offer for a company nobody has said yes to yet, or for which the co-founders are asked
  await api('/world/firm/back', { method: 'POST', body: {} }).catch((e) => { S.bids++; changed(); throw e })
  S.asked = S.asked.filter((x) => x.kind !== 'sell'); S.bids++; changed()
}
export async function switchTo(id) { // another company of the same founder (web-backend/src/services/world/garage.js)
  for (let i = 0; busy && i < 100; i++) await new Promise((r) => setTimeout(r, 50))
  await sync()
  if (S.off || (!T && L && L.parts.length > L.acked - L.base)) throw new Error('The last minutes are not saved yet. Try again in a moment.')
  await api('/world/switch', { method: 'POST', body: { id } })
  T = null; L = null; Object.assign(S, { phase: 'loading', game: null, crew: null, seat: -1, letters: [], report: null }); read.clear(); changed()
  await afresh()
}
export async function answerFirm(a, how, price, note) {
  const gone = () => { S.asked = S.asked.filter((x) => x.id !== a.id); changed() }
  await sync() // the server looks at its own copy
  const r = await api('/world/firm/answer', { method: 'POST', body: { id: a.id, how, ...(price && { price }), ...(note && { note }) } }).catch((e) => { if (e.status === 404 || e.status === 409) gone(); throw e })
  if (r.waits || a.kind === 'game' || a.kind === 'vote') await afresh(); else { gone(); nextSync = 0 } // the letter is on its way. waits: their co-founders have to agree first
  return r
}
// Buying back a part of the company (Stake.jsx). Without an id it is the startsy fund's
export async function askBack(id, terms) { await sync(); const { fund } = await api('/world/stake', { method: 'POST', body: { ...(id && { id }), ...terms } }); if (fund) S.fund = fund; changed() }
export async function answerStake(a, how, terms) {
  const gone = () => { S.asked = S.asked.filter((x) => x.id !== a.id); changed() }
  if (S.game) await sync()
  const { letter } = await api('/world/stake/answer', { method: 'POST', body: { id: a.id, how, ...terms } }).catch((e) => { if (e.status === 404 || e.status === 409) gone(); throw e })
  gone()
  if (letter) openLetter(signed(letter, null)); else if (how === 'yes') await afresh()
}
export async function askFund(what) { // { show, sum, part in percent, use, note } of web-backend/src/world/fund.js
  await sync() // the fund looks at the server's copy
  S.fund = (await api('/world/fund', { method: 'POST', body: what })).fund
  play('ask'); changed()
}
export async function answerFund(a, how, terms) { // the fund has another idea: yes gives the letter with the money, offer sends terms of their own: { sum, part, note }
  const gone = () => { S.asked = S.asked.filter((x) => x.id !== a.id); changed() }
  if (how === 'offer') await sync() // the fund looks at the server's copy
  const { letter, fund } = await api('/world/fund/answer', { method: 'POST', body: { id: a.id, how, ...terms } }).catch((e) => { if (e.status === 404) gone(); throw e })
  if (fund) S.fund = fund
  else if (S.fund) S.fund = { ...S.fund, status: how === 'yes' ? 'taken' : 'refused' }
  const l = letter && signed(letter, null)
  gone()
  return l
}
if (import.meta.env.DEV) window.world = { S, play, tap, sync, L: () => L, T: () => T } // for looking into the game on a PC
