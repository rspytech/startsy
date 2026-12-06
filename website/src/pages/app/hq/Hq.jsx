// One HQ (docs/hq/DESIGN.md): header, then tabs Overview · Items · Team · Ship Log · Reports (founder) · Chat.
// Someone removed from the team is sent back to /hq at once (the server sends "hq:removed").
import { useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Copy, MessageCircle, Share2 } from 'lucide-react'
import { api } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { useLive } from '../../../lib/live'
import { STAGES, fullDate, timeAgo } from '../../../lib/format'
import { HqLogo, ProgressBar } from '../../../components/HqCard'
import { Avatar, Empty, ErrorState, Field, FormError, PostSkeleton, Select, useLoad, useTitle } from '../../../components/ui'
import { ItemRow, STATUS } from './parts'

export default function Hq() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, error, loading, retry } = useLoad(() => api(`/hq/${id}`), [id])
  useTitle(data?.hq.name || 'HQ')
  useLive('hq:removed', (d) => { if (d.hqId === id) navigate('/hq', { replace: true }) })
  if (loading && !data) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const { hq, me } = data
  const tabs = [['', 'Overview'], ['items', 'Items'], ['team', 'Team'], ['shipped', 'Ship Log'], ...(me.canManage ? [['reports', 'Reports']] : [])]
  return (
    <>
      <header className="border-b border-line px-4 pt-4">
        <div className="flex items-center gap-3">
          <HqLogo hq={hq} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl leading-tight">{hq.name}</h1>
            <p className="truncate text-sm text-muted">{[hq.stage && STAGES[hq.stage], `Build Week ${hq.week}`, me.title].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <nav aria-label="HQ" className="-mx-4 mt-3 flex overflow-x-auto px-2">
          {tabs.map(([to, label]) => (
            <NavLink key={to} to={`/hq/${id}${to ? `/${to}` : ''}`} end className={({ isActive }) => `shrink-0 border-b-2 px-3 py-2.5 text-sm ${isActive ? 'border-go text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{label}</NavLink>
          ))}
          {hq.chatId && <Link to={`/messages/${hq.chatId}`} className="flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm text-muted hover:text-ink"><MessageCircle size={15} aria-hidden="true" />Chat</Link>}
        </nav>
      </header>
      <Routes>
        <Route index element={<Overview data={data} reload={retry} />} />
        <Route path="items" element={<Items data={data} />} />
        <Route path="team" element={<Team data={data} reload={retry} />} />
        <Route path="shipped" element={<ShipLog hqId={id} />} />
        {me.canManage && <Route path="reports" element={<Reports hqId={id} />} />}
      </Routes>
    </>
  )
}

function Section({ title, children }) {
  return (
    <section className="border-b border-line py-4">
      <h2 className="px-4 font-display text-lg">{title}</h2>
      {children}
    </section>
  )
}
const Items0 = ({ hqId, items, empty }) => items.length
  ? <ul className="mt-2">{items.map((i) => <ItemRow key={i.id} hqId={hqId} item={i} />)}</ul>
  : <p className="px-4 pt-2 text-sm text-muted">{empty}</p>

function Overview({ data, reload }) {
  const { hq, me, stats } = data
  const [goal, setGoal] = useState(null)
  const [err, setErr] = useState('')
  const saveGoal = async (e) => {
    e.preventDefault()
    setErr('')
    try { await api(`/hq/${hq.id}`, { method: 'PATCH', body: { goal } }); setGoal(null); reload() } catch (x) { setErr(x.message) }
  }
  return (
    <>
      <section className="border-b border-line px-4 py-4">
        <h2 className="text-sm text-muted">Build Week {hq.week} goal</h2>
        {goal === null ? (
          <div className="mt-1 flex items-center gap-3">
            <p className="min-w-0 flex-1 font-display text-lg [overflow-wrap:anywhere]">{hq.goal || (me.canManage ? 'No goal yet. What should the team ship this week?' : 'No goal set for this week.')}</p>
            {me.canManage && <button className="btn btn-quiet shrink-0" onClick={() => setGoal(hq.goal)}>{hq.goal ? 'Edit' : 'Set goal'}</button>}
          </div>
        ) : (
          <form onSubmit={saveGoal} className="mt-2 space-y-3">
            <Field label="This week's goal" value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={140} autoFocus />
            <FormError>{err}</FormError>
            <div className="flex gap-2"><button className="btn btn-go">Save</button><button type="button" className="btn btn-quiet" onClick={() => setGoal(null)}>Cancel</button></div>
          </form>
        )}
        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1"><ProgressBar done={stats.weekShipped} total={stats.weekTotal} /></div>
          <span className="tnum text-sm text-muted">{stats.weekShipped}/{stats.weekTotal} this week</span>
        </div>
        <p className="tnum mt-3 text-sm text-soft"><b className="text-ink">{stats.open}</b> open · <b className="text-ink">{stats.inReview}</b> in review · <b className="text-ink">{stats.shipped}</b> shipped</p>
      </section>
      {data.waitingReview.length > 0 && <Section title={me.canManage ? 'Waiting for your review' : 'Waiting for review'}><Items0 hqId={hq.id} items={data.waitingReview} /></Section>}
      <Section title="Due soon"><Items0 hqId={hq.id} items={data.dueSoon} empty="Nothing with a due date." /></Section>
      <Section title="Latest shipped"><Items0 hqId={hq.id} items={data.latestShipped} empty="Nothing shipped yet. The first one is the hardest." /></Section>
    </>
  )
}

function Items({ data }) {
  const { hq, me, team } = data
  const [mine, setMine] = useState(!me.canManage)
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const q = new URLSearchParams({ ...(mine ? { mine: '1' } : {}), ...(status ? { status } : {}) })
  const list = useLoad(() => api(`/hq/${hq.id}/items?${q}`), [hq.id, mine, status])
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <button className="chip" aria-pressed={mine} onClick={() => setMine(true)}>My items</button>
        <button className="chip" aria-pressed={!mine} onClick={() => setMine(false)}>All</button>
        <Select small label="Status" value={status} onChange={setStatus} options={[{ value: '', label: 'Any status' }, ...Object.entries(STATUS).map(([value, label]) => ({ value, label }))]} />
        {me.canManage && !adding && <button className="btn btn-go ml-auto" onClick={() => setAdding(true)}>New item</button>}
      </div>
      {adding && <NewItem hqId={hq.id} team={team.filter((m) => m.status === 'active')} onDone={(made) => { setAdding(false); if (made) list.retry() }} />}
      {list.loading && !list.data ? <PostSkeleton count={2} /> : list.error ? <ErrorState error={list.error} onRetry={list.retry} /> : list.data.items.length
        ? <ul>{list.data.items.map((i) => <ItemRow key={i.id} hqId={hq.id} item={i} />)}</ul>
        : <Empty title={mine ? 'Nothing assigned to you' : 'No action items yet'}>{me.canManage ? 'Make one with New item and assign it to someone on the team.' : 'When the founder assigns you work, it shows here.'}</Empty>}
    </>
  )
}

function NewItem({ hqId, team, onDone }) {
  const [f, setF] = useState({ title: '', brief: '', dueAt: '', priority: 'normal', assigneeIds: [] })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const toggle = (uid) => setF({ ...f, assigneeIds: f.assigneeIds.includes(uid) ? f.assigneeIds.filter((x) => x !== uid) : [...f.assigneeIds, uid] })
  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await api(`/hq/${hqId}/items`, { method: 'POST', body: { ...f, dueAt: f.dueAt ? new Date(`${f.dueAt}T18:00:00`).toISOString() : null } })
      onDone(true)
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-4 border-b border-line bg-surface px-4 py-4" aria-label="New action item">
      <Field label="What needs doing?" value={f.title} onChange={set('title')} maxLength={140} required autoFocus />
      <Field as="textarea" rows={3} label="Brief (optional)" value={f.brief} onChange={set('brief')} maxLength={2000} />
      <fieldset>
        <legend className="text-[0.8125rem] font-medium text-soft">Assign to</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {team.map((m) => <button type="button" key={m.id} className="chip" aria-pressed={f.assigneeIds.includes(m.id)} onClick={() => toggle(m.id)}>{m.name || m.username}</button>)}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-4">
        <Field type="date" label="Due (optional)" value={f.dueAt} onChange={set('dueAt')} />
        <div className="flex flex-col gap-1.5">
          <span className="text-[0.8125rem] font-medium text-soft">Priority</span>
          <Select label="Priority" value={f.priority} onChange={(v) => setF({ ...f, priority: v })} options={[{ value: 'normal', label: 'Normal' }, { value: 'high', label: 'High' }]} />
        </div>
      </div>
      <FormError>{err}</FormError>
      <div className="flex gap-2"><button className="btn btn-go" disabled={busy}>{busy ? 'Adding…' : 'Add item'}</button><button type="button" className="btn btn-quiet" onClick={() => onDone(false)}>Cancel</button></div>
    </form>
  )
}

function Team({ data, reload }) {
  const { hq, me, team } = data
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [add, setAdd] = useState({ username: '', title: '' })
  const [err, setErr] = useState('')
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(null)
  const run = async (fn) => { setErr(''); try { await fn(); reload() } catch (x) { setErr(x.message) } }
  const invite = (e) => { e.preventDefault(); run(async () => { await api(`/hq/${hq.id}/members`, { method: 'POST', body: { username: add.username.replace(/^@/, ''), title: add.title } }); setAdd({ username: '', title: '' }) }) }
  const makeLink = async () => { setErr(''); try { setLink((await api(`/hq/${hq.id}/invites`, { method: 'POST' })).url) } catch (x) { setErr(x.message) } }
  const copy = async () => { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  const remove = (m) => {
    const self = m.id === user.id
    if (!confirm(self ? `Leave ${hq.name}? You'll lose the team chat too.` : `Remove ${m.name || m.username} from the team? They lose the HQ and the team chat at once.`)) return
    run(async () => { await api(`/hq/${hq.id}/members/${m.id}`, { method: 'DELETE' }); if (self) navigate('/hq', { replace: true }) })
  }
  const saveTitle = (e) => { e.preventDefault(); run(async () => { await api(`/hq/${hq.id}/members/${editing.id}`, { method: 'PATCH', body: { title: editing.title } }); setEditing(null) }) }
  return (
    <>
      {params.get('new') && me.canManage && <p className="mx-4 mt-4 rounded-xl border border-go/40 px-3 py-2.5 text-sm text-soft">Your HQ is ready. Add your team by username, or send them an invite link.</p>}
      <div className="px-4 pt-3"><FormError>{err}</FormError></div>
      {me.canManage && (
        <section className="border-b border-line px-4 py-4" aria-labelledby="add-h">
          <h2 id="add-h" className="font-display text-lg">Add someone</h2>
          <form onSubmit={invite} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label="Username" value={add.username} onChange={(e) => setAdd({ ...add, username: e.target.value })} placeholder="@asha" required autoCapitalize="none" />
            <Field label="Title (optional)" value={add.title} onChange={(e) => setAdd({ ...add, title: e.target.value })} placeholder="Designer" maxLength={40} />
            <button className="btn btn-go">Invite</button>
          </form>
          <div className="mt-4">
            {link ? (
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-lg bg-surface px-3 py-2 text-sm">{link}</code>
                <button className="btn btn-quiet" onClick={copy}>{copied ? <><Check size={16} aria-hidden="true" />Copied</> : <><Copy size={16} aria-hidden="true" />Copy</>}</button>
                {navigator.share && <button className="btn btn-quiet" onClick={() => navigator.share({ title: `Join ${hq.name} on startsy`, url: link }).catch(() => {})}><Share2 size={16} aria-hidden="true" />Share</button>}
              </div>
            ) : <button className="btn btn-quiet" onClick={makeLink}>Make an invite link</button>}
            <p className="mt-2 text-xs text-muted">The link works 10 times and for 7 days. Anyone who has it can join the team.</p>
          </div>
        </section>
      )}
      <ul aria-label="Team">
        {team.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <Avatar user={m} size={40} />
            <div className="min-w-0 flex-1">
              <Link to={`/u/${m.username}`} className="block truncate font-medium text-ink hover:underline">{m.name || m.username}</Link>
              {editing?.id === m.id ? (
                <form onSubmit={saveTitle} className="mt-1 flex gap-2">
                  <input className="field h-9 min-w-0 flex-1" aria-label="Title" value={editing.title} maxLength={40} onChange={(e) => setEditing({ ...editing, title: e.target.value })} autoFocus />
                  <button className="btn btn-go">Save</button>
                </form>
              ) : <p className="truncate text-sm text-muted">{[m.title, m.status === 'invited' && 'Invited', m.permission === 'owner' && 'Founder'].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' · ') || 'Team member'}</p>}
            </div>
            {editing?.id !== m.id && (
              <div className="flex gap-2">
                {me.canManage && <button className="btn btn-quiet" onClick={() => setEditing({ id: m.id, title: m.title || '' })}>Title</button>}
                {m.permission !== 'owner' && (me.canManage || m.id === user.id) && <button className="btn btn-danger" onClick={() => remove(m)}>{m.id === user.id ? 'Leave' : m.status === 'invited' ? 'Cancel' : 'Remove'}</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function ShipLog({ hqId }) {
  const { data, error, loading, retry } = useLoad(() => api(`/hq/${hqId}/shipped`), [hqId])
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  if (!data.items.length) return <Empty title="Nothing shipped yet">Work the founder approves with Ship it lands here, newest first.</Empty>
  return (
    <ol aria-label="Ship Log">
      {data.items.map((i) => (
        <li key={i.id}>
          <Link to={`/hq/${hqId}/items/${i.id}`} className="flex items-start gap-3 border-b border-line px-4 py-3.5 hover:bg-surface">
            <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-go" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink [overflow-wrap:anywhere]">{i.title}</span>
              <span className="block text-sm text-muted">{i.assignees.map((a) => a.name || a.username).join(', ') || 'The team'} · Week {i.week} · <time dateTime={i.shippedAt} title={fullDate(i.shippedAt)}>{timeAgo(i.shippedAt)}</time></span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}

function Reports({ hqId }) {
  const { data, error, loading, retry, set } = useLoad(() => api(`/hq/${hqId}/reports`), [hqId])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const make = async () => {
    setErr(''); setBusy(true)
    try { const { report } = await api(`/hq/${hqId}/reports`, { method: 'POST' }); set({ reports: [report, ...data.reports] }) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-4">
        <p className="min-w-0 flex-1 text-sm text-soft">A summary of the last 7 days: what shipped, what's late, who did what.</p>
        <button className="btn btn-go" onClick={make} disabled={busy}>{busy ? 'Making…' : 'Make a report'}</button>
      </div>
      <div className="px-4 pt-3"><FormError>{err}</FormError></div>
      {data.reports.length ? data.reports.map((r) => <Report key={r.id} r={r} />) : <Empty title="No reports yet">Make one any time. It's saved here so you can compare weeks.</Empty>}
    </>
  )
}

function Report({ r }) {
  const d = r.data
  const List = ({ title, rows, render }) => rows.length > 0 && (
    <div className="mt-3"><h4 className="text-sm font-medium text-soft">{title}</h4><ul className="mt-1 space-y-1 text-sm">{rows.map((x, i) => <li key={i} className="[overflow-wrap:anywhere]">{render(x)}</li>)}</ul></div>
  )
  return (
    <article className="border-b border-line px-4 py-4">
      <h3 className="font-display text-lg">Build Week {r.week}</h3>
      <p className="text-xs text-muted">Made {fullDate(r.generatedAt)}</p>
      {d.goal && <p className="mt-2 text-sm">Goal: {d.goal} <span className={d.goalMet ? 'text-go' : 'text-muted'}>({d.progress.shipped}/{d.progress.total}{d.goalMet ? ', met' : ''})</span></p>}
      <List title="Shipped" rows={d.shipped} render={(x) => <>{x.title} <span className="text-muted">· {x.who}</span></>} />
      <List title="Overdue" rows={d.overdue} render={(x) => <>{x.title} <span className="text-alert">· {x.days} {x.days === 1 ? 'day' : 'days'} late</span> <span className="text-muted">· {x.who}</span></>} />
      <List title="Waiting for review" rows={d.waitingReview} render={(x) => <>{x.title} <span className="text-muted">· {x.who}</span></>} />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[20rem] text-left text-sm">
          <thead className="text-muted"><tr><th className="py-1 font-normal">Person</th><th className="font-normal">Assigned</th><th className="font-normal">Shipped</th><th className="font-normal">Late</th></tr></thead>
          <tbody className="tnum">{d.members.map((m) => <tr key={m.username || m.name} className="border-t border-line"><td className="py-1.5 pr-2">{m.name}{m.title && <span className="text-muted"> · {m.title}</span>}</td><td>{m.assigned}</td><td>{m.shipped}</td><td>{m.overdue}</td></tr>)}</tbody>
        </table>
      </div>
      {!d.shipped.length && !d.overdue.length && !d.waitingReview.length && <p className="mt-2 text-sm text-muted">A quiet week: nothing shipped, late or waiting.</p>}
    </article>
  )
}
