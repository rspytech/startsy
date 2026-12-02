import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { track } from '../track'
import { Avatar, Button, Skeleton, timeAgo } from '../ui'

export default function Comments({ postId, onAdded }) {
  const { user } = useAuth()
  const [comments, setComments] = useState(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => {
    setError('')
    api(`/posts/getComments/${postId}`).then((d) => setComments(d.data || []), (e) => setError(e.message))
  }
  useEffect(load, [postId])

  const submit = async (e) => {
    e.preventDefault()
    const comment = text.trim()
    if (!comment) return
    setBusy(true)
    try {
      const d = await api(`/posts/createComment/${postId}`, { method: 'POST', body: { comment } })
      setComments((c) => [{ ...d.newComment, userId: { userName: d.userName ?? user.userName, profilePhoto: d.profilePhoto } }, ...(c || [])])
      setText('')
      onAdded?.()
      track('comment')
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  return (
    <div className="mt-3 border-t border-line pt-3">
      <form onSubmit={submit} className="flex gap-2">
        <label htmlFor={`c-${postId}`} className="sr-only">Write a comment</label>
        <input id={`c-${postId}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment"
          className="min-w-0 flex-1 rounded-lg border border-line-strong bg-night px-3 py-2 text-sm text-ink placeholder:text-muted outline-none focus:border-go" />
        <Button type="submit" busy={busy} disabled={!text.trim()} className="py-2">Post</Button>
      </form>
      {error && <p className="mt-2 text-[13px] text-alert">{error} <button onClick={load} className="underline">Retry</button></p>}
      {!comments && !error && <div className="mt-3 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/2" /></div>}
      {comments?.length === 0 && <p className="mt-3 text-[13px] text-muted">No comments yet. Start the conversation.</p>}
      <ul className="mt-3 space-y-3">
        {comments?.map((c) => (
          <li key={c._id} className="flex gap-2.5">
            <Avatar src={c.userId?.profilePhoto} name={c.userId?.userName} size={28} />
            <div className="min-w-0 text-sm">
              <span className="font-medium text-ink">{c.userId?.userName}</span>
              <span className="ml-2 text-[12px] text-muted">{timeAgo(c.createdAt)}</span>
              <p className="whitespace-pre-line text-soft">{c.comment}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
