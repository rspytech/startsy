// Conversations (people you are connected with) and community group chats.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth'
import { Avatar, EmptyState, ErrorState, Skeleton, timeAgo } from '../ui'

export default function Inbox() {
  const { user } = useAuth()
  const [chats, setChats] = useState(null)
  const [groups, setGroups] = useState([])
  const [error, setError] = useState('')

  const load = () => {
    setError('')
    const path = user.role === 'Investor' ? '/investor/getInvestorChatUserList' : '/founder/getFounderChatUserList'
    api(path).then((d) => setChats(Array.isArray(d) ? d : []), (e) => (e instanceof ApiError && e.status === 404 ? setChats([]) : setError(e.message)))
    api('/groupChat/getCommunityGroupChatList').then((d) => setGroups(d.data || []), () => {})
  }
  useEffect(load, [])

  if (error) return <ErrorState message={error} onRetry={load} />
  return (
    <section>
      <h1 className="p-4 pb-2 font-display text-2xl text-ink">Inbox</h1>
      {!chats && <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>}
      {chats?.length === 0 && groups.length === 0 && (
        <EmptyState title="No conversations yet">Follow someone and once they follow you back you can message them</EmptyState>
      )}
      <ul>
        {chats?.map(({ user: u, lastMessage }) => (
          <li key={u._id}>
            <Link to={`/chat/individual/${u._id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 hover:bg-surface">
              <Avatar src={u.profilePhoto} name={u.userName} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ink">{u.userName}</span>
                <span className="block truncate text-[13px] text-muted">{lastMessage?.message || u.role}</span>
              </span>
              {lastMessage?.createdAt && <span className="text-[12px] text-muted">{timeAgo(lastMessage.createdAt)}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {groups.length > 0 && (
        <>
          <h2 className="px-4 pb-1 pt-5 text-sm font-medium text-soft">Communities</h2>
          <ul>
            {groups.map((g) => {
              const c = g.communityId || g
              return (
                <li key={c._id}>
                  <Link to={`/chat/group/${c._id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 hover:bg-surface">
                    <Avatar src={c.groupPhoto} name={c.communityName} />
                    <span className="truncate text-ink">{c.communityName}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
