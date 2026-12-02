import { useEffect, useState } from 'react'
import { ArrowBigUp } from 'lucide-react'
import { api, tokens } from '../api'
import { useAuth } from '../auth'
import { FEEDBACK_URL } from '../track'
import { Button, Field, Skeleton } from '../ui'
import PostCard from '../components/PostCard'
import { PASSWORD_RULE } from './Signup'

function Section({ title, children }) {
  return (
    <section className="border-b border-line p-4">
      <h2 className="mb-3 font-display text-lg text-ink">{title}</h2>
      {children}
    </section>
  )
}

function ChangePassword() {
  const [f, setF] = useState({ current: '', next: '', confirm: '' })
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!PASSWORD_RULE.test(f.next)) return setMsg({ next: 'At least 8 characters with upper and lower case and a number' })
    if (f.next !== f.confirm) return setMsg({ confirm: 'Passwords do not match' })
    setBusy(true)
    setMsg({})
    try {
      await api('/api/checkCurrentPassword', { method: 'POST', body: { password: f.current } }).catch((err) => { throw Object.assign(err, { field: 'current' }) })
      await api('/api/changePassword', { method: 'POST', body: { newPassword: f.next, confirmPassword: f.confirm } })
      setF({ current: '', next: '', confirm: '' })
      setMsg({ ok: 'Password changed' })
    } catch (err) {
      setMsg({ [err.field || 'form']: err.message })
    }
    setBusy(false)
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <Field id="cur" label="Current password" type="password" autoComplete="current-password" value={f.current} onChange={set('current')} error={msg.current} />
      <Field id="new" label="New password" type="password" autoComplete="new-password" value={f.next} onChange={set('next')} error={msg.next} />
      <Field id="conf" label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} error={msg.confirm} />
      {msg.form && <p className="text-sm text-alert">{msg.form}</p>}
      {msg.ok && <p role="status" className="text-sm text-go">{msg.ok}</p>}
      <Button type="submit" variant="quiet" busy={busy}>Change password</Button>
    </form>
  )
}

function Rating() {
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [done, setDone] = useState('')
  const send = async () => {
    try {
      await api('/test/ratingsController', { method: 'POST', body: { ratingStars: stars, ratingText: text, version: 'web' } })
      setDone('Thanks for the feedback')
    } catch (e) {
      setDone(e.message)
    }
  }
  if (done) return <p role="status" className="text-sm text-soft">{done}</p>
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} of 5`} onClick={() => setStars(n)}
            className={`rounded-lg p-1.5 ${n <= stars ? 'text-go' : 'text-muted hover:text-ink'}`}>
            <ArrowBigUp size={24} strokeWidth={1.75} fill={n <= stars ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
      <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="What should we fix or build next?" aria-label="Feedback"
        className="w-full rounded-lg border border-line-strong bg-night px-3 py-2.5 text-[15px] text-ink placeholder:text-muted outline-none focus:border-go" />
      <Button variant="quiet" disabled={!stars} onClick={send}>Send rating</Button>
    </div>
  )
}

// The admin panel (/admin) reads its login from the "admin" cookie. Shown only when the server's login token says
// isAdmin (the server's admin list: rajaschaudhari); the server checks again on every admin page.
function openAdmin() {
  document.cookie = `admin=${encodeURIComponent(tokens.access)}; path=/; max-age=86400; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
  location.href = '/admin/getUnverifiedInvetsor'
}

export default function Settings() {
  const { user, logout } = useAuth()
  const [saved, setSaved] = useState(null)
  useEffect(() => {
    api('/test/getSavedPost').then((d) => setSaved(d.data || []), () => setSaved([]))
  }, [])
  return (
    <div>
      <h1 className="p-4 pb-0 font-display text-2xl text-ink">Settings</h1>
      <p className="px-4 pb-2 text-sm text-muted">Signed in as @{user.userName}</p>
      {user.isAdmin && (
        <Section title="Admin">
          <p className="mb-3 text-sm text-muted">Investor checks, reported posts, ratings, newsletters and user numbers</p>
          <Button onClick={openAdmin}>Open admin panel</Button>
        </Section>
      )}
      <Section title="Saved posts">
        {!saved && <Skeleton className="h-16" />}
        {saved?.length === 0 && <p className="text-sm text-muted">Posts you save appear here</p>}
        <div className="-mx-4">{saved?.map((p) => <PostCard key={p._id} post={p} saved />)}</div>
      </Section>
      <Section title="Password"><ChangePassword /></Section>
      <Section title="Rate Startsy"><Rating /></Section>
      <section className="flex flex-wrap gap-2 p-4">
        {FEEDBACK_URL && <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line-strong px-4 py-2.5 text-sm text-ink hover:bg-raised">Send feedback</a>}
        <Button variant="danger" onClick={logout}>Log out</Button>
      </section>
    </div>
  )
}
