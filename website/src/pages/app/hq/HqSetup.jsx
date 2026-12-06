// /hq/new: set up HQ in under a minute: name (from your profile's startup), one line, stage, optional logo.
// The team chat is made with it on the server.
import { useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { Field, FormError, useTitle } from '../../../components/ui'

export default function HqSetup() {
  useTitle('Set up HQ')
  const { user } = useAuth()
  const navigate = useNavigate()
  const file = useRef(null)
  const [f, setF] = useState({ name: user.founder?.startupName || '', oneLiner: user.founder?.oneLiner || '', stage: user.founder?.stage || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user.roles.includes('founder')) return <Navigate to="/hq" replace />
  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { hq } = await api('/hq', { method: 'POST', body: { name: f.name.trim(), oneLiner: f.oneLiner.trim(), stage: f.stage } })
      const logo = file.current?.files?.[0]
      if (logo) {
        const form = new FormData()
        form.append('image', logo)
        await api(`/hq/${hq.id}/logo`, { method: 'POST', form }).catch(() => {}) // the HQ is made; a logo can be added later
      }
      navigate(`/hq/${hq.id}/team?new=1`, { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <div className="px-4 py-5">
      <button className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink" onClick={() => navigate(-1)}><ArrowLeft size={16} aria-hidden="true" />Back</button>
      <h1 className="font-display text-2xl">Set up HQ</h1>
      <p className="mt-1 text-soft">Your startup's home on startsy: your team, their work, a weekly report. A team chat comes with it.</p>
      <form onSubmit={submit} className="mt-6 flex max-w-md flex-col gap-4" noValidate>
        <Field label="Startup name" value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="One line on what it does (optional)" value={f.oneLiner} maxLength={140} onChange={(e) => setF({ ...f, oneLiner: e.target.value })} />
        <div role="radiogroup" aria-label="Stage" className="flex flex-col gap-1.5">
          <span className="text-[0.8125rem] font-medium text-soft">Stage</span>
          <div className="flex flex-wrap gap-2">
            {[['idea', 'Idea'], ['prototype', 'Prototype'], ['launched', 'Launched']].map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={f.stage === v} aria-pressed={f.stage === v} className="chip" onClick={() => setF({ ...f, stage: v })}>{l}</button>
            ))}
          </div>
        </div>
        <label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-soft">Logo (optional)
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="text-sm text-muted file:mr-3 file:rounded-full file:border file:border-line-strong file:bg-transparent file:px-4 file:py-2 file:text-ink" />
        </label>
        <FormError>{error}</FormError>
        <button className="btn btn-go h-12" disabled={busy || f.name.trim().length < 2}>{busy ? 'Setting up…' : 'Set up HQ'}</button>
      </form>
    </div>
  )
}
