// The one composer for the Community: Post, Question (can be anonymous) or Article (long form, public page).
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Link2, X } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Avatar, FormError } from './ui'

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
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const bodyRef = useRef(null)

  useEffect(() => {
    if (!preset) return
    setType(preset.type)
    setF((x) => ({ ...x, body: preset.body || '', title: preset.title || '' }))
    setOpen(true)
    setTimeout(() => bodyRef.current?.focus(), 50)
  }, [preset])

  const maxImages = type === 'article' ? 1 : type === 'post' ? 4 : 0
  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return setError('Images must be under 5 MB.')
    setUploading(true)
    setError('')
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
      onPosted?.(post)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="border-b border-line px-4 py-4" aria-label="Create">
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
          {type === 'article' && open && <p className="text-xs text-muted">Markdown works: ## heading, **bold**, - list, [text](https://link). At least 100 characters.</p>}
          {images.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {images.map((src) => (
                <div key={src} className="relative">
                  <img src={src} alt="" className="size-20 rounded-lg border border-line object-cover" />
                  <button type="button" aria-label="Remove image" onClick={() => setImages(images.filter((x) => x !== src))} className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-raised text-ink"><X size={14} /></button>
                </div>
              ))}
            </div>
          )}
          {showLink && type === 'post' && <input aria-label="Link" type="url" inputMode="url" className="field mt-2" placeholder="https://" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />}
          {open && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              {maxImages > images.length && (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label={type === 'article' ? 'Add a cover image' : 'Add an image'}>
                  <ImagePlus size={19} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              {type === 'post' && (
                <button type="button" onClick={() => setShowLink(!showLink)} className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Add a link" aria-pressed={showLink}><Link2 size={19} strokeWidth={1.75} aria-hidden="true" /></button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={upload} />
              <select aria-label="Topic" className="field !min-h-10 w-auto !py-1.5 text-sm" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
                <option value="">No topic</option>
                {topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
              </select>
              {type === 'question' && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2 px-1 text-sm text-soft">
                  <input type="checkbox" className="size-4 accent-[#1FD65C]" checked={f.anonymous} onChange={(e) => setF({ ...f, anonymous: e.target.checked })} />
                  Ask anonymously
                </label>
              )}
              {type === 'article' && user.isAdmin && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2 px-1 text-sm text-soft">
                  <input type="checkbox" className="size-4 accent-[#1FD65C]" checked={f.isOfficial} onChange={(e) => setF({ ...f, isOfficial: e.target.checked })} />
                  Official Startsy article
                </label>
              )}
              <button className="btn btn-go ml-auto" disabled={busy || uploading || !canPost}>{busy ? 'Posting…' : type === 'article' ? 'Publish' : type === 'question' ? 'Ask' : 'Post'}</button>
            </div>
          )}
          {type === 'question' && f.anonymous && open && <p className="mt-2 text-xs text-muted">Members won't see who asked. Startsy admins can, only to keep the Community safe.</p>}
          {uploading && <p className="mt-2 text-xs text-muted" role="status">Uploading image…</p>}
          <div className="mt-2"><FormError>{error}</FormError></div>
        </div>
      </div>
    </form>
  )
}
