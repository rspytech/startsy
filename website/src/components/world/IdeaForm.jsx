// An idea in a few answers, no numbers you can't know. A founder describes their own (/world/new); the owner adds one to the list
// for everybody (Admin -> World), and there it needs a name.
import { useState } from 'react'
import { Field, FormError, Select, Spinner } from '../ui'

const USES = [[0.1, 'Once a year'], [0.33, 'A few times a year'], [1, 'Once a month'], [4, 'Once a week'], [12, 'A few times a week'], [30, 'Every day']]
const REPLACES = [['nothing', 'Nothing yet, they go without'], ['some', 'Something that does part of it'], ['most', 'Something that does most of it']]
const KNOWN = [['everyone', 'Yes, everybody knows it'], ['some', 'Some do'], ['nobody', 'No, it is new to them']]
const opts = (list) => list.map(([value, label]) => ({ value, label }))
const Pick = ({ title, ...props }) => <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">{title}</p><Select label={title} {...props} /></div>

export default function IdeaForm({ info, onSend, fail, busy, label, named = false }) {
  const [x, setX] = useState({ what: '', industry: 'food', kind: 'food', needs: [], price: '', uses: 4, replaces: 'some', known: 'some', online: false })
  const [name, setName] = useState('')
  const put = (k) => (v) => setX((o) => ({ ...o, [k]: v }))
  const toggle = (id) => setX((o) => ({ ...o, needs: o.needs.includes(id) ? o.needs.filter((n) => n !== id) : o.needs.length < 4 ? [...o.needs, id] : o.needs }))
  const missing = [named && name.trim().length < 3 && 'a name', x.what.trim().length < 10 && 'what it is', !x.needs.length && 'what it helps with', !(Number(x.price) >= 1) && 'a price'].filter(Boolean)
  const send = (e) => { e.preventDefault(); onSend({ ...x, what: x.what.trim(), price: Math.round(Number(x.price)), ...(named ? { name: name.trim() } : {}) }) }
  return (
    <form className="space-y-5" onSubmit={send}>
      {named && <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Night reading room" autoComplete="off" />}
      <Field label="What is it, and for whom?" as="textarea" rows={3} maxLength={200} value={x.what} onChange={(e) => put('what')(e.target.value)} placeholder="A cart that repairs phones at the college gate" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Pick title="Which field?" value={x.industry} onChange={put('industry')} options={info.industries.map((i) => ({ value: i.id, label: i.name }))} />
        <Pick title="What kind of thing?" value={x.kind} onChange={put('kind')} options={info.kinds.map((k) => ({ value: k.id, label: k.name }))} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[0.8125rem] font-medium text-soft">What does it help with? <span className="font-normal text-muted">The most important first, up to four</span></legend>
        <div className="flex flex-wrap gap-1.5">{info.needs.map((n) => <button key={n.id} type="button" className="chip" aria-pressed={x.needs.includes(n.id)} onClick={() => toggle(n.id)}>{x.needs.includes(n.id) && <span className="tnum">{x.needs.indexOf(n.id) + 1}</span>}{n.name}</button>)}</div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Price each time, in ₹" type="number" inputMode="numeric" min={1} max={200000} value={x.price} onChange={(e) => put('price')(e.target.value)} />
        <Pick title="How often would one person use it?" value={x.uses} onChange={put('uses')} options={opts(USES)} />
      </div>
      <Pick title="What do they use today?" value={x.replaces} onChange={put('replaces')} options={opts(REPLACES)} />
      <Pick title="Do people know this kind of thing?" value={x.known} onChange={put('known')} options={opts(KNOWN)} />
      <label className="flex min-h-11 items-center gap-3 text-soft"><input type="checkbox" checked={x.online} onChange={(e) => put('online')(e.target.checked)} className="size-5 accent-go" />It works online, for all of India</label>
      <FormError>{fail}</FormError>
      <div>
        <button className="btn btn-go w-full" disabled={missing.length > 0 || busy}>{busy ? <Spinner label={named ? 'Adding' : 'Asking'} /> : label}</button>
        {missing.length > 0 && <p className="mt-2 text-center text-sm text-muted">Still missing: {missing.join(', ')}.</p>}
      </div>
    </form>
  )
}
