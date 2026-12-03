// Comments under a post, with one level of replies. Anonymous replies are allowed under questions.
import { useState } from 'react'
import { api } from '../lib/api'
import { AuthorLine, MoreMenu, reportContent } from './PostCard'
import { Empty, ErrorState, FormError, Spinner, useLoad } from './ui'
import { Markdown } from '../lib/markdown'

function CommentForm({ postId, parentId, canAnon, onAdded, autoFocus, onCancel }) {
  const [body, setBody] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { comment } = await api(`/posts/${postId}/comments`, { method: 'POST', body: { body: body.trim(), parentId: parentId || null, anonymous } })
      setBody('')
      onAdded(comment)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <textarea aria-label={parentId ? 'Reply' : 'Comment'} rows={parentId ? 2 : 3} maxLength={2000} autoFocus={autoFocus} className="field resize-y" placeholder={parentId ? 'Write a reply' : 'Add a comment'} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        {canAnon && (
          <label className="flex items-center gap-2 text-sm text-soft"><input type="checkbox" className="size-4 accent-[#00de62]" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />Reply anonymously</label>
        )}
        {onCancel && <button type="button" className="ml-auto text-sm text-muted hover:text-ink" onClick={onCancel}>Cancel</button>}
        <button className={`btn btn-go ${onCancel ? '' : 'ml-auto'}`} disabled={busy || !body.trim()}>{busy ? 'Sending…' : parentId ? 'Reply' : 'Comment'}</button>
      </div>
      <FormError>{error}</FormError>
    </form>
  )
}

function CommentItem({ c, replies, post, onAdded, onRemoved }) {
  const [replying, setReplying] = useState(false)
  const [flash, setFlash] = useState('')
  const remove = async (id) => {
    if (!window.confirm('Delete this comment?')) return
    await api(`/comments/${id}`, { method: 'DELETE' })
    onRemoved(id)
  }
  const report = async (id) => { try { if (await reportContent('comment', id)) setFlash('Reported') } catch (e) { setFlash(e.message) } }
  const One = ({ x }) => (
    <div className="py-3">
      <div className="flex items-start justify-between gap-2">
        <AuthorLine author={x.author} anonymous={x.anonymous} createdAt={x.createdAt} extra={x.status === 'hidden' ? 'hidden for review' : ''} />
        <MoreMenu isMine={x.isMine} onDelete={() => remove(x.id)} onReport={() => report(x.id)} />
      </div>
      <Markdown text={x.body} className="mt-2 space-y-2 break-words pl-[52px] text-soft" />
    </div>
  )
  return (
    <li className="rise border-b border-line px-4">
      <One x={c} />
      <div className="pl-[52px]">
        {replies.length > 0 && <ul className="border-l border-line pl-4">{replies.map((r) => <li key={r.id}><One x={r} /></li>)}</ul>}
        {replying ? (
          <div className="pb-4"><CommentForm postId={post.id} parentId={c.id} canAnon={post.type === 'question'} autoFocus onCancel={() => setReplying(false)} onAdded={(r) => { onAdded(r); setReplying(false) }} /></div>
        ) : (
          <button className="mb-3 text-sm text-muted hover:text-ink" onClick={() => setReplying(true)}>Reply</button>
        )}
        {flash && <p className="pb-3 text-xs text-muted" role="status">{flash}</p>}
      </div>
    </li>
  )
}

export default function Comments({ post, onCount }) {
  const { data, error, loading, retry, set } = useLoad(() => api(`/posts/${post.id}/comments`), [post.id])
  const comments = data?.comments || []
  const add = (c) => { set({ comments: [...comments, c] }); onCount(1) }
  const removed = (id) => { set({ comments: comments.filter((x) => x.id !== id) }); onCount(-1) }
  const top = comments.filter((c) => !c.parentId)
  return (
    <section aria-labelledby="comments">
      <h2 id="comments" className="sr-only">Comments</h2>
      <div className="border-b border-line px-4 py-4"><CommentForm postId={post.id} canAnon={post.type === 'question'} onAdded={add} /></div>
      {loading ? <div className="flex justify-center py-8"><Spinner /></div> : error ? <ErrorState error={error} onRetry={retry} /> : top.length === 0 ? (
        <Empty title="No comments yet">{post.type === 'question' ? 'Know the answer? Help them out.' : 'Start the conversation.'}</Empty>
      ) : (
        <ul>{top.map((c) => <CommentItem key={c.id} c={c} replies={comments.filter((r) => r.parentId === c.id)} post={post} onAdded={add} onRemoved={removed} />)}</ul>
      )}
    </section>
  )
}
