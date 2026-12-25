// Admin -> World (owner only): the control room of startsy world (docs/WORLD.md, 3.10). How the world is doing, then six parts:
// people, necessities, ideas, dials, events and the log. Every change is tried out first (components/world/Trial.jsx).
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, Pause, Play, Plus, X } from 'lucide-react'
import { api } from '../../lib/api'
import { useLive } from '../../lib/live'
import { fullDate } from '../../lib/format'
import { inWords, many, moreOrLess, post, rupees } from '../../lib/world'
import { ErrorState, Field, FormError, PostSkeleton, Select, Spinner, useLoad } from '../../components/ui'
import IdeaForm from '../../components/world/IdeaForm'
import Trial, { TryBar } from '../../components/world/Trial'
import Sheet from '../../components/world/Sheet'
import { Mark, Range, Small } from '../../components/world/parts'
import People from './WorldPeople'

const PARTS = [['people', 'People', People], ['necessities', 'Necessities', Necessities], ['ideas', 'Ideas', Ideas], ['dials', 'Dials', Dials], ['events', 'Events', Events], ['log', 'Log', Log]]

const intoView = (el) => el?.scrollIntoView({ block: 'nearest' }) // what happened shows above the long form you were in

export default function AdminWorld() {
  const { data, error, loading, retry, set } = useLoad(() => api('/admin/world'), [])
  const [params, setParams] = useSearchParams()
  const [trial, setTrial] = useState(null) // { change, done }: what is being tried out, and what to do once it is applied
  const [state, setState] = useState({ busy: '', error: '', ok: '' })
  useLive('world', () => api('/admin/world').then(set, () => {})) // a new day
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const [part, , Part] = PARTS.find(([k]) => k === params.get('part')) || PARTS[0]

  // Something that changes at once: runs it, then shows the world as it is now.
  const act = async (name, path, body, ok = '') => {
    setState({ busy: name, error: '', ok: '' })
    try { set(await post(path, body)); setState({ busy: '', error: '', ok }); return true } catch (e) { setState({ busy: '', error: e.message, ok: '' }); return false }
  }
  const show = (now, ok) => { set(now); setState({ busy: '', error: '', ok }) }
  const applied = (now, line) => { trial.done?.(); setTrial(null); show(now, `Done: ${line}`) }
  const { economy: e } = data
  return (
    <div className="pb-4">
      <header className="flex flex-wrap items-start justify-between gap-3 px-4 pt-5">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-display text-xl">{data.date}</h2>
          <p className="text-sm text-muted">Year {data.year}. {data.paused ? 'The world stands still. Nobody buys and no day passes.' : data.catchingUp ? 'The world is catching up with the days it slept.' : `The next day starts at ${new Date(data.nextAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.`}{data.festivals.length > 0 && ` ${data.festivals.join(', ')}.`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select label="Speed of the world" value={data.pace} onChange={(pace) => act('pace', '/admin/world/pace', { pace }, `One real day is ${many(pace, 'day')} in the world now.`)} options={[...new Set([1, 2, 4, 7, 14, 24, 48, data.pace])].sort((a, b) => a - b).map((n) => ({ value: n, label: `1 real day = ${many(n, 'day')}` }))} />
          <button type="button" className="btn btn-quiet" disabled={!!state.busy} onClick={() => act('pause', '/admin/world/pause', { paused: !data.paused }, data.paused ? 'The world goes on.' : 'The world stands still until you let it go on.')}>{data.paused ? <><Play size={16} aria-hidden="true" />Let it go on</> : <><Pause size={16} aria-hidden="true" />Pause</>}</button>
        </div>
      </header>
      <dl className="mx-4 mt-4 grid grid-cols-2 gap-x-6 border-y border-line sm:grid-cols-4">
        {[['Cost of living', e.living, '100 is where it started'], ['People with work', `${e.jobs}%`, `${data.people.total.toLocaleString('en-IN')} people live here`], ['Startups open', e.open, `${many(data.players, 'member plays', 'members play')}, ${many(data.talks, 'talk')}`], ['Sales in 30 days', inWords(e.sales), 'all startups together']].map(([l, v, more]) => (
          <div key={l} className="py-3"><dt className="text-sm text-muted">{l}</dt><dd className="tnum font-display text-2xl leading-tight">{v}</dd><dd className="text-xs text-muted">{more}</dd></div>
        ))}
      </dl>
      <ComeBack first={data.first} />
      <div className="mt-4 flex flex-wrap gap-1.5 px-4" role="group" aria-label="What to change">
        {PARTS.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={part === k} onClick={() => { setParams({ part: k }, { replace: true }); setState({ busy: '', error: '', ok: '' }) }}>{l}</button>)}
      </div>
      <div className="mt-3 px-4" aria-live="polite">{(state.ok || state.error) && <div key={state.ok || state.error} ref={intoView} className="scroll-my-20">{state.ok && <p className="text-sm text-go">{state.ok}</p>}<FormError>{state.error}</FormError></div>}</div>
      <Part key={part} data={data} busy={state.busy} act={act} show={show} onTry={(change, done) => setTrial({ change, done })} />
      <Small>Game people and game money. Players never see what a person wants or earns: only you do, here.</Small>
      {trial && <Trial change={trial.change} onClose={() => setTrial(null)} onDone={applied} />}
    </div>
  )
}

// The number to watch with the first players (docs/WORLD.md, step 4): one square for each of the first ten founders.
function ComeBack({ first }) {
  const back = first.filter((x) => x.back >= 3).length, on = first.filter((x) => x.back < 3 && x.on).length, gone = first.length - back - on
  const far = [back && `${back} did`, on && many(on, 'is still in that week', 'are still in that week'), gone && `${gone} did not`].filter(Boolean)
  return (
    <section className="mx-4 border-b border-line py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="font-display text-lg">Do they come back?</h3>
        <span aria-hidden="true" className="flex gap-0.5">{Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-4 w-3 ${i < back ? 'bg-go' : i < back + on ? 'bg-ink' : i < first.length ? 'bg-[#5b6161]' : 'border border-line-strong'}`} />)}</span>
      </div>
      <p className="mt-1 max-w-prose text-sm text-muted">Of the first ten members who open a startup, at least five should come back on three more days of their first week. <span className="text-soft">{far.length ? `So far: ${far.join(', ')}.` : 'Nobody has opened one yet.'}</span> Admins are not counted.</p>
    </section>
  )
}

const Head = ({ title, children, right }) => <div className="flex items-start justify-between gap-3 px-4 pt-4"><div className="min-w-0"><h3 className="font-display text-lg">{title}</h3><p className="max-w-prose text-sm text-muted">{children}</p></div>{right}</div>

function Switch({ on, label, busy, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => onChange(!on)} className="grid h-11 w-12 shrink-0 place-items-center disabled:opacity-50">
      <span className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-go' : 'bg-[#5b6161]'}`}><span className={`size-5 rounded-full transition-transform ${on ? 'translate-x-4 bg-on-go' : 'bg-ink'}`} /></span>
    </button>
  )
}

// ---------- necessities ----------
const RUNS = [[1, 'Running'], [0.4, 'Badly'], [0, 'Down']]
const runs = (v) => (v >= 0.9 ? 1 : v >= 0.2 ? 0.4 : 0)
function Necessities({ data, onTry }) {
  const [edit, setEdit] = useState({}) // { fuel: { price: 1.2, works: 0 } }: only what differs from now
  const put = (b, field, v) => setEdit((all) => {
    const { [field]: _, ...rest } = all[b.id] || {}
    const next = v === (field === 'price' ? b.index : runs(b.works)) ? rest : { ...rest, [field]: v }
    const { [b.id]: __, ...others } = all
    return Object.keys(next).length ? { ...others, [b.id]: next } : others
  })
  const n = Object.keys(edit).length
  return (
    <form onSubmit={(e) => { e.preventDefault(); onTry({ type: 'basics', values: edit }, () => setEdit({})) }}>
      <Head title="Necessities">What everybody needs, run by the game. Everyone who depends on one feels its price: petrol moves parcels and food too.</Head>
      <ul className="mt-2 grid gap-x-10 px-4 sm:grid-cols-2">
        {data.basics.map((b) => {
          const cost = (i) => { const p = b.unitPrice * i; const s = (p < 20 ? +p.toFixed(1) : Math.round(p)).toLocaleString('en-IN'); return b.id === 'bank' ? `${s}%` : `₹${s}` }
          const works = edit[b.id]?.works ?? runs(b.works)
          return (
            <li key={b.id} className="border-b border-line py-4">
              {b.unitPrice > 0
                ? <Range label={b.name} value={edit[b.id]?.price ?? b.index} say={cost} min={0.5} max={3} step={0.05} mark={1} onChange={(v) => put(b, 'price', v)} ends={[cost(0.5), b.id === 'bank' ? 'a year on a loan' : b.unit, cost(3)]} />
                : <p className="flex items-baseline justify-between text-[0.8125rem] font-medium text-soft">{b.name}<span className="font-display text-xl text-ink">Free</span></p>}
              <div className="mt-2 flex gap-1.5" role="group" aria-label={`${b.name}: does it run?`}>{RUNS.map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={works === v} onClick={() => put(b, 'works', v)}>{l}</button>)}</div>
            </li>
          )
        })}
      </ul>
      <p className="px-4 pt-3 text-sm text-muted">The small line under a slider is where it started.</p>
      {n > 0 && <TryBar text={many(n, 'change')} onBack={() => setEdit({})} />}
    </form>
  )
}

// ---------- dials ----------
function Dials({ data, onTry }) {
  const [edit, setEdit] = useState({})
  const n = Object.keys(edit).length
  const put = (d, v) => setEdit(({ [d.id]: _, ...rest }) => (v === d.value ? rest : { ...rest, [d.id]: v }))
  return (
    <form onSubmit={(e) => { e.preventDefault(); onTry({ type: 'dials', values: edit }, () => setEdit({})) }}>
      <Head title="Dials">How people are, all over India. 100% is where each one started, at the small line.</Head>
      <ul className="mt-2 grid gap-x-10 px-4 sm:grid-cols-2">
        {data.dials.map((d) => {
          const crowd = d.id.startsWith('crowd')
          const say = (v) => (crowd ? many(v, 'person', 'people') : d.id === 'polite' ? `${Math.round(v * 100)}% of the time` : `${Math.round((100 * v) / d.start)}%`)
          return (
            <li key={d.id} className="border-b border-line py-4">
              <Range label={d.name} value={edit[d.id] ?? d.value} say={say} min={d.low} max={d.high} step={crowd ? 1 : d.id === 'polite' ? 0.02 : 0.05} mark={d.start} onChange={(v) => put(d, v)} />
              <p className="text-sm text-muted">{d.text}</p>
            </li>
          )
        })}
      </ul>
      {n > 0 && <TryBar text={many(n, 'change')} onBack={() => setEdit({})} />}
    </form>
  )
}

// ---------- ideas ----------
function Ideas({ data, busy, act, show }) {
  const [adding, setAdding] = useState(false)
  const [fail, setFail] = useState('')
  const { ideas } = data
  const add = async (x) => {
    setFail('')
    try { const now = await post('/admin/world/ideas', { add: x }); setAdding(false); show(now, `${x.name} is on the list now.`) } catch (e) { setFail(e.message) }
  }
  return (
    <>
      <Head title="Ideas" right={<button type="button" className="btn btn-quiet shrink-0" onClick={() => { setFail(''); setAdding(true) }}><Plus size={16} aria-hidden="true" />Add an idea</button>}>What founders can pick from. Switching one off closes nobody.</Head>
      <div className="mx-4 mt-4 flex items-center gap-3 border-y border-line py-3">
        <div className="min-w-0 flex-1"><p className="text-ink">Founders can bring their own idea</p><p className="text-sm text-muted">{ideas.own ? 'On: they answer a few questions, and the world reads it from their answers.' : 'Off: they pick from the list below.'}</p></div>
        <Switch on={ideas.own} label="Founders can bring their own idea" busy={!!busy} onChange={(own) => act('own', '/admin/world/ideas', { own })} />
      </div>
      <ul className="mt-2">
        {ideas.industries.map((i) => (
          <li key={i.id} className="border-b border-line">
            <details className="group">
              <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-surface">
                <Mark mark={i.id} size={36} />
                <span className="min-w-0 flex-1"><span className="block text-ink">{i.name}</span><span className="block text-sm text-muted">{many(i.ideas.filter((x) => x.on).length, 'idea')} on{i.open > 0 && ` · ${many(i.open, 'startup')} · ${inWords(i.sales)} in 30 days`}</span></span>
                <ChevronDown size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <ul className="pb-2">
                {i.ideas.map((x) => (
                  <li key={x.name} className="flex items-center gap-3 py-2 pl-16 pr-4">
                    <span className="min-w-0 flex-1"><span className={`block ${x.on ? 'text-ink' : 'text-muted'}`}>{x.name}</span><span className="block text-sm text-muted">{x.line}. {rupees(x.price)}{x.open > 0 && `, ${many(x.open, 'startup uses', 'startups use')} it`}</span></span>
                    {x.added && x.open === 0 && <button type="button" aria-label={`Take ${x.name} off the list for good`} disabled={!!busy} onClick={() => act('idea', '/admin/world/ideas', { remove: x.name }, `${x.name} is off the list.`)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><X size={18} aria-hidden="true" /></button>}
                    <Switch on={x.on} label={`${x.name} is on the list`} busy={!!busy} onChange={(on) => act('idea', '/admin/world/ideas', { name: x.name, on })} />
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
      {adding && <Sheet title="Add an idea" onClose={() => setAdding(false)}><IdeaForm info={ideas} onSend={add} fail={fail} label="Add it to the list" named /></Sheet>}
    </>
  )
}

// ---------- events ----------
const NONE = { name: '', wait: 0, days: 14, places: [], lift: {}, purse: 1 }
function Events({ data, onTry }) {
  const [e, setE] = useState(NONE)
  const put = (k) => (v) => setE((o) => ({ ...o, [k]: v }))
  const need = (id) => data.needs.find((n) => n.id === id).name
  const place = (id) => data.people.places[id].name
  const nothing = !Object.values(e.lift).some((v) => v !== 1) && e.purse === 1
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); onTry({ type: 'event', ...e, name: e.name.trim() }, () => setE(NONE)) }}>
      <Head title="Events">Something that happens for a while and changes what people want or can spend.</Head>
      {data.events.length > 0 && <ul className="mx-4 mt-3 divide-y divide-line border-y border-line">{data.events.map((x) => <li key={x.id} className="flex items-baseline justify-between gap-3 py-2.5"><span className="min-w-0 text-ink">{x.name}{x.where.length > 0 && <span className="text-sm text-muted"> in {x.where.join(', ')}</span>}</span><span className="shrink-0 text-right text-sm text-muted">{x.on ? `until ${x.to}` : `${x.from} to ${x.to}`}</span></li>)}</ul>}
      <div className="space-y-6 px-4 pt-4">
        <div>
          <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Start from one that is ready</p>
          <div className="flex flex-wrap gap-1.5">{data.ready.map((r) => <button key={r.name} type="button" className="chip" aria-pressed={e.name === r.name} onClick={() => setE({ ...NONE, name: r.name, days: r.days, lift: r.lift, purse: r.purse })}>{r.name}</button>)}</div>
        </div>
        <Field label="Name" value={e.name} onChange={(x) => put('name')(x.target.value)} maxLength={40} placeholder="Cricket final in town" autoComplete="off" />
        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          <Range label="Starts" value={e.wait} say={(v) => (v ? `in ${many(v, 'day')}` : 'today')} min={0} max={90} onChange={put('wait')} />
          <Range label="Lasts" value={e.days} say={(v) => many(v, 'day')} min={1} max={90} onChange={put('days')} />
          <Range label="Money people have to spend" value={e.purse} say={moreOrLess} min={0.4} max={2} step={0.05} mark={1} onChange={put('purse')} />
          {Object.entries(e.lift).map(([id, v]) => (
            <div key={id} className="relative">
              <Range label={need(id)} value={v} say={(x) => (x === 1 ? 'as usual' : `matters ${moreOrLess(x)}`)} min={0.4} max={2} step={0.05} mark={1} onChange={(x) => put('lift')({ ...e.lift, [id]: x })} />
              <button type="button" className="py-1 text-sm text-muted hover:text-ink" onClick={() => put('lift')(Object.fromEntries(Object.entries(e.lift).filter(([k]) => k !== id)))}>Take this need out</button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Select label="Add a need" value="" onChange={(id) => put('lift')({ ...e.lift, [id]: 1.2 })} options={[{ value: '', label: 'Add a need' }, ...data.needs.filter((n) => !(n.id in e.lift)).map((n) => ({ value: n.id, label: n.name }))]} />
          <Select label="Add a place" value="" onChange={(id) => put('places')([...e.places, id])} options={[{ value: '', label: e.places.length ? 'Add another place' : 'Only in some places' }, ...data.people.places.filter((p) => !e.places.includes(p.id)).map((p) => ({ value: p.id, label: p.name }))]} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-sm text-soft">Where: {e.places.length === 0 ? 'all over India' : e.places.map((id) => <button key={id} type="button" className="chip" aria-label={`Take out ${place(id)}`} onClick={() => put('places')(e.places.filter((x) => x !== id))}>{place(id)}<X size={14} aria-hidden="true" /></button>)}</div>
      </div>
      <TryBar text={e.name.trim().length < 3 ? 'Give it a name.' : nothing ? 'Move a need or the money.' : ''} disabled={e.name.trim().length < 3 || nothing} />
      <details className="mx-4 border-t border-line py-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">What comes by itself every year</summary>
        <ul className="mt-2 grid gap-x-10 sm:grid-cols-2">{data.calendar.map((c) => <li key={c.name} className="flex justify-between gap-3 border-b border-line py-2 text-soft">{c.name}<span className="text-muted">{many(c.days, 'day')}</span></li>)}</ul>
      </details>
    </form>
  )
}

// ---------- the log ----------
function Log({ data, busy, act }) {
  if (!data.log.length) return <><Head title="Log">Every change you make, with a way back.</Head><p className="px-4 pt-3 text-soft">Nothing changed yet. The world runs as it was made.</p></>
  return (
    <>
      <Head title="Log">Every change you made, newest first. Taking one back tells everybody too.</Head>
      <ul className="mt-2">
        {data.log.map((l) => (
          <li key={l.id} className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span className="min-w-0 flex-1"><span className={`block ${l.undone ? 'text-muted line-through' : 'text-ink'}`}>{l.text}</span><span className="block text-sm text-muted">{l.date} in the world, {fullDate(l.at)}</span></span>
            {l.canUndo && <button type="button" className="btn btn-quiet" disabled={!!busy} onClick={() => act(l.id, `/admin/world/undo/${l.id}`, {}, 'Taken back.')}>{busy === l.id ? <Spinner /> : 'Undo'}</button>}
            {l.undone && <span className="text-sm text-muted">Taken back</span>}
          </li>
        ))}
      </ul>
    </>
  )
}
