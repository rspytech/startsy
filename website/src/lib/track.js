// The site's own visit counter, for the admin Insights page. It sends small batches to our own server
// (POST /web/v1/events), never to another company. What it records: pages opened and how long they stayed
// open and how far down people scrolled, presses on buttons marked data-cta, sign-up steps, a few feature uses,
// and error messages people saw. A random visitor number stays in this browser; no cookies, no IP stored.
// Off when the browser asks not to be tracked (Global Privacy Control / Do Not Track) and in the admin's browser.
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { API, getAccessToken } from './api'

const VISITOR = 'startsy.vid'
const SESSION = 'startsy.session'
const OFF = 'startsy.notrack'

const off = () => {
  try { return localStorage.getItem(OFF) === '1' || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' } catch { return true }
}
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))

// Called once the admin signs in: from then on this browser is not counted, even when signed out.
export const stopTrackingThisBrowser = () => { try { localStorage.setItem(OFF, '1') } catch { /* private mode */ } }

function visitor() {
  let v = localStorage.getItem(VISITOR)
  if (!v) localStorage.setItem(VISITOR, (v = rid()))
  return v
}

// Read the moment the page loads: batches go out seconds later, when the address may already have changed.
const landed = (() => {
  try {
    const q = new URLSearchParams(location.search)
    let ref = ''
    try { const h = new URL(document.referrer).hostname; if (h && h !== location.hostname) ref = h } catch { /* no referrer */ }
    return { source: q.get('utm_source') || q.get('ref') || ref, medium: q.get('utm_medium') || '', campaign: q.get('utm_campaign') || '' }
  } catch { return { source: '', medium: '', campaign: '' } }
})()
let checkedLanding = false

// A visit ends after 30 quiet minutes, or when the person comes in through another tagged link.
function session() {
  let s = null
  try { s = JSON.parse(localStorage.getItem(SESSION)) } catch { /* broken value: start again */ }
  const now = Date.now()
  const newLink = !checkedLanding && landed.campaign && s?.campaign !== landed.campaign
  checkedLanding = true
  if (!s || now - s.last > 30 * 60e3 || newLink) s = { id: rid(), ...landed }
  s.last = now
  localStorage.setItem(SESSION, JSON.stringify(s))
  return s
}

// The address behind "Download the Android app": our server counts the download, then hands over the APK.
// The admin's browser is not counted; with Do Not Track the download counts without this browser's number.
export function downloadUrl(from = '') {
  const q = new URLSearchParams({ p: location.pathname })
  if (from) q.set('f', from)
  try {
    if (localStorage.getItem(OFF) === '1') q.set('n', '1')
    else if (!off()) {
      q.set('v', visitor())
      const s = JSON.parse(localStorage.getItem(SESSION) || 'null')
      const src = (s?.source || landed.source || '').replace(/[^\w.-]/g, '').slice(0, 60)
      if (src) q.set('s', src)
    }
  } catch { /* private mode: count it without a number */ }
  return `${API}/app/download?${q}`
}

export function device() {
  const touch = matchMedia('(pointer: coarse)').matches
  if (!touch) return 'desktop'
  return Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet'
}

let queue = []
let timer = null

export function track(name, props, path = location.pathname) {
  if (off()) return
  queue.push({ name, path: String(path).slice(0, 200), at: Date.now(), props })
  if (queue.length >= 20) flush()
  else timer ??= setTimeout(flush, 20_000) // whoever leaves sooner sends the rest on the way out (startPage)
}

export function flush() {
  clearTimeout(timer)
  timer = null
  if (!queue.length || off()) return void (queue = [])
  try {
    const s = session()
    const now = Date.now()
    const events = queue.splice(0, 25).map(({ at, ...e }) => ({ ...e, ago: Math.min(600_000, now - at) }))
    const headers = { 'Content-Type': 'application/json' }
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`
    const body = { visitorId: visitor(), sessionId: s.id, source: s.source.slice(0, 60), medium: s.medium.slice(0, 40), campaign: s.campaign.slice(0, 60), device: device(), events }
    fetch(API + '/events', { method: 'POST', headers, body: JSON.stringify(body), keepalive: true }).catch(() => {})
  } catch { queue = [] }
  if (queue.length) flush()
}

// Error messages, without email addresses, links or @usernames in them.
export function trackError(message, status) {
  const text = String(message || '').replace(/\S+@\S+\.\S+/g, '[email]').replace(/https?:\/\/\S+/g, '[link]').replace(/@[a-z0-9._]+/gi, '@[user]').slice(0, 120)
  if (text) track('error', status ? { message: text, status } : { message: text })
}

// ---------- pages: opened, how long they were on screen, how far down people scrolled ----------
let seenThisPage = new Set()

function startPage(path) {
  seenThisPage = new Set()
  track('view', undefined, path)
  let ms = 0
  let shownAt = document.visibilityState === 'visible' ? Date.now() : null
  let depth = 0
  let left = false
  const onScroll = () => {
    const h = document.documentElement.scrollHeight
    if (h) depth = Math.max(depth, Math.min(100, Math.round(((scrollY + innerHeight) / h) * 100)))
  }
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      if (shownAt) ms += Date.now() - shownAt
      shownAt = null
      flush()
    } else shownAt = Date.now()
  }
  const leave = () => {
    if (left) return
    left = true
    track('leave', { ms: Math.round(ms + (shownAt ? Date.now() - shownAt : 0)), depth }, path)
  }
  const onPageHide = () => { leave(); flush() }
  onScroll()
  addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  addEventListener('pagehide', onPageHide)
  return () => {
    removeEventListener('scroll', onScroll)
    document.removeEventListener('visibilitychange', onVisibility)
    removeEventListener('pagehide', onPageHide)
    leave()
  }
}

export function PageTracker() {
  const { pathname } = useLocation()
  useEffect(() => startPage(pathname), [pathname])
  return null
}

// Ref for a page section: records once per page view that a visitor scrolled it into sight.
export const seenRef = (section) => (el) => {
  if (!el || off() || !('IntersectionObserver' in window)) return
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    io.disconnect()
    if (seenThisPage.has(section)) return
    seenThisPage.add(section)
    track('feature', { name: 'seen', section })
  }, { rootMargin: '0px 0px -30% 0px' })
  io.observe(el)
  return () => io.disconnect()
}

// Any element with data-cta="name" counts its presses, on every page.
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-cta]')
    if (el) track('click', { cta: el.dataset.cta })
  }, true)
  addEventListener('error', (e) => { if (e.message && !/ResizeObserver/.test(e.message)) trackError(`Page error: ${e.message}`) })
}
