// /u/:username: someone's profile and their posts (anonymous questions are never listed for others),
// follower / following counts, and Follow, Message and Block for other people's profiles.
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Clock, ExternalLink, MapPin, MessageCircle, MoreHorizontal } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useFeed, useTopics } from '../../lib/useFeed'
import { fullDate, STAGES } from '../../lib/format'
import RoleTag from '../../components/RoleTag'
import FeedList from '../../components/FeedList'
import HqCards from '../../components/HqCard'
import WorldProfile from '../../components/WorldProfile'
import { Avatar, Empty, ErrorState, Stuck, useLoad, useTitle } from '../../components/ui'

// Follow / Following, Message (when you follow each other) and a menu with Block.
function Actions({ username, name, social, onSocial }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState(false)
  const act = async (path, method) => {
    setBusy(true)
    try { onSocial((await api(`/users/${username}/${path}`, { method })).social) } catch (e) { alert(e.message) } finally { setBusy(false) }
  }
  const message = async () => {
    setBusy(true)
    try { navigate(`/messages/${(await api('/chats/direct', { method: 'POST', body: { username } })).chat.id}`) } catch (e) { alert(e.message); setBusy(false) }
  }
  if (social.viewerBlocked)
    return <button className="btn btn-quiet" disabled={busy} onClick={() => act('block', 'DELETE')}>Unblock</button>
  return (
    <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
      {social.canMessage && <button className="btn btn-quiet px-3 sm:px-4" disabled={busy} onClick={message}><MessageCircle size={16} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Message</span></button>}
      {social.viewerFollows
        ? <button className="btn btn-quiet" disabled={busy} onClick={() => act('follow', 'DELETE')} aria-label={`Unfollow ${name}`}>Following</button>
        : <button className="btn btn-go" disabled={busy} onClick={() => act('follow', 'POST')}>{social.followsViewer ? 'Follow back' : 'Follow'}</button>}
      <button className="grid size-11 place-items-center rounded-full text-muted hover:text-ink" aria-label={`More options for ${name}`} aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreHorizontal size={20} aria-hidden="true" /></button>
      {menu && (
        <div role="menu" className="pop-in origin-top-right absolute right-0 top-12 z-20 min-w-44 rounded-xl border border-line-strong bg-raised p-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <button role="menuitem" className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-alert hover:bg-surface"
            onClick={() => { setMenu(false); if (confirm(`Block ${name}? You will stop following each other, and neither of you can message the other.`)) act('block', 'POST') }}>Block</button>
        </div>
      )}
    </div>
  )
}

export default function Profile() {
  const { username } = useParams()
  const { user: me } = useAuth()
  const topics = useTopics()
  const { data, error, loading, retry } = useLoad(`/users/${encodeURIComponent(username)}`)
  const [type, setType] = useState('')
  const query = useMemo(() => `author=${encodeURIComponent(username)}${type ? `&type=${type}` : ''}`, [username, type])
  const feed = useFeed(query)
  const u = data?.user
  const [social, setSocial] = useState(null)
  const counts = social || data?.social
  useTitle(u ? u.name || u.username : 'Profile')
  const isMe = me.username === username
  useEffect(() => setSocial(null), [username])

  if (loading) return <div className="space-y-3 p-4" aria-busy="true"><Stuck /><div className="skel size-20 rounded-full" /><div className="skel h-5 w-40" /><div className="skel h-3 w-56" /></div>
  if (error) return error.status === 404 ? <Empty title="No one here">There's no member with the username {username}.</Empty> : <ErrorState error={error} onRetry={retry} />

  return (
    <>
      <section className="border-b border-line px-4 pb-5 pt-6">
        <div className="flex items-start justify-between gap-4">
          <Avatar user={u} size={80} />
          {isMe ? <Link to="/settings" className="btn btn-quiet">Edit profile</Link> : counts && <Actions username={u.username} name={u.name || u.username} social={counts} onSocial={setSocial} />}
        </div>
        <h1 className="mt-4 font-display text-2xl text-ink">{u.name || u.username}</h1>
        <p className="text-muted">@{u.username}{u.roles?.length > 0 && <> · <RoleTag user={u} /></>}{counts?.followsViewer && <span className="ml-2 rounded bg-raised px-1.5 py-0.5 text-xs text-soft">Follows you</span>}</p>
        {counts && (
          <p className="mt-2 flex gap-4 text-sm">
            <Link to={`/u/${u.username}/followers`} className="text-muted hover:text-ink"><span className="tnum font-medium text-ink">{counts.followerCount}</span> {counts.followerCount === 1 ? 'follower' : 'followers'}</Link>
            <Link to={`/u/${u.username}/following`} className="text-muted hover:text-ink"><span className="tnum font-medium text-ink">{counts.followingCount}</span> following</Link>
          </p>
        )}
        {u.bio && <p className="mt-3 max-w-[60ch] whitespace-pre-line text-soft">{u.bio}</p>}
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
          {(u.college || u.city) && <li className="flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{[u.college, u.city].filter(Boolean).join(', ')}</li>}
          <li>Joined {fullDate(u.createdAt)}</li>
          {u.links?.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-go hover:underline">{l.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}<ExternalLink size={13} aria-hidden="true" /></a></li>)}
        </ul>
        {(u.roles.includes('founder') && u.founder?.startupName) && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[0.8125rem] text-muted">Building</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-display text-lg leading-tight text-ink">{u.founder.startupName}</span>{u.founder.stage && <span className="inline-flex h-6 items-center rounded-full border border-go/40 px-2.5 text-xs font-medium leading-none text-go">{STAGES[u.founder.stage]}</span>}</p>
            {u.founder.oneLiner && <p className="text-soft">{u.founder.oneLiner}</p>}
          </div>
        )}
        <HqCards username={u.username} isMe={isMe} isFounder={u.roles.includes('founder')} />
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
        {data.world !== undefined && <WorldProfile world={data.world} user={u} isMe={isMe} />}
      </section>
      <div className="flex gap-1.5 border-b border-line px-4 py-3" role="group" aria-label="Show">
        {[['', 'All'], ['post', 'Posts'], ['question', 'Questions'], ['article', 'Articles']].map(([v, l]) => <button key={l} className="chip" aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>)}
      </div>
      <FeedList feed={feed} topics={topics} empty={<Empty title="Nothing yet">{isMe ? 'Your posts will show here.' : `${u.name || u.username} hasn't posted yet.`}</Empty>} />
    </>
  )
}
