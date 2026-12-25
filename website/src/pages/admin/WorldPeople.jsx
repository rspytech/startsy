// Admin -> World -> People: everybody who lives there. Pick who (place, work, age), then see them, add more like them, change
// them or take some out. Tapping a person opens their page, the one place where somebody's wishes and money are shown.
import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { many, moreOrLess, rupees } from '../../lib/world'
import { ErrorState, Field, PostSkeleton, Select, Spinner, useLoad } from '../../components/ui'
import Face from '../../components/world/Face'
import Sheet from '../../components/world/Sheet'
import { TryBar } from '../../components/world/Trial'
import { Range } from '../../components/world/parts'

const HABITS = [['open', 'Ready for new things'], ['thrift', 'Careful with money'], ['wary', 'Wants proof first'], ['chatty', 'Tells others about it'], ['loyal', 'Stays with what works'], ['showy', 'Likes to show it']]
const AGES = [['', 'Any age'], ['18-25', '18 to 25'], ['26-40', '26 to 40'], ['41-60', '41 to 60'], ['61-80', '61 to 80']]
const COUNTS = [1, 5, 10, 25, 50, 100, 150, 250, 500, 1000]
const RICH = [[0.5, 'half the usual'], [0.75, 'a little less'], [1, 'as usual'], [1.5, 'half as much again'], [2, 'twice as much'], [3, 'three times as much']]
const TIMES = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.5, 2, 3]
const DO = [['see', 'See them'], ['add', 'Add more'], ['change', 'Change them'], ['remove', 'Take some out']]
const pct = (v) => `${Math.round(v * 100)}%`
const points = (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}` : 'as it is')
const query = (who, more = {}) => new URLSearchParams({ ...who, ...more }).toString()

export default function People({ data, onTry }) {
  const [f, setF] = useState({ place: '', job: '', gender: '', age: '' })
  const [q, setQ] = useState('')
  const [what, setWhat] = useState('see')
  const [list, setList] = useState(null) // { total, people, more, page }
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(null) // the first person has number 0
  const [from, to] = f.age ? f.age.split('-').map(Number) : []
  const who = { ...(f.place !== '' ? { place: f.place } : {}), ...(f.job ? { job: f.job } : {}), ...(f.gender ? { gender: f.gender } : {}), ...(from ? { from, to } : {}) }
  const asked = query(who, what === 'see' && q.trim() ? { q: q.trim() } : {})
  const { total: all, least, most, places, jobs } = data.people

  useEffect(() => { // also after a change was applied (all): the numbers move
    let on = true
    const t = setTimeout(() => api(`/admin/world/people?${asked}`).then((d) => { if (on) { setList({ ...d, page: 0 }); setError(null) } }, (e) => on && setError(e)), 200)
    return () => { on = false; clearTimeout(t) }
  }, [asked, all])
  const next = async () => {
    setBusy(true)
    try { const d = await api(`/admin/world/people?${asked}&page=${list.page + 1}`); setList((l) => ({ ...d, page: l.page + 1, people: [...l.people, ...d.people] })) } catch (e) { setError(e) }
    setBusy(false)
  }
  const pick = (k) => (v) => setF({ ...f, [k]: v })
  const n = list?.total ?? 0
  return (
    <>
      <div className="px-4 pt-4">
        <h3 className="font-display text-lg">{all.toLocaleString('en-IN')} people</h3>
        <p className="max-w-prose text-sm text-muted">Who are you looking for? There is room for {(most - all).toLocaleString('en-IN')} more, and at least {least} have to stay.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Select label="Place" value={f.place} onChange={pick('place')} options={[{ value: '', label: 'All of India' }, ...places.map((p) => ({ value: p.id, label: `${p.name} (${p.n})` }))]} />
          <Select label="Work" value={f.job} onChange={pick('job')} options={[{ value: '', label: 'Any work' }, ...jobs.map((j) => ({ value: j.id, label: `${j.name[0].toUpperCase()}${j.name.slice(1)} (${j.n})` }))]} />
          <Select label="Women or men" value={f.gender} onChange={pick('gender')} options={[{ value: '', label: 'Women and men' }, { value: 'F', label: 'Women' }, { value: 'M', label: 'Men' }]} />
          <Select label="Age" value={f.age} onChange={pick('age')} options={AGES.map(([value, label]) => ({ value, label }))} />
        </div>
        <p role="status" className="tnum mt-4 text-ink">{list ? `${many(n, 'person fits', 'people fit')}.` : 'Counting…'}</p>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="What to do">{DO.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={what === k} onClick={() => setWhat(k)}>{l}</button>)}</div>
      </div>

      {what === 'see' && (
        <>
          <div className="px-4 pt-4"><Field label="Find by first name or number" value={q} onChange={(e) => setQ(e.target.value)} maxLength={40} autoComplete="off" /></div>
          {error ? <ErrorState error={error} onRetry={() => { setError(null); setQ(`${q} `) }} /> : !list ? <PostSkeleton count={3} /> : n === 0 ? <p className="px-4 pt-5 text-soft">Nobody fits. Try a wider group.</p> : (
            <>
              <ul className="mt-3">
                {list.people.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setOpen(p.id)} className="flex w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-surface">
                      <Face who={p} state={p.customerOf ? 'mine' : ''} />
                      <span className="min-w-0 flex-1"><span className="block text-ink">{p.name}, {p.age}</span><span className="block truncate text-sm text-muted">{p.work}, {p.place}</span></span>
                      <span className="tnum shrink-0 text-right text-sm text-muted">{p.customerOf > 0 ? `buys from ${p.customerOf}` : `No. ${p.id}`}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {list.more && <div className="px-4 py-3"><button type="button" className="btn btn-quiet w-full" disabled={busy} onClick={next}>{busy ? <Spinner label="Loading" /> : 'Show more'}</button></div>}
            </>
          )}
        </>
      )}
      {what === 'add' && <Add who={who} room={most - all} onTry={onTry} />}
      {what === 'remove' && <Remove who={who} n={n} onTry={onTry} />}
      {what === 'change' && <Change who={who} n={n} needs={data.needs} onTry={onTry} />}
      {open != null && <Person id={open} needs={data.needs} onClose={() => setOpen(null)} onTry={(change) => onTry(change, () => setOpen(null))} />}
    </>
  )
}

function Add({ who, room, onTry }) {
  const steps = COUNTS.filter((n) => n <= room)
  const [n, setN] = useState(50)
  const [rich, setRich] = useState(1)
  if (!steps.length) return <p className="px-4 pt-5 text-soft">The world is full. Take some people out first.</p>
  const count = Math.min(n, steps.at(-1))
  return (
    <form onSubmit={(e) => { e.preventDefault(); onTry({ type: 'add', n: count, who: { ...who, ...(rich !== 1 ? { rich } : {}) } }) }}>
      <div className="grid gap-x-10 gap-y-5 px-4 pt-5 sm:grid-cols-2">
        <Range label="How many come" value={count} steps={steps} say={(v) => many(v, 'person', 'people')} onChange={setN} />
        <Range label="Money they live on" value={rich} steps={RICH.map(([v]) => v)} say={(v) => RICH.find(([x]) => x === v)[1]} onChange={setRich} />
      </div>
      <p className="px-4 pt-2 text-sm text-muted">New people of the group above, each with their own family, wishes and friends.{Object.keys(who).length === 0 && ' Nothing is chosen, so they are a fresh slice of all of India.'}</p>
      <TryBar text="" />
    </form>
  )
}

function Remove({ who, n, onTry }) {
  const most = Math.min(n, 1000)
  const [take, setTake] = useState(10)
  if (!most) return <p className="px-4 pt-5 text-soft">Nobody fits, so nobody can go.</p>
  const count = Math.min(take, most)
  return (
    <form onSubmit={(e) => { e.preventDefault(); onTry({ type: 'remove', n: count, who }) }}>
      <div className="px-4 pt-5 sm:max-w-sm"><Range label="How many leave" value={count} steps={[...COUNTS.filter((x) => x < most), most]} say={(v) => (v === n ? `all ${v.toLocaleString('en-IN')}` : many(v, 'person', 'people'))} onChange={setTake} /></div>
      <p className="px-4 pt-2 text-sm text-muted">Startups lose the customers who go. Undo in the log brings the same people home.</p>
      <TryBar text="" />
    </form>
  )
}

const PHONE = [['', 'As they are'], [1, 'Everybody has one'], [0, 'Nobody has one']]
const PAY = [['', 'As they are'], [1, 'Everybody can'], [0, 'Nobody can']]
const Three = ({ title, value, list, onChange }) => <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">{title}</p><div className="flex flex-wrap gap-1.5" role="group" aria-label={title}>{list.map(([v, l]) => <button key={l} type="button" className="chip" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div></div>
function Change({ who, n, needs, onTry }) {
  const [x, setX] = useState({ purse: 1, net: '', upi: '', need: '', much: 0, served: 0, habits: {} })
  const put = (k) => (v) => setX((o) => ({ ...o, [k]: v }))
  const patch = {
    ...(x.purse !== 1 ? { purse: x.purse, biz: x.purse } : {}), ...(x.net !== '' ? { net: x.net } : {}), ...(x.upi !== '' ? { upi: x.upi } : {}),
    ...Object.fromEntries(Object.entries(x.habits).filter(([, v]) => v)), ...(x.need && x.much ? { need: { [x.need]: x.much } } : {}), ...(x.need && x.served ? { ok: { [x.need]: x.served } } : {}),
  }
  if (!n) return <p className="px-4 pt-5 text-soft">Nobody fits. Pick another group.</p>
  return (
    <form onSubmit={(e) => { e.preventDefault(); onTry({ type: 'group', who, patch }) }}>
      <div className="space-y-6 px-4 pt-5">
        <div className="sm:max-w-sm"><Range label="Money they can spare" value={x.purse} steps={TIMES} say={moreOrLess} onChange={put('purse')} /></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Three title="A smartphone" value={x.net} list={PHONE} onChange={put('net')} />
          <Three title="Paying by phone" value={x.upi} list={PAY} onChange={put('upi')} />
        </div>
        <div>
          <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">One need</p>
          <Select label="One need" value={x.need} onChange={put('need')} options={[{ value: '', label: 'Leave their needs as they are' }, ...needs.map((k) => ({ value: k.id, label: k.name }))]} />
          {x.need && <div className="mt-3 grid gap-x-10 gap-y-4 sm:grid-cols-2"><Range label="How much it matters to them" value={x.much} say={points} min={-0.5} max={0.5} step={0.05} mark={0} onChange={put('much')} /><Range label="How well it is looked after today" value={x.served} say={points} min={-0.5} max={0.5} step={0.05} mark={0} onChange={put('served')} /></div>}
        </div>
        <details>
          <summary className="cursor-pointer py-1 text-sm text-soft hover:text-ink">Their habits</summary>
          <div className="mt-2 grid gap-x-10 gap-y-4 sm:grid-cols-2">{HABITS.map(([k, l]) => <Range key={k} label={l} value={x.habits[k] || 0} say={points} min={-0.5} max={0.5} step={0.05} mark={0} onChange={(v) => put('habits')({ ...x.habits, [k]: v })} />)}</div>
        </details>
      </div>
      <TryBar text={Object.keys(patch).length ? `For ${many(n, 'person', 'people')}` : 'Change something first.'} disabled={!Object.keys(patch).length} />
    </form>
  )
}

// ---------- one person ----------
function Person({ id, needs, onClose, onTry }) {
  const { data, error, loading, retry } = useLoad(() => api(`/admin/world/people/${id}`), [id])
  return <Sheet title={data?.person.name || 'One person'} onClose={onClose}>{loading ? <div className="grid place-items-center py-16"><Spinner /></div> : error ? <ErrorState error={error} onRetry={retry} /> : <Life key={id} d={data} needs={needs} onTry={onTry} />}</Sheet>
}

const SAW = { bought: 'Started buying', friend_good: 'A friend praised it', friend_bad: 'A friend warned them', hired: 'Got a job there', fired: 'Lost the job there' }
const saw = (what) => SAW[what] || (what.startsWith('left_') ? 'Stopped buying' : what === 'no_later' ? 'Is still thinking' : 'Looked and said no')
function Life({ d, needs, onTry }) {
  const { person: p, values: v } = d
  const [edit, setEdit] = useState({}) // only what differs from now
  const [need, setNeed] = useState(() => [...needs].sort((a, b) => v.need[b.id] - v.need[a.id])[0].id)
  const put = (k, x) => setEdit(({ [k]: _, ...rest }) => (x === v[k] ? rest : { ...rest, [k]: x }))
  const inside = (group, x) => setEdit((o) => {
    const { [need]: _, ...others } = o[group] || {}
    const next = x === v[group][need] ? others : { ...others, [need]: x }
    const { [group]: __, ...rest } = o
    return Object.keys(next).length ? { ...rest, [group]: next } : rest
  })
  const money = (k, label) => <Field label={label} type="number" inputMode="numeric" min={0} max={200000} value={edit[k] ?? v[k]} onChange={(e) => put(k, Math.max(0, Math.min(200000, Math.round(Number(e.target.value)))))} />
  const n = Object.keys(edit).length
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); onTry({ type: 'person', id: p.id, set: edit }) }}>
      <div className="flex items-center gap-3">
        <Face who={p} state={d.buys.length ? 'mine' : ''} size={54} />
        <div className="min-w-0"><p className="text-ink">{p.age}, {p.work}, {p.place}</p><p className="text-sm text-muted">{[p.family, p.phone, `speaks ${p.language}`, `spends ${rupees(v.spend)} a month`].filter(Boolean).join(' · ')}</p></div>
      </div>
      {p.life && <p className="text-soft">{p.life}</p>}
      {(d.buys.length > 0 || d.history.length > 0) && (
        <ul className="divide-y divide-line border-y border-line text-sm">
          {d.buys.map((b) => <li key={b.id} className="flex justify-between gap-3 py-2"><span className="text-ink">Buys from {b.name}</span><span className="shrink-0 text-muted">since {b.since}, {b.happy.toLowerCase()}</span></li>)}
          {d.history.filter((h) => h.name).slice(0, 5).map((h, i) => <li key={i} className="flex justify-between gap-3 py-2"><span className="text-soft">{h.name}: {saw(h.what).toLowerCase()}</span><span className="shrink-0 text-muted">{h.date}</span></li>)}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-3">{money('purse', '₹ to spare a month')}{money('biz', '₹ for their business')}</div>
      <div className="flex flex-wrap gap-x-6">
        {[['net', 'Has a smartphone'], ['upi', 'Pays by phone']].map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-3 text-soft"><input type="checkbox" checked={!!(edit[k] ?? v[k])} onChange={(e) => put(k, e.target.checked ? 1 : 0)} className="size-5 accent-go" />{l}</label>)}
      </div>
      <div>
        <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">What they wish for</p>
        <Select label="What they wish for" value={need} onChange={setNeed} options={[...needs].sort((a, b) => v.need[b.id] - v.need[a.id]).map((k) => ({ value: k.id, label: `${k.name} (${pct(v.need[k.id])})` }))} />
        <div className="mt-3 space-y-4">
          <Range label="How much it matters" value={edit.need?.[need] ?? v.need[need]} say={pct} min={0} max={1} step={0.01} mark={v.need[need]} onChange={(x) => inside('need', x)} />
          <Range label="How well it is looked after today" value={edit.ok?.[need] ?? v.ok[need]} say={pct} min={0} max={0.95} step={0.01} mark={v.ok[need]} onChange={(x) => inside('ok', x)} />
        </div>
      </div>
      <details>
        <summary className="cursor-pointer py-1 text-sm text-soft hover:text-ink">Habits</summary>
        <div className="mt-2 space-y-4">{HABITS.map(([k, l]) => <Range key={k} label={l} value={edit[k] ?? v[k]} say={pct} min={0.03} max={0.97} step={0.01} mark={v[k]} onChange={(x) => put(k, x)} />)}</div>
      </details>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <button className="btn btn-go flex-1" disabled={!n}>Try it first</button>
        <button type="button" className="btn btn-danger" onClick={() => onTry({ type: 'remove', ids: [p.id] })}>Take {p.name} out</button>
      </div>
    </form>
  )
}
