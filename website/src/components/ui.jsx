// Small shared pieces: logo, avatar, form field, loading / empty / error states, the wake-up and offline notices.
import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Check, ChevronDown, RefreshCw, WifiOff } from 'lucide-react'
import { wake } from '../lib/api'
import { get, isFresh, keep, peek } from '../lib/seen'
import { sized } from '../lib/format'
import { trackError } from '../lib/track'

export const Logo = ({ to = '/', className = '' }) => (
  <Link to={to} className={`inline-flex items-center gap-2 font-display text-xl text-ink ${className}`} aria-label="startsy home">
    <img src="/startsyLogo.svg" alt="" width={28} height={28} />
    startsy
  </Link>
)

export function Avatar({ user, size = 40 }) {
  const initial = (user?.name || user?.username || '?').trim()[0]?.toUpperCase() || '?'
  const style = { width: size, height: size }
  if (user?.avatarUrl)
    return <img {...sized(user.avatarUrl, size)} alt="" width={size} height={size} style={style} className="shrink-0 rounded-full object-cover bg-raised" loading="lazy" />
  return (
    <span aria-hidden="true" style={{ ...style, fontSize: size * 0.42 }} className="inline-grid shrink-0 place-items-center rounded-full bg-raised font-display text-soft">
      {user ? initial : '?'}
    </span>
  )
}

export function Field({ label, hint, error, as = 'input', className = '', ...props }) {
  const id = useId()
  const Tag = as
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[0.8125rem] font-medium text-soft">{label}</label>
      <Tag id={id} className="field" aria-invalid={error ? 'true' : undefined} aria-describedby={error || hint ? `${id}-d` : undefined} {...props} />
      {(error || hint) && (
        <p id={`${id}-d`} className={`text-[0.8125rem] ${error ? 'text-alert' : 'text-muted'}`} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function FormError({ children }) {
  useEffect(() => { if (typeof children === 'string') trackError(children) }, [children]) // for admin Insights
  return children ? (
    <p role="alert" className="flex items-start gap-2 rounded-lg border border-alert/40 px-3 py-2.5 text-sm text-alert">
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  ) : null
}

export function PostSkeleton({ count = 3 }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="border-b border-line px-4 py-5">
          <div className="flex items-center gap-3">
            <div className="skel size-10 rounded-full" />
            <div className="flex-1 space-y-2"><div className="skel h-3 w-32" /><div className="skel h-3 w-20" /></div>
          </div>
          <div className="mt-4 space-y-2"><div className="skel h-3 w-full" /><div className="skel h-3 w-4/5" /></div>
        </div>
      ))}
    </div>
  )
}

export const Empty = ({ title, children, action }) => (
  <div className="px-6 py-14 text-center">
    <p className="font-display text-lg text-ink">{title}</p>
    {children && <p className="mx-auto mt-2 max-w-sm text-muted">{children}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
)

export function ErrorState({ error, onRetry }) {
  useEffect(() => { if (error) trackError(error.message || 'Something went wrong.', error.status) }, [error])
  return (
  <div className="px-6 py-14 text-center" role="alert">
    <p className="font-display text-lg text-ink">{error?.status === 0 ? 'No connection' : 'That did not load'}</p>
    <p className="mx-auto mt-2 max-w-sm text-muted">{error?.message || 'Something went wrong.'}</p>
    {onRetry && (
      <button className="btn btn-quiet mt-5" onClick={onRetry}>
        <RefreshCw size={16} aria-hidden="true" /> Try again
      </button>
    )}
  </div>
  )
}

export const Spinner = ({ label = 'Loading' }) => (
  <span role="status" aria-label={label} className="inline-block size-5 animate-spin rounded-full border-2 border-line-strong border-t-go" />
)

// "Waking up…" while the free server starts, and an offline notice. Shown at the top of every page.
export function StatusBar() {
  const [slow, setSlow] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    wake(setSlow)
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    addEventListener('online', on)
    addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])
  if (!online)
    return (
      <div role="status" className="flex items-center justify-center gap-2 bg-raised px-4 py-2 text-sm text-soft">
        <WifiOff size={15} aria-hidden="true" /> You're offline. We'll reconnect when you're back.
      </div>
    )
  if (slow)
    return (
      <div role="status" className="flex items-center justify-center gap-2.5 bg-surface px-4 py-2 text-sm text-soft">
        <span className="size-1.5 rounded-full bg-go" aria-hidden="true" /> Waking up startsy. This takes up to a minute after a quiet spell.
      </div>
    )
  return null
}

// source: an address ('/chats'), a list of addresses, or a function that loads. With addresses, what was shown last
// appears at once and is brought up to date quietly (lib/seen.js).
export function useLoad(source, deps = [String(source)]) {
  const paths = typeof source === 'function' ? null : [].concat(source)
  const one = (list) => (Array.isArray(source) ? list : list[0])
  const known = () => (paths?.every(peek) ? { loading: false, data: one(paths.map((p) => peek(p).data)), error: null } : null)
  const [state, setState] = useState(() => known() || { loading: true, data: null, error: null })
  const [n, setN] = useState(0)
  const tried = useRef(0)
  useEffect(() => {
    let live = true
    const again = tried.current !== n
    tried.current = n
    const last = known()
    setState((s) => last || { ...s, loading: true, error: null })
    if (last && !again && paths.every((p) => isFresh(p))) return
    ;(paths ? Promise.all(paths.map(get)).then(one) : source()).then(
      (data) => live && setState({ loading: false, data, error: null }),
      // No connection for a moment: keep showing what we have. Gone (404) or not allowed: say so.
      (error) => live && !(last && !(error.status >= 400 && error.status < 500)) && setState({ loading: false, data: null, error }),
    )
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n])
  const set = (data) => {
    if (paths?.length === 1) keep(paths[0], data)
    setState((s) => ({ ...s, data }))
  }
  return { ...state, retry: () => setN((x) => x + 1), set }
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} · startsy` : "startsy: the network for India's first-time founders" }, [title])
}

// Dropdown in startsy's own style (the phone's built-in picker looked out of place). Works with mouse, touch and
// keyboard (arrows, Enter, Escape, typing a letter); opens upwards when there is no room below.
export function Select({ value, onChange, options, label, id, className = '', small = false }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [up, setUp] = useState(false)
  const [right, setRight] = useState(false)
  const btn = useRef(null)
  const list = useRef(null)
  const auto = useId()
  const listId = `${id || auto}-list`
  const current = options.find((o) => o.value === value) || options[0]

  const show = () => {
    const r = btn.current.getBoundingClientRect()
    const need = Math.min(options.length * 44 + 8, 320)
    setUp(innerHeight - r.bottom < need + 16 && r.top > innerHeight - r.bottom)
    setRight(r.left + r.width / 2 > innerWidth / 2) // line the menu up with whichever side keeps it on screen
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const pick = (o) => { setOpen(false); btn.current?.focus(); if (o.value !== value) onChange(o.value) }

  useEffect(() => {
    if (!open) return
    list.current?.focus()
    const away = (e) => { if (!btn.current?.contains(e.target) && !list.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [open, active])

  const keys = (e) => {
    const last = options.length - 1
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(last, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(last) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(options[active]) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); btn.current?.focus() }
    else if (e.key === 'Tab') setOpen(false)
    else if (e.key.length === 1) {
      const i = options.findIndex((o, j) => j > active && o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      const k = i >= 0 ? i : options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (k >= 0) setActive(k)
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button ref={btn} id={id} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={label ? `${label}: ${current?.label}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show() } }}
        className={`field flex items-center justify-between gap-2 text-left ${small ? '!min-h-9 !py-1 text-sm' : ''} ${open ? '!border-go' : ''}`}>
        <span className="truncate">{current?.label}</span>
        <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul ref={list} id={listId} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`${listId}-${active}`} onKeyDown={keys}
          className={`pop-in absolute z-40 max-h-80 max-w-[calc(100vw-2rem)] min-w-full overflow-y-auto overscroll-contain rounded-xl border border-line-strong bg-raised p-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)] outline-none ${right ? 'right-0' : 'left-0'} ${up ? 'bottom-full mb-1.5 origin-bottom' : 'top-full mt-1.5 origin-top'}`}>
          {options.map((o, i) => {
            const on = o.value === value
            return (
              <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={on}
                onPointerEnter={() => setActive(i)} onClick={() => pick(o)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-6 whitespace-nowrap rounded-lg px-3 text-sm transition-colors ${i === active ? 'bg-surface text-ink' : 'text-soft'} ${on ? 'font-medium text-ink' : ''}`}>
                {o.label}
                {on && <Check size={16} className="text-go" aria-hidden="true" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
