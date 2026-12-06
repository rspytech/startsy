// /hq: the HQs you're on, invitations waiting for you, and "Set up HQ" for a founder who has none.
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { STAGES } from '../../../lib/format'
import { HqLogo } from '../../../components/HqCard'
import { Empty, ErrorState, FormError, PostSkeleton, useLoad, useTitle } from '../../../components/ui'

export default function HqHome() {
  useTitle('HQ')
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, error, loading, retry } = useLoad(() => api('/hq/mine'), [])
  const [err, setErr] = useState('')
  const answer = async (id, yes) => {
    setErr('')
    try {
      await api(`/hq/${id}/${yes ? 'accept' : 'decline'}`, { method: 'POST' })
      if (yes) navigate(`/hq/${id}`)
      else retry()
    } catch (e) { setErr(e.message) }
  }
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const owns = data.hqs.some((x) => x.permission === 'owner')
  if (data.hqs.length === 1 && !data.invites.length) return <Navigate to={`/hq/${data.hqs[0].hq.id}`} replace />
  return (
    <>
      <h1 className="border-b border-line px-4 py-4 font-display text-2xl">HQ</h1>
      <FormError>{err}</FormError>
      {data.invites.length > 0 && (
        <section aria-labelledby="invites" className="border-b border-line px-4 py-4">
          <h2 id="invites" className="font-display text-lg">Invitations</h2>
          <ul className="mt-3 space-y-3">
            {data.invites.map(({ hq, title }) => (
              <li key={hq.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line-strong p-3">
                <HqLogo hq={hq} size={40} />
                <p className="min-w-0 flex-1"><span className="block truncate font-display text-ink">{hq.name}</span><span className="text-sm text-muted">{title ? `As ${title}` : 'Join the team'}</span></p>
                <div className="flex gap-2">
                  <button className="btn btn-go" onClick={() => answer(hq.id, true)}>Join</button>
                  <button className="btn btn-quiet" onClick={() => answer(hq.id, false)}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.hqs.length ? (
        <ul>
          {data.hqs.map(({ hq, title }) => (
            <li key={hq.id}>
              <Link to={`/hq/${hq.id}`} className="flex items-center gap-3 border-b border-line px-4 py-4 hover:bg-surface">
                <HqLogo hq={hq} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg text-ink">{hq.name}</span>
                  <span className="text-sm text-muted">{[title, hq.stage && STAGES[hq.stage], `Build Week ${hq.week}`].filter(Boolean).join(' · ')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : !data.invites.length && (
        <Empty title="You're not on a team yet" action={user.roles.includes('founder') ? <Link to="/hq/new" className="btn btn-go">Set up HQ</Link> : <Link to="/home" className="btn btn-quiet">Back to the Community</Link>}>
          {user.roles.includes('founder') ? 'Run your startup from here. Add your team, assign work, get a weekly report.' : 'When a founder adds you to their team, it shows here.'}
        </Empty>
      )}
      {!owns && data.hqs.length > 0 && user.roles.includes('founder') && <div className="px-4 py-5"><Link to="/hq/new" className="btn btn-quiet">Set up your own HQ</Link></div>}
    </>
  )
}
