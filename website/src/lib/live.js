// Live chat updates from the website's server (Socket.IO at /web/v1/live). The connection only receives news
// ("new message in chat X"); sending goes through api(). It opens while someone is signed in and the tab is in
// view, and closes after the tab has been hidden for 5 minutes, so the free server can sleep when nobody looks.
// Every time it (re)connects, listeners get a "resync" event so pages can fetch what they missed.
import { useEffect, useRef, useState } from 'react'
import { API, getAccessToken, refresh } from './api'
import { age, get, isFresh, peek } from './seen'

const HIDDEN_CLOSE_MS = 5 * 60_000
const handlers = new Map() // event name -> Set of functions
let socket = null
let hiddenTimer = null
let wanted = false

function fire(name, data) {
  if (name !== 'resync') age(name === 'world' ? '/world' : '') // pages shown before may be out of date now
  handlers.get(name)?.forEach((fn) => fn(data))
}

// A usable login token: refresh only when it is missing or about to run out (refreshing swaps the stored token).
async function freshToken() {
  const t = getAccessToken()
  let exp = 0
  try { exp = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000 } catch { /* no token */ }
  if (exp - Date.now() < 60_000) await refresh()
  return getAccessToken()
}

async function open() {
  if (socket || !wanted) return
  const { io } = await import('socket.io-client')
  if (socket || !wanted) return
  const origin = API.replace(/\/web\/v1$/, '')
  socket = io(origin, {
    path: '/web/v1/live',
    transports: ['websocket'],
    auth: (cb) => freshToken().then((token) => cb({ token }), () => cb({ token: '' })),
    reconnectionDelay: 2000,
    reconnectionDelayMax: 30_000,
  })
  let fails = 0
  // Anything sent while the connection was being made or was down is fetched again by the pages.
  socket.on('connect', () => { fails = 0; fire('resync') })
  // A refused login (token ran out while asleep): try again a few times, more slowly each time.
  socket.on('connect_error', () => { if (!socket?.active && ++fails < 6) setTimeout(() => socket?.connect(), 5000 * fails) })
  socket.onAny((name, data) => fire(name, data))
}

function close() {
  socket?.disconnect()
  socket = null
}

function onVisibility() {
  clearTimeout(hiddenTimer)
  if (document.hidden) hiddenTimer = setTimeout(close, HIDDEN_CLOSE_MS)
  else if (wanted && !socket) open().then(() => fire('resync'))
}

// Called by the sign-in state: true while someone is signed in.
export function setLiveWanted(on) {
  if (on === wanted) return
  wanted = on
  if (on) {
    document.addEventListener('visibilitychange', onVisibility)
    if (!document.hidden) open().catch(() => {})
  } else {
    document.removeEventListener('visibilitychange', onVisibility)
    clearTimeout(hiddenTimer)
    close()
  }
}

// Runs fn for each live event of these names while the component is on screen.
export function useLive(names, fn) {
  const ref = useRef(fn)
  useEffect(() => { ref.current = fn })
  const key = [].concat(names).join(',')
  useEffect(() => {
    const call = (d) => ref.current(d)
    const list = key.split(',')
    for (const n of list) {
      if (!handlers.has(n)) handlers.set(n, new Set())
      handlers.get(n).add(call)
    }
    return () => list.forEach((n) => handlers.get(n)?.delete(call))
  }, [key])
}

// A day has passed in startsy world: the page at `path` looks again, unless something else has already made it do so. The more
// people are there, the wider the server spreads them, so they don't all ask in the same second. A tab in the background
// looks when somebody comes back to it.
export function useNewDay(look, path) {
  const now = useRef(null)
  useEffect(() => { now.current = { look, path } })
  const [day] = useState(() => {
    let timer = null
    const run = () => {
      timer = null
      if (document.hidden) document.addEventListener('visibilitychange', run, { once: true })
      else if (!peek(now.current.path)?.at) now.current.look()
    }
    return {
      passed: (d) => { timer ??= setTimeout(run, Math.random() * (d?.spread || 0)) },
      stop: () => { clearTimeout(timer); timer = null; document.removeEventListener('visibilitychange', run) },
    }
  })
  useLive('world', day.passed)
  useEffect(() => day.stop, [day])
}

// The numbers on the Messages and Notifications tabs: one request when the site opens, then only when live news
// arrives. Going to another page asks again only if the numbers are over ten minutes old.
export function useUnread(on, page) {
  const [n, setN] = useState({ notifications: 0, chats: 0 })
  const timer = useRef(null)
  const load = (ms) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (isFresh('/me/unread', ms)) setN(peek('/me/unread').data)
      else get('/me/unread').then(setN).catch(() => {})
    }, 300)
  }
  useEffect(() => {
    if (on) load(10 * 60_000)
    return () => clearTimeout(timer.current)
  }, [on, page])
  useLive(['message', 'read', 'chat', 'chat:removed', 'notification', 'resync'], () => load(0))
  return n
}
