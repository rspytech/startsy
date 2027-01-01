// startsy world: who builds where in India. The founders come from the server, looked up once a minute at most. The startups run by
// the game itself (one in every city, always marked as such) are worked out here, so the map is full from the first day on.
import { useEffect, useSyncExternalStore } from 'react'
import { calm, counts, valueOf } from '../../../web-backend/src/world/engine.js'
import { rivalsAt } from '../../../web-backend/src/world/rivals.js'
import { thing } from '../../../web-backend/src/world/life.js'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { S, mine } from './store'

const subs = new Set()
let made = null, asked = 0
let gone = [] // the startups of the game that somebody has bought
const rivals = () => rivalsAt(S.day).filter((r) => !gone.includes(r.id) && r.id !== S.game?.from && !S.garage.some((x) => x.from === r.id)) // without those they have bought
function build(x) { // { cities: { id: { n, top: [cards, the most valuable first], same: { business: how many share the customers } } }, players, online, news }
  if (x) gone = x.gone || []
  const cities = Object.fromEntries(Object.entries(x?.cities || {}).map(([id, c]) => [id, { n: c.n, top: [...c.top], same: { ...c.same }, life: c.life }]))
  for (const r of rivals()) { const c = (cities[r.city] ||= { n: 0, top: [], same: {} }); c.n++; c.top.push(r); if (counts(r.stage)) c.same[r.biz] = (c.same[r.biz] || 0) + 1 }
  for (const c of Object.values(cities)) { c.top.sort((a, b) => b.value - a.value); if (!x) c.same = null } // before the server has answered nobody knows who else is there
  made = { cities, gone, signs: x?.signs || {}, players: x?.players || 0, online: x?.online || 0, news: x?.news || [], real: !!x }
  subs.forEach((f) => f())
}
const look = () => { if (Date.now() - asked < 60_000) return; asked = Date.now(); api('/world/map', S.user ? {} : { auth: false }).then(build, () => { asked = Date.now() - 45_000 }) }
export const lookAgain = () => { asked = 0; Object.keys(towns).forEach((id) => delete towns[id]); build(null); look() } // the player runs another company now
const subscribe = (f) => (subs.add(f), () => subs.delete(f))
export function useMap() {
  if (!made) build(null)
  useEffect(() => { look(); const t = setInterval(() => !document.hidden && look(), 20_000); return () => clearInterval(t) }, [])
  return useSyncExternalStore(subscribe, () => made)
}
// Who stands in one city, the most valuable first. The three best are on the map anyway; for everybody else the server is asked once, when
// the city is opened, and not again within two minutes, however often somebody comes back. You are always there as you are right now.
const towns = {}, FRESH = 120_000
const enter = (id) => {
  const old = towns[id]
  if (old && Date.now() - old.at < FRESH) return
  towns[id] = { ...old, at: Date.now() }
  api(`/world/town?city=${id}`, S.user ? {} : { auth: false }).then((x) => { towns[id] = { at: Date.now(), list: x.list, things: x.things, more: x.more }; subs.forEach((f) => f()) }, () => { towns[id].at -= FRESH - 15_000 })
}
export function useTown(id) {
  const map = useMap(), known = useSyncExternalStore(subscribe, () => towns[id]?.list), s = S.game
  useEffect(() => enter(id), [id])
  const own = rivals().find((r) => r.city === id), list = [...(known ? [...known, ...(own ? [own] : [])] : map.cities[id]?.top || [])].filter((c) => c.id !== S.id)
  if (s && !s.over && s.at.includes(id)) list.push({ id: S.id || 'me', name: s.name, biz: s.biz, hue: s.hue, stage: s.stage, value: valueOf(s), mine: true, branch: s.city !== id }) // a branch is smaller than the house it comes from
  return list.sort((a, b) => b.value - a.value)
}
// What founders own in a city, the dearest first (art/city.js): yours as they are right now, everybody else's as the server knew them.
export function useThings(id) {
  const username = useAuth().user?.username, known = useSyncExternalStore(subscribe, () => towns[id]?.things), yours = (mine()?.things || []).filter((x) => x[1] === id).sort((a, b) => b[3] - a[3])
  useEffect(() => enter(id), [id])
  return [...yours.map(([what, , hue]) => ({ what, hue, id: S.user || 'me', username, mine: true })), ...(known || []).filter((x) => x[2] !== S.user).map(([what, hue, who, username, name]) => ({ what, hue, id: who, username, name }))]
}
// The dearest thing in every city, for the map of India: { city: [what, hue, id, username, yours] }. Yours count as they are right now.
export function useFinest() {
  const username = useAuth().user?.username, { cities } = useMap(), yours = mine()?.things, out = {}
  for (const [id, c] of Object.entries(cities)) if (c.life && c.life[2] !== S.user) out[id] = c.life
  for (const [what, city, hue] of yours || []) if (!out[city] || thing(what).price > thing(out[city][0]).price) out[city] = [what, hue, S.user, username, true]
  return out
}
export const useOnly = (id, what) => { const x = useSyncExternalStore(subscribe, () => towns[id]); return !!x?.things && ![...x.things, ...(x.more || [])].some((y) => y[0] === what && y[2] !== S.user) } // nobody else has one there
export const useMore = (id) => (useSyncExternalStore(subscribe, () => towns[id]?.more) || []).filter((x) => x[2] !== S.user).map(([what, hue, who, username, name]) => ({ what, hue, id: who, username, name })) // what found no place in the picture
// The neighbours who stand in your street: the biggest ones in your city, without yourself.
export const nearby = (map, city, me) => (map.cities[city]?.top || []).filter((c) => c.id !== me).slice(0, 4)
export const toOwner = (go, city, o) => (o.mine ? go('/world/life', { state: { see: `${city}:${o.what}` } }) : go(pathOf(o))) // from something somebody owns in that city
export const pathOf = (c) => (c.of ? `/world/s/${c.username || c.id.split('-')[0]}?c=${c.of}` : `/world/s/${c.username || c.id}`) // of: which one of the companies that wait while their founder plays another one
// Which part of a city buys from you: more dots turn white with every step, never all at once.
export const reach = (s) => { const k = Math.min(0.95, Math.max(0.08, Math.log10(1 + calm(s).served / 60) / 4.6)); return Object.fromEntries(s.at.map((id, i) => [id, i ? k * 0.8 : k])) }
