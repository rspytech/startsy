// /u/:username: someone's profile and their posts (anonymous questions are never listed for others).
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Clock, ExternalLink, MapPin } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useFeed, useTopics } from '../../lib/useFeed'
import { fullDate, roleLabel, STAGES } from '../../lib/format'
import FeedList from '../../components/FeedList'
import { Avatar, Empty, ErrorState, useLoad, useTitle } from '../../components/ui'

export default function Profile() {
  const { username } = useParams()
  const { user: me } = useAuth()
  const topics = useTopics()
  const { data, error, loading, retry } = useLoad(() => api(`/users/${encodeURIComponent(username)}`), [username])
  const [type, setType] = useState('')
  const query = useMemo(() => `author=${encodeURIComponent(username)}${type ? `&type=${type}` : ''}`, [username, type])
  const feed = useFeed(query)
  const u = data?.user
  useTitle(u ? u.name || u.username : 'Profile')
  const isMe = me.username === username

  if (loading) return <div className="space-y-3 p-4" aria-busy="true"><div className="skel size-20 rounded-full" /><div className="skel h-5 w-40" /><div className="skel h-3 w-56" /></div>
  if (error) return error.status === 404 ? <Empty title="No one here">There's no member with the username {username}.</Empty> : <ErrorState error={error} onRetry={retry} />

  return (
    <>
      <section className="border-b border-line px-4 pb-5 pt-6">
        <div className="flex items-start justify-between gap-4">
          <Avatar user={u} size={80} />
          {isMe && <Link to="/settings" className="btn btn-quiet">Edit profile</Link>}
        </div>
        <h1 className="mt-4 font-display text-2xl text-ink">{u.name || u.username}</h1>
        <p className="text-muted">@{u.username}{roleLabel(u.roles) && ` · ${roleLabel(u.roles)}`}</p>
        {u.bio && <p className="mt-3 max-w-[60ch] whitespace-pre-line text-soft">{u.bio}</p>}
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
          {(u.college || u.city) && <li className="flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{[u.college, u.city].filter(Boolean).join(', ')}</li>}
          <li>Joined {fullDate(u.createdAt)}</li>
          {u.links?.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-go hover:underline">{l.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}<ExternalLink size={13} aria-hidden="true" /></a></li>)}
        </ul>
        {(u.roles.includes('founder') && u.founder?.startupName) && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[0.8125rem] text-muted">Building</p>
            <p className="mt-1 font-display text-lg text-ink">{u.founder.startupName}{u.founder.stage && <span className="ml-2 align-middle text-sm font-sans text-go">{STAGES[u.founder.stage]}</span>}</p>
            {u.founder.oneLiner && <p className="text-soft">{u.founder.oneLiner}</p>}
          </div>
        )}
        {u.roles.includes('builder') && u.builder?.skills?.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[0.8125rem] text-muted">Can help with</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">{u.builder.skills.map((s) => <li key={s} className="rounded-full border border-line-strong px-3 py-1 text-sm text-soft">{s}</li>)}</ul>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              {u.builder.hoursPerWeek > 0 && <span className="inline-flex items-center gap-1.5"><Clock size={15} aria-hidden="true" />{u.builder.hoursPerWeek} hours a week</span>}
              {u.builder.openToJoin && <span className="text-go">Open to joining a team</span>}
              {u.builder.proofLink && <a href={u.builder.proofLink} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-go hover:underline">Their work<ExternalLink size={13} aria-hidden="true" /></a>}
            </p>
          </div>
        )}
      </section>
      <div className="flex gap-1.5 border-b border-line px-4 py-3" role="group" aria-label="Show">
        {[['', 'All'], ['post', 'Posts'], ['question', 'Questions'], ['article', 'Articles']].map(([v, l]) => <button key={l} className="chip" aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>)}
      </div>
      <FeedList feed={feed} topics={topics} empty={<Empty title="Nothing yet">{isMe ? 'Your posts will show here.' : `${u.name || u.username} hasn't posted yet.`}</Empty>} />
    </>
  )
}
