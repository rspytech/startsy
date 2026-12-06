// One action item: the brief, who has it, its status, "Submit your work" (text + links with preview cards + image/PDF
// uploads, draft kept in this browser), the hand-ins so far, and the founder's Ship it / Request changes.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bold, Code, Link2, List, Paperclip, PartyPopper, X } from 'lucide-react'
import { api } from '../../../lib/api'
import { useLive } from '../../../lib/live'
import { Markdown } from '../../../lib/markdown'
import { fullDate, timeAgo } from '../../../lib/format'
import { Avatar, ErrorState, FormError, PostSkeleton, useLoad, useTitle } from '../../../components/ui'
import { AttachmentCard, StatusPill, dueLabel } from './parts'

const MAX = 5000

export default function HqItem() {
  const { id, itemId } = useParams()
  const navigate = useNavigate()
  const { data, error, loading, retry } = useLoad(() => Promise.all([api(`/hq/${id}`), api(`/hq/${id}/items/${itemId}`)]), [id, itemId])
  const [err, setErr] = useState('')
  const [shipped, setShipped] = useState(false)
  useTitle(data?.[1].item.title || 'Action item')
  useLive('hq:removed', (d) => { if (d.hqId === id) navigate('/hq', { replace: true }) })
  if (loading && !data) return <PostSkeleton count={2} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const [{ hq, me }, { item, submissions }] = data
  const canWork = item.isMine || me.canManage
  const act = async (fn) => { setErr(''); try { await fn(); retry() } catch (x) { setErr(x.message) } }
  const setStatus = (status) => act(() => api(`/hq/${id}/items/${itemId}`, { method: 'PATCH', body: { status } }))
  const remove = () => confirm(`Delete "${item.title}" and everything handed in for it?`) && act(async () => { await api(`/hq/${id}/items/${itemId}`, { method: 'DELETE' }); navigate(`/hq/${id}/items`, { replace: true }) })
  const due = dueLabel(item)
  return (
    <>
      <div className="border-b border-line px-4 py-3">
        <Link to={`/hq/${id}/items`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={16} aria-hidden="true" />{hq.name}</Link>
      </div>
      <article className="border-b border-line px-4 py-4">
        <div className="flex items-start gap-3">
          <h1 className="min-w-0 flex-1 font-display text-2xl leading-tight [overflow-wrap:anywhere]">{item.title}</h1>
          <span className="mt-[3px]"><StatusPill status={item.status} /></span>
        </div>
        <p className="mt-2 text-sm text-muted">
          {item.assignees.map((a) => a.name || a.username).join(', ') || 'Unassigned'}
          {due && <> · <span className={due.startsWith('Overdue') ? 'text-alert' : ''}>{due}</span></>}
          {item.priority === 'high' && <> · <span className="text-alert">High priority</span></>}
          {' · '}Week {item.week}
        </p>
        {item.brief && <Markdown text={item.brief} className="mt-3 space-y-2 break-words text-soft" />}
        <div className="mt-4 flex flex-wrap gap-2">
          {canWork && item.status === 'todo' && <button className="btn btn-quiet" onClick={() => setStatus('doing')}>Start working</button>}
          {canWork && item.status === 'doing' && <button className="btn btn-quiet" onClick={() => setStatus('todo')}>Back to To do</button>}
          {me.canManage && <button className="btn btn-danger ml-auto" onClick={remove}>Delete</button>}
        </div>
        <div className="mt-3"><FormError>{err}</FormError></div>
      </article>

      {shipped && (
        <div role="status" className="flex items-center gap-3 border-b border-line bg-go/10 px-4 py-3 text-ink">
          <PartyPopper size={22} className="text-go motion-safe:animate-bounce" aria-hidden="true" />
          <span>Shipped. It's in the Ship Log and the team chat.</span>
        </div>
      )}
      {me.canManage && item.status === 'in_review' && <Review hqId={id} itemId={itemId} onDone={(ship) => { setShipped(ship); retry() }} />}
      {canWork && ['todo', 'doing'].includes(item.status) && <Submit hqId={id} itemId={itemId} onDone={retry} />}

      <section aria-labelledby="subs-h" className="py-4">
        <h2 id="subs-h" className="px-4 font-display text-lg">Handed in</h2>
        {submissions.length ? (
          <ol className="mt-2">
            {submissions.map((s) => (
              <li key={s.id} className="border-b border-line px-4 py-4">
                <div className="flex items-center gap-3">
                  <Avatar user={s.author} size={32} />
                  <p className="min-w-0 flex-1 text-sm"><span className="font-medium text-ink">{s.author?.name || s.author?.username}</span> <time className="text-muted" dateTime={s.createdAt} title={fullDate(s.createdAt)}>{timeAgo(s.createdAt)}</time></p>
                  {s.status !== 'submitted' && <span className={`text-xs font-medium ${s.status === 'approved' ? 'text-go' : 'text-[#F5B83D]'}`}>{s.status === 'approved' ? 'Shipped' : 'Changes asked'}</span>}
                </div>
                {s.body && <Markdown text={s.body} className="mt-2 space-y-2 break-words text-soft" />}
                {s.attachments.length > 0 && <div className="mt-3 grid gap-2 sm:grid-cols-2">{s.attachments.map((a, i) => <AttachmentCard key={i} a={a} />)}</div>}
                {s.reviewComment && <p className="mt-3 rounded-lg border border-line-strong px-3 py-2 text-sm"><span className="text-muted">{s.reviewer?.name || 'Founder'}: </span>{s.reviewComment}</p>}
              </li>
            ))}
          </ol>
        ) : <p className="px-4 pt-2 text-sm text-muted">Nothing handed in yet.</p>}
      </section>
    </>
  )
}

function Review({ hqId, itemId, onDone }) {
  const [changes, setChanges] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (action) => {
    setErr(''); setBusy(true)
    try { await api(`/hq/${hqId}/items/${itemId}/review`, { method: 'POST', body: { action, comment: changes || '' } }); onDone(action === 'ship') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <section aria-label="Review" className="border-b border-line bg-surface px-4 py-4">
      <p className="font-display text-lg">Waiting for your review</p>
      {changes === null ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-go" disabled={busy} onClick={() => send('ship')}>Ship it</button>
          <button className="btn btn-quiet" onClick={() => setChanges('')}>Request changes</button>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <label className="block text-[0.8125rem] font-medium text-soft" htmlFor="changes">What needs to change?</label>
          <textarea id="changes" className="field" rows={3} maxLength={1000} value={changes} onChange={(e) => setChanges(e.target.value)} autoFocus />
          <div className="flex gap-2"><button className="btn btn-go" disabled={busy || !changes.trim()} onClick={() => send('changes')}>Send</button><button className="btn btn-quiet" onClick={() => setChanges(null)}>Cancel</button></div>
        </div>
      )}
      <div className="mt-3"><FormError>{err}</FormError></div>
    </section>
  )
}

function Submit({ hqId, itemId, onDone }) {
  const key = `startsy.hq.draft.${itemId}`
  const [body, setBody] = useState(() => localStorage.getItem(key) || '')
  const [url, setUrl] = useState('')
  const [atts, setAtts] = useState([]) // { provider, url, preview, kind? } — kind marks an upload
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const box = useRef(null)
  const file = useRef(null)
  useEffect(() => { if (body) localStorage.setItem(key, body); else localStorage.removeItem(key) }, [key, body])

  // Wrap the selected text (or a placeholder) with markdown, keeping the cursor on the text.
  const wrap = (before, after = before, placeholder = 'text') => {
    const t = box.current
    const [s, e] = [t.selectionStart, t.selectionEnd]
    const picked = body.slice(s, e) || placeholder
    const next = body.slice(0, s) + before + picked + after + body.slice(e)
    if (next.length > MAX) return
    setBody(next)
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(s + before.length, s + before.length + picked.length) })
  }
  const list = () => {
    const t = box.current
    const start = body.lastIndexOf('\n', t.selectionStart - 1) + 1
    setBody(body.slice(0, start) + '- ' + body.slice(start))
    requestAnimationFrame(() => t.focus())
  }

  const addLink = async (e) => {
    e.preventDefault()
    const u = url.trim()
    if (!u) return
    setErr(''); setBusy('link')
    try { const p = await api('/hq/link-preview', { method: 'POST', body: { url: /^https?:\/\//i.test(u) ? u : `https://${u}` } }); setAtts((a) => [...a, p]); setUrl('') } catch (x) { setErr(x.message) } finally { setBusy('') }
  }
  const upload = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 10 * 1024 * 1024) return setErr('Choose an image or a PDF under 10 MB.')
    setErr(''); setBusy('file')
    const form = new FormData()
    form.append('file', f)
    try { const p = await api(`/hq/${hqId}/upload`, { method: 'POST', form }); setAtts((a) => [...a, { ...p, kind: p.preview.meta === 'PDF' ? 'pdf' : 'image' }]) } catch (x) { setErr(x.message) } finally { setBusy('') }
  }
  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setBusy('send')
    try {
      await api(`/hq/${hqId}/items/${itemId}/submit`, { method: 'POST', body: {
        body,
        links: atts.filter((a) => !a.kind).map((a) => a.url),
        files: atts.filter((a) => a.kind).map((a) => ({ url: a.url, title: a.preview.title, kind: a.kind })),
      } })
      localStorage.removeItem(key)
      setBody(''); setAtts([])
      onDone()
    } catch (x) { setErr(x.message) } finally { setBusy('') }
  }
  const tools = [[Bold, 'Bold', () => wrap('**')], [List, 'List', list], [Link2, 'Link', () => wrap('[', '](https://)', 'link text')], [Code, 'Code', () => wrap('`')]]
  const linkCount = atts.filter((a) => !a.kind).length
  const fileCount = atts.length - linkCount
  return (
    <form onSubmit={submit} aria-labelledby="submit-h" className="border-b border-line px-4 py-4">
      <h2 id="submit-h" className="font-display text-lg">Submit your work</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-line-strong focus-within:border-ink">
        <div className="flex gap-1 border-b border-line px-1.5 py-1" role="toolbar" aria-label="Formatting">
          {tools.map(([Icon, label, fn]) => <button key={label} type="button" onClick={fn} title={label} aria-label={label} className="grid size-9 place-items-center rounded-lg text-soft hover:bg-surface hover:text-ink"><Icon size={17} aria-hidden="true" /></button>)}
        </div>
        <textarea ref={box} aria-label="What did you do?" placeholder="What did you do? Anything the founder should check?" rows={5} maxLength={MAX} value={body} onChange={(e) => setBody(e.target.value)} className="block w-full resize-y bg-transparent px-3 py-2.5 text-ink outline-none placeholder:text-muted" />
        <p className="tnum px-3 pb-2 text-right text-xs text-muted" aria-live="polite">{body.length > MAX - 500 ? `${MAX - body.length} characters left` : body ? 'Draft saved on this device' : ''}</p>
      </div>

      {atts.length > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2" aria-label="Attached">
          {atts.map((a, i) => (
            <li key={i} className="relative">
              <AttachmentCard a={a} />
              <button type="button" onClick={() => setAtts(atts.filter((_, j) => j !== i))} aria-label={`Remove ${a.preview?.title || a.url}`} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border border-line-strong bg-night text-soft hover:text-ink"><X size={14} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <input className="field h-11 min-w-0 flex-1 basis-48" type="url" inputMode="url" aria-label="Paste a link" placeholder="Paste a GitHub, Figma, Canva or any link" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addLink(e) }} disabled={linkCount >= 10} />
        <button type="button" className="btn btn-quiet" onClick={addLink} disabled={busy === 'link' || !url.trim() || linkCount >= 10}>{busy === 'link' ? 'Checking…' : 'Add link'}</button>
        <button type="button" className="btn btn-quiet" onClick={() => file.current.click()} disabled={busy === 'file' || fileCount >= 5}><Paperclip size={16} aria-hidden="true" />{busy === 'file' ? 'Uploading…' : 'Image or PDF'}</button>
        <input ref={file} type="file" accept="image/*,application/pdf" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={upload} />
      </div>
      <div className="mt-3"><FormError>{err}</FormError></div>
      <button className="btn btn-go mt-3" disabled={!!busy || (!body.trim() && !atts.length)}>{busy === 'send' ? 'Sending…' : 'Hand in for review'}</button>
    </form>
  )
}
