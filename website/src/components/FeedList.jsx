// A feed of PostCards with loading, empty, error and "show more" states. `insert` (optional) is shown after the
// first few posts, or above the empty state when there are none (used for "People you may want to know").
import { useEffect, useRef } from 'react'
import PostCard from './PostCard'
import { Empty, ErrorState, PostSkeleton, Spinner } from './ui'

const INSERT_AFTER = 3

export default function FeedList({ feed, topics = [], empty, insert = null }) {
  const names = Object.fromEntries(topics.map((t) => [t.slug, t.name]))
  const sentinel = useRef(null)
  useEffect(() => {
    if (!sentinel.current || !feed.cursor) return
    const io = new IntersectionObserver((e) => e[0].isIntersecting && feed.loadMore(), { rootMargin: '600px' })
    io.observe(sentinel.current)
    return () => io.disconnect()
  }, [feed])
  if (feed.loading) return <PostSkeleton />
  if (feed.error && !feed.posts.length) return <ErrorState error={feed.error} onRetry={feed.reload} />
  if (!feed.posts.length) return <>{insert}{empty}</>
  return (
    <>
      {feed.posts.map((p, i) => (
        <div key={p.id} className="stagger" style={{ '--i': Math.min(i % 20, 8) }}>
          <PostCard post={p} topics={names} onChange={feed.update} onRemoved={feed.remove} />
          {i === Math.min(INSERT_AFTER, feed.posts.length) - 1 && insert}
        </div>
      ))}
      {feed.cursor && (
        <div ref={sentinel} className="flex justify-center py-6">
          {feed.more ? <Spinner aside /> : <button className="btn btn-quiet" onClick={feed.loadMore}>Show more</button>}
        </div>
      )}
      {!feed.cursor && feed.posts.length > 5 && <p className="py-8 text-center text-sm text-muted">You're all caught up.</p>}
    </>
  )
}

export const FeedEmpty = Empty
