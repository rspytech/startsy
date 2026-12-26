// Admin -> World -> Fund (owner only): the startsy fund of startsy world. Founders pitch to it once a week. Here the owner sees the pitch
// with the startup's true numbers, picks an answer and can write a few words with it (founder, 2026-12-25: "if i reject a funding round
// from admin, i should be able to send a note of rejection"). Whoever gets no answer within three days hears that from the game.
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { api } from '../../lib/api'
import { useLive } from '../../lib/live'
import { ErrorState, Field, FormError, PostSkeleton, useLoad } from '../../components/ui'
import { CITY } from '../../../../web-backend/src/world/engine.js'
import { FREE, STAGES } from '../../../../web-backend/src/world/path.js'
import { ago, num, real } from '../../world/format'
import { brief } from '../../world/steps'
import { Btn, Figures, Fold, Icon, Item, Money, Tile } from '../../world/ui'
import { Steps } from './WorldControl'
import { when } from './worldLists'

const DAYS3 = 3 * 864e5
export default function Fund() {
  const { again } = useOutletContext(), { data, error, loading, retry, set } = useLoad('/admin/world/fund'), [on, setOn] = useState(null)
  useLive('notification', () => api('/admin/world/fund').then(set, () => {}))
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const open = data.asks.filter((x) => x.status === 'open').reverse(), done = data.asks.filter((x) => x.status !== 'open')
  return (
    <>
      {open.length === 0 && <div className="w-box px-4 py-6 text-center"><p className="font-display text-lg">No pitch is waiting</p><p className="mt-1 text-sm text-muted">You get a notice when somebody pitches.</p></div>}
      <div className="grid items-start gap-3 lg:grid-cols-2">{open.map((x, i) => (
        <section key={x.id} className="w-box px-3.5 pb-3.5">
          <ul><Item pic={<Tile biz={x.biz} />} name={x.name} sub={`${brief(x.biz)} in ${CITY[x.city].name}`} to={`/admin/world/startups/${x.id}`} right={<span className="shrink-0 text-right text-xs text-muted">{x.at + DAYS3 > Date.now() ? <>Answer within<br />{real((x.at + DAYS3 - Date.now()) / 1000)}</> : 'Closing'}</span>} /></ul>
          <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-soft">“{x.text}”</p>
          <Btn tone={i ? 'quiet' : ''} className="mt-3 w-full" onClick={() => setOn(x)}>Answer</Btn>
        </section>
      ))}</div>
      {done.length > 0 && (
        <Fold name="Answered before" right={done.length}>
          <ul className="-my-2">{done.map((x) => (
            <li key={x.id} className="w-item items-start text-sm">
              <Tile biz={x.biz} size={36} />
              <div className="min-w-0 flex-1"><Link to={`/admin/world/startups/${x.id}`} className="hover:text-go">{x.name}</Link><p className="text-muted">{x.cash ? <><Money n={x.cash} className="text-go" /> for {data.parts[x.status] * 100}%</> : x.status === 'late' ? 'No answer within three days' : 'No'}</p>{x.note && <p className="mt-0.5 whitespace-pre-line text-soft">“{x.note}”</p>}</div>
              <span className="shrink-0 text-xs text-muted">{when(x.at).split(',').slice(0, 2).join(',')}</span>
            </li>
          ))}</ul>
        </Fold>
      )}
      {on && <Pitch x={on} parts={data.parts} onClose={() => setOn(null)} onDone={(fund) => { set({ ...data, asks: data.asks.map((a) => (a.id === on.id ? { ...a, ...fund } : a)) }); setOn(null); again() }} />}
    </>
  )
}
function Pitch({ x, parts, onClose, onDone }) { // read it, say how much, add a few words
  const [size, setSize] = useState(null), [note, setNote] = useState(''), [state, setState] = useState({}), part = parts[size], cash = (p) => x.value * p * FREE
  const send = async () => {
    setState({ busy: true })
    try { onDone((await api(`/admin/world/fund/${x.id}`, { method: 'POST', body: { size, ...(note.trim() && { note: note.trim() }) } })).fund) } catch (e) { setState({ error: e.message }) }
  }
  return (
    <Steps title={x.name} sub={size === null ? `${x.who?.name || x.who?.username}, ${ago(x.at)}` : part ? `§${num(cash(part))} for ${part * 100}%` : 'No money this time'} step={size === null ? 0 : 1} of={2} onBack={() => setSize(null)} onClose={onClose}>
      {size === null ? (
        <>
          <p className="whitespace-pre-line text-soft">“{x.text}”</p>
          <Figures list={[['Worth', `§${num(x.value)}`, 'valuation'], ['Profit an hour', `${x.net < 0 ? '−' : '+'}§${num(Math.abs(x.net))}`, 'net', x.net < 0 ? 'text-alert' : 'text-go'], ['Stage', STAGES[x.stage].name]]} />
          <ul className="w-box w-list">{Object.entries(parts).map(([k, p]) => <Item key={k} icon={p ? 'bills' : 'close'} dark name={p ? `${p * 100}% of ${x.name}` : 'No'} sub={p ? <>They get <Money n={cash(p)} /></> : 'They can pitch again next week'} onOpen={() => setSize(k)} right={<Icon name="right" size={18} className="text-muted" />} />)}</ul>
        </>
      ) : (
        <>
          <Field as="textarea" rows={3} maxLength={400} label={part ? 'Your note to them' : 'Why not? Your note to them'} value={note} onChange={(e) => setNote(e.target.value)} hint="Optional. Signed by the startsy team." />
          <FormError>{state.error}</FormError>
          <Btn className="w-full" disabled={state.busy} onClick={send}>{state.busy ? 'Sending' : part ? 'Send the money' : 'Send your answer'}</Btn>
        </>
      )}
    </Steps>
  )
}
