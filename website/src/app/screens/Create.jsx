// Create a post: update, photo/video, question or job. Same endpoints as the app.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { track } from '../track'
import { Button, Field } from '../ui'

const TYPES = [['textBlog', 'Update'], ['photo', 'Photo or video'], ['Question', 'Question'], ['jobPost', 'Job']]
const MAX_MB = 50 // server limit

export default function Create() {
  const navigate = useNavigate()
  const [type, setType] = useState('textBlog')
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [job, setJob] = useState({ role: '', description: '', duration: '', pay: '', amount: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (type === 'photo' && !file) return setError('Choose a photo or video')
    if (file && file.size > MAX_MB * 1024 * 1024) return setError(`Files up to ${MAX_MB} MB`)
    if ((type === 'textBlog' || type === 'Question') && !text.trim()) return setError('Write something first')
    if (type === 'jobPost' && (!job.role.trim() || !job.description.trim())) return setError('Add the role and a description')
    setBusy(true)
    try {
      if (type === 'jobPost') {
        await api('/posts/createJobPost/jobPost', { method: 'POST', body: job })
      } else {
        const fd = new FormData()
        const postType = type === 'photo' ? (file.type.startsWith('video') ? 'video' : 'photo') : type
        fd.append(type === 'photo' ? 'caption' : 'content', text.trim())
        if (file) fd.append('media', file)
        await api(`/posts/createPost/${postType}`, { method: 'POST', form: fd })
      }
      track('post_created', { type })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const setJ = (k) => (e) => setJob({ ...job, [k]: e.target.value })
  return (
    <section className="p-4">
      <h1 className="mb-4 font-display text-2xl text-ink">Create</h1>
      <div role="tablist" aria-label="Post type" className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-line p-1">
        {TYPES.map(([v, label]) => (
          <button key={v} role="tab" aria-selected={type === v} onClick={() => (setType(v), setError(''))}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${type === v ? 'bg-raised text-ink' : 'text-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        {type === 'jobPost' ? (
          <>
            <Field id="role" label="Role" value={job.role} onChange={setJ('role')} placeholder="e.g. Android developer intern" />
            <label className="block" htmlFor="jd">
              <span className="mb-1.5 block text-[13px] font-medium text-soft">Description</span>
              <textarea id="jd" rows={4} value={job.description} onChange={setJ('description')}
                className="w-full rounded-lg border border-line-strong bg-night px-3 py-2.5 text-[15px] text-ink outline-none focus:border-go" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Field id="duration" label="Duration" value={job.duration} onChange={setJ('duration')} placeholder="3 months" />
              <Field id="pay" label="Pay" value={job.pay} onChange={setJ('pay')} placeholder="Stipend" />
            </div>
            <Field id="amount" label="Amount (optional)" value={job.amount} onChange={setJ('amount')} />
          </>
        ) : (
          <>
            <label className="block" htmlFor="text">
              <span className="sr-only">{type === 'Question' ? 'Your question' : 'Your post'}</span>
              <textarea id="text" rows={6} value={text} onChange={(e) => setText(e.target.value)} maxLength={3000}
                placeholder={type === 'Question' ? 'Ask the community' : type === 'photo' ? 'Add a caption' : 'What are you working on?'}
                className="w-full resize-y rounded-xl border border-line-strong bg-night px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted outline-none focus:border-go" />
            </label>
            {type === 'photo' && (
              <label className="block" htmlFor="media">
                <span className="mb-1.5 block text-[13px] font-medium text-soft">Photo or video (up to {MAX_MB} MB)</span>
                <input id="media" type="file" accept="image/*,video/*" onChange={(e) => setFile(e.target.files[0] || null)}
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-raised file:px-3 file:py-2 file:text-ink" />
              </label>
            )}
          </>
        )}
        {error && <p role="alert" className="text-sm text-alert">{error}</p>}
        <Button type="submit" busy={busy} className="w-full sm:w-auto">Post</Button>
      </form>
    </section>
  )
}
