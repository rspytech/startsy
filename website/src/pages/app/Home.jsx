// /home: the Community. Welcome card for new members, the composer, filters and the feed.
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { X } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { useFeed, useTopics } from '../../lib/useFeed'
import Composer from '../../components/Composer'
import FeedList from '../../components/FeedList'
import { Empty, useTitle } from '../../components/ui'

const FILTERS = [['', 'All'], ['post', 'Posts'], ['question', 'Questions'], ['article', 'Articles']]

function Welcome({ user, onIntro, onAsk, onClose }) {
  return (
    <section aria-labelledby="welcome" className="relative border-b border-line bg-surface px-4 py-5">
      <button onClick={onClose} aria-label="Close" className="absolute right-2 top-2 grid size-10 place-items-center text-muted hover:text-ink"><X size={18} /></button>
      <h2 id="welcome" className="font-display text-xl text-ink">Welcome, {user.name.split(' ')[0]}.</h2>
      <p className="mt-1 text-soft">Three ways to start:</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-go" onClick={onIntro}>Introduce yourself</button>
        <button className="btn btn-quiet" onClick={onAsk}>Ask your first question</button>
        <Link className="btn btn-quiet" to="/settings">Complete your profile</Link>
      </div>
    </section>
  )
}

export default function Home() {
  useTitle('Community')
  const { user } = useAuth()
  const topics = useTopics()
  const [params, setParams] = useSearchParams()
  const type = params.get('type') || ''
  const topic = params.get('topic') || ''
  const sort = params.get('sort') === 'top' ? 'top' : 'latest'
  const following = params.get('following') === '1' ? '1' : '' // only people you follow
  const [welcome, setWelcome] = useState(params.get('welcome') === '1' || !localStorage.getItem('startsy.welcomed'))
  const [preset, setPreset] = useState(null)
  const query = useMemo(() => new URLSearchParams(Object.entries({ type, topic, sort, following }).filter(([, v]) => v)).toString(), [type, topic, sort, following])
  const feed = useFeed(query)

  const setFilter = (k, v) => {
    const next = new URLSearchParams(params)
    next.delete('welcome')
    v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }
  const closeWelcome = () => { localStorage.setItem('startsy.welcomed', '1'); setWelcome(false) }
  const intro = () => {
    const bits = [user.founder?.startupName && `I'm building ${user.founder.startupName}: ${user.founder.oneLiner}`, user.builder?.skills?.length && `I can help with ${user.builder.skills.join(', ')}`].filter(Boolean)
    setPreset({ type: 'post', body: `Hi, I'm ${user.name} from ${user.college || user.city}. ${bits.join('. ')}.\n\nI'm here to ` })
    closeWelcome()
  }

  return (
    <>
      <h1 className="sr-only">Community</h1>
      {welcome && <Welcome user={user} onIntro={intro} onAsk={() => { setPreset({ type: 'question', title: '' }); closeWelcome() }} onClose={closeWelcome} />}
      <Composer topics={topics} preset={preset} onPosted={(p) => { if (!following && (!type || type === p.type)) feed.prepend(p) }} />
      <div className="sticky top-14 z-10 border-b border-line bg-night/95 px-4 py-3 lg:top-0">
        <div className="flex items-center gap-1.5 overflow-x-auto" role="group" aria-label="Show">
          {FILTERS.map(([v, l]) => <button key={l} className="chip shrink-0" aria-pressed={type === v} onClick={() => setFilter('type', v)}>{l}</button>)}
          <span className="mx-1 h-5 w-px shrink-0 bg-line-strong" aria-hidden="true" />
          <button className="chip shrink-0" aria-pressed={!!following} onClick={() => setFilter('following', following ? '' : '1')}>Following</button>
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <select aria-label="Topic" className="field !min-h-9 w-auto flex-1 !py-1 text-sm sm:flex-none" value={topic} onChange={(e) => setFilter('topic', e.target.value)}>
            <option value="">All topics</option>
            {topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
          <select aria-label="Sort" className="field !min-h-9 w-auto !py-1 text-sm" value={sort} onChange={(e) => setFilter('sort', e.target.value === 'top' ? 'top' : '')}>
            <option value="latest">Latest</option>
            <option value="top">Top this week</option>
          </select>
        </div>
      </div>
      <FeedList feed={feed} topics={topics} empty={
        <Empty title={type || topic || following ? 'Nothing here yet' : 'The Community is quiet'}>{following ? 'Posts from people you follow show here. Follow members from their profiles.' : sort === 'top' ? 'Nothing upvoted this week yet.' : 'Be the first: post above.'}</Empty>
      } />
    </>
  )
}
