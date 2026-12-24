// /home: the Community. A first-login checklist and people to follow for new members, posts an admin pinned
// (the weekly prompt threads), the composer, filters and the feed.
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { api } from '../../lib/api'
import { getHome } from '../../lib/seen'
import { useAuth } from '../../lib/auth'
import { timeAgo } from '../../lib/format'
import RoleTag from '../../components/RoleTag'
import { useFeed, useTopics } from '../../lib/useFeed'
import Composer from '../../components/Composer'
import FeedList from '../../components/FeedList'
import PostCard from '../../components/PostCard'
import WorldCard from '../../components/WorldCard'
import { Avatar, Empty, Select, useLoad, useTitle } from '../../components/ui'

const FILTERS = [['', 'All'], ['post', 'Posts'], ['question', 'Questions'], ['article', 'Articles']]

// The four first steps, ticked off as they are done (checked on the server). Hidden once all are done or closed.
function Checklist({ user, onIntro, onAsk, onClose }) {
  const list = useLoad('/me/checklist')
  const steps = list.data?.steps
  if (!steps || list.data.done) return null
  const items = [
    ['profile', 'Add a photo or a short bio', <Link key="p" className="btn btn-quiet !min-h-9 text-sm" to={`/u/${user.username}`}>Complete profile</Link>],
    ['introduced', 'Introduce yourself', <button key="i" data-cta="checklist_intro" className="btn btn-go !min-h-9 text-sm" onClick={onIntro}>Write intro</button>],
    ['followed', `Follow 3 people (${Math.min(list.data.following, 3)} of 3)`, <a key="f" data-cta="checklist_follow" className="btn btn-quiet !min-h-9 text-sm" href="#people">See suggestions</a>],
    ['asked', 'Ask your first question', <button key="a" data-cta="checklist_ask" className="btn btn-quiet !min-h-9 text-sm" onClick={onAsk}>Ask</button>],
  ]
  const done = items.filter(([k]) => steps[k]).length
  return (
    <section aria-labelledby="welcome" className="relative border-b border-line bg-surface px-4 py-5">
      <button onClick={onClose} aria-label="Hide the checklist" className="absolute right-2 top-2 grid size-10 place-items-center text-muted hover:text-ink"><X size={18} /></button>
      <h2 id="welcome" className="font-display text-xl text-ink">Welcome, {user.name.split(' ')[0]}.</h2>
      <p className="tnum mt-1 text-soft">Get started: {done} of 4 done.</p>
      <ul className="mt-4 flex flex-col gap-3">
        {items.map(([k, label, action]) => (
          <li key={k} className="flex items-center justify-between gap-3">
            <span className={`flex items-center gap-2.5 ${steps[k] ? 'text-muted line-through' : 'text-ink'}`}>
              <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${steps[k] ? 'border-go bg-go text-on-go' : 'border-line-strong'}`} aria-hidden="true">{steps[k] && <Check size={13} strokeWidth={3} />}</span>
              {label}<span className="sr-only">{steps[k] ? ' (done)' : ''}</span>
            </span>
            {!steps[k] && action}
          </li>
        ))}
      </ul>
    </section>
  )
}

// People to follow: same college or city, or the other role. Follow right here.
function Suggested() {
  const list = useLoad('/users/suggested')
  const [followed, setFollowed] = useState({})
  const people = list.data?.people || []
  if (!people.length) return null
  const follow = async (u) => {
    setFollowed((f) => ({ ...f, [u.username]: true }))
    try { await api(`/users/${u.username}/follow`, { method: 'POST' }) } catch { setFollowed((f) => ({ ...f, [u.username]: false })) }
  }
  return (
    <section id="people" aria-labelledby="people-title" className="border-b border-line px-4 py-5">
      <h2 id="people-title" className="font-display text-lg text-ink">People you may want to know</h2>
      <ul className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
        {people.map((u) => (
          <li key={u.id} className="flex w-44 shrink-0 snap-start flex-col rounded-xl border border-line bg-surface p-3">
            <Link to={`/u/${u.username}`} className="flex flex-1 flex-col gap-2">
              <Avatar user={u} size={44} />
              <span className="truncate font-medium text-ink">{u.name || u.username}</span>
              <span className="truncate text-xs text-muted"><RoleTag user={u} />{u.place ? ` · ${u.place}` : ''}</span>
              {u.line && <span className="line-clamp-2 text-sm text-soft">{u.line}</span>}
            </Link>
            <button className={`btn mt-3 !min-h-9 text-sm ${followed[u.username] ? 'btn-quiet' : 'btn-go'}`} disabled={followed[u.username]} onClick={() => follow(u)}>
              {followed[u.username] ? 'Following' : 'Follow'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

// New members' first posts and questions nobody has answered yet. A first reply is what makes a newcomer stay.
function Waiting() {
  const list = useLoad('/posts/waiting')
  const posts = list.data?.posts || []
  if (!posts.length) return null
  return (
    <section aria-labelledby="waiting-title" className="border-b border-line px-4 py-5">
      <h2 id="waiting-title" className="font-display text-lg text-ink">Waiting for a reply</h2>
      <p className="mt-1 text-sm text-muted">New members and open questions. A quick reply goes a long way.</p>
      <ul className="mt-3 flex flex-col">
        {posts.map((p) => (
          <li key={p.id}>
            <Link to={`/post/${p.id}`} data-cta="waiting_reply" className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-surface">
              {p.author ? <Avatar user={p.author} size={32} /> : <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong text-xs text-muted" aria-hidden="true">?</span>}
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-muted">
                  {p.author ? p.author.name || p.author.username : 'Anonymous'} · {p.type === 'question' ? 'asked' : 'new here'} · {timeAgo(p.createdAt)}
                </span>
                <span className="line-clamp-2 text-soft">{p.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Posts an admin pinned (at most 3), above the feed when no filter is on.
function Pinned({ topics }) {
  const list = useLoad('/posts/pinned')
  const names = Object.fromEntries(topics.map((t) => [t.slug, t.name]))
  const posts = list.data?.posts || []
  if (!posts.length) return null
  return <div className="border-b border-line-strong">{posts.map((p) => <PostCard key={p.id} post={p} topics={names} onChange={() => list.retry()} onRemoved={() => list.retry()} />)}</div>
}

export default function Home() {
  useTitle('Community')
  const { user } = useAuth()
  const topics = useTopics()
  const [params, setParams] = useSearchParams()
  const type = params.get('type') || ''
  const topic = params.get('topic') || ''
  const sort = params.get('sort') === 'top' ? 'top' : 'latest'
  const following = params.get('following') === '1' ? '1' : '' // only people you follow
  const [welcome, setWelcome] = useState(params.get('welcome') === '1' || !localStorage.getItem('startsy.welcomed'))
  const filtered = !!(type || topic || following || sort === 'top')
  const [preset, setPreset] = useState(null)
  const [posted, setPosted] = useState(0) // re-checks the checklist after a post
  const query = useMemo(() => new URLSearchParams(Object.entries({ type, topic, sort, following }).filter(([, v]) => v)).toString(), [type, topic, sort, following])
  useState(() => getHome(query, welcome)) // once, before the parts below ask for their own piece
  const feed = useFeed(query)

  const setFilter = (k, v) => {
    const next = new URLSearchParams(params)
    next.delete('welcome')
    v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }
  const closeWelcome = () => { localStorage.setItem('startsy.welcomed', '1'); setWelcome(false) }
  const intro = () => {
    const place = user.college || user.city
    const bits = [
      `Hi, I'm ${user.name}${place ? ` from ${place}` : ''}`,
      user.founder?.startupName && `I'm building ${user.founder.startupName}${user.founder.oneLiner ? `: ${user.founder.oneLiner.replace(/\.$/, '')}` : ''}`,
      user.builder?.skills?.length && `I can help with ${user.builder.skills.join(', ')}`,
    ].filter(Boolean)
    const founder = user.roles?.includes('founder')
    const builder = user.roles?.includes('builder')
    const endings = [
      ...(founder ? ['find a co-founder', 'find people to build with', 'get feedback on my idea'] : []),
      ...(builder ? ['join a startup', 'work on real products', 'meet founders'] : []),
      'learn from people doing the same',
    ]
    setPreset({ type: 'post', body: `${bits.join('. ')}.\n\nI'm here to `, endings })
  }

  return (
    <>
      <h1 className="sr-only">Community</h1>
      <WorldCard />
      {welcome && <Checklist key={posted} user={user} onIntro={intro} onAsk={() => setPreset({ type: 'question', title: '' })} onClose={closeWelcome} />}
      {welcome && <Suggested />}
      <Composer topics={topics} preset={preset} onPosted={(p) => { setPosted((n) => n + 1); if (!following && (!type || type === p.type)) feed.prepend(p) }} />
      <div className="sticky top-14 z-10 border-b border-line bg-night/95 px-4 py-3 lg:top-0">
        <div className="flex items-center gap-1.5 overflow-x-auto" role="group" aria-label="Show">
          {FILTERS.map(([v, l]) => <button key={l} className="chip shrink-0" aria-pressed={type === v} onClick={() => setFilter('type', v)}>{l}</button>)}
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <Select small label="Topic" className="min-w-0 flex-1 sm:flex-none" value={topic} onChange={(v) => setFilter('topic', v)}
            options={[{ value: '', label: 'All topics' }, ...topics.map((t) => ({ value: t.slug, label: t.name }))]} />
          {/* Next to the dropdowns so it always fits on a phone (the chip row above scrolls sideways). */}
          <button className="chip !min-h-9 shrink-0" aria-pressed={!!following} onClick={() => setFilter('following', following ? '' : '1')}>Following</button>
          <Select small label="Sort" value={sort === 'top' ? 'top' : 'latest'} onChange={(v) => setFilter('sort', v === 'top' ? 'top' : '')}
            options={[{ value: 'latest', label: 'Latest' }, { value: 'top', label: 'Top this week' }]} />
        </div>
      </div>
      {!filtered && <Pinned topics={topics} />}
      <FeedList feed={feed} topics={topics} insert={!following && <><Waiting />{!welcome && <Suggested />}</>} empty={
        <Empty title={type || topic || following ? 'Nothing here yet' : 'The Community is quiet'}
          action={following
            ? <a className="btn btn-go" href="#people" onClick={() => setWelcome(true)}>Find people to follow</a>
            : <button className="btn btn-go" onClick={() => { setFilter('type', ''); setPreset({ type: type === 'question' ? 'question' : 'post', title: '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{type === 'question' ? 'Ask a question' : 'Write the first post'}</button>}>
          {following ? 'Posts from people you follow show here.' : sort === 'top' ? 'Nothing upvoted this week yet.' : 'Start the conversation.'}
        </Empty>
      } />
    </>
  )
}
