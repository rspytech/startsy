// /notifications: comments, replies, upvotes and moderation notes. Opening the page marks them read.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowBigUp, Info, MessageCircle, Reply, Sparkles } from 'lucide-react'
import { api } from '../../lib/api'
import { timeAgo } from '../../lib/format'
import { Avatar, Empty, ErrorState, PostSkeleton, useLoad, useTitle } from '../../components/ui'

const ICON = { comment: MessageCircle, reply: Reply, upvote: ArrowBigUp, moderation: Info, welcome: Sparkles }

function sentence(n) {
  const who = n.actor ? n.actor.name || n.actor.username : 'Someone'
  const on = n.postTitle ? `: "${n.postTitle}"` : ''
  switch (n.type) {
    case 'comment': return `${who} commented on your post${on}`
    case 'reply': return `${who} replied to your comment${on}`
    case 'upvote': return `${who} upvoted your post${on}`
    default: return n.text
  }
}

export default function Notifications() {
  useTitle('Notifications')
  const { data, error, loading, retry } = useLoad(() => api('/notifications'), [])
  useEffect(() => {
    if (data?.unread) api('/notifications/read', { method: 'POST', body: {} }).catch(() => {})
  }, [data])
  return (
    <>
      <h1 className="border-b border-line px-4 py-4 font-display text-2xl">Notifications</h1>
      {loading ? <PostSkeleton count={4} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.notifications.length === 0 ? (
        <Empty title="Nothing yet">When people comment on or upvote your posts, you'll see it here.</Empty>
      ) : (
        <ul>
          {data.notifications.map((n) => {
            const Icon = ICON[n.type] || Info
            const body = (
              <div className={`flex gap-3 border-b border-line px-4 py-4 ${n.read ? '' : 'bg-surface'}`}>
                {n.actor ? <Avatar user={n.actor} size={36} /> : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-muted"><Icon size={17} aria-hidden="true" /></span>}
                <div className="min-w-0 flex-1">
                  <p className="text-soft">{sentence(n)}</p>
                  <p className="mt-0.5 text-sm text-muted">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-go" aria-label="Unread" />}
              </div>
            )
            return <li key={n.id}>{n.postId ? <Link to={`/post/${n.postId}`} className="block hover:bg-surface">{body}</Link> : body}</li>
          })}
        </ul>
      )}
    </>
  )
}
