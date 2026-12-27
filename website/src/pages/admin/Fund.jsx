// Admin -> World -> Fund (owner only): the startsy fund of startsy world. All money for a part of a startup comes from here (founder, 2026-12-27:
// "it should be routed to me"). Each request shows the startup's true numbers; the owner gives the money, names other terms or says no, with a few
// words if they like. Whoever gets no answer within three days hears that from the game.
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { api } from '../../lib/api'
import { useLive } from '../../lib/live'
import { ErrorState, FormError, PostSkeleton, useLoad } from '../../components/ui'
import { CITY } from '../../../../web-backend/src/world/engine.js'
import { PRICES, priceOfPart } from '../../../../web-backend/src/world/fund.js'
import { STAGES, USES } from '../../../../web-backend/src/world/path.js'
import { PLAN, Slide, share } from '../../world/Deck'
import { lower, num, real, words } from '../../world/format'
import { brief } from '../../world/steps'
import { Btn, Fold, Item, Say, Tile } from '../../world/ui'
import { when } from './worldLists'

const DAYS3 = 3 * 864e5
const wants = (x) => ({ part: x.part || 0.1, sum: x.sum || priceOfPart(x.value, 0.1, 1) }) // a request from before 2026-12-27 had no terms in it: a tenth at the fair price
export const answered = (x) => { // what became of a request, in words
  const { part, sum } = wants(x), money = (y) => `§${num(y.sum)} for ${share(y.part)}`
  return x.cash ? `You gave §${num(x.cash)}` : x.status === 'open' ? 'It waits for your answer' : x.status === 'yes' ? `You gave ${money({ part, sum })}` : x.status === 'offer' ? `You offered ${money(x.offer)}` : x.status === 'taken' ? `They took ${money(x.offer)}` : x.status === 'refused' ? `They refused ${money(x.offer)}` : x.status === 'late' ? 'No answer within three days' : x.status === 'gone' ? 'The startup is gone' : 'You said no'
}
export default function Fund() {
  const { again } = useOutletContext(), { data, error, loading, retry, set } = useLoad('/admin/world/fund')
  useLive('notification', () => api('/admin/world/fund').then(set, () => {}))
  if (loading) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const open = data.asks.filter((x) => x.status === 'open').reverse(), done = data.asks.filter((x) => x.status !== 'open')
  const onDone = (x) => (fund) => { set({ ...data, asks: data.asks.map((a) => (a.id === x.id ? { ...a, ...fund } : a)) }); again() }
  return (
    <>
      {open.length === 0 && <div className="w-box px-4 py-6 text-center"><p className="font-display text-lg">Nobody is waiting</p><p className="mt-1 text-sm text-muted">You get a notice when somebody asks for money.</p></div>}
      <div className="grid items-start gap-3 lg:grid-cols-2">{open.map((x) => <Request key={`${x.id}${x.at}`} x={x} onDone={onDone(x)} />)}</div>
      {done.length > 0 && (
        <Fold name="Answered before" right={done.length}>
          <ul className="-my-2">{done.map((x) => (
            <li key={x.id} className="w-item items-start text-sm">
              <Tile biz={x.biz} size={36} />
              <div className="min-w-0 flex-1"><Link to={`/admin/world/startups/${x.id}`} className="hover:text-go">{x.name}</Link><p className="text-muted"><Say>{answered(x)}</Say></p>{(x.words || (!x.show && x.note)) && <p className="mt-0.5 whitespace-pre-line text-soft">“{x.words || x.note}”</p>}</div>
              <span className="shrink-0 text-xs text-muted">{when(x.at).split(',').slice(0, 2).join(',')}</span>
            </li>
          ))}</ul>
        </Fold>
      )}
    </>
  )
}
function Request({ x, onDone }) {
  const { part, sum } = wants(x), [other, setOther] = useState(false), [money, setMoney] = useState(''), [percent, setPercent] = useState(''), [note, setNote] = useState(''), [state, setState] = useState({}), mine = { sum: Number(money), part: parseFloat(percent.replace(',', '.')) }, ok = mine.sum >= 1 && mine.part >= 0.1 && mine.part <= 100
  const send = async (how) => {
    setState({ busy: true })
    try { onDone((await api(`/admin/world/fund/${x.id}`, { method: 'POST', body: { how, ...(how === 'offer' && mine), ...(note.trim() && { note: note.trim() }) } })).fund) } catch (e) { setState({ error: e.message }) }
  }
  const against = PRICES.find(([p]) => Math.abs(sum - priceOfPart(x.value, part, p)) < 2)?.[1], use = USES[x.use]?.id
  return (
    <section className="w-box space-y-3 px-3.5 pb-3.5">
      <ul><Item pic={<Tile biz={x.biz} />} name={x.name} sub={`${x.who?.name || x.who?.username}, ${CITY[x.city].name}, ${STAGES[x.stage].name}`} to={`/admin/world/startups/${x.id}`} right={<span className="shrink-0 text-right text-xs text-muted">{x.at + DAYS3 > Date.now() ? <>Answer within<br />{real((x.at + DAYS3 - Date.now()) / 1000)}</> : 'Closing'}</span>} /></ul>
      <div><p className="font-display text-xl leading-tight"><Say>{`§${num(sum)} for ${share(part)}`}</Say></p><p className="mt-1 text-sm text-muted"><Say>{`${brief(x.biz)}, worth §${num(x.value)} today. ${against ? `${against}${against === 'The fair price' ? '' : ' than it is worth'}. ` : ''}${use ? `For ${use === 'both' ? 'product and marketing' : lower(PLAN[use][0])}.` : ''}`}</Say></p></div>
      {x.show?.map((d, i) => <Slide key={i} data={d} />)}
      {(x.show ? x.note : x.text) && <p className="whitespace-pre-line text-sm text-soft">“{x.show ? x.note : x.text}”</p>}
      {other && (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label className="text-muted">S bills<input value={money} onChange={(e) => setMoney(e.target.value.replace(/\D/g, '').slice(0, 17))} inputMode="numeric" className="field tnum mt-1" /><span className="mt-1 block text-xs">{mine.sum > 0 && words(mine.sum)}</span></label>
          <label className="text-muted">Part in %<input value={percent} onChange={(e) => setPercent(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} inputMode="decimal" className="field tnum mt-1" /><span className="mt-1 block text-xs">{mine.part === 100 ? 'Buys all of it' : '100 buys all of it'}</span></label>
        </div>
      )}
      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} rows={2} aria-label="A note to them" placeholder="A note, they read this" className="field resize-none text-sm" />
      <FormError>{state.error}</FormError>
      {other ? <><Btn className="w-full" disabled={state.busy || !ok} onClick={() => send('offer')}><span><Say>{ok ? `Offer §${num(mine.sum)} for ${mine.part}%` : 'Offer'}</Say></span></Btn><Btn tone="quiet" className="w-full" onClick={() => setOther(false)}>Back</Btn></>
        : <><Btn className="w-full" disabled={state.busy} onClick={() => send('yes')}><span><Say>{`Give §${num(sum)} for ${share(part)}`}</Say></span></Btn><div className="flex gap-2"><Btn tone="quiet" className="flex-1" disabled={state.busy} onClick={() => setOther(true)}>Make another offer</Btn><Btn tone="quiet" disabled={state.busy} onClick={() => send('no')}>No</Btn></div></>}
    </section>
  )
}
