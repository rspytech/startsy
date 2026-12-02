import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MessageCircle, Settings as SettingsIcon } from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../auth'
import { track } from '../track'
import { Avatar, Button, EmptyState, ErrorState, Skeleton } from '../ui'
import PostCard from '../components/PostCard'

export default function Profile() {
  const { user } = useAuth()
  const id = useParams().id || user._id
  const isMe = id === user._id
  const [state, setState] = useState({ data: null, status: '', error: '' })
  const [busy, setBusy] = useState(false)

  const load = () => {
    setState((s) => ({ ...s, error: '' }))
    api(`/api/getUsersProfiles/${id}`).then(
      (d) => setState({ data: d.data, status: d.status, completion: d.profileCompletion, error: '' }),
      (e) => setState({ data: null, status: '', error: e.message }),
    )
  }
  useEffect(load, [id])

  const follow = async () => {
    setBusy(true)
    try {
      const following = state.status !== 'Follow'
      await api(`/connections/${following ? 'unfollowUser' : 'followUser'}/${id}`, { method: 'POST' })
      track(following ? 'unfollow' : 'follow')
      load()
    } catch (e) {
      setState((s) => ({ ...s, error: e.message }))
    }
    setBusy(false)
  }

  const { data: p, status, completion, error } = state
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!p) {
    return (
      <div className="p-4" aria-busy="true">
        <div className="flex items-center gap-4"><Skeleton className="size-20 rounded-full" /><div className="space-y-2"><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-24" /></div></div>
        <Skeleton className="mt-6 h-4 w-full" /><Skeleton className="mt-2 h-4 w-2/3" />
      </div>
    )
  }

  const u = p.user_id || {}
  const facts = [p.nameOfStartup && `Building ${p.nameOfStartup}`, p.goal, p.investorType, p.tagline, p.skills && `Skills: ${p.skills}`, p.education].filter(Boolean)
  return (
    <section aria-label="Profile">
      <div className="border-b border-line p-4">
        <div className="flex items-center gap-4">
          <Avatar src={u.profilePhoto} name={u.userName} size={72} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-2xl text-ink">{p.fullName || u.userName}</h1>
            <p className="text-sm text-muted">@{u.userName} · {u.role}</p>
          </div>
          {isMe && <Link to="/settings" aria-label="Settings" className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink"><SettingsIcon size={20} strokeWidth={1.75} /></Link>}
        </div>
        {facts.length > 0 && <ul className="mt-4 space-y-1 text-[15px] text-soft">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
        <p className="mt-4 flex gap-5 text-sm text-muted">
          <span><b className="font-medium tabular-nums text-ink">{u.followers?.length ?? 0}</b> followers</span>
          <span><b className="font-medium tabular-nums text-ink">{u.following?.length ?? 0}</b> following</span>
          {isMe && completion != null && <span><b className="font-medium tabular-nums text-ink">{completion}%</b> profile complete</span>}
        </p>
        {isMe && (
          <div className="mt-4 flex gap-2">
            <Link to="/profile/edit" className="rounded-lg border border-line-strong px-4 py-2.5 text-sm text-ink hover:bg-raised">Edit profile</Link>
            {u.role === 'Founder' && <Link to="/jobs" className="rounded-lg border border-line-strong px-4 py-2.5 text-sm text-ink hover:bg-raised">Your job posts</Link>}
          </div>
        )}
        {!isMe && (
          <div className="mt-4 flex gap-2">
            <Button variant={status === 'Follow' ? 'primary' : 'quiet'} busy={busy} onClick={follow}>
              {status === 'Follow' ? 'Follow' : status === 'Pending Request' ? 'Requested' : 'Following'}
            </Button>
            {status === 'Followed' && <Link to={`/chat/individual/${id}`} className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2.5 text-sm text-ink hover:bg-raised"><MessageCircle size={16} strokeWidth={1.75} />Message</Link>}
          </div>
        )}
      </div>
      {p.posts?.length ? [...p.posts].reverse().map((post) => <PostCard key={post._id} post={{ ...post, user_id: u }} />)
        : <EmptyState title="No posts yet">{isMe ? <Link to="/create" className="text-go hover:underline">Share your first update</Link> : null}</EmptyState>}
    </section>
  )
}
