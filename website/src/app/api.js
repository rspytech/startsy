// The web app's only door to the Startsy server. Same endpoints and rules as the Android app.
// - adds the login token, refreshes it once on 401, then logs out
// - times out (the free server can take ~1 minute to wake), retries GETs once
// - reports "waking up" so the UI can show it instead of a blank screen
export const API_URL = import.meta.env?.VITE_API_URL || 'https://startsy.onrender.com'

const KEY_ACCESS = 'startsy.access'
const KEY_REFRESH = 'startsy.refresh'

export const tokens = {
  get access() { return localStorage.getItem(KEY_ACCESS) },
  get refresh() { return localStorage.getItem(KEY_REFRESH) },
  set({ accessToken, refreshToken }) {
    if (accessToken) localStorage.setItem(KEY_ACCESS, accessToken)
    if (refreshToken) localStorage.setItem(KEY_REFRESH, refreshToken)
  },
  clear() {
    localStorage.removeItem(KEY_ACCESS)
    localStorage.removeItem(KEY_REFRESH)
  },
}

// Small pub/sub so the shell can show "waking up" and react to logout.
const listeners = new Set()
export const onApiEvent = (fn) => (listeners.add(fn), () => listeners.delete(fn))
const emit = (e) => listeners.forEach((fn) => fn(e))

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const SLOW_MS = 3000
const TIMEOUT_MS = 75000

async function send(path, { method = 'GET', body, form, auth = true } = {}) {
  const headers = {}
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const ctrl = new AbortController()
  const timeout = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  const slow = setTimeout(() => emit({ type: 'slow' }), SLOW_MS)
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: ctrl.signal,
    })
    const data = await res.json().catch(() => ({}))
    return { res, data }
  } finally {
    clearTimeout(timeout)
    clearTimeout(slow)
    emit({ type: 'done' })
  }
}

let refreshing = null
async function refreshAccess() {
  if (!tokens.refresh) return false
  refreshing ??= send('/api/refreshToken', { method: 'POST', body: { refreshToken: tokens.refresh }, auth: false })
    .then(({ res, data }) => (res.ok && data.accessToken ? (tokens.set(data), true) : false))
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null)))
  return refreshing
}

export async function api(path, opts = {}) {
  let attempt = 0
  for (;;) {
    try {
      let { res, data } = await send(path, opts)
      if (res.status === 401 && opts.auth !== false && (await refreshAccess())) {
        ;({ res, data } = await send(path, opts))
      }
      if (res.status === 401 && opts.auth !== false) {
        tokens.clear()
        emit({ type: 'logout' })
      }
      if (!res.ok) throw new ApiError(res.status, data.message || 'Something went wrong')
      return data
    } catch (err) {
      if (err instanceof ApiError) throw err
      // Network error or timeout: retry reads once, never writes (could double-post).
      if ((opts.method ?? 'GET') === 'GET' && attempt++ === 0) continue
      throw new ApiError(0, navigator.onLine ? 'Could not reach Startsy. Try again.' : 'You are offline.')
    }
  }
}

// Wake the free server early (called on page load); never throws.
export const wakeServer = () => fetch(`${API_URL}/health`).catch(() => {})

// Reads the login token's public part: { _id, userName, role, status (profile complete), isInvestorVerified }.
export function tokenUser(token = tokens.access) {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}
