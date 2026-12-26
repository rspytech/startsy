// Admin -> Emails (owner only): the automatic profile reminders (switch, numbers, preview, test) and the activity
// summary email (see it, send yourself one, send it to the members).
import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { fullDate } from '../../lib/format'
import { ErrorState, FormError, Select, Spinner, useLoad } from '../../components/ui'

export default function Emails() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/emails'), [])
  const [state, setState] = useState({ busy: '', error: '', ok: '' })
  const [to, setTo] = useState('all')
  const [world, setWorld] = useState('new') // which version is shown: without or with a startup in startsy world
  // While a send is going, look again every few seconds so the count moves.
  const going = !!data?.send
  useEffect(() => {
    if (!going) return
    const t = setInterval(() => api('/admin/emails').then(set, () => {}), 4000)
    return () => clearInterval(t)
  }, [going]) // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  const { rules, send, lastSend, people } = data
  const shown = data.previews[world]
  const members = (n) => `${n.toLocaleString('en-IN')} ${n === 1 ? 'member' : 'members'}`

  const act = async (name, path, body, ok) => {
    setState({ busy: name, error: '', ok: '' })
    try {
      await api(path, { method: 'POST', body })
      set(await api('/admin/emails'))
      setState({ busy: '', error: '', ok })
    } catch (e) { setState({ busy: '', error: e.message, ok: '' }) }
  }
  const sendNow = () => {
    const days = people[to] > rules.perDay ? ` ${rules.perDay} go out a day, so this takes about ${Math.ceil(people[to] / rules.perDay)} days.` : ''
    const last = lastSend ? ` The last send was on ${fullDate(lastSend.startedAt)}.` : ''
    if (window.confirm(`Send the summary to up to ${members(people[to])}, from ${data.from}?${days}${last} Emails that went out can't be taken back.`)) act('send', '/admin/emails/send', { to }, '')
  }
  const test = async () => {
    setState({ busy: 'test', error: '', ok: '' })
    try {
      const r = await api('/admin/emails/test', { method: 'POST', body: { world } })
      setState({ busy: '', error: '', ok: `Sent to ${r.to}. Check your inbox and spam folder.` })
    } catch (e) { setState({ busy: '', error: e.message, ok: '' }) }
  }

  return (
    <div className="px-4 py-5">
      <ProfileReminders data={data} set={set} />
      <h2 className="mt-10 border-t border-line pt-8 font-display text-lg">Activity summary</h2>
      <p className="mt-1 max-w-prose text-soft">Tells each member what happened on their profile since their last summary: unread direct messages (who wrote, not what), new followers, upvotes and comments, plus new posts on startsy. Whoever has no startup in startsy world yet gets the game as an announcement on top, once; whoever has one reads how it is doing. It goes out only when you press Send.</p>
      {send ? (
        <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-go/50 bg-surface p-4">
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-ink">Sending: <span className="tnum">{send.sent}</span> sent so far</p>
            <p className="text-sm text-muted">{data.sentToday >= rules.perDay ? `Today's ${rules.perDay} are used up. The rest go out as that limit frees up.` : 'You can leave this page.'}</p>
          </div>
          <button className="btn btn-danger" disabled={!!state.busy} onClick={() => act('stop', '/admin/emails/stop', undefined, 'Stopped. Nobody else gets this one.')}>Stop</button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Select label="Send to" value={to} onChange={setTo} options={[{ value: 'all', label: `Everyone (${people.all})` }, { value: 'away', label: `Not here for ${rules.awayDays} days (${people.away})` }]} />
          <button className="btn btn-go" disabled={!!state.busy || !people[to]} onClick={sendNow}>{state.busy === 'send' ? 'Starting…' : 'Send now'}</button>
          <button className="btn btn-quiet" disabled={!!state.busy || !shown} onClick={test}>{state.busy === 'test' ? 'Sending…' : 'Send me a test'}</button>
        </div>
      )}
      <div className="mt-3" aria-live="polite">{state.ok && <p className="text-sm text-go">{state.ok}</p>}<FormError>{state.error}</FormError></div>
      {data.via === 'brevo' && (
        <p className="mt-3 rounded-xl border border-line-strong bg-surface p-4 text-sm text-soft">{data.teamEmail} isn't connected yet, so these would come from {data.from}. Replies still reach {data.teamEmail}.</p>
      )}
      {data.lastError && <p className="mt-3 text-sm text-alert">The last try failed on {fullDate(data.lastErrorAt)}: {data.lastError}</p>}

      <p className="mt-4 text-sm text-muted">Sent from {data.from}, at most {rules.perDay} a day. People with nothing new get no email.</p>
      {lastSend && <p className="mt-1 text-sm text-muted">Last send {fullDate(lastSend.startedAt)}: {members(lastSend.sent)}{lastSend.nothingNew > 0 && `, ${lastSend.nothingNew} had nothing new`}{lastSend.stopped && ', stopped early'}.</p>}
      <dl className="mt-5 grid grid-cols-2 gap-3">
        {[['Sent today', data.sentToday], ['Unsubscribed', data.optedOut]].map(([l, n]) => (
          <div key={l} className="rounded-xl border border-line-strong bg-surface p-3"><dt className="text-sm text-muted">{l}</dt><dd className="tnum mt-1 text-xl font-medium">{n.toLocaleString('en-IN')}</dd></div>
        ))}
      </dl>

      <h3 className="mt-8 font-display text-lg">How it looks</h3>
      <div role="radiogroup" aria-label="Which version" className="mt-3 flex flex-wrap gap-2">
        {[['new', 'Without a startup'], ['mine', 'With a startup']].map(([k, name]) => <button key={k} type="button" role="radio" aria-checked={world === k} aria-pressed={world === k} className="chip" onClick={() => setWorld(k)}>{name}</button>)}
      </div>
      {shown ? (
        <>
          <p className="mt-1 text-sm text-muted">Yours, made from the last 30 days{shown.example && `, with ${shown.example} as an example`}. Subject: <span className="text-soft">{shown.subject}</span></p>
          {/* sandbox: no scripts, and links open in a new tab */}
          <iframe title="Email preview" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={preview(shown.html)} className="mt-3 h-[720px] w-full rounded-xl border border-line-strong bg-night" />
        </>
      ) : <p className="mt-1 text-sm text-muted">Nobody has a startup in startsy world yet.</p>}
    </div>
  )
}

const preview = (html) => html.replace('<head>', '<head><base target="_blank">').replace('<html', '<html style="color-scheme:dark"')

// The reminder for people who made an account but never finished their profile. Automatic while switched on.
function ProfileReminders({ data, set }) {
  const p = data.profile
  const [nudge, setNudge] = useState(1)
  const [state, setState] = useState({ busy: '', error: '', ok: '' })
  const gaps = p.rules.gapDays
  const people = (n) => `${n.toLocaleString('en-IN')} ${n === 1 ? 'person' : 'people'}`

  const run = async (name, fn, ok) => {
    setState({ busy: name, error: '', ok: '' })
    try {
      const r = await fn()
      setState({ busy: '', error: '', ok: typeof ok === 'function' ? ok(r) : ok })
    } catch (e) { setState({ busy: '', error: e.message, ok: '' }) }
  }
  const reload = async (n = nudge) => set(await api(`/admin/emails?nudge=${n}`))
  const toggle = () => {
    const on = !p.on
    if (on && !window.confirm(`Switch on profile reminders? ${p.due ? `${people(p.due)} get the first one within half an hour` : 'Nobody is due one right now'}, and from then on everyone who stops before their profile gets up to three, from ${data.from}. At most ${p.rules.perDay} team emails go out a day. Emails that went out can't be taken back.`)) return
    run('toggle', async () => { await api('/admin/emails/profile', { method: 'POST', body: { on } }); await reload() }, on ? 'Switched on.' : 'Switched off. Nobody gets another reminder until you switch it on again.')
  }
  const pick = (n) => { setNudge(n); run('pick', () => reload(n), '') }
  const test = () => run('test', () => api('/admin/emails/profile/test', { method: 'POST', body: { nudge } }), (r) => `Reminder ${nudge} sent to ${r.to}. Check your inbox and spam folder.`)

  return (
    <section aria-labelledby="profile-reminders">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <h2 id="profile-reminders" className="font-display text-lg">Profile reminders</h2>
          <p className="mt-1 max-w-prose text-soft">For people who made an account but stopped before their profile, so nobody can find them. Up to three: a day after sign-up, then {gaps[1]} and {gaps[2]} days after the one before. They stop as soon as the profile is done.</p>
        </div>
        <button type="button" role="switch" aria-checked={p.on} className={`btn ${p.on ? 'btn-quiet' : 'btn-go'}`} disabled={!!state.busy} onClick={toggle}>
          {state.busy === 'toggle' ? 'Saving…' : p.on ? 'Switch off' : 'Switch on'}
        </button>
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm">
        <span aria-hidden className={`size-2 rounded-full ${p.on ? 'bg-go' : 'bg-muted'}`} />
        <span className={p.on ? 'text-ink' : 'text-muted'}>{p.on ? 'On: they go out by themselves, every half hour.' : 'Off: nothing goes out.'}</span>
      </p>
      {p.lastError && <p className="mt-2 text-sm text-alert">The last try failed on {fullDate(p.lastErrorAt)}: {p.lastError}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[['Profile not finished', p.incomplete], ['Due a reminder now', p.due], ['Sent today', p.sentToday], ['Reminded so far', p.reminded], ['Finished after one', p.finished], ['Unsubscribed', p.optedOut]].map(([l, n]) => (
          <div key={l} className="rounded-xl border border-line-strong bg-surface p-3"><dt className="text-sm text-muted">{l}</dt><dd className="tnum mt-1 text-xl font-medium">{n.toLocaleString('en-IN')}</dd></div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Which reminder" className="flex gap-2">
          {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={nudge === n} aria-pressed={nudge === n} className="chip" disabled={!!state.busy} onClick={() => pick(n)}>Reminder {n}</button>)}
        </div>
        <button className="btn btn-quiet" disabled={!!state.busy} onClick={test}>{state.busy === 'test' ? 'Sending…' : 'Send me a test'}</button>
      </div>
      <div className="mt-3" aria-live="polite">{state.ok && <p className="text-sm text-go">{state.ok}</p>}<FormError>{state.error}</FormError></div>
      <p className="mt-2 text-sm text-muted">As someone with your role would get it. Subject: <span className="text-soft">{p.preview.subject}</span></p>
      {/* sandbox: no scripts, and links open in a new tab */}
      <iframe title="Profile reminder preview" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={preview(p.preview.html)} className="mt-3 h-[720px] w-full rounded-xl border border-line-strong bg-night" />
    </section>
  )
}
