// Admin -> Fund (owner only): the startsy fund of startsy world. Founders who ask come first, then every startup with its true
// numbers and what the world thinks it is worth. Game money only.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { useLive } from '../../lib/live'
import { amounts, inWords, lasts, many, post, rupees } from '../../lib/world'
import { Avatar, ErrorState, Field, FormError, PostSkeleton, Spinner, useLoad } from '../../components/ui'
import { Mark, Range, Small } from '../../components/world/parts'
import { Ask } from '../app/world/StartupMoney'

const until = (t) => new Date(t).toLocaleString('en-IN', { weekday: 'long', hour: 'numeric', minute: '2-digit' })
const worth = (amount, shares) => (100 * amount) / shares // what the company is worth if this much buys this many percent

export default function Fund() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/world/fund'), [])
  const [sheet, setSheet] = useState(null) // 'size', or { s, ask }: an offer to a startup, perhaps as the answer to a request
  const again = () => api('/admin/world/fund').then(set, () => {})
  useLive('world', again)
  useLive('notification', again)
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const close = () => setSheet(null)
  const byId = (o) => data.startups.find((s) => s.id === o.startup?.id)
  return (
    <div className="pb-4">
      <header className="px-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl"><span className="tnum">{inWords(data.left)}</span> to give</h2>
          <button type="button" className="btn btn-quiet" onClick={() => setSheet('size')}>Change the size</button>
        </div>
        <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full origin-left rounded-full bg-go" style={{ transform: `scaleX(${data.size ? data.left / data.size : 0})` }} /></div>
        <p className="tnum mt-1.5 text-sm text-muted">{data.size === data.left ? `Nothing is given out yet. The fund is ${inWords(data.size)}.` : `${inWords(data.size - data.left)} of ${inWords(data.size)} is in startups.`} Every new startup gets ₹5,00,000 to open, on top of this.</p>
      </header>

      {data.asks.length > 0 && (
        <section className="mt-6">
          <h3 className="px-4 font-display text-lg">Waiting for your answer</h3>
          <ul className="mt-3 space-y-3 px-4">{data.asks.map((o) => <Request key={o.id} o={o} s={byId(o)} onDone={again} onOther={(s) => setSheet({ s, ask: o })} />)}</ul>
        </section>
      )}
      {data.waiting.length > 0 && (
        <section className="mt-6">
          <h3 className="px-4 font-display text-lg">You offered</h3>
          <ul className="mt-1 px-4">{data.waiting.map((o) => <Offered key={o.id} o={o} onDone={again} />)}</ul>
        </section>
      )}

      <section className="mt-6">
        <h3 className="px-4 font-display text-lg">Every startup</h3>
        <p className="px-4 text-sm text-muted">Their true numbers. Tap one to look closer and offer money.</p>
        {data.startups.length === 0 ? <p className="px-4 pt-4 text-soft">Nobody has opened a startup yet.</p> : (
          <ul className="mt-3 border-t border-line">
            {data.startups.map((s) => (
              <li key={s.id} className="border-b border-line">
                <button type="button" onClick={() => setSheet({ s })} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface">
                  <Mark mark={s.mark} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ink">{s.name}</span>
                    <span className="tnum block text-sm text-muted">{s.launched ? `${many(s.customers, 'customer')}, ${inWords(s.sales30)} in 30 days` : 'Not open yet'}</span>
                  </span>
                  <span className="tnum shrink-0 text-right"><span className="block text-ink">{inWords(s.estimate)}</span><span className={`block text-sm ${s.daysLeft != null && s.daysLeft < 45 ? 'text-alert' : 'text-muted'}`}>{s.daysLeft == null ? 'earns its way' : `money for ${lasts(s.daysLeft)}`}</span></span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Small>Game money only: nothing here is real rupees, and the world's estimate is a number in a game.</Small>

      {sheet === 'size' && <Size data={data} onClose={close} onDone={set} />}
      {sheet?.s && <Offer s={sheet.s} ask={sheet.ask} left={data.left} asked={data.waiting.some((o) => o.startup?.id === sheet.s.id)} onClose={close} onDone={set} />}
    </div>
  )
}

function Request({ o, s, onDone, onOther }) {
  const [busy, setBusy] = useState('')
  const [fail, setFail] = useState('')
  const act = async (what) => { setBusy(what); setFail(''); try { await post(`/world/offers/${o.id}/${what}`); onDone() } catch (e) { setFail(e.message); setBusy('') } }
  return (
    <li className="rounded-xl border border-line-strong bg-surface p-4">
      <div className="flex items-start gap-3">
        <Avatar user={o.from} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-ink">{o.from?.name} {o.isCounter ? 'answers your offer to' : 'asks for'} <Link to={`/world/s/${o.startup?.id}`} className="text-go hover:underline">{o.startup?.name}</Link></p>
          <p className="tnum mt-1 font-display text-xl">{rupees(o.amount)} for {o.shares}%</p>
          {o.later && <p className="tnum text-sm text-soft">and {rupees(o.later.amount)} more at {many(o.later.customers, 'customer')} by {o.later.by}</p>}
          {o.text && <p className="mt-1 text-soft">“{o.text}”</p>}
          {s && <p className="tnum mt-2 text-sm text-muted">That makes the company worth {inWords(worth(o.amount, o.shares))}. The world's estimate is {inWords(s.estimate)}, with {many(s.customers, 'customer')} and {inWords(s.sales30)} of sales in 30 days.</p>}
          <p className="mt-1 text-sm text-muted">Answer until {until(o.expiresAt)}.</p>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <FormError>{fail}</FormError>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-go" disabled={!!busy} onClick={() => act('accept')}>{busy === 'accept' ? <Spinner label="Sending" /> : 'Say yes'}</button>
          {s && <button type="button" className="btn btn-quiet" disabled={!!busy} onClick={() => onOther(s)}>Offer something else</button>}
          <button type="button" className="btn btn-quiet" disabled={!!busy} onClick={() => act('decline')}>Not this time</button>
        </div>
      </div>
    </li>
  )
}

function Offered({ o, onDone }) {
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const back = async () => { setBusy(true); setFail(''); try { await post(`/world/offers/${o.id}/withdraw`); onDone() } catch (e) { setFail(e.message); setBusy(false) } }
  return (
    <li className="border-b border-line py-2 last:border-0">
      <div className="flex items-center gap-3">
        <p className="tnum min-w-0 flex-1 text-sm text-soft">{o.startup?.name}: {rupees(o.amount)} for {o.shares}%{o.later && `, and ${rupees(o.later.amount)} at ${many(o.later.customers, 'customer')}`}<span className="block text-muted">They have until {until(o.expiresAt)}</span></p>
        <button type="button" className="min-h-11 shrink-0 px-1 text-sm text-muted hover:text-ink" disabled={busy} onClick={back}>{busy ? <Spinner /> : 'Take back'}</button>
      </div>
      <FormError>{fail}</FormError>
    </li>
  )
}

function Size({ data, onClose, onDone }) {
  const [size, setSize] = useState(String(data.size))
  const given = data.size - data.left
  return (
    <Ask title="Size of the fund" onClose={onClose} run={async () => onDone(await post('/admin/world/fund', { size: Math.round(Number(size)) }))} label="Save" disabled={!(Number(size) >= given)}>
      <Field label="Rupees of game money in all" type="number" inputMode="numeric" min={given} max={1000000000} value={size} onChange={(e) => setSize(e.target.value)} hint={`That is ${inWords(Number(size) || 0)}.${given ? ` ${inWords(given)} is given out already, so it can't be less.` : ''}`} />
    </Ask>
  )
}

const Rows = ({ rows }) => <dl className="tnum text-sm">{rows.map(([l, v]) => <div key={l} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5"><dt className="text-muted">{l}</dt><dd className="text-right text-ink">{v}</dd></div>)}</dl>
function Offer({ s, ask, left, asked, onClose, onDone }) {
  const [x, setX] = useState({ amount: ask?.amount || 100000, shares: ask?.shares || 5, second: false, more: 100000, customers: Math.max(50, Math.ceil((s.customers * 2) / 50) * 50), days: 60 })
  const put = (k) => (v) => setX((o) => ({ ...o, [k]: v }))
  const steps = amounts(10000, Math.min(left, 10000000))
  const total = x.amount + (x.second ? x.more : 0)
  const send = async () => onDone(await post('/admin/world/fund/offer', { startupId: s.id, amount: x.amount, shares: x.shares, ...(x.second ? { later: { amount: x.more, customers: x.customers, days: x.days } } : {}) }))
  const can = !asked && left >= 10000
  return (
    <Ask title={s.name} onClose={onClose} run={send} label={can ? `Offer ${rupees(x.amount)} for ${x.shares}%` : null} busyLabel="Sending" disabled={total > left}>
      <Rows rows={[
        ['Founder', s.founder?.name || 'Unknown'], ['Customers', s.customers.toLocaleString('en-IN')], ...(s.happy ? [['They are', s.happy]] : []), ['What it sells is', s.made], ['Sales in 30 days', rupees(s.sales30)],
        ['In the bank', rupees(s.cash)], ['That lasts', s.daysLeft == null ? 'it earns its way' : lasts(s.daysLeft)], ['People in the team', s.team], ["The world's estimate", rupees(s.estimate)], ['The founder owns', `${s.founderShare}%`], ['startsy owns', `${s.fund}%`],
        ...(s.later ? [['Still to come', `${rupees(s.later.amount)} at ${many(s.later.customers, 'customer')} by ${s.later.by}`]] : []),
      ]} />
      <p className="text-sm text-muted">The estimate is the money in the bank plus one to three years of sales, more for a growing company with happy customers. <Link to={`/world/s/${s.id}`} className="text-go hover:underline">See its page</Link></p>
      {asked ? <p className="text-soft">They haven't answered your last offer yet.</p> : left < 10000 ? <p className="text-soft">The fund is empty. Make it bigger to offer more.</p> : (
        <>
          <Range label="You give" value={x.amount} steps={steps} say={rupees} onChange={put('amount')} />
          <Range label="For this much of the company" value={x.shares} say={(v) => `${v}%`} min={1} max={49} onChange={put('shares')} />
          <p className="tnum text-sm text-soft">That makes the company worth {inWords(worth(x.amount, x.shares))} with your money in it.</p>
          <label className="flex min-h-11 items-center gap-3 text-soft"><input type="checkbox" checked={x.second} onChange={(e) => put('second')(e.target.checked)} className="size-5 accent-go" />A second part, if they reach a target</label>
          {x.second && (
            <>
              <Range label="The second part" value={x.more} steps={steps} say={rupees} onChange={put('more')} />
              <Field label="Once they have this many customers" type="number" inputMode="numeric" min={1} max={1000000} value={x.customers} onChange={(e) => put('customers')(Math.max(1, Math.round(Number(e.target.value))))} />
              <Range label="Within" value={x.days} say={(v) => many(v, 'day')} min={10} max={365} step={5} onChange={put('days')} />
            </>
          )}
          {total > left && <p className="text-sm text-alert">The fund has {rupees(left)} left.</p>}
        </>
      )}
    </Ask>
  )
}
