// Shared building blocks for every screen (DESIGN.md components).
import { useEffect, useState } from 'react'
import { onApiEvent } from './api'

export function Button({ variant = 'primary', className = '', busy, children, ...props }) {
  const look = {
    primary: 'bg-go text-on-go hover:bg-go-pressed font-display',
    quiet: 'border border-line-strong text-ink hover:bg-raised',
    danger: 'border border-alert/40 text-alert hover:bg-alert hover:text-on-go',
    ghost: 'text-muted hover:text-ink hover:bg-raised',
  }[variant]
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-[background-color,color,transform] duration-150 ease-out-quick active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 ${look} ${className}`}
    >
      {busy ? <Spinner /> : children}
    </button>
  )
}

export const Spinner = () => (
  <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
)

export function Field({ label, error, hint, id, ...props }) {
  const note = error || hint
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium text-soft" htmlFor={id}>{label}</label>
      <input
        id={id}
        {...props}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
        className="w-full rounded-lg border border-line-strong bg-night px-3 py-2.5 text-[15px] text-ink placeholder:text-muted outline-none transition-[border-color,box-shadow] duration-150 focus:border-go focus:shadow-[0_0_0_3px_rgba(0,222,98,0.2)] aria-[invalid=true]:border-alert"
      />
      {note && <p id={`${id}-note`} className={`mt-1.5 text-[13px] ${error ? 'text-alert' : 'text-muted'}`}>{note}</p>}
    </div>
  )
}

export function Avatar({ src, name = '?', size = 40 }) {
  const [broken, setBroken] = useState(false)
  return src && !broken ? (
    <img src={src} alt="" width={size} height={size} onError={() => setBroken(true)} className="shrink-0 rounded-full bg-raised object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-raised font-display text-soft" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>
      {name[0]?.toUpperCase()}
    </span>
  )
}

export const Skeleton = ({ className = '' }) => <div className={`rounded-md bg-raised ${className}`} />

export function ErrorState({ message, onRetry }) {
  return (
    <div className="px-4 py-16 text-center">
      <p className="text-soft">{message}</p>
      {onRetry && <Button variant="quiet" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function EmptyState({ title, children }) {
  return (
    <div className="px-4 py-16 text-center">
      <p className="font-display text-lg text-ink">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  )
}

// "Waking things up" banner while the free server starts, and an offline notice.
export function NetworkBanner() {
  const [slow, setSlow] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const off = onApiEvent((e) => setSlow(e.type === 'slow'))
    const up = () => setOnline(true), down = () => setOnline(false)
    addEventListener('online', up)
    addEventListener('offline', down)
    return () => (off(), removeEventListener('online', up), removeEventListener('offline', down))
  }, [])
  if (online && !slow) return null
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex justify-center p-3">
      <div className="flex items-center gap-3 rounded-full border border-line bg-surface px-4 py-2 text-sm text-soft shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        {online ? <><Spinner /> Waking things up. The first load can take up to a minute.</> : 'You are offline. Check your connection.'}
      </div>
    </div>
  )
}

export function timeAgo(date) {
  const s = Math.max(1, (Date.now() - new Date(date)) / 1000)
  for (const [unit, n] of [['y', 31536000], ['mo', 2592000], ['d', 86400], ['h', 3600], ['m', 60]]) {
    if (s >= n) return `${Math.floor(s / n)}${unit}`
  }
  return 'now'
}
