// /blog/:slug: one article, readable without an account.
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { Markdown, plain } from '../../lib/markdown'
import { fullDate, readingMinutes, sized } from '../../lib/format'
import RoleTag from '../../components/RoleTag'
import { Avatar, ErrorState, useLoad, useTitle } from '../../components/ui'

export default function Article() {
  const { slug } = useParams()
  const { status } = useAuth()
  const { data, error, loading, retry } = useLoad(() => api(`/articles/${encodeURIComponent(slug)}`, { auth: false }), [slug])
  const post = data?.post
  useTitle(post?.title)
  useEffect(() => {
    if (!post) return
    document.querySelector('meta[name="description"]')?.setAttribute('content', plain(post.body).slice(0, 155))
  }, [post])

  return (
    <article className="mx-auto max-w-3xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={16} aria-hidden="true" /> All articles</Link>
      {loading ? (
        <div className="mt-8 space-y-4" aria-busy="true"><div className="skel h-10 w-4/5" /><div className="skel h-4 w-48" /><div className="skel mt-8 h-4 w-full" /><div className="skel h-4 w-full" /><div className="skel h-4 w-2/3" /></div>
      ) : error ? (
        error.status === 404 ? (
          <div className="py-16"><h1 className="font-display text-3xl">Article not found</h1><p className="mt-3 text-muted">It may have been removed by its author.</p></div>
        ) : <ErrorState error={error} onRetry={retry} />
      ) : (
        <>
          <header className="mt-8">
            {post.isOfficial && <p className="mb-3 inline-flex items-center gap-1.5 text-sm text-go"><BadgeCheck size={16} aria-hidden="true" />From startsy</p>}
            <h1 className="max-w-[22ch] font-display text-[2.1rem] leading-[1.12] text-ink sm:text-5xl">{post.title}</h1>
            <div className="mt-6 flex items-center gap-3">
              <Avatar user={post.author} size={40} />
              <div className="text-sm">
                <p className="text-ink">{post.author?.name || post.author?.username}</p>
                <p className="text-muted">{post.author?.roles?.length > 0 && <><RoleTag user={post.author} /> · </>}{[fullDate(post.createdAt), `${readingMinutes(post.body)} min read`].join(' · ')}</p>
              </div>
            </div>
          </header>
          {post.images?.[0] && <img {...sized(post.images[0])} alt="" className="mt-8 w-full rounded-xl border border-line" />}
          <Markdown text={post.body} className="prose-startsy mt-8" />
          <footer className="mt-12 border-t border-line pt-8">
            {status === 'in' ? (
              <Link to={`/post/${post.id}`} className="btn btn-quiet">Discuss in the Community ({post.commentCount})</Link>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-[40ch] text-soft">Building something, or want to join a startup? Talk to the people who write here.</p>
                <Link to="/signup" data-cta="article_join" className="btn btn-go">Join startsy</Link>
              </div>
            )}
          </footer>
        </>
      )}
    </article>
  )
}
