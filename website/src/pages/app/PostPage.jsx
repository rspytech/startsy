// /post/:id: one post with its comments.
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { api } from '../../lib/api'
import { useTopics } from '../../lib/useFeed'
import PostCard from '../../components/PostCard'
import Comments from '../../components/Comments'
import { ErrorState, PostSkeleton, useLoad, useTitle } from '../../components/ui'

export default function PostPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const topics = useTopics()
  const { data, error, loading, retry, set } = useLoad(() => api(`/posts/${id}`), [id])
  const post = data?.post
  useTitle(post ? post.title || 'Post' : 'Post')
  return (
    <>
      <div className="flex h-12 items-center gap-2 border-b border-line px-2">
        <button onClick={() => (history.length > 1 ? navigate(-1) : navigate('/home'))} className="grid size-10 place-items-center text-muted hover:text-ink" aria-label="Back"><ArrowLeft size={19} /></button>
        <span className="text-sm text-muted">{post ? { post: 'Post', question: 'Question', article: 'Article' }[post.type] : ''}</span>
        {post?.slug && <Link to={`/blog/${post.slug}`} className="ml-auto mr-2 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">Public page <ExternalLink size={14} aria-hidden="true" /></Link>}
      </div>
      {loading ? <PostSkeleton count={1} /> : error ? (
        error.status === 404 ? <div className="px-6 py-16 text-center"><p className="font-display text-xl">This post isn't available</p><p className="mt-2 text-muted">It may have been deleted or hidden.</p></div> : <ErrorState error={error} onRetry={retry} />
      ) : (
        <>
          <PostCard post={post} full topics={Object.fromEntries(topics.map((t) => [t.slug, t.name]))} onChange={(p) => set({ post: p })} onRemoved={() => navigate('/home', { replace: true })} />
          <Comments post={post} onCount={(d) => set({ post: { ...post, commentCount: post.commentCount + d } })} />
        </>
      )}
    </>
  )
}
