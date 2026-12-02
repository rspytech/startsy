import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth'
import { Avatar, Button, EmptyState, ErrorState, Skeleton, timeAgo } from '../ui'

export default function Notifications() {
  const { user } = useAuth()
  const [items, setItems] = useState(null)
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')

  const load = () => {
    setError('')
    api('/notification/getUserNotifiation').then(
      (d) => setItems(d.data || []),
      (e) => (e instanceof ApiError && e.status === 404 ? setItems([]) : setError(e.message)),
    )
    // Founders: investor connection requests (accept / reject), as in the app's AllRequests screen.
    if (user.role === 'Founder') api('/founder/getFounderNotifications').then((d) => setRequests(d.data || d || []), () => {})
  }
  useEffect(load, [])

  const answer = async (id, accept) => {
    try {
      await api(`/founder/${accept ? 'acceptRequest' : 'rejectRequest'}/${id}`, { method: 'POST' })
      setRequests((r) => r.filter((x) => (x._id || x.investorId) !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />
  return (
    <section>
      <h1 className="p-4 pb-2 font-display text-2xl text-ink">Notifications</h1>
      {Array.isArray(requests) && requests.length > 0 && (
        <div className="border-b border-line p-4">
          <h2 className="mb-3 text-sm font-medium text-soft">Investor requests</h2>
          {requests.map((r) => {
            const inv = r.investorId || r.sender || r
            const id = inv._id || r._id
            return (
              <div key={id} className="flex items-center gap-3 py-2">
                <Avatar src={inv.profilePhoto} name={inv.userName} />
                <span className="min-w-0 flex-1 truncate text-ink">{inv.userName}</span>
                <Button className="py-1.5" onClick={() => answer(id, true)}>Accept</Button>
                <Button variant="danger" className="py-1.5" onClick={() => answer(id, false)}>Decline</Button>
              </div>
            )
          })}
        </div>
      )}
      {!items && <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>}
      {items?.length === 0 && <EmptyState title="You're all caught up">Upvotes, comments and follows show up here</EmptyState>}
      <ul>
        {items?.map((n) => {
          const from = n.sendingUserId || {}
          return (
            <li key={n._id} className="flex items-start gap-3 border-b border-line px-4 py-3">
              <Link to={from._id ? `/u/${from._id}` : '#'}><Avatar src={from.profilePhoto} name={from.userName} /></Link>
              <div className="min-w-0 flex-1 text-[15px]">
                <p className="text-soft">{n.notificationMessage || n.notificationType}</p>
                <p className="text-[13px] text-muted">{timeAgo(n.timestamp || n.createdAt)}</p>
              </div>
              {n.postId && <Link to={`/post/${n.postId._id || n.postId}`} className="text-sm text-go hover:underline">View</Link>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
