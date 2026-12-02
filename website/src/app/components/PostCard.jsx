// One feed item. Same actions as the app: upvote, comment, save, report.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowBigUp, Bookmark, Briefcase, Flag, MessageSquare, Users } from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../auth'
import { track } from '../track'
import { Avatar, Button, timeAgo } from '../ui'
import Comments from './Comments'
import JobApply from './JobApply'

const REPORT_REASONS = ['Spam or scam', 'Harassment', 'False information', 'Inappropriate content']

export default function PostCard({ post, saved: savedInitially = false }) {
  const { user } = useAuth()
  const author = post.user_id || {}
  const [upvoted, setUpvoted] = useState(() => (post.likedBy || []).some((id) => String(id) === user?._id))
  const [upvotes, setUpvotes] = useState(post.postUpvotes || 0)
  const [saved, setSaved] = useState(savedInitially)
  const [showComments, setShowComments] = useState(false)
  const [commentCount, setCommentCount] = useState(post.postComments?.length || 0)
  const [reporting, setReporting] = useState(false)
  const [applying, setApplying] = useState(false)
  const isMine = author._id === user?._id
  const [note, setNote] = useState('')

  // Optimistic: flip now, undo if the server says no.
  const toggleUpvote = async () => {
    const next = !upvoted
    setUpvoted(next)
    setUpvotes((n) => n + (next ? 1 : -1))
    try {
      await api(`/posts/upvotePost/${post._id}/${next ? 'like' : 'unlike'}`, { method: 'POST' })
      track('upvote')
    } catch (e) {
      setUpvoted(!next)
      setUpvotes((n) => n + (next ? -1 : 1))
      setNote(e.message)
    }
  }

  const toggleSave = async () => {
    const next = !saved
    setSaved(next)
    try {
      await api(`/test/savePost/${post._id}/${next ? 'add' : 'remove'}`, { method: 'POST' })
    } catch (e) {
      setSaved(!next)
      setNote(e.message)
    }
  }

  const report = async (reason) => {
    try {
      await api(`/test/reportContent/${post._id}`, { method: 'POST', body: { reason, type: 'Post' } })
      setNote('Thanks. Our team will review this post.')
    } catch (e) {
      setNote(e.message)
    }
    setReporting(false)
  }

  const action = 'flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 hover:bg-raised'
  return (
    <article className="border-b border-line px-4 py-4">
      <header className="flex items-center gap-3">
        <Link to={`/u/${author._id}`} className="flex min-w-0 items-center gap-3">
          <Avatar src={author.profilePhoto} name={author.userName} />
          <span className="min-w-0">
            <span className="block truncate font-medium text-ink">{author.userName}</span>
            <span className="block text-[13px] text-muted">{author.role} · {timeAgo(post.createdAt)}</span>
          </span>
        </Link>
      </header>

      <div className="mt-3 text-[15px] leading-relaxed text-soft">
        {post.type === 'Question' && <p className="mb-1 text-[13px] text-muted">Question</p>}
        {post.caption && <p className="whitespace-pre-line">{post.caption}</p>}
        {post.content && <p className="whitespace-pre-line">{post.content}</p>}
        {post.mediaUrl && (post.mediaType === 'video'
          ? <video src={post.mediaUrl} controls preload="metadata" className="mt-3 w-full rounded-xl bg-raised" />
          : <img src={post.mediaUrl} alt="" loading="lazy" className="mt-3 w-full rounded-xl bg-raised object-cover" />)}
        {post.type === 'jobPost' && post.jobPosts && (
          <div className="mt-3 rounded-xl border border-line p-4">
            <p className="flex items-center gap-2 font-medium text-ink"><Briefcase size={16} strokeWidth={1.75} />{post.jobPosts.role}</p>
            {post.jobPosts.description && <p className="mt-2 text-sm">{post.jobPosts.description}</p>}
            <p className="mt-2 text-[13px] text-muted">{[post.jobPosts.duration, post.jobPosts.pay, post.jobPosts.amount].filter(Boolean).join(' · ')}</p>
            {isMine ? (
              <Link to="/jobs" className="mt-3 inline-block text-sm text-go hover:underline">View applicants</Link>
            ) : !applying && (
              <Button className="mt-3 py-1.5" onClick={() => setApplying(true)}>Apply</Button>
            )}
          </div>
        )}
        {post.type === 'communityPost' && post.communityPost && (
          <div className="mt-3 rounded-xl border border-line p-4">
            <p className="flex items-center gap-2 font-medium text-ink"><Users size={16} strokeWidth={1.75} />{post.communityPost.communityName}</p>
            {post.communityPost.communityDescription && <p className="mt-2 text-sm">{post.communityPost.communityDescription}</p>}
          </div>
        )}
      </div>

      <footer className="-ml-2.5 mt-2 flex items-center gap-1 text-muted">
        <button onClick={toggleUpvote} aria-pressed={upvoted} className={`${action} ${upvoted ? 'text-go' : 'hover:text-ink'}`}>
          <ArrowBigUp size={18} strokeWidth={1.75} fill={upvoted ? 'currentColor' : 'none'} />
          <span className="tabular-nums">{upvotes}</span><span className="sr-only">upvotes</span>
        </button>
        <button onClick={() => setShowComments((s) => !s)} aria-expanded={showComments} className={`${action} hover:text-ink`}>
          <MessageSquare size={18} strokeWidth={1.75} />
          <span className="tabular-nums">{commentCount}</span><span className="sr-only">comments</span>
        </button>
        <button onClick={toggleSave} aria-pressed={saved} aria-label={saved ? 'Saved' : 'Save'} className={`${action} ${saved ? 'text-go' : 'hover:text-ink'}`}>
          <Bookmark size={18} strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <button onClick={() => setReporting((r) => !r)} aria-label="Report" className={`${action} ml-auto hover:text-ink`}>
          <Flag size={16} strokeWidth={1.75} />
        </button>
      </footer>

      {reporting && (
        <div className="mt-2 rounded-xl border border-line bg-surface p-3">
          <p className="mb-2 text-sm text-soft">Why are you reporting this post?</p>
          <div className="flex flex-wrap gap-2">
            {REPORT_REASONS.map((r) => <Button key={r} variant="quiet" className="py-1.5 text-[13px]" onClick={() => report(r)}>{r}</Button>)}
          </div>
        </div>
      )}
      {note && <p role="status" className="mt-2 text-[13px] text-muted">{note}</p>}
      {applying && <JobApply postId={post._id} onDone={(m) => (setApplying(false), setNote(m))} />}
      {showComments && <Comments postId={post._id} onAdded={() => setCommentCount((n) => n + 1)} />}
    </article>
  )
}
