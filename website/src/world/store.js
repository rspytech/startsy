// startsy world: the game while it runs in this browser. The rules are the server's own (web-backend/src/world), so every tap counts
// at once; the server plays the same moves again every half minute and keeps the result. This browser remembers the game too, so it
// opens at once, also while the server is still waking up.
//   useWorld()       what a page shows; it looks again every second
//   play(kind, ...)  the player does something: null when it can't be done, else what happened
//   on(fn)           hears what happens (a badge, a surprise, an issue, a calamity), for the sounds and the notices
import { useSyncExternalStore } from 'react'
import * as E from '../../../web-backend/src/world/engine.js'
import { VERSION } from '../../../web-backend/src/world/numbers.js'
import { api } from '../lib/api'
import { meOf } from './art/picture'

const KEY = 'startsy.world', AWAY = 45, SYNC = 28_000, SEAL = 600, GUEST_PLAYS = 45 * 60
const sid = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join('') + '00' // this window
const blank = () => ({
  phase: 'loading', // loading, none (no startup yet), ready
  user: null, game: null, letters: [], asked: [], partners: [], fund: null, friends: 0, online: 0, news: [], me: {}, day: Math.floor((Date.now() + 5.5 * 36e5) / 864e5),
  report: null, // what happened while the player was away
  elsewhere: false, old: false, off: false, wall: false, // another window plays; the rules have changed; the server can't be reached; a guest must save now
})
export const S = blank()
// parts: moves in batches [[moves, second, mark]]; the first of them is number base + 1. acked: what the server has seen, kept (base): what it has saved
let L = null, tick = 0, timer = null, busy = false, nextSync = 0, nextNow = 0, fails = 0, savedAt = 0, taps = 0, here = 0, hiddenAt = 0
const subs = new Set(), ears = new Set(), read = new Set()

export const changed = () => { tick++; subs.forEach((f) => f()) }
const subscribe = (f) => (subs.add(f), () => subs.delete(f))
export const useWorld = () => { useSyncExternalStore(subscribe, () => tick); return S }
export const on = (f) => (ears.add(f), () => ears.delete(f))
export const tell = (kind, what) => ears.forEach((f) => f(kind, what))
export const guest = () => S.phase === 'ready' && !S.user

// ---- this browser's copy ----------------------------------------------------------------------------------------------------------------
function stored() { try { const x = JSON.parse(localStorage.getItem(KEY)); return x?.v === VERSION ? x : null } catch { return null } }
function save() {
  savedAt = Date.now()
  if (!L) return
  try { localStorage.setItem(KEY, JSON.stringify({ ...L, v: VERSION, sid, game: S.game })); localStorage.setItem('startsy.town', JSON.stringify({ ...meOf(S.game), city: S.game.city })) } catch { /* the browser keeps nothing: the server still does */ }
}
export function forget() { localStorage.removeItem(KEY); L = null }
export const kept = () => { const x = stored(); return x?.user ? x.game?.name : '' } // the startup of the member who was signed in here last
window.addEventListener('storage', (e) => { // another window of this browser has taken over
  if (e.key !== KEY || !L || !e.newValue) return
  try { if (JSON.parse(e.newValue).sid !== sid && timer) { S.elsewhere = true; changed() } } catch { /* not ours */ }
})

// ---- time -------------------------------------------------------------------------------------------------------------------------------------
const move = (m) => { L.log.push([S.game.t - L.last, ...m]); L.last = S.game.t }
function telling(f) { // whatever turns up while f runs is told
  const s = S.game, badges = s.me.badges.length, bad = s.bad, r = f()
  for (const id of s.me.badges.slice(badges)) tell('badge', id)
  for (const b of s.bad) if (!bad.includes(b)) tell('bad', b)
  return r
}
function catchUp() {
  const s = S.game
  if (!s || s.over || S.elsewhere || S.wall) return
  const now = Math.floor((Date.now() - L.opened) / 1000), gap = now - s.t
  if (gap <= 0) return
  const ev = s.ev, drop = s.drop, day = E.clock(s.t).day
  if (gap > AWAY) {
    const wait = s.t - L.last, r = E.act(s, ['away', gap])
    L.log.push([wait, 'away', gap]); L.last = s.t // the only move that lets time pass itself: it begins before it and the next one after it
    if (r && gap > 300 && r.cash > 0) S.report = r
  } else telling(() => {
    for (let i = 0; i < gap; i++) {
      if (taps && s.tapAt !== s.t) flush()
      E.step(s)
    }
    if (taps && s.tapAt !== s.t) flush()
  })
  if (s.ev && s.ev !== ev) tell('event', s.ev[0])
  if (s.drop && !drop) tell('drop')
  if (E.clock(s.t).day !== day) tell('day')
  if (!S.user && s.tot.play > GUEST_PLAYS) S.wall = true
  if (s.t - (L.from ?? 0) > SEAL) seal()
  changed()
}
function loop() {
  if (document.hidden && Date.now() - hiddenAt > 40_000) return // nobody looks: that is being away, counted when they are back
  catchUp()
  if (!S.elsewhere && Date.now() - savedAt > 5000) save()
  if (!document.hidden && S.user && Date.now() > nextSync) sync()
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
  catchUp()
  const r = telling(() => E.act(s, m))
  if (!r) return null
  move(m[0] === 'mail' ? ['mail', m[1].id] : m[0] === 'env' ? ['env', m[1].n] : m) // the server puts in what it knows itself
  if (['goal', 'stage', 'raise', 'city', 'exit', 'head'].includes(m[0])) { nextSync = Math.min(nextSync, Date.now() + 2500); save() }
  if (s.over) finish()
  changed()
  return r
}
// Tapping: many times a second, but the game counts once a second, with all the taps of that second.
export function tapWorth(s) { // what one tap brings: [money, whether anybody is there]
  const r = E.live(s), each = r.basket * r.tap
  return E.working(s) ? [Math.max(each, (r.gross * 0.1 * r.tap) / 60), true] : [each * s.line[0], s.q - taps >= 1]
}
function flush() {
  const n = Math.min(12, taps)
  taps = 0
  const r = E.act(S.game, ['tap', n])
  if (!r) return
  move(['tap', n])
  if (r.rush) tell('rush')
}
export function tap() {
  const s = S.game
  if (!s || s.over || S.elsewhere || S.wall) return null
  const [worth, somebody] = tapWorth(s)
  if (!somebody) return { empty: true }
  taps++
  if (s.tapAt !== s.t) { catchUp(); if (taps) flush(); changed() }
  return { cash: worth }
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
  S.game = game
  L = { user: S.user, by: L?.by, base: x.rev, acked: x.rev, first: E.mark(game), parts: [], log: [], last: game.t, from: game.t, opened: L ? since(x.age, sent) : (sent + Date.now()) / 2 - x.age * 1000 - 500, seed: game.seed }
}
function hear(env) { // things around the startups have changed: the game goes on with them, and what the player will feel is told
  const s = S.game, old = s && E.around(s)
  if (!s || !(env?.n > old.n)) return
  const before = E.calamities(s), goods = E.crowd(s).goods
  if (!play('env', env)) return
  const now = E.calamities(s), dearer = E.crowd(s).goods / goods - 1
  for (const c of now) if (!before.some((x) => x.id === c.id)) tell('calamity', c)
  for (const c of before) if (!now.some((x) => x.id === c.id)) tell('over', c)
  if (old.n && Math.abs(dearer) >= 0.05) tell('goods', dearer)
  if (old.n && old.bank.open !== env.bank.open) tell('bank', env.bank.open)
  for (const [city, x] of Object.entries(env.market || {})) { // who shares a city with us: the first thing that is new about it
    const [, , n, name, , first] = x, was = old.market?.[city]
    if (!was || n > was[2]) return tell('rival', { city, n, name })
    if (first !== was[5]) return tell('rival', { city, name, first })
  }
}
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
  if (x.name && S.game) S.game.name = x.name
  if (x.age && L) L.opened = since(x.age, sent)
  if (x.letters) { const n = posted ? S.letters.length : Infinity; posted = true; S.letters = x.letters.filter((l) => !read.has(l.id)); if (S.letters.length > n) tell('letter') } // what was there before the page opened only shows as a number
  if (x.asked) S.asked = x.asked
  for (const k of ['partners', 'fund', 'friends', 'online', 'day']) if (x[k] !== undefined) S[k] = x[k]
  news(x.news); hear(x.env)
  S.off = false; fails = 0
}
let opening = null
export function open() { // this window plays from now on
  const sent = Date.now()
  opening ||= api('/world/open', { method: 'POST', body: { sid } }).then((x) => {
    if (x.version !== VERSION) { S.old = true; if (S.phase === 'loading') S.phase = 'old'; return }
    S.elsewhere = false; S.old = false; S.me = x.me || {}
    if (!x.game) { if (L?.user) forget(); if (L?.user || S.phase !== 'ready') { S.game = null; S.phase = 'none' } return take(x, sent) }
    const n = L ? x.rev - L.base : -1, known = L && L.user === S.user && n >= 0 && n <= L.parts.length && (n ? L.parts[n - 1][2] : L.first) === E.mark(x.game)
    if (known) L.acked = x.rev; else adopt(x.game, x, sent) // the same game as here: what the server has not seen yet follows
    take(x, sent)
    S.phase = 'ready'
    nextSync = Date.now() + (known && L.parts.length > n ? 0 : 4000)
    catchUp(); save()
  }).catch((e) => { trouble(e); if (S.phase === 'loading') setTimeout(() => { if (S.phase === 'loading' && S.user) open() }, 4000) }).finally(() => { opening = null; changed() })
  return opening
}
function trouble(e) { S.off = true; nextSync = Date.now() + Math.min(120_000, 8000 * 2 ** Math.min(4, fails++)); if (e?.status === 401) S.phase = 'loading' }
const fitting = (parts) => { let n = 0, size = 0; while (n < parts.length && (!n || size < 60_000)) size += JSON.stringify(parts[n++]).length; return parts.slice(0, n) } // after hours without a connection: not everything at once
export async function sync(last) {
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
    if (x.none) { busy = false; return void open() }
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
export const soon = (e) => { nextSync = Math.min(nextSync, Date.now() + Math.random() * (e?.within || 0) * 1000) } // something has changed for everybody: ask, but not all in the same second

// ---- coming in, opening a startup, ending one ----------------------------------------------------------------------------------------------------
// Who plays: a member's id, or null for a guest. While the sign-in is still being checked (undefined), a member's startup kept in
// this browser goes on already: the server may need a minute to wake up.
let greeted = false // the server knows that this window plays
export function enter(user) {
  const x = stored(), known = L && S.game && S.user === user
  if (user === undefined) { if (!L && x?.game && x.user) wakeUp(x, x.user); return }
  if (!known) {
    Object.assign(S, blank(), { user })
    L = null; greeted = false
    if (x?.game && x.user === user) wakeUp(x, user)
    else if (user && x?.game && !x.user) { wakeUp(x, user); greeted = true; return void saveGuest() }
    else if (!user) S.phase = 'none'
  }
  if (user && !greeted) { greeted = true; open() }
  changed()
}
function wakeUp(x, user) { const { game, ...rest } = x; L = rest; S.user = user; S.game = game; S.phase = 'ready'; catchUp(); save(); changed() }
const fresh = (s, seed) => { S.game = s; S.phase = 'ready'; S.report = null; L = { user: null, by: L?.by || by(), base: 0, acked: 0, first: '', parts: [], log: [], last: 0, from: 0, opened: Date.now(), seed } }
const BY = 'startsy.by'
export const by = (name) => { if (name) sessionStorage.setItem(BY, name); return name || sessionStorage.getItem(BY) || undefined } // who sent them here
export async function start({ biz, name, city, hue }) {
  if (!S.user) {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1
    fresh(E.create({ biz, name, city, hue, seed }), seed)
    save(); changed()
    return
  }
  if (S.game?.over && S.phase === 'ready') { nextSync = 0; await sync() } // the one before must be closed first
  const sent = Date.now(), x = await api('/world/start', { method: 'POST', body: { sid, biz, name, city, hue, by: by() } })
  L = null; adopt(x.game, x, sent); S.report = null; S.letters = []; take(x, sent); S.phase = 'ready'; read.clear()
  save(); changed()
}
async function saveGuest() { // a guest has made an account: the startup comes along
  S.phase = 'ready'; S.wall = false
  const s = S.game, send = (name) => api('/world/start', { method: 'POST', body: { sid, biz: s.biz, name, city: s.city, hue: s.hue, by: L.by, guest: { seed: L.seed, parts: L.parts.slice(0, 6) } } })
  try {
    seal()
    const sent = Date.now(), x = await send(s.name).catch((e) => { if (e.status === 400) return send('My startup'); throw e }) // a name startsy doesn't allow must not cost them everything
    L = null; adopt(x.game, x, sent); take(x, sent); S.saved = true
  } catch (e) {
    if (e.status === 409 || e.status === 400) { forget(); S.game = null; S.phase = 'loading'; open() } else { S.off = true; setTimeout(saveGuest, 5000) }
  }
  if (L?.user) save()
  changed()
}
function finish() { save(); if (S.user) sync(); else S.wall = true }
export async function over(how) { // restart: the startup goes, what you are known for stays. erase: everything goes
  const me = S.game?.me || S.me
  if (S.user) await api('/world/over', { method: 'POST', body: { how } })
  forget()
  Object.assign(S, { game: null, phase: 'none', report: null, letters: [], asked: [], wall: false, me: how === 'erase' ? {} : me })
  changed()
}
export async function rename(name) {
  if (S.user) await api('/world/name', { method: 'POST', body: { name } })
  S.game.name = name; save(); changed()
}

// ---- with other people ------------------------------------------------------------------------------------------------------------------------------
export function openLetter(l) { // a present is unpacked
  const r = play('mail', l)
  if (!r) return null
  read.add(l.id); S.letters = S.letters.filter((x) => x.id !== l.id)
  nextSync = Math.min(nextSync, Date.now() + 4000)
  changed()
  return r
}
export async function cheer(id) { const { letter } = await api('/world/cheer', { method: 'POST', body: { id } }); return S.game && letter ? openLetter(letter) : null }
export async function answerDeal(a, yes) {
  const { letter } = await api('/world/deal/answer', { method: 'POST', body: { id: a.id, yes } })
  S.asked = S.asked.filter((x) => x.id !== a.id)
  if (yes) S.partners = [...S.partners, a.from]
  const r = letter ? openLetter(letter) : null
  changed()
  return r
}
export async function askFund(text) { S.fund = (await api('/world/fund', { method: 'POST', body: { text } })).fund; changed() }
if (import.meta.env.DEV) window.world = { S, play, sync, L: () => L } // for looking into the game on a PC
