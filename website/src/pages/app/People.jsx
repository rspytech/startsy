// /u/:username/followers and /u/:username/following: who follows someone, and whom they follow.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api } from '../../lib/api'
import RoleTag from '../../components/RoleTag'
import { Avatar, Empty, ErrorState, PostSkeleton, useTitle } from '../../components/ui'

export default function People({ list }) {
  const { username } = useParams()
  useTitle(list === 'followers' ? `Followers of @${username}` : `Followed by @${username}`)
  const [state, setState] = useState({ users: [], cursor: null, loading: true, error: null })
  const load = useCallback(async (cursor) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const d = await api(`/users/${encodeURIComponent(username)}/${list}${cursor ? `?cursor=${cursor}` : ''}`)
      setState((s) => ({ users: cursor ? [...s.users, ...d.users] : d.users, cursor: d.nextCursor, loading: false, error: null }))
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }))
    }
  }, [username, list])
  useEffect(() => { load() }, [load])

  const tab = (to, label) => <Link to={`/u/${username}/${to}`} className="chip" aria-current={list === to ? 'page' : undefined}>{label}</Link>
  return (
    <>
      <header className="flex items-center gap-2 border-b border-line px-2 py-3">
        <Link to={`/u/${username}`} className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Back to profile"><ArrowLeft size={20} aria-hidden="true" /></Link>
        <h1 className="font-display text-xl">@{username}</h1>
      </header>
      <nav className="flex gap-1.5 border-b border-line px-4 py-3" aria-label="Lists">{tab('followers', 'Followers')}{tab('following', 'Following')}</nav>
      {state.error && !state.users.length ? <ErrorState error={state.error} onRetry={() => load()} /> : state.loading && !state.users.length ? <PostSkeleton count={3} /> : !state.users.length ? (
        <Empty title="No one yet">{list === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</Empty>
      ) : (
        <ul>
          {state.users.map((u) => (
            <li key={u.id}>
              <Link to={`/u/${u.username}`} className="flex items-center gap-3 border-b border-line px-4 py-3 hover:bg-surface">
                <Avatar user={u} size={40} />
                <span className="min-w-0">
                  <span className="block truncate text-ink">{u.name || u.username}</span>
                  <span className="block truncate text-sm text-muted">@{u.username}{u.roles?.length > 0 && <> · <RoleTag user={u} /></>}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {state.cursor && <div className="py-4 text-center"><button className="btn btn-quiet" disabled={state.loading} onClick={() => load(state.cursor)}>Show more</button></div>}
    </>
  )
}
