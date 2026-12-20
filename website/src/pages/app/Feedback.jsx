// /feedback: beta feedback in a few taps. Issue or suggestion, where, what exactly, and one optional paragraph.
// The choices come from the server (web-backend/src/config/feedback.js). Admins read it in Admin -> Feedback.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { device } from '../../lib/track'
import { ErrorState, Field, FormError, Spinner, useLoad, useTitle } from '../../components/ui'

const KINDS = [['issue', 'An issue', 'Something is broken or confusing'], ['suggestion', 'A suggestion', 'Something you would add or change']]

function Choices({ legend, options, value, onPick }) {
  return (
    <fieldset className="rise mt-8">
      <legend className="font-display text-lg">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o) => <button key={o.key} type="button" className="chip !min-h-11 text-left" aria-pressed={value === o.key} onClick={() => onPick(o.key)}>{o.label}</button>)}
      </div>
    </fieldset>
  )
}

export default function Feedback() {
  useTitle('Feedback')
  const { data, error, loading, retry } = useLoad(() => api('/feedback/options'), [])
  const [f, setF] = useState({ kind: '', area: '', detail: '', text: '' })
  const [state, setState] = useState({ busy: false, error: '', sent: false })

  const send = async (e) => {
    e.preventDefault()
    setState({ busy: true, error: '', sent: false })
    try {
      await api('/feedback', { method: 'POST', body: { ...f, text: f.text.trim(), device: device() } })
      setState({ busy: false, error: '', sent: true })
    } catch (err) {
      setState({ busy: false, error: err.message, sent: false })
    }
  }

  if (state.sent)
    return (
      <div className="px-6 py-16 text-center" role="status">
        <h1 className="font-display text-2xl">Thank you, we got it</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted">The startsy team reads every note.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn btn-quiet" onClick={() => { setF({ kind: '', area: '', detail: '', text: '' }); setState({ busy: false, error: '', sent: false }) }}>Send another</button>
          <Link to="/home" className="btn btn-go">Back to Home</Link>
        </div>
      </div>
    )
  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />

  const issue = f.kind === 'issue'
  const areas = data.options[f.kind] || []
  const details = areas.find((a) => a.key === f.area)?.details || []
  return (
    <form onSubmit={send} className="px-4 pb-12">
      <h1 className="pt-4 font-display text-2xl">Feedback</h1>
      <p className="mt-1 text-muted">startsy is in beta. Tell us what to fix or build next.</p>

      <fieldset className="mt-6">
        <legend className="font-display text-lg">What do you have for us?</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {KINDS.map(([k, label, hint]) => (
            <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k, area: '', detail: '' })}
              className={`rounded-xl border bg-surface p-4 text-left transition-colors ${f.kind === k ? 'border-go' : 'border-line-strong hover:border-white/30'}`}>
              <span className="block font-medium text-ink">{label}</span>
              <span className="mt-0.5 block text-sm text-muted">{hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {f.kind && <Choices key={f.kind} legend={issue ? 'Where is the issue?' : 'Which part is it about?'} options={areas} value={f.area} onPick={(area) => setF({ ...f, area, detail: '' })} />}
      {f.area && <Choices key={f.kind + f.area} legend={issue ? 'What exactly is the issue?' : 'What should we do?'} options={details} value={f.detail} onPick={(detail) => setF({ ...f, detail })} />}
      {f.detail && (
        <div className="rise mt-8">
          <Field label="Anything else? (optional)" as="textarea" rows={4} maxLength={1500} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })}
            placeholder={issue ? 'What were you doing, and what happened?' : 'What would it look like?'} />
          <div className="mt-4"><FormError>{state.error}</FormError></div>
          <button className="btn btn-go mt-4" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send feedback'}</button>
        </div>
      )}
    </form>
  )
}
