// /messages/:id: one chat. Messages arrive live; tap a message to delete it (yours) or report it (others').
// Groups have an info panel: members, rename / add / remove (owner), leave (anyone).
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Flag, Info, Send, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { get, peek } from '../../lib/seen'
import { useAuth } from '../../lib/auth'
import { useLive } from '../../lib/live'
import RoleTag from '../../components/RoleTag'
import ContactPicker from '../../components/ContactPicker'
import GroupIcon from '../../components/GroupIcon'
import { Avatar, Empty, ErrorState, Field, FormError, Spinner, useTitle } from '../../components/ui'

const clock = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
const day = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const merge = (list, add) => {
  const byId = new Map(list.map((m) => [m.id, m]))
  for (const m of add) byId.set(m.id, m)
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1))
}

export default function Chat() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: me } = useAuth()
  // What this chat showed last, until the newest messages are here (every chat opens as a new page, see Shell.jsx).
  const [last] = useState(() => peek(`/chats/${id}`) && peek(`/chats/${id}/messages`)?.data)
  const [chat, setChat] = useState(() => (last ? peek(`/chats/${id}`).data.chat : null))
  const [messages, setMessages] = useState(last?.messages || [])
  const [hasMore, setHasMore] = useState(!!last?.hasMore)
  const [error, setError] = useState(null)
  const [panel, setPanel] = useState(false)
  const [selected, setSelected] = useState(null)
  const listRef = useRef(null)
  const current = useRef(id)
  const stick = useRef(true) // keep the view at the newest message unless the reader scrolled up
  useTitle(chat?.name || 'Chat')

  const markRead = useCallback(() => { if (!document.hidden) api(`/chats/${id}/read`, { method: 'POST' }).catch(() => {}) }, [id])

  const load = useCallback(async () => {
    setError(null)
    try {
      const [c, m] = await Promise.all([get(`/chats/${id}`), get(`/chats/${id}/messages`)])
      if (current.current !== id) return // moved on to another chat meanwhile
      setChat(c.chat)
      setMessages((list) => merge(list, m.messages)) // not replace: a live message may have arrived meanwhile
      setHasMore(m.hasMore)
      stick.current = true
      markRead()
    } catch (e) {
      setError(e)
    }
  }, [id, markRead])
  useEffect(() => { current.current = id; load() }, [id, load])

  // Fetch whatever arrived while the live connection was down.
  const catchUp = useCallback(async () => {
    const last = messages.at(-1)
    if (!last) return load()
    try {
      const [m, c] = await Promise.all([api(`/chats/${id}/messages?after=${last.id}`), api(`/chats/${id}`)])
      setMessages((list) => merge(list, m.messages))
      setChat(c.chat)
    } catch (e) {
      if (e.status === 404) navigate('/messages', { replace: true })
    }
  }, [id, messages, load, navigate])

  useLive('message', (d) => { if (d.chatId === id) { setMessages((list) => merge(list, [d.message])); markRead() } })
  useLive('message:update', (d) => { if (d.chatId === id) setMessages((list) => merge(list, [d.message])) })
  useLive('chat', (d) => { if (d.chat.id === id) setChat((c) => ({ ...d.chat, canSend: c?.canSend ?? true })) })
  useLive('chat:removed', (d) => { if (d.chatId === id) navigate('/messages', { replace: true }) })
  useLive('resync', catchUp)

  useLayoutEffect(() => {
    const el = listRef.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages])

  async function older() {
    const el = listRef.current
    const before = el.scrollHeight
    const m = await api(`/chats/${id}/messages?before=${messages[0].id}`)
    stick.current = false
    setMessages((list) => merge(list, m.messages))
    setHasMore(m.hasMore)
    requestAnimationFrame(() => { el.scrollTop = el.scrollHeight - before })
  }

  async function remove(m) {
    if (!confirm('Delete this message for everyone?')) return
    await api(`/messages/${m.id}`, { method: 'DELETE' }).catch((e) => alert(e.message))
    setMessages((list) => merge(list, [{ ...m, status: 'deleted', body: '' }]))
    setSelected(null)
  }

  async function report(m) {
    const reason = prompt('Why are you reporting this message? (optional)')
    if (reason === null) return
    await api('/reports', { method: 'POST', body: { targetType: 'message', targetId: m.id, reason } })
      .then(() => alert('Thanks. The startsy team will look at it.'), (e) => alert(e.message))
    setSelected(null)
  }

  if (error) return error.status === 404 ? <Empty title="Chat not found" action={<Link to="/messages" className="btn btn-quiet">Back to messages</Link>}>You may have left this group, or been removed from it.</Empty> : <ErrorState error={error} onRetry={load} />
  if (!chat) return <div className="grid min-h-[50dvh] place-items-center"><Spinner /></div>
  if (panel) return <GroupPanel chat={chat} me={me} onClose={() => setPanel(false)} onChange={setChat} />

  const group = chat.type === 'group'
  return (
    <div className="flex h-[calc(100dvh-3.5rem-3.5rem-env(safe-area-inset-bottom))] flex-col lg:h-dvh">
      <header className="flex items-center gap-2 border-b border-line px-2 py-2.5">
        <Link to="/messages" className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Back to messages"><ArrowLeft size={20} aria-hidden="true" /></Link>
        {group ? <GroupIcon size={36} /> : <Avatar user={chat.other} size={36} />}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg leading-tight">
            {chat.worldId ? <Link to={`/world/s/${chat.worldId}`} className="hover:underline">{chat.name}</Link> : group || !chat.other ? chat.name : <Link to={`/u/${chat.other.username}`} className="hover:underline">{chat.name}</Link>}
          </h1>
          <p className="truncate text-xs text-muted">{group ? `${chat.members.length} member${chat.members.length === 1 ? '' : 's'}${chat.worldId ? ' · startsy world' : ''}` : chat.other ? `@${chat.other.username}` : ''}</p>
        </div>
        {group && <button className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Group info" onClick={() => setPanel(true)}><Info size={20} aria-hidden="true" /></button>}
      </header>

      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-4" onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }}>
        {hasMore && <div className="mb-3 text-center"><button className="chip" onClick={older}>Load earlier messages</button></div>}
        {messages.length === 0 && <p className="py-10 text-center text-muted">Say hello. Messages here are only seen by the people in this chat.</p>}
        <ol aria-label="Messages" className="space-y-1.5">
          {messages.map((m, i) => {
            const prev = messages[i - 1]
            const newDay = !prev || day(prev.createdAt) !== day(m.createdAt)
            const dayLine = newDay && <li className="py-2 text-center text-xs text-muted" aria-hidden="true">{day(m.createdAt)}</li>
            if (m.kind === 'system') return <Fragment key={m.id}>{dayLine}<li className="px-6 py-1 text-center text-xs text-muted">{m.body}{m.card && <> <Link to={`/world/j/${m.card.id}`} className="inline-flex min-h-6 items-center text-go hover:underline">{m.card.type === 'job' ? 'Open the job' : 'See how it went'}</Link></>}</li></Fragment>
            const showName = group && !m.isMine && (prev?.sender?.id !== m.sender?.id || prev?.kind === 'system' || newDay)
            const gone = m.status !== 'visible'
            const open = selected === m.id && !gone
            return (
              <Fragment key={m.id}>{dayLine}<li className={`flex flex-col ${m.isMine ? 'items-end' : 'items-start'}`}>
                {showName && <span className="mb-0.5 ml-3 text-xs text-muted">{m.sender?.name || m.sender?.username || 'Former member'}</span>}
                <button
                  type="button"
                  aria-expanded={gone ? undefined : open}
                  onClick={() => !gone && setSelected(open ? null : m.id)}
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-left ${m.isMine ? 'rounded-br-md bg-go text-on-go' : 'rounded-bl-md bg-raised text-ink'} ${gone ? 'bg-transparent! border border-line text-muted! italic' : ''}`}
                >
                  <span className="block whitespace-pre-wrap break-words">{m.status === 'deleted' ? 'Message deleted' : m.status === 'removed' ? 'Removed by startsy' : m.body}</span>
                  <span className={`mt-0.5 block text-right text-[0.6875rem] ${m.isMine && !gone ? 'text-on-go/70' : 'text-muted'}`}>{clock(m.createdAt)}</span>
                </button>
                {open && (
                  <div className="mt-1 flex gap-1">
                    {m.isMine
                      ? <button className="chip text-alert" onClick={() => remove(m)}><Trash2 size={14} aria-hidden="true" />Delete message</button>
                      : <button className="chip" onClick={() => report(m)}><Flag size={14} aria-hidden="true" />Report message</button>}
                  </div>
                )}
              </li></Fragment>
            )
          })}
        </ol>
      </div>

      {chat.canSend ? <Composer chatId={id} onSent={(m) => { stick.current = true; setMessages((list) => merge(list, [m])) }} /> : (
        <p className="border-t border-line px-4 py-4 text-center text-sm text-muted">
          You can message each other once you both follow each other{chat.other && <> (<Link to={`/u/${chat.other.username}`} className="text-go hover:underline">see profile</Link>)</>}.
        </p>
      )}
    </div>
  )
}

function Composer({ chatId, onSent }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function send(e) {
    e?.preventDefault()
    const body = text.trim()
    if (!body || busy) return
    setBusy(true)
    setError('')
    try {
      const { message } = await api(`/chats/${chatId}/messages`, { method: 'POST', body: { body } })
      setText('')
      onSent(message)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={send} className="border-t border-line px-3 py-2.5" aria-label="Send a message">
      {error && <p role="alert" className="mb-2 text-sm text-alert">{error}</p>}
      <div className="flex items-end gap-2">
        <textarea
          aria-label="Message"
          rows={1}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e) }}
          placeholder="Write a message"
          className="field max-h-32 min-h-11 flex-1 resize-none"
        />
        <button className="btn btn-go size-11 shrink-0 px-0" aria-label="Send" disabled={busy || !text.trim()}><Send size={18} aria-hidden="true" /></button>
      </div>
    </form>
  )
}

// Group info: members, and what you may change.
function GroupPanel({ chat, me, onClose, onChange }) {
  const navigate = useNavigate()
  const [name, setName] = useState(chat.name)
  const [adding, setAdding] = useState(false)
  const [picked, setPicked] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn) => {
    setBusy(true)
    setError('')
    try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const rename = (e) => { e.preventDefault(); run(async () => onChange({ ...(await api(`/chats/${chat.id}`, { method: 'PATCH', body: { name: name.trim() } })).chat, canSend: true })) }
  const add = () => run(async () => { onChange({ ...(await api(`/chats/${chat.id}/members`, { method: 'POST', body: { usernames: picked } })).chat, canSend: true }); setAdding(false); setPicked([]) })
  const removeMember = (u) => confirm(`Remove ${u.name || u.username} from the group?`) && run(async () => {
    await api(`/chats/${chat.id}/members/${u.username}`, { method: 'DELETE' })
    onChange({ ...chat, members: chat.members.filter((x) => x.id !== u.id) })
  })
  const leave = () => confirm('Leave this group? You will stop seeing its messages.') && run(async () => {
    await api(`/chats/${chat.id}/members/${me.username}`, { method: 'DELETE' })
    navigate('/messages', { replace: true })
  })

  if (adding)
    return (
      <>
        <header className="flex items-center gap-2 border-b border-line px-2 py-3">
          <button className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Back to group info" onClick={() => setAdding(false)}><ArrowLeft size={20} aria-hidden="true" /></button>
          <h1 className="font-display text-xl">Add people</h1>
        </header>
        {error && <div className="px-4 pt-3"><FormError>{error}</FormError></div>}
        <ContactPicker multiple selected={picked} onToggle={(u) => setPicked((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]))} exclude={chat.members.map((m) => m.username)} />
        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] border-t border-line bg-night px-4 py-3 lg:bottom-0">
          <button className="btn btn-go w-full" disabled={busy || !picked.length} onClick={add}>Add {picked.length || ''} to the group</button>
        </div>
      </>
    )

  return (
    <>
      <header className="flex items-center gap-2 border-b border-line px-2 py-3">
        <button className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Back to chat" onClick={onClose}><ArrowLeft size={20} aria-hidden="true" /></button>
        <h1 className="font-display text-xl">Group info</h1>
      </header>
      <div className="space-y-4 px-4 py-4">
        <FormError>{error}</FormError>
        {chat.isOwner ? (
          <form onSubmit={rename} className="flex items-end gap-2">
            <Field label="Group name" className="flex-1" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            <button className="btn btn-quiet" disabled={busy || !name.trim() || name.trim() === chat.name}>Rename</button>
          </form>
        ) : <p className="font-display text-xl">{chat.name}</p>}
      </div>
      <div className="flex items-center justify-between px-4 pb-2">
        <p className="text-[0.8125rem] font-medium text-soft">{chat.members.length} member{chat.members.length === 1 ? '' : 's'}</p>
        {chat.isOwner && !chat.startupId && !chat.worldId && <button className="chip" onClick={() => setAdding(true)}>Add people</button>}
      </div>
      <ul aria-label="Members">
        {chat.members.map((u) => (
          <li key={u.id} className="flex items-center gap-3 px-4 py-2.5">
            <Avatar user={u} size={40} />
            <Link to={`/u/${u.username}`} className="min-w-0 flex-1 hover:underline">
              <span className="block truncate text-ink">{u.name || u.username}{u.id === me.id && ' (you)'}</span>
              <span className="block truncate text-sm text-muted">{u.id === chat.ownerId ? 'Owner' : `@${u.username}`}{u.roles?.length > 0 && <> · <RoleTag user={u} /></>}</span>
            </Link>
            {chat.isOwner && !chat.startupId && !chat.worldId && u.id !== me.id && <button className="chip" disabled={busy} onClick={() => removeMember(u)} aria-label={`Remove ${u.name || u.username}`}>Remove</button>}
          </li>
        ))}
      </ul>
      <div className="px-4 py-6">
        {/* The team chat of an HQ, or of a startup in startsy world, follows the team: people join and leave it there. */}
        {chat.startupId
          ? <Link to={`/hq/${chat.startupId}/team`} className="btn btn-quiet w-full">This is your team chat. Manage the team in HQ</Link>
          : chat.worldId ? <Link to={`/world/s/${chat.worldId}?tab=team`} className="btn btn-quiet w-full">{chat.isOwner ? 'Manage' : 'See'} the team in startsy world</Link>
          : <button className="btn btn-danger w-full" disabled={busy} onClick={leave}>Leave group</button>}
      </div>
    </>
  )
}
