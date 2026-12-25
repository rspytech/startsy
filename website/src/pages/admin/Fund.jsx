// Admin -> Fund (owner only): the startsy fund of startsy world. Founders pitch to it once a week. Here the owner sees the pitch with the
// startup's true numbers, picks an answer and can write a few words with it (founder, 2026-12-25: "if i reject a funding round from
// admin, i should be able to send a note of rejection"). Whoever gets no answer within three days hears that from the game.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { useLive } from '../../lib/live'
import { ErrorState, Field, FormError, PostSkeleton, useLoad } from '../../components/ui'
import { CITY } from '../../../../web-backend/src/world/engine.js'
import { FREE, STAGES } from '../../../../web-backend/src/world/path.js'
import { ago, num } from '../../world/format'
import { brief } from '../../world/steps'
import { Card, Explains, Money, Seg, Stat, Tile } from '../../world/ui'
import '../../world/world.css'
import { when } from './worldLists'

const DAYS3 = 3 * 864e5
export default function Fund() {
  const { data, error, loading, retry, set } = useLoad('/admin/world/fund'), again = () => api('/admin/world/fund').then(set, () => {})
  useLive('notification', again)
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const open = data.asks.filter((x) => x.status === 'open').reverse(), done = data.asks.filter((x) => x.status !== 'open')
  return (
    <Explains of={null}>{() => (
      <div className="space-y-4 px-4 py-4">
        {open.length === 0 && <Card title="No pitch is waiting"><p className="text-sm text-muted">Founders can pitch to the startsy fund once a week, from the Angel round on. You get a notice when somebody does.</p></Card>}
        {open.map((x) => <Pitch key={x.id} x={x} parts={data.parts} onDone={(fund) => set({ ...data, asks: data.asks.map((a) => (a.id === x.id ? { ...a, ...fund } : a)) })} />)}
        {done.length > 0 && (
          <Card title="Answered before">
            <ul className="divide-y divide-line">{done.map((x) => (
              <li key={x.id} className="flex items-start gap-3 py-3 text-sm first:pt-0 last:pb-0">
                <Tile biz={x.biz} size={36} />
                <div className="min-w-0 flex-1"><Link to={`/admin/world/startups/${x.id}`} className="hover:underline">{x.name}</Link><p className="text-soft">{x.cash ? <>You gave <Money n={x.cash} /> for {data.parts[x.status] * 100}%.</> : x.status === 'late' ? 'Nobody answered within three days.' : 'You said no.'}</p>{x.note && <p className="mt-1 whitespace-pre-line text-muted">“{x.note}”</p>}</div>
                <span className="shrink-0 text-xs text-muted">{when(x.at)}</span>
              </li>
            ))}</ul>
          </Card>
        )}
      </div>
    )}</Explains>
  )
}

function Pitch({ x, parts, onDone }) {
  const [size, setSize] = useState(null), [note, setNote] = useState(''), [state, setState] = useState({}), part = parts[size], cash = x.value * part * FREE
  const send = async () => {
    setState({ busy: true })
    try { onDone((await api(`/admin/world/fund/${x.id}`, { method: 'POST', body: { size, ...(note.trim() && { note: note.trim() }) } })).fund) } catch (e) { setState({ error: e.message }) }
  }
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Tile biz={x.biz} size={44} />
        <div className="min-w-0 flex-1"><h2 className="truncate font-display text-lg leading-tight">{x.name}</h2><p className="text-sm text-muted">{x.who?.name || x.who?.username}, {brief(x.biz)} in {CITY[x.city].name}</p></div>
        <Link to={`/admin/world/startups/${x.id}`} className="shrink-0 text-sm text-go hover:underline">Their books</Link>
      </div>
      <p className="mt-3 whitespace-pre-line text-soft">“{x.text}”</p>
      <p className="mt-1.5 text-xs text-muted">Sent {ago(x.at)}. Answer until {when(x.at + DAYS3)}.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat name="Worth" term="valuation" value={`§${num(x.value)}`} />
        <Stat name="Net profit an hour" term="net" value={`${x.net < 0 ? '−' : ''}§${num(Math.abs(x.net))}`} tone={x.net < 0 ? 'text-alert' : ''} />
        <Stat name="Stage" value={STAGES[x.stage].name} />
        <Stat name="Still the founder's" term="dilution" value={`${x.own}%`} />
      </div>
      <div className="mt-4 space-y-3">
        <Seg label="Your answer" value={size} onChange={setSize} options={Object.entries(parts).map(([k, p]) => [k, p ? `${p * 100}%` : 'No'])} />
        <p className="text-sm text-soft">{size === null ? 'Say no, or how much of the company you take for your money.' : part ? <>They get <Money n={cash} /> of game money at once, you own {part * 100}% of {x.name}.</> : 'No money this time. They can pitch again next week.'}</p>
        <Field as="textarea" rows={3} maxLength={400} label={part === 0 ? 'Why not? Your note to them' : 'Your note to them'} value={note} onChange={(e) => setNote(e.target.value)} hint="They read it in the game, signed by the startsy team. You can leave it empty." />
        <FormError>{state.error}</FormError>
        <button type="button" className="btn btn-go w-full" disabled={size === null || state.busy} onClick={send}>{state.busy ? 'Sending…' : size === null ? 'Pick your answer' : part ? 'Send the money' : 'Send your answer'}</button>
      </div>
    </Card>
  )
}
