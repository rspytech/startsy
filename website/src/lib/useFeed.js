// Loads a paged list of posts (20 at a time) and keeps it editable (vote, delete, new post on top). The first page is
// remembered while the site is open (lib/seen.js), so coming back shows it at once.
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'
import { get, isFresh, keep, peek } from './seen'

const first = (path) => {
  const d = peek(path)?.data
  return d ? { posts: d.posts, cursor: d.nextCursor, loading: false, more: false, error: null } : { posts: [], cursor: null, loading: true, more: false, error: null }
}

export function useFeed(query) {
  const path = `/posts?${query}`
  const [state, setState] = useState(() => first(path))
  const seq = useRef(0) // only the newest request may change the list
  const load = useCallback(async () => {
    const my = ++seq.current
    setState(first(path))
    try {
      const d = await get(path)
      if (my === seq.current) setState({ posts: d.posts, cursor: d.nextCursor, loading: false, more: false, error: null })
    } catch (error) {
      if (my === seq.current) setState((s) => ({ ...s, loading: false, error }))
    }
  }, [path])
  useEffect(() => {
    if (isFresh(path)) { seq.current++; setState(first(path)) } else load()
  }, [path, load])

  async function loadMore() {
    if (!state.cursor || state.more) return
    const my = ++seq.current
    setState((s) => ({ ...s, more: true, error: null }))
    try {
      const d = await api(`${path}&cursor=${encodeURIComponent(state.cursor)}`)
      if (my === seq.current) setState((s) => ({ ...s, posts: [...s.posts, ...d.posts], cursor: d.nextCursor, more: false }))
    } catch (error) {
      if (my === seq.current) setState((s) => ({ ...s, more: false, error }))
    }
  }
  // Change the list on screen and the remembered first page alike.
  const edit = (fn) => {
    setState((s) => ({ ...s, posts: fn(s.posts) }))
    const c = peek(path)
    if (c) keep(path, { ...c.data, posts: fn(c.data.posts) }, c.at)
  }
  return {
    ...state,
    reload: load,
    loadMore,
    update: (p) => edit((l) => l.map((x) => (x.id === p.id ? p : x))),
    remove: (id) => edit((l) => l.filter((x) => x.id !== id)),
    prepend: (p) => edit((l) => [p, ...l]),
  }
}

let topicCache = null
export function useTopics() {
  const [topics, setTopics] = useState(topicCache || [])
  useEffect(() => {
    if (topicCache) return
    get('/topics').then((d) => { topicCache = d.topics; setTopics(d.topics) }).catch(() => {})
  }, [])
  return topics
}
