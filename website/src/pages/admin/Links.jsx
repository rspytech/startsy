// Admin -> Links: make a trackable (UTM) link, name it, copy it, and see how many people it brings.
import { useState } from 'react'
import { Check, ChevronDown, Copy } from 'lucide-react'
import { api } from '../../lib/api'
import { fullDate, timeAgo } from '../../lib/format'
import { Empty, ErrorState, Field, FormError, PostSkeleton, Select, Spinner, useLoad } from '../../components/ui'

const SOURCES = [['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp'], ['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['reddit', 'Reddit'], ['email', 'Email'], ['poster', 'Poster or QR code'], ['', 'Somewhere else']]
const PAGES = [['/', 'Home page'], ['/signup', 'Sign-up'], ['/blog', 'Blog'], ['custom', 'Another page']]
const fmt = (n) => Number(n || 0).toLocaleString('en-IN')
const sourceLabel = (s) => SOURCES.find(([k]) => k && k === s)?.[1] || s

function CopyButton({ text }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    } catch { window.prompt('Copy this link:', text) }
  }
  return <button type="button" className="btn btn-quiet" onClick={copy}>{done ? <><Check size={16} className="text-go" aria-hidden="true" />Copied</> : <><Copy size={16} aria-hidden="true" />Copy link</>}</button>
}

function NewLink({ onMade }) {
  const [f, setF] = useState({ name: '', place: 'instagram', source: '', medium: '', page: '/', path: '/' })
  const [state, setState] = useState({ busy: false, error: '', made: null })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    setState({ busy: true, error: '', made: null })
    // People paste the whole address: keep only the page.
    const path = (f.page === 'custom' ? f.path.trim().replace(/^https?:\/\/(www\.)?startsy\.in/i, '').split(/[?#]/)[0] : f.page) || '/'
    try {
      const { link } = await api('/admin/links', { method: 'POST', body: { name: f.name.trim(), source: f.place || f.source, medium: f.medium, path } })
      onMade(link)
      setState({ busy: false, error: '', made: link })
      setF({ ...f, name: '' })
    } catch (err) { setState({ busy: false, error: err.message, made: null }) }
  }
  return (
    <form onSubmit={submit} className="border-b border-line px-4 py-5" noValidate>
      <h2 className="font-display text-lg">New link</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Name" placeholder="Insta bio, December" value={f.name} onChange={set('name')} maxLength={60} />
        <div className="flex flex-col gap-1.5">
          <span aria-hidden="true" className="text-[0.8125rem] font-medium text-soft">Where will you post it?</span>
          <Select label="Where will you post it?" value={f.place} onChange={(place) => setF({ ...f, place })} options={SOURCES.map(([value, label]) => ({ value, label }))} />
        </div>
        {!f.place && <Field label="Name of the place" placeholder="college-newsletter" value={f.source} onChange={set('source')} maxLength={60} />}
        <div className="flex flex-col gap-1.5">
          <span aria-hidden="true" className="text-[0.8125rem] font-medium text-soft">Page it opens</span>
          <Select label="Page it opens" value={f.page} onChange={(page) => setF({ ...f, page })} options={PAGES.map(([value, label]) => ({ value, label }))} />
        </div>
        {f.page === 'custom' && <Field label="Page address" placeholder="/blog/my-article" value={f.path} onChange={set('path')} maxLength={200} />}
        <Field label="Kind of post (optional)" placeholder="bio, story, ad" value={f.medium} onChange={set('medium')} maxLength={40} />
      </div>
      <div className="mt-4"><FormError>{state.error}</FormError></div>
      <button className="btn btn-go mt-1" disabled={state.busy || f.name.trim().length < 2 || (!f.place && !f.source.trim())}>{state.busy ? 'Making…' : 'Make link'}</button>
      {state.made && (
        <div role="status" className="rise mt-4 rounded-xl border border-go/50 bg-surface p-4">
          <p className="text-sm text-muted">{state.made.name} is ready. Share this address:</p>
          <p className="my-3 break-all text-ink">{state.made.url}</p>
          <CopyButton text={state.made.url} />
        </div>
      )}
    </form>
  )
}

// The last 30 days, one bar a day.
function Days({ id }) {
  const { data, error, loading, retry } = useLoad(() => api(`/admin/links/${id}`), [id])
  if (loading) return <div className="flex justify-center py-8"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  const max = Math.max(1, ...data.daily.map((d) => d.visitors))
  const day = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  const devices = [['phone', 'Phone'], ['tablet', 'Tablet'], ['desktop', 'Computer']].filter(([k]) => data.devices[k])
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">Unique people per day, last 30 days (most in a day: <span className="tnum text-soft">{fmt(max === 1 && !data.daily.some((d) => d.visitors) ? 0 : max)}</span>)</p>
      <div className="mt-2 flex h-24 items-end gap-0.5 border-b border-line-strong" role="img" aria-label={`People per day: ${data.daily.filter((d) => d.visitors).map((d) => `${day(d.date)} ${d.visitors}`).join(', ') || 'none yet'}`}>
        {data.daily.map((d) => (
          <div key={d.date} title={`${day(d.date)}: ${d.visitors}`} className="group flex h-full flex-1 items-end hover:bg-white/5">
            <div className="w-full rounded-t-sm bg-go" style={{ height: d.visitors ? `${Math.max(4, (d.visitors / max) * 100)}%` : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted"><span>{day(data.daily[0].date)}</span><span>Today</span></div>
      {devices.length > 0 && <p className="mt-3 text-sm text-muted">{devices.map(([k, l]) => `${l} ${fmt(data.devices[k])}`).join(' · ')}</p>}
    </div>
  )
}

function Row({ l, onRemove }) {
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState('')
  const remove = async () => {
    if (!window.confirm(`Take "${l.name}" off this list? The link keeps working, but you won't see its numbers any more.`)) return
    try { await api(`/admin/links/${l.id}`, { method: 'DELETE' }); onRemove(l.id) } catch (e) { setErr(e.message) }
  }
  return (
    <li className="border-b border-line px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words font-medium text-ink">{l.name}</p>
          <p className="text-sm text-muted">{sourceLabel(l.source)}{l.medium && `, ${l.medium}`} · opens {l.path === '/' ? 'the home page' : l.path} · made {fullDate(l.createdAt)}</p>
        </div>
        <CopyButton text={l.url} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
        {[['Unique people', l.visitors], ['Visits in total', l.visits], ['Pressed Join or Log in', l.pressed], ['New members', l.joined]].map(([label, n]) => (
          <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="tnum text-xl font-medium text-ink">{fmt(n)}</dd></div>
        ))}
      </dl>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 text-sm">
        <button className="inline-flex min-h-11 items-center gap-1 text-soft hover:text-ink" aria-expanded={open} onClick={() => setOpen(!open)}>Day by day<ChevronDown size={16} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
        <button className="min-h-11 text-muted hover:text-alert" onClick={remove}>Remove</button>
        <span className="text-muted">{l.lastAt ? `Last opened ${timeAgo(l.lastAt)}` : 'Not opened yet'}</span>
      </div>
      <FormError>{err}</FormError>
      {open && <><p className="break-all text-sm text-muted">{l.url}</p><Days id={l.id} /></>}
    </li>
  )
}

export default function Links() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/links'), [])
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  return (
    <div>
      <NewLink onMade={(link) => set({ ...data, links: [link, ...data.links] })} />
      {data.links.length === 0 ? <Empty title="No links yet">Make one for each place you post, so you know which one brings people.</Empty> : (
        <>
          <div className="border-b border-line px-4 py-5">
            <p className="text-sm text-muted">Unique people from all your links</p>
            <p className="tnum text-3xl font-medium text-ink">{fmt(data.uniquePeople)}</p>
            <p className="mt-1 text-sm text-muted">Someone who opens two links, or one link twice, counts once here.</p>
          </div>
          <p className="border-b border-line px-4 py-3 text-sm text-muted">Numbers cover the last {data.keepDays} days. A person is counted per browser, so opening a link in Instagram and later in Chrome counts as two. Your own presses aren't counted: browsers where an admin signed in are left out.</p>
          <ul>{data.links.map((l) => <Row key={l.id} l={l} onRemove={(id) => set({ ...data, links: data.links.filter((x) => x.id !== id) })} />)}</ul>
        </>
      )}
    </div>
  )
}
