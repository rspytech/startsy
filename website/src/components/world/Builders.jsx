// Builders to work with: search, who is free and how good their work was, and the form that offers somebody a seat.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { many, post, rupees } from '../../lib/world'
import { Avatar, ErrorState, Field, FormError, PostSkeleton, Spinner, useLoad } from '../ui'
import Sheet from './Sheet'
import { Range } from './parts'

const PAY = [0, 2000, 3000, 5000, 7500, 10000, 12500, 15000, 20000, 25000, 30000, 40000, 50000, 60000]

export function OfferSeat({ startup, user, text, onClose, onDone }) {
  const [x, setX] = useState({ title: '', pay: 7500, shares: 5 })
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const put = (k) => (v) => setX((o) => ({ ...o, [k]: v }))
  const send = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFail('')
    try { await post(`/world/startups/${startup.id}/seats`, { ...x, title: x.title.trim(), username: user.username }); onDone(user) } catch (err) { setFail(err.message); setBusy(false) }
  }
  return (
    <Sheet title={`A seat for ${user.name.split(' ')[0]}`} onClose={onClose} foot={<div className="space-y-2"><FormError>{fail}</FormError><button form="seat" className="btn btn-go w-full" disabled={busy || x.title.trim().length < 2}>{busy ? <Spinner label="Sending" /> : 'Send the offer'}</button></div>}>
      <form id="seat" onSubmit={send} className="space-y-5">
        {text && <p className="text-soft">“{text}”</p>}
        <Field label={`What will they do at ${startup.name}?`} value={x.title} onChange={(e) => put('title')(e.target.value)} maxLength={40} placeholder="Kitchen lead" required />
        <Range label="Pay" value={x.pay} say={(v) => (v ? `${rupees(v)} a month` : 'No pay')} steps={PAY} onChange={put('pay')} />
        <Range label="Shares" value={x.shares} say={(v) => `${v}%`} min={0} max={20} onChange={put('shares')} />
        <p className="text-sm text-muted">Shares are earned month by month over a year, from the second month on. Whoever leaves keeps what they earned. {user.name.split(' ')[0]} has three days to answer.</p>
      </form>
    </Sheet>
  )
}

export default function Builders({ onPick, picked = [], skip = [] }) { // `skip`: ids of people who are on the team already
  const [q, setQ] = useState('')
  const [asked, setAsked] = useState('')
  const [all, setAll] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAsked(q.trim()), 260); return () => clearTimeout(t) }, [q])
  const { data, loading, error, retry } = useLoad(`/world/builders${asked ? `?q=${encodeURIComponent(asked)}` : ''}`)
  const list = data?.builders.filter((b) => !skip.includes(b.user.id)) || []
  return (
    <>
      <div className="relative mx-4 mt-3">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={40} className="field !pl-10" placeholder="Name, skill or city" aria-label="Find builders" />
      </div>
      {error && !data ? <ErrorState error={error} onRetry={retry} /> : loading && !data ? <PostSkeleton count={2} />
        : !list.length ? <p className="px-4 pt-4 text-sm text-muted">{asked ? `Nobody found for "${asked}".` : 'No builder is looking for a team right now.'}</p> : (
          <ul className="mt-2">
            {list.slice(0, all ? 60 : 8).map((b) => (
              <li key={b.user.id} className="flex items-center gap-3 px-4 py-2.5">
                <Link to={`/u/${b.user.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar user={b.user} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ink hover:underline">{b.user.name}</span>
                    <span className="block truncate text-sm text-muted">{[b.city, b.skills.slice(0, 2).join(', ')].filter(Boolean).join(' · ') || 'Builder'}</span>
                    <span className="tnum block text-sm text-soft">{[b.jobs && `${many(b.jobs, 'job')}, quality ${b.quality}%`, b.busy ? 'Busy now' : b.wants && 'Looks for a team'].filter(Boolean).join(' · ')}</span>
                  </span>
                </Link>
                {onPick && <button type="button" className="btn btn-quiet !min-h-10 shrink-0 !px-4" disabled={!b.free || picked.includes(b.user.id)} aria-label={b.free && !picked.includes(b.user.id) ? `Offer ${b.user.name} a seat` : undefined} onClick={() => onPick(b.user)}>{picked.includes(b.user.id) ? 'Asked' : b.free ? 'Offer a seat' : 'In two teams'}</button>}
              </li>
            ))}
            {list.length > 8 && !all && <li><button type="button" onClick={() => setAll(true)} className="min-h-11 px-4 text-sm text-muted hover:text-ink">Show more</button></li>}
          </ul>
        )}
    </>
  )
}
