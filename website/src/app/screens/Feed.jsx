import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { Button, EmptyState, ErrorState, Skeleton } from '../ui'
import PostCard from '../components/PostCard'

const PAGE = 20 // server caps at 50; ?before=<id> fetches the next, older page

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
  const [posts, setPosts] = useState(null)
  const [bookmarks, setBookmarks] = useState([])
  const [error, setError] = useState('')
  const [more, setMore] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = async (before) => {
    setError('')
    setBusy(true)
    try {
      const d = await api(`/posts/getPosts?limit=${PAGE}${before ? `&before=${before}` : ''}`)
      const page = d.data || []
      setPosts((p) => (before ? [...(p || []), ...page] : page))
      setBookmarks((d.bookmarks || []).map(String))
      setMore(page.length > 0)
    } catch (e) {
      // An older server without paging answers 404 when there are no posts at all.
      if (e instanceof ApiError && e.status === 404) (setPosts((p) => p || []), setMore(false))
      else setError(e.message)
    }
    setBusy(false)
  }
  useEffect(() => { load() }, [])

  return (
    <section aria-label="Feed">
      <h1 className="sr-only">Feed</h1>
      {error && !posts && <ErrorState message={error} onRetry={() => load()} />}
      {!posts && !error && <FeedSkeleton />}
      {posts?.length === 0 && !more && (
        <EmptyState title="Nothing here yet">
          Be the first to share what you are building. <Link to="/create" className="text-go hover:underline">Write a post</Link>
        </EmptyState>
      )}
      {posts?.map((p) => <PostCard key={p._id} post={p} saved={bookmarks.includes(String(p._id))} />)}
      {posts && more && (
        <div className="p-4 text-center">
          {error && <p className="mb-2 text-sm text-alert">{error}</p>}
          <Button variant="quiet" busy={busy} onClick={() => load(posts.at(-1)?._id)}>Show more</Button>
        </div>
      )}
    </section>
  )
}
