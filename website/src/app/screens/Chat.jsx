// Live chat over the same Socket.IO namespace the app uses (/chatScreen).
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Send } from 'lucide-react'
import { io } from 'socket.io-client'
import { api, API_URL } from '../api'
import { useAuth } from '../auth'
import { Button, ErrorState, Spinner } from '../ui'

export default function Chat() {
  const { type, id } = useParams() // type: individual | group
  const { user } = useAuth()
  const [messages, setMessages] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const socket = useRef(null)
  const end = useRef(null)

  useEffect(() => {
    api(`/chats/getMessage/${type}/${id}`).then(
      (d) => setMessages(d.data?.messages || []),
      (e) => (e.status === 404 ? setMessages([]) : setError(e.message)),
    )
    const s = io(`${API_URL}/chatScreen`, { transports: ['websocket'] })
    socket.current = s
    if (type === 'group') {
      s.emit('joinGroup', { groupId: id, userId: user._id })
      s.on('groupMessage', ({ data1 }) => setMessages((m) => [...(m || []), data1]))
    } else {
      s.emit('registerUser', { senderId: user._id, receiverId: id })
      s.on('privateMessage', (msg) => setMessages((m) => [...(m || []), msg]))
    }
    return () => s.disconnect()
  }, [type, id])

  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [messages])

  const send = (e) => {
    e.preventDefault()
    const message = text.trim()
    if (!message) return
    if (type === 'group') {
      socket.current.emit('groupMessage', { senderId: user._id, groupId: id, message })
    } else {
      socket.current.emit('privateMessage', { senderId: user._id, receiverId: id, message })
      setMessages((m) => [...(m || []), { senderId: user._id, message, createdAt: new Date().toISOString() }])
    }
    setText('')
  }

  if (error) return <ErrorState message={error} />
  const mine = (m) => String(m.senderId?._id || m.senderId) === user._id
  return (
    <section className="flex h-[calc(100dvh-8.5rem)] flex-col lg:h-[100dvh]">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link to="/inbox" aria-label="Back to inbox" className="text-muted hover:text-ink"><ArrowLeft size={20} strokeWidth={1.75} /></Link>
        <Link to={type === 'individual' ? `/u/${id}` : '#'} className="font-medium text-ink">{type === 'group' ? 'Community chat' : 'Conversation'}</Link>
      </header>
      <ol className="flex-1 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        {!messages && <li className="grid place-items-center py-10 text-muted"><Spinner /></li>}
        {messages?.length === 0 && <li className="py-10 text-center text-sm text-muted">Say hello</li>}
        {messages?.map((m, i) => (
          <li key={m._id || i} className={`flex ${mine(m) ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-2 text-[15px] ${mine(m) ? 'bg-go text-on-go' : 'bg-raised text-ink'}`}>{m.message}</p>
          </li>
        ))}
        <li ref={end} />
      </ol>
      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <label htmlFor="msg" className="sr-only">Message</label>
        <input id="msg" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" autoComplete="off"
          className="min-w-0 flex-1 rounded-xl border border-line-strong bg-night px-3 py-2.5 text-[15px] text-ink placeholder:text-muted outline-none focus:border-go" />
        <Button type="submit" aria-label="Send" disabled={!text.trim()} className="px-3"><Send size={18} strokeWidth={1.75} /></Button>
      </form>
    </section>
  )
}
