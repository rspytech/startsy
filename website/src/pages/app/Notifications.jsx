// /notifications: comments, replies, upvotes, new followers, HQ and startsy world news and moderation notes. Opening the page marks them read.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowBigUp, Briefcase, Globe, Info, MessageCircle, Reply, Rocket, Sparkles, UserPlus } from 'lucide-react'
import { api } from '../../lib/api'
import { keep } from '../../lib/seen'
import { timeAgo } from '../../lib/format'
import { Avatar, Empty, ErrorState, PostSkeleton, useLoad, useTitle } from '../../components/ui'

const ICON = { comment: MessageCircle, reply: Reply, upvote: ArrowBigUp, moderation: Info, welcome: Sparkles, follow: UserPlus, hq_shipped: Rocket }
const WORLD = { world_invite: '/world', world_crown: '/world/ranks', world_rival: '/world/marketing/customers', world_team: '/world/admin' } // the others are questions: they wait in the inbox
const worldLink = (n) => (n.type === 'world_fund' ? (n.actor ? '/admin/world/fund' : '/world') : WORLD[n.type] || '/world/friends') // with somebody's name, a fund notice is a pitch to the owner
const hqLink = (n) => (n.itemId ? `/hq/${n.hqId}/items/${n.itemId}` : n.type === 'hq_invite' ? '/hq' : n.type === 'hq_added' ? `/hq/${n.hqId}/team` : null)

function sentence(n) {
  const who = n.actor ? n.actor.name || n.actor.username : 'Someone'
  const on = n.postTitle ? `: "${n.postTitle}"` : ''
  switch (n.type) {
    case 'comment': return `${who} commented on your post${on}`
    case 'reply': return `${who} replied to your comment${on}`
    case 'upvote': return `${who} upvoted your post${on}`
    case 'follow': return `${who} started following you`
    default: return n.text
  }
}

export default function Notifications() {
  useTitle('Notifications')
  const { data, error, loading, retry } = useLoad('/notifications')
  useEffect(() => {
    if (!data?.unread) return
    const read = { unread: 0, notifications: data.notifications.map((n) => ({ ...n, read: true })) }
    api('/notifications/read', { method: 'POST', body: {} }).then(() => keep('/notifications', read, 1)).catch(() => {}) // next time without the dots
  }, [data])
  return (
    <>
      <h1 className="border-b border-line px-4 py-4 font-display text-2xl">Notifications</h1>
      {loading ? <PostSkeleton count={4} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.notifications.length === 0 ? (
        <Empty title="Nothing yet">When people follow you, or comment on or upvote your posts, you'll see it here.</Empty>
      ) : (
        <ul>
          {data.notifications.map((n, i) => {
            const Icon = ICON[n.type] || (n.type.startsWith('hq_') ? Briefcase : n.type.startsWith('world_') ? Globe : Info)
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
            const to = n.postId ? `/post/${n.postId}` : n.type === 'follow' && n.actor ? `/u/${n.actor.username}` : n.hqId ? hqLink(n) : n.type.startsWith('world_') ? worldLink(n) : null
            return <li key={n.id} className="stagger" style={{ '--i': Math.min(i, 8) }}>{to ? <Link to={to} className="block hover:bg-surface">{body}</Link> : body}</li>
          })}
        </ul>
      )}
    </>
  )
}
