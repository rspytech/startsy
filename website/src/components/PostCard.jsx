// One item in the Community: author (or "Anonymous"), type and topic, the text, and upvote / comment / more.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowBigUp, BadgeCheck, EyeOff, Flag, MessageCircle, MoreHorizontal, Trash2, Pin } from 'lucide-react'
import { api } from '../lib/api'
import { Markdown, plain } from '../lib/markdown'
import { sized, timeAgo, TYPE_LABEL } from '../lib/format'
import RoleTag from './RoleTag'
import { Avatar } from './ui'

export function AuthorLine({ author, anonymous, createdAt, extra }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {author ? (
        <Link to={`/u/${author.username}`} className="shrink-0" tabIndex={-1} aria-hidden="true"><Avatar user={author} size={40} /></Link>
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-raised text-muted" aria-hidden="true"><EyeOff size={17} /></span>
      )}
      <div className="min-w-0 text-sm leading-tight">
        {author ? (
          <Link to={`/u/${author.username}`} className="font-medium text-ink hover:underline">{author.name || author.username}</Link>
        ) : (
          <span className="font-medium text-ink">{anonymous ? 'Anonymous' : 'Deleted account'}</span>
        )}
        <p className="mt-0.5 truncate text-muted">
          {author?.roles?.length > 0 && <><RoleTag user={author} /> · </>}{[timeAgo(createdAt), extra].filter(Boolean).join(' · ')}
        </p>
      </div>
    </div>
  )
}

export function UpvoteButton({ post, onChange }) {
  const [busy, setBusy] = useState(false)
  const [bump, setBump] = useState({ n: 0, up: true }) // replays the jump / roll animation on each tap
  const vote = async () => {
    if (busy) return
    setBusy(true)
    const before = { voted: post.viewerVoted, upvoteCount: post.upvoteCount }
    setBump((b) => ({ n: b.n + 1, up: !before.voted }))
    onChange({ viewerVoted: !before.voted, upvoteCount: before.upvoteCount + (before.voted ? -1 : 1) }) // optimistic
    try {
      const d = await api(`/posts/${post.id}/vote`, { method: 'POST' })
      onChange({ viewerVoted: d.voted, upvoteCount: d.upvoteCount })
    } catch {
      onChange({ viewerVoted: before.voted, upvoteCount: before.upvoteCount })
    } finally {
      setBusy(false)
    }
  }
  return (
    <button onClick={vote} aria-pressed={post.viewerVoted} aria-label={post.viewerVoted ? 'Remove upvote' : 'Upvote'}
      className={`flex min-h-10 items-center gap-1.5 rounded-lg px-2 transition-colors ${post.viewerVoted ? 'text-go' : 'text-muted hover:text-ink'}`}>
      <ArrowBigUp key={`a${bump.n}`} size={21} strokeWidth={1.75} fill={post.viewerVoted ? 'currentColor' : 'none'} aria-hidden="true" className={bump.n && bump.up ? 'vote-pop' : ''} />
      <span className="overflow-hidden"><span key={`c${bump.n}`} className={`tnum text-sm ${bump.n ? (bump.up ? 'count-up' : 'count-down') : ''}`}>{post.upvoteCount}</span></span>
    </button>
  )
}

export function MoreMenu({ isMine, onDelete, onReport }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="More actions" className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink">
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-10 cursor-default" aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} />
          <div role="menu" className="pop-in origin-top-right absolute right-0 top-10 z-20 min-w-44 rounded-xl border border-line-strong bg-raised p-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
            {isMine ? (
              <button role="menuitem" onClick={() => { setOpen(false); onDelete() }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-alert hover:bg-surface"><Trash2 size={16} aria-hidden="true" />Delete</button>
            ) : (
              <button role="menuitem" onClick={() => { setOpen(false); onReport() }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-soft hover:bg-surface"><Flag size={16} aria-hidden="true" />Report</button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export async function reportContent(targetType, targetId) {
  const reason = window.prompt('What is wrong with it? (spam, harassment, something else)')
  if (reason === null) return false
  await api('/reports', { method: 'POST', body: { targetType, targetId, reason: reason.slice(0, 300) } })
  window.alert('Thanks. Our team will look at it.')
  return true
}

export default function PostCard({ post, onChange, onRemoved, full = false, topics = {} }) {
  const navigate = useNavigate()
  const [flash, setFlash] = useState('')
  const open = () => navigate(`/post/${post.id}`)
  const remove = async () => {
    if (!window.confirm('Delete this for good?')) return
    await api(`/posts/${post.id}`, { method: 'DELETE' })
    onRemoved?.(post.id)
  }
  const report = async () => {
    try { if (await reportContent('post', post.id)) setFlash('Reported') } catch (e) { setFlash(e.message) }
  }
  const label = post.type === 'post' ? null : TYPE_LABEL[post.type]
  const topic = post.topic && (topics[post.topic] || post.topic)
  const text = post.type === 'article' && !full ? plain(post.body).slice(0, 260) + (post.body.length > 260 ? '…' : '') : post.body

  return (
    <article className="lift border-b border-line px-4 py-5">
      <div className="flex items-start justify-between gap-2">
        <AuthorLine author={post.author} anonymous={post.anonymous} createdAt={post.createdAt} />
        <MoreMenu isMine={post.isMine} onDelete={remove} onReport={report} />
      </div>
      {(label || topic || post.isOfficial || post.pinned) && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-muted">
          {post.pinned && <span className="inline-flex items-center gap-1 text-go"><Pin size={13} aria-hidden="true" />Pinned</span>}
          {post.isOfficial && <span className="inline-flex items-center gap-1 text-go"><BadgeCheck size={14} aria-hidden="true" />From startsy</span>}
          {label && <span className="text-soft">{label}</span>}
          {label && topic && <span aria-hidden="true">·</span>}
          {topic && <span>{topic}</span>}
        </p>
      )}
      <div className={full ? '' : 'cursor-pointer'} onClick={full ? undefined : open}>
        {post.title && (
          full ? <h1 className="mt-2 font-display text-2xl leading-snug text-ink">{post.title}</h1>
            : <h2 className="mt-2 font-display text-lg leading-snug text-ink"><Link to={`/post/${post.id}`} onClick={(e) => e.stopPropagation()} className="hover:text-go">{post.title}</Link></h2>
        )}
        {text && (full || post.type !== 'article' ? <Markdown text={text} className={`mt-2 space-y-2 break-words text-soft ${full ? 'prose-startsy' : 'line-clamp-[8]'}`} /> : <p className="mt-2 text-soft">{text}</p>)}
        {post.images?.length > 0 && (
          <div className={`mt-3 grid gap-2 ${post.images.length > 1 ? 'grid-cols-2' : ''}`}>
            {post.images.map((src, i) => <img key={`${i}-${src}`} {...sized(src)} alt="" loading="lazy" className={`w-full rounded-xl border border-line ${post.images.length > 1 ? 'aspect-square object-cover' : 'max-h-[36rem] bg-black object-contain'}`} />)}
          </div>
        )}
        {post.link && (
          <a href={post.link} target="_blank" rel="noopener noreferrer nofollow" onClick={(e) => e.stopPropagation()} className="mt-3 block truncate rounded-lg border border-line px-3 py-2.5 text-sm text-go hover:border-line-strong">{post.link.replace(/^https?:\/\//, '')}</a>
        )}
      </div>
      {post.type === 'article' && !full && post.slug && <Link to={`/post/${post.id}`} className="mt-2 inline-block text-sm text-go hover:underline">Read the article</Link>}
      <div className="-ml-2 mt-3 flex items-center gap-2">
        <UpvoteButton post={post} onChange={(p) => onChange?.({ ...post, ...p })} />
        <Link to={`/post/${post.id}`} className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-muted hover:text-ink" aria-label={`${post.commentCount} comments`}>
          <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" /><span className="tnum text-sm">{post.commentCount}</span>
        </Link>
        {post.status === 'hidden' && <span className="ml-auto text-xs text-alert">Hidden while we review reports</span>}
        {flash && <span className="ml-auto text-xs text-muted" role="status">{flash}</span>}
      </div>
    </article>
  )
}
