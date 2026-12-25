// /world/boards (docs/WORLD.md): who stands where. Five boards, one at a time, ten rows at most.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNewDay } from '../../../lib/live'
import { inWords, many } from '../../../lib/world'
import { Avatar, ErrorState, PostSkeleton, useLoad, useTitle } from '../../../components/ui'
import { Mark, Small } from '../../../components/world/parts'
import { Top } from './Team'

const BOARDS = [
  ['valuable', 'Most valuable', "What the founder's own shares are worth, once there are customers.", (r) => inWords(r.value), 'Nobody has sold anything yet. The first startup with customers stands here.'],
  ['loved', 'Most loved', 'How happy customers are, from 100 customers on.', (r) => `${r.value}%`, 'Needs a startup with 100 customers. Nobody is there yet.'],
  ['work', 'Most work given', 'For every ₹1 lakh of sales a month, one more person in the world has a job.', (r) => many(r.value, 'job'), 'Needs ₹1 lakh of sales in 30 days. Nobody is there yet.'],
  ['builders', 'Best builders', 'How good their work was, from five jobs for others on.', (r) => `${r.value}%`, 'Needs a builder with five finished jobs for others. Nobody is there yet.'],
  ['firsts', 'Firsts', 'Ideas nobody in this world had before.', (r) => r.date, 'An idea of your own that nobody had before stands here for good.'],
]

export default function Boards() {
  useTitle('Boards of startsy world')
  const { data, loading, error, retry } = useLoad('/world/boards')
  useNewDay(retry, '/world/boards')
  const [on, setOn] = useState('valuable')
  if (error && !data) return <ErrorState error={error} onRetry={retry} />
  if (loading && !data) return <><Top title="Boards" /><PostSkeleton count={3} /></>
  const [key, , line, value, empty] = BOARDS.find(([k]) => k === on)
  const rows = data[key]
  return (
    <>
      <Top title="Boards">{many(data.players, 'player')}, {many(data.economy.open, 'startup')} open</Top>
      <div className="flex flex-wrap gap-1.5 px-4 pt-5" role="group" aria-label="Which board">{BOARDS.map(([k, label]) => <button key={k} type="button" className="chip" aria-pressed={on === k} onClick={() => setOn(k)}>{label}</button>)}</div>
      <p className="px-4 pt-3 text-sm text-muted">{line}</p>
      {rows.length === 0 ? <p className="px-4 pt-5 text-soft">{empty}</p> : (
        <ol className="mt-2">
          {rows.map((r, i) => {
            const first = i === 0 && key !== 'firsts'
            return (
              <li key={r.id || r.user.id}>
                <Link to={r.user ? `/u/${r.user.username}` : `/world/s/${r.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface">
                  {key !== 'firsts' && <span className={`tnum w-6 shrink-0 text-center font-display text-lg ${first ? 'text-gold' : 'text-muted'}`}>{i + 1}</span>}
                  {r.user ? <Avatar user={r.user} size={40} /> : <Mark mark={r.mark || 'own'} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ink">{r.user ? r.user.name : r.name}</span>
                    <span className="block truncate text-sm text-muted">{r.user ? many(r.jobs, 'job') : `${r.founder?.name || 'Somebody'}${r.customers ? ` · ${many(r.customers, 'customer')}` : ''}${r.open === false ? ' · closed' : ''}`}</span>
                  </span>
                  <span className="tnum shrink-0 text-right text-ink">{value(r)}</span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
      <Small />
    </>
  )
}
