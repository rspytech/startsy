// Talks to the website's server (web-backend). The short login token lives only in memory; the refresh token
// is kept in this browser so people stay signed in. A 401 triggers one refresh, then a retry.
/* global __API__ */
export const API = (import.meta.env.VITE_API_URL || __API__).replace(/\/$/, '') + '/web/v1'
const REFRESH_KEY = 'startsy.web.refresh'

let accessToken = null
let onChange = () => {}
export const onSent = (fn) => { onChange = fn } // told the address after anything but a read (lib/auth.jsx)
let refreshing = null
const listeners = new Set()
export const getAccessToken = () => accessToken
export const onAuthLost = (fn) => (listeners.add(fn), () => listeners.delete(fn))

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export const tokens = {
  user: null, // your own profile, when the server sent it along with the tokens
  get hasRefresh() { return !!localStorage.getItem(REFRESH_KEY) },
  set({ accessToken: a, refreshToken: r, user = null }) {
    accessToken = a
    tokens.user = user
    if (r) localStorage.setItem(REFRESH_KEY, r)
  },
  clear() {
    accessToken = null
    localStorage.removeItem(REFRESH_KEY)
  },
  refreshToken: () => localStorage.getItem(REFRESH_KEY),
}

async function send(path, { method = 'GET', body, form, auth = true } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(API + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) })
}

export async function refresh() {
  const rt = tokens.refreshToken()
  if (!rt) return false
  refreshing ??= send('/auth/refresh', { method: 'POST', body: { refreshToken: rt }, auth: false })
    .then(async (res) => {
      if (res.ok) return tokens.set(await res.json()), true
      if (res.status === 401) tokens.clear()
      return false
    })
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0))
  return refreshing
}

export async function api(path, opts = {}) {
  let res
  try {
    if (opts.auth !== false && !accessToken && tokens.hasRefresh) await refresh()
    res = await send(path, opts)
    if (res.status === 401 && opts.auth !== false && tokens.hasRefresh) {
      if (await refresh()) res = await send(path, opts)
    }
  } catch {
    throw new ApiError(0, navigator.onLine ? 'We could not reach startsy. Try again in a moment.' : "You're offline. Check your connection.")
  }
  let data = null
  try { data = await res.json() } catch { /* empty body */ }
  if (res.status === 401 && opts.auth !== false) listeners.forEach((fn) => fn())
  if (opts.method && opts.method !== 'GET') onChange(path)
  if (!res.ok) throw new ApiError(res.status, data?.error || 'Something went wrong. Please try again.')
  return data
}

// Wakes the server early (free hosting sleeps when idle). onSlow fires if it takes more than 2.5 s.
let wakePromise = null
export function wake(onSlow) {
  const timer = setTimeout(() => onSlow?.(true), 2500)
  wakePromise ??= fetch(API + '/health').then((r) => r.ok).catch(() => false)
  return wakePromise.finally(() => { clearTimeout(timer); onSlow?.(false) })
}
