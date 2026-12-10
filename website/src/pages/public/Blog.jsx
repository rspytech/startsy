// /blog: every public article, newest first, 20 at a time.
import { useState } from 'react'
import { api } from '../../lib/api'
import { ErrorState, Empty, useLoad, useTitle } from '../../components/ui'
import { ArticleRow, ArticleSkeleton } from '../../components/ArticleList'
import { Link } from 'react-router-dom'

export default function Blog() {
  useTitle('Blog')
  const first = useLoad(() => api('/articles?limit=20', { auth: false }), [])
  const [more, setMore] = useState({ posts: [], cursor: undefined, busy: false })
  const posts = [...(first.data?.posts || []), ...more.posts]
  const cursor = more.cursor === undefined ? first.data?.nextCursor : more.cursor

  const loadMore = async () => {
    setMore((m) => ({ ...m, busy: true }))
    try {
      const d = await api(`/articles?limit=20&cursor=${encodeURIComponent(cursor)}`, { auth: false })
      setMore((m) => ({ posts: [...m.posts, ...d.posts], cursor: d.nextCursor, busy: false }))
    } catch {
      setMore((m) => ({ ...m, busy: false }))
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 sm:pt-14">
      <h1 className="font-display text-4xl text-ink sm:text-5xl">Blog</h1>
      <p className="mt-3 max-w-[56ch] text-lg text-muted">Lessons from India's first-time founders and builders, written by the people who lived them.</p>
      <div className="mt-8 border-t border-line">
        {first.loading ? <ArticleSkeleton count={4} /> : first.error ? <ErrorState error={first.error} onRetry={first.retry} /> : posts.length === 0 ? (
          <Empty title="No articles yet" action={<Link to="/signup" data-cta="blog_join" className="btn btn-go">Join and write the first one</Link>}>Members write articles from the Community composer.</Empty>
        ) : (
          <ul>{posts.map((p) => <ArticleRow key={p.id} post={p} big />)}</ul>
        )}
      </div>
      {cursor && !first.loading && (
        <button onClick={loadMore} disabled={more.busy} className="btn btn-quiet mt-4 w-full">{more.busy ? 'Loading…' : 'Show older articles'}</button>
      )}
    </div>
  )
}
