// Admin -> App (owner only): which Android version is the newest. Phones with an older one are offered it in the feed.
import { useState } from 'react'
import { api } from '../../lib/api'
import { fullDate } from '../../lib/format'
import { ErrorState, FormError, Spinner, useLoad } from '../../components/ui'

export default function AppUpdate() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/app'), [])
  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  return <Form key={data.setAt || 'none'} data={data} onSaved={set} />
}

function Form({ data, onSaved }) {
  const [f, setF] = useState({ version: data.version, url: data.url, notes: data.notes })
  const [state, setState] = useState({ busy: false, error: '' })
  const change = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (body) => {
    setState({ busy: true, error: '' })
    try {
      onSaved(await api('/admin/app', { method: 'PUT', body }))
      setState({ busy: false, error: '' })
    } catch (e) { setState({ busy: false, error: e.message }) }
  }
  const submit = (e) => {
    e.preventDefault()
    if (window.confirm(`Offer version ${f.version.trim()} to everyone with an older app? Open the link yourself first to check that it downloads.`)) save({ version: f.version.trim(), url: f.url.trim(), notes: f.notes.trim() })
  }
  return (
    <div className="px-4 py-5">
      <h2 className="font-display text-lg">Android app</h2>
      <p className="mt-1 max-w-prose text-soft">After a new APK is built, put its version and download link here. Anyone with an older version sees a pop-up in their feed with a Download button.</p>
      <p role="status" className="mt-4 text-sm text-muted">{data.version ? `Offering ${data.version} since ${fullDate(data.setAt)}.` : 'No update is being offered.'}</p>
      <form onSubmit={submit} className="mt-4 max-w-prose space-y-4">
        <div>
          <label className="mb-1.5 block text-sm text-soft" htmlFor="app-version">Version</label>
          <input id="app-version" className="field" value={f.version} onChange={change('version')} placeholder="1.2.0" maxLength={14} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-soft" htmlFor="app-url">Link to the APK</label>
          <input id="app-url" className="field" type="url" value={f.url} onChange={change('url')} placeholder="https://" maxLength={500} />
          <p className="mt-1.5 text-xs text-muted">Links from Expo stop working after a while. A file on GitHub Releases stays.</p>
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-soft" htmlFor="app-notes">What's new (optional, one per line)</label>
          <textarea id="app-notes" className="field min-h-24" value={f.notes} onChange={change('notes')} maxLength={400} />
        </div>
        <FormError>{state.error}</FormError>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-go" disabled={state.busy || !f.version.trim() || !f.url.trim()}>{state.busy ? 'Saving…' : 'Offer this update'}</button>
          {data.version && <button type="button" className="btn btn-quiet" disabled={state.busy} onClick={() => save({ version: '', url: '', notes: '' })}>Stop offering it</button>}
        </div>
      </form>
    </div>
  )
}
