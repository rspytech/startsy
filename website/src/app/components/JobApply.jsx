// Apply to a job post (the app's JobApply screen): a short note and an optional resume link.
import { useState } from 'react'
import { api } from '../api'
import { track } from '../track'
import { Button, Field } from '../ui'

export default function JobApply({ postId, onDone }) {
  const [description, setDescription] = useState('')
  const [resume, setResume] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!description.trim()) return setError('Tell them why you fit')
    if (resume && !/^https?:\/\/\S+$/.test(resume.trim())) return setError('Resume must be a link starting with https://')
    setBusy(true)
    try {
      await api(`/posts/applyJobPost/${postId}`, { method: 'POST', body: { description: description.trim(), resume: resume.trim() } })
      track('job_applied')
      onDone('Application sent')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-3 rounded-xl border border-line bg-surface p-3">
      <label className="block" htmlFor={`why-${postId}`}>
        <span className="mb-1.5 block text-[13px] font-medium text-soft">Why you fit</span>
        <textarea id={`why-${postId}`} rows={3} value={description} onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-line-strong bg-night px-3 py-2 text-[15px] text-ink outline-none focus:border-go" />
      </label>
      <Field id={`cv-${postId}`} label="Resume link (optional)" type="url" value={resume} onChange={(e) => setResume(e.target.value)} placeholder="https://drive.google.com/…" />
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <Button type="submit" busy={busy}>Send application</Button>
    </form>
  )
}
