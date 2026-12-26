// /admin: for admins only (the server decides). Numbers, Insights (visitor and member behaviour), startsy world and its fund
// (owner only), trackable links, feedback, moderation queue, users, emails (owner only), pinned posts, topics, articles.
// The title is the menu: a tap on it opens the list of all pages (founder, 2026-12-26: never more than two rows of navigation).
import { lazy, Suspense, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { BadgeCheck, ChartNoAxesColumnIncreasing, ChevronDown, Earth, Hash, LayoutDashboard, Link as Chain, Mail, MessageSquareText, Newspaper, Pin, Shield, Smartphone, UsersRound } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fullDate, timeAgo, TYPE_LABEL } from '../../lib/format'
import { Empty, ErrorState, Field, FormError, PostSkeleton, Spinner, useLoad, useTitle } from '../../components/ui'

import FeedbackInbox from './FeedbackInbox'
import { UserDetail, Users } from './Users'

const Insights = lazy(() => import('./Insights'))
const Links = lazy(() => import('./Links'))
const Emails = lazy(() => import('./Emails'))
const AppUpdate = lazy(() => import('./AppUpdate'))
const World = lazy(() => import('./World'))

const OWNER = ['world', 'emails', 'app'] // only the owner sees these
const PAGES = [
  ['', 'Overview', LayoutDashboard], ['insights', 'Insights', ChartNoAxesColumnIncreasing], ['world', 'World', Earth], ['users', 'Users', UsersRound], ['links', 'Links', Chain], ['feedback', 'Feedback', MessageSquareText],
  ['emails', 'Emails', Mail], ['queue', 'Moderation', Shield], ['pinned', 'Pinned', Pin], ['articles', 'Articles', Newspaper], ['topics', 'Topics', Hash], ['app', 'App', Smartphone],
]

export default function Admin() {
  useTitle('Admin')
  const { user } = useAuth()
  const [open, setOpen] = useState(false), at = useLocation().pathname.split('/')[2] || '', pages = PAGES.filter(([to]) => !OWNER.includes(to) || user.isOwner)
  return (
    <>
      <div className="px-4 pt-3">
        <h1><button type="button" aria-expanded={open} aria-controls="admin-pages" onClick={() => setOpen(!open)} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-display text-2xl transition-colors hover:text-go"><span className="sr-only">Admin: </span>{PAGES.find(([to]) => to === at)?.[1] || 'Admin'}<ChevronDown size={20} aria-hidden="true" className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} /></button></h1>
        <nav id="admin-pages" aria-label="Admin" hidden={!open} className="mt-2 border-b border-line pb-3">
          <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map(([to, name, Icon]) => <li key={name}><NavLink to={`/admin${to && `/${to}`}`} end={!to} onClick={() => setOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${isActive ? 'bg-raised text-ink' : 'text-soft hover:bg-surface hover:text-ink'}`}>{({ isActive }) => <><Icon size={18} strokeWidth={1.75} aria-hidden="true" className={isActive ? 'text-go' : 'text-muted'} />{name}</>}</NavLink></li>)}
          </ul>
        </nav>
      </div>
      <Suspense fallback={<div className="flex justify-center py-16"><Spinner /></div>}>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="insights" element={<Insights />} />
        <Route path="links" element={<Links />} />
        <Route path="feedback" element={<FeedbackInbox />} />
        {user.isOwner && <Route path="world/*" element={<World />} />}
        {user.isOwner && <Route path="fund" element={<Navigate to="/admin/world/fund" replace />} />}
        {user.isOwner && <Route path="emails" element={<Emails />} />}
        {user.isOwner && <Route path="app" element={<AppUpdate />} />}
        <Route path="queue" element={<Queue />} />
        <Route path="users" element={<Users />} />
        <Route path="users/:id" element={<UserDetail />} />
        <Route path="pinned" element={<PinnedPosts />} />
        <Route path="articles" element={<Articles />} />
        <Route path="topics" element={<Topics />} />
      </Routes>
      </Suspense>
    </>
  )
}

function Stat({ label, value }) {
  return (
    <div className="border-b border-line py-3 sm:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="tnum mt-1 font-display text-3xl text-ink">{value ?? 0}</dd>
    </div>
  )
}

function Overview() {
  const { data, error, loading, retry } = useLoad(() => api('/admin/metrics'), [])
  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  const u = data.users
  return (
    <div className="px-4 py-5">
      <h2 className="font-display text-lg">Members</h2>
      <dl className="mt-2 grid gap-x-6 sm:grid-cols-4">
        <Stat label="Total" value={u.total} /><Stat label="New this week" value={u.newThisWeek} /><Stat label="Active this week" value={u.weeklyActive} />
        <Stat label="Founders / Builders" value={`${u.byRole.founder || 0} / ${u.byRole.builder || 0}`} />
      </dl>
      <h2 className="mt-8 font-display text-lg">Content</h2>
      <dl className="mt-2 grid gap-x-6 sm:grid-cols-4">
        <Stat label="Posts" value={data.posts.post} /><Stat label="Questions" value={data.posts.question} /><Stat label="Articles" value={data.posts.article} />
        <Stat label="Open reports / hidden" value={`${data.reports.open} / ${data.hiddenPosts}`} />
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        {data.reports.open > 0 && <Link to="/admin/queue" className="btn btn-go">Review {data.reports.open} report{data.reports.open === 1 ? '' : 's'}</Link>}
        {data.openFeedback > 0 && <Link to="/admin/feedback" className="btn btn-quiet">Read {data.openFeedback} open feedback note{data.openFeedback === 1 ? '' : 's'}</Link>}
        <Link to="/admin/insights" className="btn btn-quiet">See how people use the site</Link>
      </div>
    </div>
  )
}

function Decide({ kind, item, onDone }) {
  const [busy, setBusy] = useState(false)
  const act = async (status) => {
    setBusy(true)
    try { await api(`/admin/${kind}/${item.id}/status`, { method: 'POST', body: { status } }); onDone(item.id) } finally { setBusy(false) }
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button className="btn btn-quiet" disabled={busy} onClick={() => act('visible')}>Keep (show)</button>
      <button className="btn btn-danger" disabled={busy} onClick={() => act('removed')}>{kind === 'worlds' ? 'Take the name away' : 'Remove'}</button>
    </div>
  )
}

function Queue() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/queue'), [])
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const drop = (k) => (id) => set({ ...data, [k]: data[k].filter((x) => x.id !== id) })
  const messages = data.messages || []
  const worlds = data.worlds || []
  if (!data.posts.length && !data.comments.length && !messages.length && !worlds.length) return <Empty title="Nothing to review">Reported or auto-hidden content (posts, comments, chat messages, startups in startsy world) will appear here.</Empty>
  const Item = ({ x, kind }) => (
    <li className="border-b border-line px-4 py-4">
      <p className="text-sm text-muted">
        {kind === 'posts' ? TYPE_LABEL[x.type] : kind === 'messages' ? `Chat message in ${x.chat}` : kind === 'worlds' ? 'Startup in startsy world' : 'Comment'} by {x.author ? `@${x.author.username}` : 'unknown'}{x.anonymous && ' (posted anonymously)'} · {timeAgo(x.createdAt)} ·{' '}
        <span className={x.status === 'hidden' ? 'text-alert' : ''}>{x.status}</span>
      </p>
      {x.title && <p className="mt-1 font-display text-lg">{x.title}</p>}
      <p className="mt-1 line-clamp-4 whitespace-pre-line text-soft">{x.body}</p>
      {x.reports?.length > 0 && <p className="mt-2 text-sm text-muted">{x.reports.length} report{x.reports.length === 1 ? '' : 's'}: {x.reports.join('; ')}</p>}
      {['posts', 'worlds'].includes(kind) && <Link to={kind === 'posts' ? `/post/${x.id}` : `/world/s/${x.author?.username}`} className="mt-1 inline-block text-sm text-go hover:underline">Open</Link>}
      <Decide kind={kind} item={x} onDone={drop(kind)} />
    </li>
  )
  return <ul>{data.posts.map((x) => <Item key={x.id} x={x} kind="posts" />)}{data.comments.map((x) => <Item key={x.id} x={x} kind="comments" />)}{messages.map((x) => <Item key={x.id} x={x} kind="messages" />)}{worlds.map((x) => <Item key={x.id} x={x} kind="worlds" />)}</ul>
}

// Pin up to 3 posts above everyone's feed: the weekly prompt threads ("What are you building this week?").
// Write the post from the Community composer first, then pin it here.
function PinnedPosts() {
  const { data, error, loading, retry, set } = useLoad(() => api('/posts?limit=20'), [])
  const [err, setErr] = useState('')
  const toggle = async (p) => {
    setErr('')
    try {
      const r = await api(`/admin/posts/${p.id}/pin`, { method: 'POST', body: { pinned: !p.pinned } })
      set({ ...data, posts: data.posts.map((x) => (x.id === p.id ? { ...x, pinned: r.pinned } : x)) })
    } catch (e) { setErr(e.message) }
  }
  return (
    <div>
      <p className="border-b border-line px-4 py-3 text-sm text-muted">Write the weekly prompt in the <Link to="/home" className="underline">Community composer</Link>, then pin it here. Up to 3 posts show above everyone's feed.</p>
      {err && <div className="px-4 pt-3"><FormError>{err}</FormError></div>}
      {loading ? <PostSkeleton count={2} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.posts.length === 0 ? <Empty title="No posts yet" /> : (
        <ul>
          {data.posts.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/post/${p.id}`} className="line-clamp-2 text-ink hover:text-go">{p.title || p.body || 'Photo'}</Link>
                <p className="text-sm text-muted">{TYPE_LABEL[p.type]} · {p.author ? `@${p.author.username}` : 'Anonymous'} · {timeAgo(p.createdAt)}</p>
              </div>
              <button className={`btn btn-quiet ${p.pinned ? 'text-go' : ''}`} onClick={() => toggle(p)} aria-pressed={p.pinned}>
                {p.pinned ? <><Pin size={16} aria-hidden="true" />Pinned</> : 'Pin'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Articles() {
  const { data, error, loading, retry, set } = useLoad(() => api('/posts?type=article&limit=20'), [])
  const toggle = async (p) => {
    const r = await api(`/admin/posts/${p.id}/official`, { method: 'POST', body: { isOfficial: !p.isOfficial } })
    set({ ...data, posts: data.posts.map((x) => (x.id === p.id ? { ...x, isOfficial: r.isOfficial } : x)) })
  }
  return (
    <div>
      <p className="border-b border-line px-4 py-3 text-sm text-muted">Write an official article from the <Link to="/home" className="underline">Community composer</Link> (Article, tick "Official startsy article"). Mark or unmark members' articles below.</p>
      {loading ? <PostSkeleton count={2} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.posts.length === 0 ? <Empty title="No articles yet" /> : (
        <ul>
          {data.posts.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/blog/${p.slug}`} className="font-display text-ink hover:text-go">{p.title}</Link>
                <p className="text-sm text-muted">{p.author ? `@${p.author.username}` : ''} · {fullDate(p.createdAt)}</p>
              </div>
              <button className={`btn ${p.isOfficial ? 'btn-quiet text-go' : 'btn-quiet'}`} onClick={() => toggle(p)} aria-pressed={p.isOfficial}>
                {p.isOfficial ? <><BadgeCheck size={16} aria-hidden="true" />Official</> : 'Mark official'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Topics() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/topics'), [])
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const add = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      const { topic } = await api('/admin/topics', { method: 'POST', body: { name: name.trim(), order: data.topics.length } })
      set({ topics: [...data.topics, topic] })
      setName('')
    } catch (e2) { setErr(e2.message) }
  }
  const toggle = async (t) => {
    const { topic } = await api(`/admin/topics/${t.slug}`, { method: 'PATCH', body: { active: !t.active } })
    set({ topics: data.topics.map((x) => (x.slug === t.slug ? topic : x)) })
  }
  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  return (
    <div>
      <ul>
        {data.topics.map((t) => (
          <li key={t.slug} className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className={t.active ? 'text-ink' : 'text-muted line-through'}>{t.name}</span>
            <button className="btn btn-quiet" onClick={() => toggle(t)}>{t.active ? 'Switch off' : 'Switch on'}</button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-end gap-2 px-4 py-4">
        <Field label="New topic" className="flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
        <button className="btn btn-go" disabled={name.trim().length < 2}>Add</button>
      </form>
      <div className="px-4"><FormError>{err}</FormError></div>
    </div>
  )
}
