// One shared post (the app's ViewSendedPost).
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api'
import { ErrorState } from '../ui'
import PostCard from '../components/PostCard'
import { FeedSkeleton } from './Feed'

export default function PostPage() {
  const { id } = useParams()
  const [state, setState] = useState({})
  const load = () => api(`/test/getOnePost/${id}`).then((d) => setState({ post: d.data, saved: (d.bookmarks || []).map(String).includes(id) }), (e) => setState({ error: e.message }))
  useEffect(() => { load() }, [id])
  if (state.error) return <ErrorState message={state.error} onRetry={load} />
  if (!state.post) return <FeedSkeleton />
  return <PostCard post={state.post} saved={state.saved} />
}
