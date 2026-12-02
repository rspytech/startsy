import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { Button, EmptyState, ErrorState, Skeleton } from '../ui'
import PostCard from '../components/PostCard'

const PAGE = 20 // shortcut: the server sends the whole feed at once; render it in pages until it supports paging

export function FeedSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading posts">
      {[0, 1, 2].map((i) => (
        <div key={i} className="border-b border-line px-4 py-4">
          <div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><div className="space-y-2"><Skeleton className="h-3.5 w-32" /><Skeleton className="h-3 w-20" /></div></div>
          <Skeleton className="mt-4 h-3.5 w-full" /><Skeleton className="mt-2 h-3.5 w-4/5" />
        </div>
      ))}
    </div>
  )
}

export default function Feed() {
  const [state, setState] = useState({ posts: null, bookmarks: [], error: '' })
  const [shown, setShown] = useState(PAGE)

  const load = () => {
    setState((s) => ({ ...s, error: '' }))
    api('/posts/getPosts').then(
      (d) => setState({ posts: d.data || [], bookmarks: (d.bookmarks || []).map(String), error: '' }),
      // The server answers 404 when there are no posts at all.
      (e) => setState({ posts: e instanceof ApiError && e.status === 404 ? [] : null, bookmarks: [], error: e.status === 404 ? '' : e.message }),
    )
  }
  useEffect(load, [])

  const { posts, bookmarks, error } = state
  return (
    <section aria-label="Feed">
      <h1 className="sr-only">Feed</h1>
      {error && <ErrorState message={error} onRetry={load} />}
      {!posts && !error && <FeedSkeleton />}
      {posts?.length === 0 && (
        <EmptyState title="Nothing here yet">
          Be the first to share what you are building. <Link to="/create" className="text-go hover:underline">Write a post</Link>
        </EmptyState>
      )}
      {posts?.slice(0, shown).map((p) => <PostCard key={p._id} post={p} saved={bookmarks.includes(String(p._id))} />)}
      {posts && shown < posts.length && (
        <div className="p-4 text-center"><Button variant="quiet" onClick={() => setShown((n) => n + PAGE)}>Show more</Button></div>
      )}
    </section>
  )
}
