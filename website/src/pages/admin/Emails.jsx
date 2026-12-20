// Admin -> Emails (owner only): the activity summary email. See it, send yourself one, send it to the members.
import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { fullDate } from '../../lib/format'
import { ErrorState, FormError, Select, Spinner, useLoad } from '../../components/ui'

export default function Emails() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/emails'), [])
  const [state, setState] = useState({ busy: '', error: '', ok: '' })
  const [to, setTo] = useState('all')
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
      const r = await api('/admin/emails/test', { method: 'POST' })
      setState({ busy: '', error: '', ok: `Sent to ${r.to}. Check your inbox and spam folder.` })
    } catch (e) { setState({ busy: '', error: e.message, ok: '' }) }
  }

  return (
    <div className="px-4 py-5">
      <h2 className="font-display text-lg">Activity summary</h2>
      <p className="mt-1 max-w-prose text-soft">Tells each member what happened on their profile since their last summary: unread direct messages (who wrote, not what), new followers, upvotes and comments, plus new posts on startsy. It goes out only when you press Send.</p>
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
          <button className="btn btn-quiet" disabled={!!state.busy || !data.preview} onClick={test}>{state.busy === 'test' ? 'Sending…' : 'Send me a test'}</button>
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
      {data.preview ? (
        <>
          <p className="mt-1 text-sm text-muted">Yours, made from the last 30 days. Subject: <span className="text-soft">{data.preview.subject}</span></p>
          {/* sandbox: no scripts, and links open in a new tab */}
          <iframe title="Email preview" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={data.preview.html.replace('<head>', '<head><base target="_blank">').replace('<html', '<html style="color-scheme:dark"')} className="mt-3 h-[720px] w-full rounded-xl border border-line-strong bg-night" />
        </>
      ) : <p className="mt-1 text-sm text-muted">Nothing to show yet: no posts in the last 30 days.</p>}
    </div>
  )
}
