// Small shared pieces: logo, avatar, form field, loading / empty / error states, the wake-up and offline notices.
import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react'
import { wake } from '../lib/api'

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
    return <img src={user.avatarUrl} alt="" width={size} height={size} style={style} className="shrink-0 rounded-full object-cover bg-raised" loading="lazy" />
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

export const FormError = ({ children }) =>
  children ? (
    <p role="alert" className="flex items-start gap-2 rounded-lg border border-alert/40 px-3 py-2.5 text-sm text-alert">
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  ) : null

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

export const ErrorState = ({ error, onRetry }) => (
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

export function useLoad(fn, deps) {
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    setState((s) => ({ ...s, loading: true, error: null }))
    fn().then((data) => live && setState({ loading: false, data, error: null }), (error) => live && setState({ loading: false, data: null, error }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n])
  return { ...state, retry: () => setN((x) => x + 1), set: (data) => setState((s) => ({ ...s, data })) }
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} · startsy` : "startsy: the network for India's first-time founders" }, [title])
}
