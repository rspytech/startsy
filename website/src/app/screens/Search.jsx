// Find people (same endpoint as the app's Newsletter tab search) and read newsletters.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { api } from '../api'
import { Avatar, EmptyState, Skeleton, timeAgo } from '../ui'

export default function Search() {
  const [q, setQ] = useState('')
  const [people, setPeople] = useState([])
  const [news, setNews] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/admin/getAllNewletters').then((d) => setNews(d.data || []), (e) => (setNews([]), setError(e.message)))
  }, [])

  useEffect(() => {
    const term = q.trim().toLowerCase()
    if (!term) return setPeople([])
    // The server drops the first character of the name (the app sends a prefix).
    const t = setTimeout(() => api(`/api/getUserNameSuggestions/@${encodeURIComponent(term)}`).then((d) => setPeople(d.data || []), () => setPeople([])), 250)
    return () => clearTimeout(t)
  }, [q])

  return (
    <section className="p-4">
      <h1 className="sr-only">Search</h1>
      <label className="relative block">
        <span className="sr-only">Search people</span>
        <SearchIcon size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" autoComplete="off" type="search"
          className="w-full rounded-xl border border-line-strong bg-night py-3 pl-10 pr-3 text-[15px] text-ink placeholder:text-muted outline-none focus:border-go" />
      </label>

      {q.trim() && (
        <ul className="mt-3">
          {people.length === 0 && <li className="py-6 text-center text-sm text-muted">No one by that name yet</li>}
          {people.map((p) => (
            <li key={p._id}>
              <Link to={`/u/${p._id}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-raised">
                <Avatar src={p.profilePhoto} name={p.userName} />
                <span><span className="block text-ink">{p.userName}</span><span className="block text-[13px] text-muted">{p.role}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!q.trim() && (
        <>
          <h2 className="mb-2 mt-6 font-display text-lg text-ink">Newsletter</h2>
          {error && <p className="text-sm text-alert">{error}</p>}
          {!news && <Skeleton className="h-24" />}
          {news?.length === 0 && !error && <EmptyState title="No newsletters yet" />}
          <ul className="space-y-3">
            {news?.map((n) => (
              <li key={n._id} className="rounded-xl border border-line bg-surface p-4">
                {n.newsletterImage && <img src={n.newsletterImage} alt="" loading="lazy" className="mb-3 w-full rounded-lg object-cover" />}
                <p className="font-medium text-ink">{n.title}</p>
                <p className="mt-1 whitespace-pre-line text-[15px] text-soft">{n.content}</p>
                <p className="mt-2 text-[13px] text-muted">
                  {n.taggedUser?._id ? <Link to={`/u/${n.taggedUser._id}`} className="text-go hover:underline">@{n.taggedUserName}</Link> : n.taggedUserName} · {timeAgo(n.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
