// /world/team (docs/WORLD.md): where players meet. Offers waiting for an answer come first; under them builders to hire,
// jobs to take and startups to join.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../../../lib/auth'
import { useLive, useNewDay } from '../../../lib/live'
import { amounts, inWords, many, post, rupees } from '../../../lib/world'
import { Avatar, ErrorState, FormError, PostSkeleton, Spinner, useLoad, useTitle } from '../../../components/ui'
import Builders, { OfferSeat } from '../../../components/world/Builders'
import { Mark, Range, Section, Small, StartupRow } from '../../../components/world/parts'
import { Ask } from './StartupMoney'

export const Top = ({ title, children }) => (
  <header className="flex items-center gap-1 border-b border-line py-2 pl-1.5 pr-4">
    <Link to="/world" aria-label="Back to the world" className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><ArrowLeft size={20} aria-hidden="true" /></Link>
    <div className="min-w-0"><h1 className="truncate font-display text-xl leading-tight">{title}</h1>{children && <p className="truncate text-sm text-muted">{children}</p>}</div>
  </header>
)

export default function TeamUp() {
  useTitle('Team up')
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const offers = useLoad('/world/offers')
  const jobs = useLoad('/world/jobs')
  const open = useLoad('/world/startups')
  const again = () => { offers.retry(); jobs.retry(); open.retry() }
  useNewDay(again, '/world/jobs')
  useLive('notification', offers.retry)
  const [seat, setSeat] = useState(null) // { user, text }: a seat being offered
  const [asked, setAsked] = useState([])
  const error = offers.error || jobs.error || open.error
  if (error && !(offers.data && jobs.data && open.data)) return <ErrorState error={error} onRetry={again} />
  if (!offers.data || !jobs.data || !open.data) return <><Top title="Team up" /><PostSkeleton count={3} /></>

  const mine = open.data.startups.find((s) => s.founder?.id === user.id)
  const waiting = offers.data.offers.filter((o) => !o.isMine && o.kind !== 'ask')
  const sent = offers.data.offers.filter((o) => o.isMine)
  const views = [['builders', 'Builders'], ['jobs', 'Jobs', jobs.data.jobs.filter((j) => j.status === 'offered' && !j.inTeam).length], ['startups', 'Startups', open.data.startups.filter((s) => !s.isMine).length]]
  const view = params.get('show') || (mine || !jobs.data.canTake ? 'builders' : 'jobs')
  return (
    <>
      <Top title="Team up">Everybody here is a real person from startsy</Top>
      {waiting.length > 0 && (
        <Section title="For you to answer">
          <ul className="mt-2 space-y-3 px-4">{waiting.map((o) => <Offer key={o.id} o={o} onDone={again} onSeat={() => setSeat({ user: o.from, text: o.text })} />)}</ul>
        </Section>
      )}
      {sent.length > 0 && (
        <Section title="You asked">
          <ul className="mt-1 px-4">{sent.map((o) => <Sent key={o.id} o={o} onDone={again} />)}</ul>
        </Section>
      )}
      <div className="flex flex-wrap gap-1.5 px-4 pt-5" role="group" aria-label="Show">
        {views.map(([key, label, n]) => <button key={key} type="button" className="chip" aria-pressed={view === key} onClick={() => setParams({ show: key }, { replace: true })}>{label}{n > 0 && <span className="tnum text-xs opacity-70">{n}</span>}</button>)}
      </div>

      {view === 'builders' && (
        <>
          <p className="px-4 pt-3 text-sm text-muted">{mine ? 'Offer somebody a seat: a title, pay in game money and shares. Tap a name to see who they are.' : 'People who want to build with somebody. Open a startup and you can offer them a seat.'}</p>
          <Builders picked={asked} onPick={mine ? (u) => setSeat({ user: u }) : null} />
          {!mine && <div className="px-4 pt-3"><Link to="/world/new" className="btn btn-go w-full">Open a startup</Link></div>}
        </>
      )}

      {view === 'jobs' && (
        <>
          <p className="px-4 pt-3 text-sm text-muted">One piece of work for one startup. You play it in three short moments and get the fee when it is done.{!jobs.data.canTake && <> Jobs are for builders. You can add the role in <Link to="/settings" className="text-go hover:underline">Settings</Link>.</>}</p>
          {jobs.data.jobs.length === 0 ? <p className="px-4 pt-5 text-soft">No open jobs at the moment. Ask a founder under “Startups” if they need a hand.</p> : (
            <ul className="mt-2">
              {[...jobs.data.jobs].sort((a, b) => b.isMine - a.isMine).map((j) => (
                <li key={j.id}>
                  <Link to={`/world/j/${j.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface">
                    <Mark mark={j.startup.mark} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-ink">{j.title}</span><span className="block truncate text-sm text-muted">{j.startup.name}, {j.startup.place} · {many(j.days, 'day')}</span></span>
                    <span className="tnum shrink-0 text-right">{j.isMine ? <span className="text-sm text-go">You are on it</span> : j.inTeam ? <span className="text-sm text-muted">Your team</span> : <span className="text-ink">{rupees(j.fee)}</span>}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {view === 'startups' && (
        <>
          <p className="px-4 pt-3 text-sm text-muted">Open one to see what it does and ask to join its team.</p>
          {open.data.startups.length === 0 ? <p className="px-4 pt-5 text-soft">Nobody has opened a startup yet. Be the first.</p> : (
            <ul className="mt-2">{open.data.startups.map((s) => <li key={s.id}><StartupRow s={s} right={<span className="tnum shrink-0 text-right text-sm text-soft">{many(s.team, 'person', 'people')}{s.jobs > 0 && <span className="block text-go">{many(s.jobs, 'open job')}</span>}</span>} /></li>)}</ul>
          )}
        </>
      )}
      <Small />
      {seat && mine && <OfferSeat startup={mine} user={seat.user} text={seat.text} onClose={() => setSeat(null)} onDone={(u) => { setAsked([...asked, u.id]); setSeat(null); again() }} />}
    </>
  )
}

const until = (t) => new Date(t).toLocaleString('en-IN', { weekday: 'long', hour: 'numeric', minute: '2-digit' })
function said(o) {
  const at = o.startup?.name
  if (o.kind === 'supply' && o.isMine) return `${o.seller?.name} to supply ${at}: ${o.basic?.name.toLowerCase()}`
  if (o.kind === 'seat') return o.isMine ? `${o.to?.name} to take a seat at ${at}` : `${o.from?.name} offers you a seat at ${at}`
  if (o.kind === 'join') return o.isMine ? `To join ${at}` : `${o.from?.name} wants to join ${at}`
  if (o.kind === 'money') return `startsy offers ${rupees(o.amount)} for ${o.shares}% of ${at}`
  if (o.kind === 'ask') return `startsy for ${rupees(o.amount)} for ${o.shares}% of ${at}`
  return `${o.seller?.name} supplies ${at}: ${o.basic?.name.toLowerCase()}`
}

// Something you sent and nobody has answered yet.
function Sent({ o, onDone }) {
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const back = async () => { setBusy(true); setFail(''); try { await post(`/world/offers/${o.id}/withdraw`); onDone() } catch (e) { setFail(e.message); setBusy(false) } }
  return (
    <li className="border-b border-line py-2 last:border-0">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-soft">{said(o)}<span className="block text-muted">Until {until(o.expiresAt)}</span></p>
        <button type="button" className="min-h-11 shrink-0 px-1 text-sm text-muted hover:text-ink" disabled={busy} onClick={back}>{busy ? <Spinner /> : 'Take back'}</button>
      </div>
      <FormError>{fail}</FormError>
    </li>
  )
}

function Offer({ o, onDone, onSeat }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState('')
  const [fail, setFail] = useState('')
  const [other, setOther] = useState(false)
  const act = async (what) => {
    setBusy(what)
    setFail('')
    try {
      const d = await post(`/world/offers/${o.id}/${what}`)
      if (what === 'accept' && o.kind === 'seat') return navigate(`/world/s/${d.startupId}`)
      onDone()
    } catch (e) { setFail(e.message); setBusy('') }
  }
  const small = o.kind === 'seat' ? [o.title, o.pay ? `${rupees(o.pay)} a month` : 'no pay', o.shares ? `${o.shares}% of the shares over a year` : ''] : o.kind === 'supply' ? [`${o.trade}% of the usual price`] : []
  return (
    <li className="rounded-xl border border-line-strong bg-surface px-3 py-3">
      <div className="flex items-start gap-3">
        {o.kind === 'supply' || o.kind === 'money' || o.kind === 'ask' ? <Mark mark={o.startup?.mark} size={36} /> : <Avatar user={o.from} size={36} />}
        <div className="min-w-0 flex-1">
          <p className="text-ink">{said(o)}</p>
          {small.filter(Boolean).length > 0 && <p className="tnum text-sm text-soft">{small.filter(Boolean).join(' · ')}</p>}
          {o.later && <p className="tnum text-sm text-soft">And {rupees(o.later.amount)} more once it has {many(o.later.customers, 'customer')} by {o.later.by}</p>}
          {o.text && <p className="mt-1 text-sm text-soft">“{o.text}”</p>}
          <p className="mt-1 text-sm text-muted">{o.open ? `Open until ${until(o.expiresAt)}` : 'This startup has closed'}</p>
        </div>
      </div>
      {fail && <div className="mt-3"><FormError>{fail}</FormError></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {o.kind === 'join' ? <button type="button" className="btn btn-go flex-1" onClick={onSeat}>Offer a seat</button> : <button type="button" className="btn btn-go flex-1" disabled={Boolean(busy) || !o.open} onClick={() => act('accept')}>{busy === 'accept' ? <Spinner label="One moment" /> : 'Accept'}</button>}
        {o.kind === 'money' && <button type="button" className="btn btn-quiet flex-1" disabled={Boolean(busy)} onClick={() => setOther(true)}>Other numbers</button>}
        <button type="button" className="btn btn-quiet flex-1" disabled={Boolean(busy)} onClick={() => act('decline')}>{busy === 'decline' ? <Spinner /> : 'No, thanks'}</button>
      </div>
      {other && <Counter o={o} onClose={() => setOther(false)} onDone={onDone} />}
    </li>
  )
}

function Counter({ o, onClose, onDone }) {
  const [amount, setAmount] = useState(o.amount)
  const [shares, setShares] = useState(o.shares)
  return (
    <Ask title="Your numbers" onClose={onClose} run={async () => { await post(`/world/offers/${o.id}/counter`, { amount, shares }); onDone() }} label="Send" busyLabel="Sending" disabled={amount === o.amount && shares === o.shares}>
      <p className="text-soft">startsy offers {rupees(o.amount)} for {o.shares}%. You can answer once with other numbers. Then it is yes or no.{o.later ? ' The second part stays as offered.' : ''}</p>
      <Range label="How much?" value={amount} say={rupees} steps={amounts(10000, 5000000)} onChange={setAmount} />
      <Range label="For which part of the company?" value={shares} say={(v) => `${v}%`} min={1} max={49} onChange={setShares} />
      <p className="text-soft">That says {o.startup?.name} is worth {inWords((amount * 100) / shares)}.</p>
    </Ask>
  )
}
