// The team of one startup: who works here, what they get, giving them work, finding builders, a helper for whoever works alone.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { many, post, rupees } from '../../../lib/world'
import { Avatar, FormError, Spinner } from '../../../components/ui'
import Builders, { OfferSeat } from '../../../components/world/Builders'
import { Section } from '../../../components/world/parts'
import { Ask } from './StartupMoney'

export default function Team({ s, act, open, reload }) {
  const f = s.full
  const navigate = useNavigate()
  const [seat, setSeat] = useState(null)
  const [asked, setAsked] = useState([])
  const [ending, setEnding] = useState(null)
  const [real, setReal] = useState(null)
  const [fail, setFail] = useState('')
  const [busy, setBusy] = useState('')
  const me = f.team.find((t) => t.isMe)
  const total = f.shares.total
  const run = async (what, fn) => { setBusy(what); setFail(''); try { await fn() } catch (e) { setFail(e.message) } setBusy('') }
  const makeReal = (t) => run('real', async () => { const d = await post(`/world/startups/${s.id}/real`, s.isFounder ? { userId: t.userId } : {}); setReal({ ...d, with: s.isFounder ? s.team.find((x) => x.user.id === t.userId)?.user.name : s.founder.name }); reload() })
  return (
    <>
      <Section title="Who works here">
        <ul className="mt-1">
          <li className="flex items-center gap-3 px-4 py-2.5">
            <Avatar user={s.founder} />
            <span className="min-w-0"><Link to={`/u/${s.founder.username}`} className="block truncate text-ink hover:underline">{s.founder.name}</Link><span className="block text-sm text-muted">Founder, since {s.opened}</span></span>
          </li>
          {s.team.map((t) => {
            const x = f.team.find((y) => y.userId === t.user.id)
            if (!x) return null
            const said = s.isFounder ? x.real.founder : x.real.builder
            return (
              <li key={t.user.id} className="px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <Avatar user={t.user} />
                  <span className="min-w-0 flex-1">
                    <Link to={`/u/${t.user.username}`} className="block truncate text-ink hover:underline">{t.user.name}</Link>
                    <span className="block text-sm text-muted">{t.title}, since {t.since}</span>
                  </span>
                  {s.isFounder && <button type="button" className="btn btn-quiet !min-h-10 shrink-0 !px-4" disabled={x.busy} onClick={() => open({ what: 'move', hands: x.userId })}>{x.busy ? 'At work' : 'Give work'}</button>}
                </div>
                <p className="tnum ml-13 mt-1 text-sm text-soft">{x.pay ? `${rupees(x.pay)} a month` : 'No pay'}{x.granted ? `, ${Math.round((1000 * x.granted) / total) / 10}% of the shares (${Math.round((1000 * x.earned) / total) / 10}% earned)` : ''}{x.quality != null ? ` · quality ${x.quality}%` : ''}</p>
                {(x.canBeReal || (x.real.founder && x.real.builder)) && (s.isFounder || x.isMe) && (
                  <div className="ml-13 mt-2 rounded-xl border border-line-strong px-3 py-3 text-sm">
                    {x.real.founder && x.real.builder ? <p className="text-soft">You both want to do this for real. <Link to="/hq/new" className="text-go hover:underline">Open an HQ for it</Link></p>
                      : said ? <p className="text-soft">You said yes. {s.isFounder ? t.user.name.split(' ')[0] : s.founder.name.split(' ')[0]} hasn’t answered yet.</p>
                        : <><p className="text-soft">You worked well together. Would you do it with {s.isFounder ? t.user.name.split(' ')[0] : s.founder.name.split(' ')[0]} for real?</p><button type="button" className="btn btn-quiet mt-2 !min-h-10" disabled={Boolean(busy)} onClick={() => makeReal(x)}>{busy === 'real' ? <Spinner /> : 'Yes, make it real'}</button></>}
                  </div>
                )}
                {(s.isFounder || x.isMe) && <button type="button" className="ml-13 min-h-9 text-sm text-muted hover:text-alert" onClick={() => setEnding({ id: t.user.id, name: t.user.name.split(' ')[0], me: x.isMe })}>{x.isMe ? 'Leave the team' : 'End the seat'}</button>}
              </li>
            )
          })}
        </ul>
        {real?.both && <p role="status" className="px-4 pt-2 text-sm text-go">You both said yes. Open an HQ for {real.name} and start for real.</p>}
        <div className="px-4 pt-2"><FormError>{fail}</FormError></div>
        {me && !s.isFounder && <p className="px-4 pt-1 text-sm text-muted">Pay arrives every month, and your shares grow month by month over a year.</p>}
      </Section>

      {s.isFounder && !s.team.length && (
        <Section title="A pair of hands">
          <div className="px-4">
            <p className="mt-1 text-sm text-soft">{s.helper ? 'Your helper does average work, one thing at a time, for ₹15,000 a month. When the first builder joins, the helper can go.' : 'Working alone? A helper does one thing at a time beside you, for ₹15,000 a month. Average work, no questions.'}</p>
            <button type="button" className="btn btn-quiet mt-3 w-full" disabled={Boolean(busy)} onClick={() => run('helper', () => act('helper', { on: !s.helper }))}>{busy === 'helper' ? <Spinner /> : s.helper ? 'Let the helper go' : 'Hire a helper'}</button>
          </div>
        </Section>
      )}

      {s.isFounder && (
        <Section title="Find builders" right={<span className="tnum text-sm text-muted">{many(s.team.length, 'seat')} of 6 taken</span>}>
          <p className="px-4 pt-1 text-sm text-muted">Real people from startsy, playing like you.{s.team.length ? '' : ' The first who says yes opens your team chat.'}</p>
          <Builders picked={asked} skip={s.team.map((t) => t.user.id)} onPick={setSeat} />
        </Section>
      )}
      {seat && <OfferSeat startup={s} user={seat} onClose={() => setSeat(null)} onDone={(u) => { setAsked([...asked, u.id]); setSeat(null) }} />}
      {ending && (
        <Ask title={ending.me ? `Leave ${s.name}?` : `End ${ending.name}’s seat?`} onClose={() => setEnding(null)} label={ending.me ? 'Leave the team' : 'End the seat'} danger
          run={async () => { if (ending.me) { await post(`/world/startups/${s.id}/leave`); navigate('/world') } else await act('seats/end', { userId: ending.id }) }}>
          <p className="text-soft">{ending.me ? 'You keep the shares you earned so far. Your work under way stops, and you leave the team chat.' : `${ending.name} keeps the shares earned so far and leaves the team chat. Work under way stops.`}</p>
        </Ask>
      )}
    </>
  )
}
