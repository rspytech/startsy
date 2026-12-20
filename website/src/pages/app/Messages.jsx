// /messages: your chats, newest first, kept current by live updates. "New message" picks someone you follow
// each other with; "New group" opens /messages/new-group.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, PenSquare, Users } from 'lucide-react'
import { api } from '../../lib/api'
import { get } from '../../lib/seen'
import { useLive } from '../../lib/live'
import { timeAgo } from '../../lib/format'
import ContactPicker from '../../components/ContactPicker'
import GroupIcon from '../../components/GroupIcon'
import { Avatar, Empty, ErrorState, FormError, PostSkeleton, useLoad, useTitle } from '../../components/ui'

// The line under a chat's name. One-to-one chats only say "You:" (the row already names the other person).
function preview(m, group) {
  if (!m) return 'No messages yet'
  if (m.kind === 'system') return m.body
  const who = m.senderName && (group || m.isMine) ? `${m.senderName}: ` : ''
  return `${who}${m.kind === 'deleted' ? 'Message deleted' : m.body}`
}

export default function Messages() {
  useTitle('Messages')
  const navigate = useNavigate()
  const { data, error, loading, retry, set } = useLoad('/chats')
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [startError, setStartError] = useState('')
  // Any change to any of your chats: load the list again (quietly, keeping what is on screen).
  useLive(['message', 'message:update', 'chat', 'chat:removed', 'read', 'resync'], () => get('/chats').then(set).catch(() => {}))

  async function start(u) {
    setBusy(true)
    setStartError('')
    try {
      const { chat } = await api('/chats/direct', { method: 'POST', body: { username: u.username } })
      navigate(`/messages/${chat.id}`)
    } catch (e) {
      setStartError(e.message)
      setBusy(false)
    }
  }

  if (picking)
    return (
      <>
        <header className="flex items-center gap-2 border-b border-line px-2 py-3">
          <button className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Back to messages" onClick={() => setPicking(false)}><ArrowLeft size={20} aria-hidden="true" /></button>
          <h1 className="font-display text-xl">New message</h1>
        </header>
        {startError && <div className="px-4 pt-3"><FormError>{startError}</FormError></div>}
        <ContactPicker onPick={start} busy={busy} />
      </>
    )

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4">
        <h1 className="font-display text-2xl">Messages</h1>
        <div className="flex gap-2">
          <Link to="/messages/new-group" className="btn btn-quiet min-h-10 px-4"><Users size={16} aria-hidden="true" />New group</Link>
          <button className="btn btn-go min-h-10 px-4" onClick={() => setPicking(true)}><PenSquare size={16} aria-hidden="true" />New message</button>
        </div>
      </header>
      {loading ? <PostSkeleton count={3} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.chats.length === 0 ? (
        <Empty title="No chats yet">Follow people you want to talk to. Once they follow you back, you can message them or start a group.</Empty>
      ) : (
        <ul aria-label="Chats">
          {data.chats.map((c) => (
            <li key={c.id}>
              <Link to={`/messages/${c.id}`} className={`flex items-center gap-3 border-b border-line px-4 py-3.5 hover:bg-surface ${c.unread ? 'bg-surface' : ''}`}>
                {c.type === 'group' ? <GroupIcon /> : <Avatar user={c.other} size={44} />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={`truncate ${c.unread ? 'font-medium text-ink' : 'text-ink'}`}>{c.name}</p>
                    <span className="shrink-0 text-xs text-muted">{timeAgo(c.lastMessageAt)}</span>
                  </div>
                  <p className={`truncate text-sm ${c.unread ? 'text-soft' : 'text-muted'}`}>{preview(c.lastMessage, c.type === 'group')}</p>
                </div>
                {c.unread && <span className="size-2.5 shrink-0 rounded-full bg-go" aria-label="Unread" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
