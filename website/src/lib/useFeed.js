// Loads a paged list of posts (20 at a time) and keeps it editable (vote, delete, new post on top).
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

export function useFeed(query) {
  const [state, setState] = useState({ posts: [], cursor: null, loading: true, more: false, error: null })
  const seq = useRef(0)
  const load = useCallback(async (cursor) => {
    const my = ++seq.current
    setState((s) => ({ ...s, loading: !cursor, more: !!cursor, error: null }))
    try {
      const d = await api(`/posts?${query}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`)
      if (my !== seq.current) return
      setState((s) => ({ posts: cursor ? [...s.posts, ...d.posts] : d.posts, cursor: d.nextCursor, loading: false, more: false, error: null }))
    } catch (error) {
      if (my === seq.current) setState((s) => ({ ...s, loading: false, more: false, error }))
    }
  }, [query])
  useEffect(() => { load() }, [load])
  return {
    ...state,
    reload: () => load(),
    loadMore: () => state.cursor && load(state.cursor),
    update: (p) => setState((s) => ({ ...s, posts: s.posts.map((x) => (x.id === p.id ? p : x)) })),
    remove: (id) => setState((s) => ({ ...s, posts: s.posts.filter((x) => x.id !== id) })),
    prepend: (p) => setState((s) => ({ ...s, posts: [p, ...s.posts] })),
  }
}

let topicCache = null
export function useTopics() {
  const [topics, setTopics] = useState(topicCache || [])
  useEffect(() => {
    if (topicCache) return
    api('/topics', { auth: false }).then((d) => { topicCache = d.topics; setTopics(d.topics) }).catch(() => {})
  }, [])
  return topics
}
