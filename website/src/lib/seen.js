// What each page showed last, kept while the site is open. Going back to a page shows it at once, and a quiet request
// brings it up to date (useLoad in components/ui.jsx, useFeed). Nothing is stored on the device.
import { api } from './api'

export const FRESH_MS = 5000 // younger than this, no request at all
const seen = new Map() // address -> { at, data }
const pending = new Map() // address -> { p, old }: the request on its way, so two parts of a page share one

export const peek = (path) => seen.get(path)
export const isFresh = (path, ms = FRESH_MS) => Date.now() - (seen.get(path)?.at || 0) < ms
export const keep = (path, data, at = Date.now()) => { seen.set(path, { at, data }) }
// Still shown, but asked again: everything, or only the addresses that start with `under`. An answer already on its way may
// be from before the change, so it is shown and not kept.
export const age = (under = '') => {
  seen.forEach((v, path) => { if (path.startsWith(under)) v.at = 0 })
  pending.forEach((r, path) => { if (path.startsWith(under)) { r.old = true; pending.delete(path) } })
}
export const forgetAll = () => { age(); seen.clear() }

// Called after everything you send. Votes, read marks and messages change little, and the game only its own pages; anything
// else (a post, a follow, your profile) can show in many places, so nothing old is shown again.
const SMALL = /\/(vote|read|messages)$|^\/(messages|reports|events|game|play|auth)\b/
export const changed = (path, body) => {
  if (path === '/world/ideas/read' || body?.dry) return // only asked, nothing done
  if (path.startsWith('/world')) age('/world')
  else if (SMALL.test(path)) age()
  else forgetAll()
}

function track(path, request) {
  const r = { old: false }
  r.p = request.then((data) => { if (!r.old) keep(path, data); return data }).finally(() => { if (pending.get(path) === r) pending.delete(path) })
  pending.set(path, r)
  r.p.catch(() => {})
  return r.p
}

export const get = (path) => pending.get(path)?.p || track(path, api(path))

// The whole Community page in one request. Its parts ask for their own address as usual and find it on its way here.
// If the server can't answer it, each part is asked for by itself.
export function getHome(query, checklist) {
  const parts = { [`/posts?${query}`]: 'feed', '/topics': 'topics', '/posts/pinned': 'pinned', '/posts/waiting': 'waiting', '/users/suggested': 'suggested', '/me/unread': 'unread', '/world/card': 'world', ...(checklist && { '/me/checklist': 'checklist' }) }
  const paths = Object.keys(parts)
  if (paths.every((p) => isFresh(p) || pending.has(p))) return
  const all = api(`/home?${query}${checklist ? `${query && '&'}checklist=1` : ''}`)
  for (const p of paths) track(p, all.then((d) => d[parts[p]] ?? api(p), () => api(p)))
}
