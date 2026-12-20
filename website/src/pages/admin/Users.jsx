// Admin -> Users: the member list with search and filters, and one member's page with everything an admin can do.
// What each admin may do is decided on the server (web-backend/src/routes/admin-users.js); buttons only follow it.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fullDate, roleLabel, timeAgo, TYPE_LABEL } from '../../lib/format'
import { Avatar, Empty, ErrorState, Field, FormError, PostSkeleton, useLoad } from '../../components/ui'

const FILTERS = [['all', 'Everyone'], ['founder', 'Founders'], ['builder', 'Builders'], ['admin', 'Admins'], ['quiet', 'Not seen for 2 weeks'], ['unfinished', 'Profile not finished'], ['suspended', 'Suspended']]
const Tag = ({ u }) => (u.status === 'banned' ? <span className="text-alert">Suspended</span> : u.isOwner ? <span className="text-go">Owner</span> : u.isAdmin ? <span className="text-go">Admin</span> : null)

export function Users() {
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const { data, error, loading, retry, set } = useLoad(() => api(`/admin/users?q=${encodeURIComponent(query)}&filter=${filter}`), [query, filter])
  const [more, setMore] = useState({ page: 0, busy: false, error: '' })
  const loadMore = async () => {
    const page = more.page + 1
    setMore({ ...more, busy: true, error: '' })
    try {
      const d = await api(`/admin/users?q=${encodeURIComponent(query)}&filter=${filter}&page=${page}`)
      const seen = new Set(data.users.map((u) => u.id))
      set({ ...d, users: [...data.users, ...d.users.filter((u) => !seen.has(u.id))] })
      setMore({ page, busy: false, error: '' })
    } catch (e) { setMore({ ...more, busy: false, error: e.message }) }
  }
  const restart = () => setMore({ page: 0, busy: false, error: '' })
  return (
    <div>
      <div className="border-b border-line px-4 py-3">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); restart(); setQuery(q) }}>
          <input aria-label="Search users" className="field" placeholder="Name, username or email" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-quiet">Search</button>
        </form>
        <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4" role="group" aria-label="Show">
          {FILTERS.map(([k, l]) => <button key={k} className="chip shrink-0" aria-pressed={filter === k} onClick={() => { restart(); setFilter(k) }}>{l}</button>)}
        </div>
      </div>
      {loading ? <PostSkeleton count={3} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.users.length === 0 ? <Empty title="No one found" /> : (
        <>
          <p className="tnum border-b border-line px-4 py-2 text-sm text-muted">{data.total.toLocaleString('en-IN')} {data.total === 1 ? 'person' : 'people'}</p>
          <ul>
            {data.users.map((u) => (
              <li key={u.id} className="border-b border-line">
                <Link to={`/admin/users/${u.id}`} className="lift flex items-center gap-3 px-4 py-3">
                  <Avatar user={u} size={36} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate text-ink">{u.name || '(no profile yet)'} {u.username && <span className="text-muted">@{u.username}</span>}</p>
                    <p className="truncate text-muted">{u.email} · {roleLabel(u.roles) || 'no role'}</p>
                  </div>
                  <div className="shrink-0 text-right text-sm text-muted">
                    <p><Tag u={u} /></p>
                    <p>{u.lastActiveAt ? `seen ${timeAgo(u.lastActiveAt)}` : ''}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="px-4 py-4">
            <FormError>{more.error}</FormError>
            {data.more && <button className="btn btn-quiet mt-2 w-full" disabled={more.busy} onClick={loadMore}>{more.busy ? 'Loading…' : 'Show more'}</button>}
          </div>
        </>
      )}
    </div>
  )
}

const STATS = [['daysVisited', 'Days here in the last 30'], ['posts', 'Posts'], ['comments', 'Comments'], ['upvotes', 'Upvotes given'], ['followers', 'Followers'], ['following', 'Following'], ['messages', 'Messages sent'], ['feedback', 'Feedback sent']]

// One action: what it does, and its button. A destructive one asks first.
const Action = ({ title, children, button }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 last:border-b-0">
    <div className="min-w-0 flex-1 basis-60"><p className="text-ink">{title}</p><p className="text-sm text-muted">{children}</p></div>
    {button}
  </div>
)

export function UserDetail() {
  const { id } = useParams()
  const { user: me } = useAuth()
  const navigate = useNavigate()
  const { data, error, loading, retry, set } = useLoad(() => api(`/admin/users/${id}`), [id])
  const [state, setState] = useState({ busy: '', error: '', ok: '' })
  const [confirm, setConfirm] = useState('')
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const u = data.user
  const first = u.name?.split(' ')[0] || 'this person'
  const locked = u.id === me.id ? 'This is your own account. Change your profile in Settings.' : u.isOwner ? "The owner's account can't be changed here." : u.isAdmin && !me.isOwner ? 'Only the owner can change another admin.' : ''

  const act = async (name, path, opts, apply, ok) => {
    setState({ busy: name, error: '', ok: '' })
    try {
      const r = await api(`/admin/users/${u.id}${path}`, opts)
      if (apply) set({ ...data, user: { ...u, ...apply(r) } })
      setState({ busy: '', error: '', ok })
      return true
    } catch (e) {
      setState({ busy: '', error: e.message, ok: '' })
      return false
    }
  }
  const setAdmin = (admin) => {
    if (admin && !window.confirm(`Make ${u.name} an admin?\n\nThey will see every member's email, who wrote anonymous posts, Insights and feedback, and can suspend members and remove posts. They can't change admins, delete accounts or send emails.`)) return
    act('admin', '/admin', { method: 'POST', body: { admin } }, (r) => ({ isAdmin: r.isAdmin }), admin ? `${first} is now an admin.` : `${first} is no longer an admin.`)
  }
  const ban = (banned) => {
    if (banned && !window.confirm(`Suspend ${u.name || u.email}? They are signed out and can't log in until you restore them.`)) return
    act('ban', '/ban', { method: 'POST', body: { banned } }, (r) => ({ status: r.status }), banned ? 'Suspended.' : 'Restored.')
  }
  const remove = async (e) => {
    e.preventDefault()
    if (!window.confirm(`Delete ${u.name || u.email} for good? This can't be undone.`)) return
    if (await act('delete', '', { method: 'DELETE', body: { confirm } }, null, '')) navigate('/admin/users', { replace: true })
  }

  return (
    <div className="px-4 pb-10">
      <Link to="/admin/users" className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={16} aria-hidden="true" />All users</Link>
      <div className="mt-4 flex items-center gap-4">
        <Avatar user={u} size={64} />
        <div className="min-w-0">
          <h2 className="truncate font-display text-xl">{u.name || '(no profile yet)'}</h2>
          <p className="truncate text-sm text-muted">{u.username && <Link to={`/u/${u.username}`} className="hover:underline">@{u.username}</Link>} · {roleLabel(u.roles) || 'no role'} <Tag u={u} /></p>
          <a href={`mailto:${u.email}`} className="block truncate text-sm text-soft hover:underline">{u.email}</a>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">
        Joined {fullDate(u.createdAt)}{u.lastActiveAt && `, last seen ${timeAgo(u.lastActiveAt)}`}. {[u.college, u.city].filter(Boolean).join(', ')}
        {data.hqs.length > 0 && <> {data.hqs.map((h) => `${h.owner ? 'Runs' : 'On the team of'} ${h.name}`).join(', ')}.</>}
        {data.awayEmails === 'off' && ' Opted out of "While you were away" emails.'}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(([k, l]) => (
          <div key={k} className="rounded-xl border border-line-strong bg-surface p-3">
            <dt className="text-sm text-muted">{l}</dt>
            <dd className="tnum mt-1 text-xl font-medium text-ink">{data.stats[k].toLocaleString('en-IN')}</dd>
          </div>
        ))}
      </dl>

      {data.recent.length > 0 && (
        <section className="mt-8">
          <h3 className="font-display text-lg">Latest posts</h3>
          <ul className="mt-2">
            {data.recent.map((p) => (
              <li key={p.id} className="border-b border-line py-3 text-sm">
                <Link to={`/post/${p.id}`} className="line-clamp-2 text-soft hover:text-ink">{p.text}</Link>
                <p className="mt-0.5 text-muted">{TYPE_LABEL[p.type]}{p.anonymous && ', posted anonymously'} · {timeAgo(p.createdAt)} · {p.upvotes} upvotes · {p.comments} comments{p.status === 'hidden' && <span className="text-alert"> · hidden</span>}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {locked ? <p className="mt-8 rounded-xl border border-line-strong bg-surface p-4 text-muted">{locked}</p> : (
        <>
          <section className="mt-8">
            <h3 className="font-display text-lg">Account</h3>
            <div className="mt-2" aria-live="polite">{state.ok && <p className="text-sm text-go">{state.ok}</p>}<FormError>{state.error}</FormError></div>
            {me.isOwner && (
              <Action title={u.isAdmin ? 'Admin' : 'Make admin'} button={<button className={`btn ${u.isAdmin ? 'btn-danger' : 'btn-quiet'}`} disabled={!!state.busy} onClick={() => setAdmin(!u.isAdmin)}>{u.isAdmin ? 'Remove admin' : 'Make admin'}</button>}>
                {u.isAdmin ? `${first} can open this admin panel.` : 'Lets them open this admin panel and help you run startsy.'}
              </Action>
            )}
            <Action title="Sign out everywhere" button={<button className="btn btn-quiet" disabled={!!state.busy} onClick={() => act('signout', '/signout', { method: 'POST' }, null, 'Signed out on every device. An open page can keep working for up to 15 minutes.')}>Sign out</button>}>
              Signed in on {data.stats.signIns} {data.stats.signIns === 1 ? 'device' : 'devices'}. They can log in again.
            </Action>
            <Action title={u.status === 'banned' ? 'Restore' : 'Suspend'} button={u.status === 'banned' ? <button className="btn btn-quiet" disabled={!!state.busy} onClick={() => ban(false)}>Restore</button> : <button className="btn btn-danger" disabled={!!state.busy} onClick={() => ban(true)}>Suspend</button>}>
              {u.status === 'banned' ? 'Lets them log in again.' : "Signs them out and blocks log-in. Nothing is deleted, and you can undo it."}
            </Action>
          </section>

          <EditProfile key={u.id} u={u} onSaved={(user) => set({ ...data, user })} />

          {me.isOwner && (
            <section className="mt-10 border-t border-line pt-6">
              <h3 className="font-display text-lg text-alert">Delete account</h3>
              <p className="mt-1 max-w-prose text-sm text-muted">Removes their details, posts, comments, upvotes, follows and messages for good. If they run an HQ, it passes to a teammate, or is deleted when nobody can take it. This can't be undone.</p>
              <form onSubmit={remove} className="mt-4 flex flex-wrap items-end gap-2">
                <Field label={`Type ${u.email} to confirm`} className="min-w-0 flex-1 basis-64" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
                <button className="btn btn-danger" disabled={!!state.busy || confirm.trim().toLowerCase() !== u.email}>{state.busy === 'delete' ? 'Deleting…' : 'Delete'}</button>
              </form>
            </section>
          )}
        </>
      )}
    </div>
  )
}

function EditProfile({ u, onSaved }) {
  const [f, setF] = useState({ name: u.name || '', username: u.username || '', college: u.college || '', city: u.city || '', bio: u.bio || '', founder: u.roles.includes('founder'), builder: u.roles.includes('builder') })
  const [msg, setMsg] = useState({ error: '', ok: '', busy: false })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async (e) => {
    e.preventDefault()
    setMsg({ error: '', ok: '', busy: true })
    const roles = [f.founder && 'founder', f.builder && 'builder'].filter(Boolean)
    const username = f.username.trim().toLowerCase()
    try {
      const r = await api(`/admin/users/${u.id}`, { method: 'PATCH', body: { name: f.name.trim(), college: f.college.trim(), city: f.city.trim(), bio: f.bio.trim(), ...(roles.length ? { roles } : {}), ...(username && username !== u.username ? { username } : {}) } })
      onSaved(r.user)
      setMsg({ error: '', ok: 'Saved.', busy: false })
    } catch (err) { setMsg({ error: err.message, ok: '', busy: false }) }
  }
  return (
    <form onSubmit={save} className="mt-10 border-t border-line pt-6" noValidate>
      <h3 className="font-display text-lg">Edit profile</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Full name" value={f.name} onChange={set('name')} maxLength={60} />
        <Field label="Username" value={f.username} onChange={set('username')} maxLength={24} autoCapitalize="none" />
        <Field label="College" value={f.college} onChange={set('college')} maxLength={100} />
        <Field label="City" value={f.city} onChange={set('city')} maxLength={60} />
        <Field label="Bio" as="textarea" rows={3} className="sm:col-span-2" value={f.bio} onChange={set('bio')} maxLength={500} />
      </div>
      <div className="mt-4 flex flex-wrap gap-5 text-soft">
        {['founder', 'builder'].map((r) => <label key={r} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#00de62]" checked={f[r]} onChange={set(r)} />{r === 'founder' ? 'Founder' : 'Builder'}</label>)}
      </div>
      <div className="mt-4"><FormError>{msg.error}</FormError></div>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn btn-quiet" disabled={msg.busy}>{msg.busy ? 'Saving…' : 'Save profile'}</button>
        {msg.ok && <span role="status" className="text-sm text-go">{msg.ok}</span>}
      </div>
    </form>
  )
}
