// The one composer for the Community: Post, Question (can be anonymous) or Article (long form, public page).
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ImagePlus, Link2, X } from 'lucide-react'
import { api } from '../lib/api'
import { track } from '../lib/track'
import { useAuth } from '../lib/auth'
import { Avatar, FormError, Select } from './ui'
import ImageCropper from './ImageCropper'

const TYPES = [
  ['post', 'Post', 'Share what you are working on, or ask for feedback'],
  ['question', 'Question', 'Your question'],
  ['article', 'Article', 'Write it up: what you tried, what worked'],
]

export default function Composer({ topics, onPosted, preset }) {
  const { user } = useAuth()
  const [type, setType] = useState('post')
  const [f, setF] = useState({ title: '', body: '', topic: '', link: '', anonymous: false, isOfficial: false })
  const [images, setImages] = useState([])
  const [showLink, setShowLink] = useState(false)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [queue, setQueue] = useState({ files: [], step: 0 }) // photos waiting to be cropped, one at a time
  const [error, setError] = useState('')
  const [done, setDone] = useState(null) // the post just published, for the "Posted" line
  const fileRef = useRef(null)
  const bodyRef = useRef(null)

  useEffect(() => {
    if (!preset) return
    setType(preset.type)
    setF((x) => ({ ...x, body: preset.body || '', title: preset.title || '' }))
    setOpen(true)
    setDone(null)
    // On a phone the composer can be a screen away from the button that filled it: bring it into view.
    setTimeout(() => {
      bodyRef.current?.closest('form')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      bodyRef.current?.focus({ preventScroll: true })
    }, 50)
  }, [preset])
  useEffect(() => { if (open) { track('feature', { name: 'composer_open' }); setDone(null) } }, [open])
  // Quick endings for the intro draft ("I'm here to …"), shown until one is picked or the line is edited.
  const endings = type === 'post' && /I'm here to\s*$/.test(f.body) ? preset?.endings || [] : []
  const finish = (e) => {
    setF((x) => ({ ...x, body: x.body.replace(/I'm here to\s*$/, `I'm here to ${e}.`) }))
    bodyRef.current?.focus()
  }

  const maxImages = type === 'article' ? 1 : type === 'post' ? 4 : 0
  // Photos from the phone's gallery (several at once, like Instagram): each is cropped, then uploaded.
  const pick = (e) => {
    const files = [...(e.target.files || [])].slice(0, maxImages - images.length)
    e.target.value = ''
    if (!files.length) return
    setError('')
    if (files.some((f) => !f.type.startsWith('image/'))) return setError('Choose a photo.')
    if (files.some((f) => f.size > 25 * 1024 * 1024)) return setError('That photo is too big. Choose one under 25 MB.')
    const gifs = files.filter((f) => f.type === 'image/gif') // cropping would stop the animation, so GIFs go up as they are
    gifs.forEach(send)
    const rest = files.filter((f) => f.type !== 'image/gif')
    if (rest.length) setQueue({ files: rest, step: 0 })
  }
  const send = async (file) => {
    if (file.size > 5 * 1024 * 1024) return setError('Images must be under 5 MB.')
    setUploading(true)
    try {
      const form = new FormData()
      form.append('image', file)
      const { url } = await api('/uploads/image', { method: 'POST', form })
      setImages((im) => [...im, url].slice(0, maxImages))
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }
  const cropped = (file) => {
    send(file)
    setQueue((q) => (q.step + 1 < q.files.length ? { ...q, step: q.step + 1 } : { files: [], step: 0 }))
  }
  const cancelCrop = useCallback((msg) => { setQueue({ files: [], step: 0 }); if (typeof msg === 'string') setError(msg) }, [])

  const canPost =
    type === 'article' ? f.title.trim().length >= 5 && f.body.trim().length >= 100 : type === 'question' ? (f.title.trim() || f.body.trim()).length >= 5 : f.body.trim() || images.length || f.link.trim()

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body = { type, title: type === 'post' ? '' : f.title.trim(), body: f.body.trim(), topic: f.topic, images: maxImages ? images : [], link: type === 'post' ? f.link.trim() : '', anonymous: type === 'question' && f.anonymous }
      if (type === 'article' && user.isAdmin) body.isOfficial = f.isOfficial
      const { post } = await api('/posts', { method: 'POST', body })
      setF({ title: '', body: '', topic: '', link: '', anonymous: false, isOfficial: false })
      setImages([])
      setShowLink(false)
      setOpen(false)
      setDone(post)
      onPosted?.(post)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="scroll-mt-14 border-b border-line px-4 py-4 lg:scroll-mt-0" aria-label="Create">
      <div className="flex gap-3">
        <Avatar user={user} size={40} />
        <div className="min-w-0 flex-1">
          <div role="tablist" aria-label="What are you writing?" className="flex gap-1.5">
            {TYPES.map(([v, l]) => (
              <button key={v} type="button" role="tab" aria-selected={type === v} aria-pressed={type === v} className="chip" onClick={() => { setType(v); setOpen(true); setImages((im) => im.slice(0, v === 'article' ? 1 : v === 'post' ? 4 : 0)) }}>{l}</button>
            ))}
          </div>
          {type !== 'post' && (open || f.title) && (
            <input aria-label="Title" className="mt-3 w-full bg-transparent font-display text-lg text-ink placeholder:text-muted focus:outline-none" placeholder={type === 'question' ? 'Ask your question' : 'Article title'} maxLength={140} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          )}
          <textarea ref={bodyRef} aria-label="Text" onFocus={() => setOpen(true)} rows={open ? (type === 'article' ? 10 : 4) : 2} maxLength={20000}
            placeholder={type === 'question' ? 'Add details (optional)' : TYPES.find((t) => t[0] === type)[2]}
            className="mt-2 w-full resize-y bg-transparent text-ink placeholder:text-muted focus:outline-none" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          {endings.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label="Finish the sentence">
              {endings.map((e) => <button key={e} type="button" data-cta="intro_ending" className="chip !min-h-9 text-sm" onClick={() => finish(e)}>{e}</button>)}
            </div>
          )}
          {type === 'article' && open && <p className="text-xs text-muted">Markdown works: ## heading, **bold**, - list, [text](https://link). At least 100 characters.</p>}
          {images.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={`${i}-${src}`} className="relative">
                  <img src={src} alt="" className="size-20 rounded-lg border border-line object-cover" />
                  <button type="button" aria-label="Remove image" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-raised text-ink"><X size={14} /></button>
                </div>
              ))}
            </div>
          )}
          {showLink && type === 'post' && <input aria-label="Link" type="url" inputMode="url" className="field mt-2" placeholder="https://" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />}
          {open && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              {maxImages > images.length && (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label={type === 'article' ? 'Add a cover image' : 'Add photos'}>
                  <ImagePlus size={19} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              {type === 'post' && (
                <button type="button" onClick={() => setShowLink(!showLink)} className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Add a link" aria-pressed={showLink}><Link2 size={19} strokeWidth={1.75} aria-hidden="true" /></button>
              )}
              <input ref={fileRef} type="file" accept="image/*" multiple={maxImages - images.length > 1} hidden onChange={pick} />
              <Select small label="Topic" value={f.topic} onChange={(v) => setF({ ...f, topic: v })}
                options={[{ value: '', label: 'No topic' }, ...topics.map((t) => ({ value: t.slug, label: t.name }))]} />
              {type === 'question' && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2 px-1 text-sm text-soft">
                  <input type="checkbox" className="size-4 accent-[#00de62]" checked={f.anonymous} onChange={(e) => setF({ ...f, anonymous: e.target.checked })} />
                  Ask anonymously
                </label>
              )}
              {type === 'article' && user.isAdmin && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2 px-1 text-sm text-soft">
                  <input type="checkbox" className="size-4 accent-[#00de62]" checked={f.isOfficial} onChange={(e) => setF({ ...f, isOfficial: e.target.checked })} />
                  Official startsy article
                </label>
              )}
              <button className="btn btn-go ml-auto" disabled={busy || uploading || !canPost}>{busy ? 'Posting…' : type === 'article' ? 'Publish' : type === 'question' ? 'Ask' : 'Post'}</button>
            </div>
          )}
          {type === 'question' && f.anonymous && open && <p className="mt-2 text-xs text-muted">Members won't see who asked. startsy admins can, only to keep the Community safe.</p>}
          {uploading && <p className="mt-2 text-xs text-muted" role="status">Uploading image…</p>}
          {done && (
            <p className="mt-2 text-sm text-soft" role="status">
              {done.type === 'question' ? 'Asked.' : done.type === 'article' ? 'Published.' : 'Posted.'} Replies show in your notifications.{' '}
              <Link to={`/post/${done.id}`} className="text-ink underline">View</Link>
            </p>
          )}
          {queue.files.length > 0 && <ImageCropper key={queue.step} file={queue.files[queue.step]} step={queue.step + 1} total={queue.files.length} onDone={cropped} onCancel={cancelCrop} />}
          <div className="mt-2"><FormError>{error}</FormError></div>
        </div>
      </div>
    </form>
  )
}
