// Admin -> Emails (owner only): the "While you were away" email. See it, send yourself one, switch it on or off.
import { useState } from 'react'
import { api } from '../../lib/api'
import { fullDate } from '../../lib/format'
import { ErrorState, FormError, Spinner, useLoad } from '../../components/ui'

export default function Emails() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/emails'), [])
  const [state, setState] = useState({ busy: '', error: '', ok: '' })
  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  const { rules } = data

  const toggle = async () => {
    const enabled = !data.enabled
    if (enabled && !window.confirm(`Switch on? ${data.due} ${data.due === 1 ? 'member is' : 'members are'} due an email now. Up to ${rules.perDay} a day go out, from ${data.from}.`)) return
    setState({ busy: 'toggle', error: '', ok: '' })
    try {
      await api('/admin/emails/away', { method: 'POST', body: { enabled } })
      set({ ...data, enabled })
      setState({ busy: '', error: '', ok: enabled ? 'On. The first emails go out within half an hour, between 9:00 and 21:00.' : 'Off. Nothing more is sent.' })
    } catch (e) { setState({ busy: '', error: e.message, ok: '' }) }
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg">While you were away</h2>
          <p className="text-sm text-muted">{data.enabled ? <span className="text-go">On</span> : 'Off'} · sent from {data.from}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-quiet" disabled={!!state.busy || !data.preview} onClick={test}>{state.busy === 'test' ? 'Sending…' : 'Send me a test'}</button>
          <button className={`btn ${data.enabled ? 'btn-danger' : 'btn-go'}`} disabled={!!state.busy} onClick={toggle}>{data.enabled ? 'Switch off' : 'Switch on'}</button>
        </div>
      </div>
      <div className="mt-3" aria-live="polite">{state.ok && <p className="text-sm text-go">{state.ok}</p>}<FormError>{state.error}</FormError></div>
      {data.via === 'brevo' && (
        <p className="mt-3 rounded-xl border border-line-strong bg-surface p-4 text-sm text-soft">{data.teamEmail} isn't connected yet, so these would come from {data.from}. Replies still reach {data.teamEmail}.</p>
      )}
      {data.lastError && <p className="mt-3 text-sm text-alert">The last try failed on {fullDate(data.lastErrorAt)}: {data.lastError}</p>}

      <p className="mt-4 max-w-prose text-soft">Goes to members who haven't visited for {rules.afterDays} days, when something happened since: new followers, upvotes, comments and new posts. At most one a week, and it stops after {rules.inARow} in a row without a visit.</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Due now', data.due], ['Sent today', data.sentToday], ['Sent in the last 7 days', data.sentWeek], ['Opted out', data.optedOut]].map(([l, n]) => (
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
