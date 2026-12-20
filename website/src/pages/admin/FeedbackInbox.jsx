// Admin -> Feedback: what members sent from /feedback. Mark it resolved, or open it again.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { fullDate, timeAgo } from '../../lib/format'
import { Avatar, Empty, ErrorState, FormError, PostSkeleton, useLoad } from '../../components/ui'

const KINDS = [['', 'Everything'], ['issue', 'Issues'], ['suggestion', 'Suggestions']]
const DEVICE = { phone: 'phone', tablet: 'tablet', desktop: 'computer' }

export default function FeedbackInbox() {
  const [status, setStatus] = useState('open')
  const [kind, setKind] = useState('')
  const { data, error, loading, retry, set } = useLoad(() => api(`/admin/feedback?status=${status}&kind=${kind}`), [status, kind])
  const [err, setErr] = useState('')
  const move = async (f) => {
    const next = status === 'open' ? 'resolved' : 'open'
    setErr('')
    try {
      await api(`/admin/feedback/${f.id}/status`, { method: 'POST', body: { status: next } })
      set({ counts: { ...data.counts, [status]: data.counts[status] - 1, [next]: data.counts[next] + 1 }, feedback: data.feedback.filter((x) => x.id !== f.id) })
    } catch (e) { setErr(e.message) }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-4 py-3">
        <div className="flex gap-1.5" role="group" aria-label="Status">
          {[['open', 'Open'], ['resolved', 'Resolved']].map(([k, l]) => (
            <button key={k} className="chip" aria-pressed={status === k} onClick={() => setStatus(k)}>{l}{data && <span className="tnum">{data.counts[k]}</span>}</button>
          ))}
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Kind">
          {KINDS.map(([k, l]) => <button key={l} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}
        </div>
      </div>
      {err && <div className="px-4 pt-3"><FormError>{err}</FormError></div>}
      {loading ? <PostSkeleton count={3} /> : error ? <ErrorState error={error} onRetry={retry} /> : data.feedback.length === 0 ? (
        <Empty title={status === 'open' ? 'Nothing open' : 'Nothing resolved yet'}>{status === 'open' ? 'Members send feedback from Settings or the menu. It shows up here.' : 'Notes you mark as resolved move here.'}</Empty>
      ) : (
        <ul>
          {data.feedback.map((f) => (
            <li key={f.id} className="border-b border-line px-4 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="text-sm text-muted"><span className={f.kind === 'issue' ? 'text-alert' : 'text-go'}>{f.kind === 'issue' ? 'Issue' : 'Suggestion'}</span> · {f.area}</p>
                  <p className="mt-0.5 font-medium text-ink">{f.detail}</p>
                  {f.text && <p className="mt-2 whitespace-pre-line break-words text-soft">{f.text}</p>}
                  <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                    {f.user && <><Avatar user={f.user} size={20} /><Link to={`/u/${f.user.username}`} className="text-soft hover:underline">{f.user.name || `@${f.user.username}`}</Link><a href={`mailto:${f.user.email}`} className="hover:underline">{f.user.email}</a> ·</>}
                    <span title={fullDate(f.createdAt)}>{timeAgo(f.createdAt)}</span>
                    {f.device && <span>· on a {DEVICE[f.device]}</span>}
                    {f.resolvedAt && <span>· resolved {fullDate(f.resolvedAt)}{f.resolvedBy && ` by ${f.resolvedBy}`}</span>}
                  </p>
                </div>
                <button className={`btn ${status === 'open' ? 'btn-go' : 'btn-quiet'}`} onClick={() => move(f)}>{status === 'open' ? 'Mark resolved' : 'Open again'}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
