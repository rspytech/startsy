// /hq/join/:token: the invite link a founder shares (WhatsApp). Shows whose team it is, then Join.
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../../lib/api'
import { STAGES } from '../../../lib/format'
import { HqLogo } from '../../../components/HqCard'
import { Empty, ErrorState, FormError, Spinner, useLoad, useTitle } from '../../../components/ui'

export default function HqJoin() {
  useTitle('Join a team')
  const { token } = useParams()
  const navigate = useNavigate()
  const { data, error, loading, retry } = useLoad(() => api(`/hq/invites/${encodeURIComponent(token)}`), [token])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (loading) return <div className="grid min-h-[40dvh] place-items-center"><Spinner /></div>
  if (error) return error.status === 404 ? <Empty title="This link has expired">Ask the founder for a new invite link.</Empty> : <ErrorState error={error} onRetry={retry} />
  if (data.alreadyMember) return <Navigate to={`/hq/${data.hq.id}`} replace />
  const join = async () => {
    setBusy(true)
    setErr('')
    try { navigate(`/hq/${(await api('/hq/join', { method: 'POST', body: { token } })).hq.id}`, { replace: true }) } catch (e) { setErr(e.message); setBusy(false) }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-10 text-center">
      <div className="mx-auto w-fit"><HqLogo hq={data.hq} size={64} /></div>
      <h1 className="mt-4 font-display text-2xl">Join {data.hq.name}</h1>
      <p className="mt-1 text-soft">{data.owner?.name || data.owner?.username} invited you to their team{data.hq.stage ? ` (${STAGES[data.hq.stage]})` : ''}.</p>
      {data.hq.oneLiner && <p className="mt-2 text-muted">{data.hq.oneLiner}</p>}
      <div className="mt-6"><FormError>{err}</FormError></div>
      <button className="btn btn-go mt-2 h-12 w-full" disabled={busy} onClick={join}>{busy ? 'Joining…' : 'Join the team'}</button>
      <p className="mt-3 text-sm text-muted">You'll be added to the team chat. You can leave any time.</p>
    </div>
  )
}
