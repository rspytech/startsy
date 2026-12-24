// /world/new (docs/WORLD.md): opening a startup. Pick an idea, hear what ten people say while you make it yours, give it a
// name. With ?change=<startup> the same page picks another idea for a startup that is already open.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, PenLine } from 'lucide-react'
import { PLACE_KINDS, many, often, post, rupees } from '../../../lib/world'
import { ErrorState, Field, FormError, Select, Spinner, useLoad, useTitle } from '../../../components/ui'
import Face from '../../../components/world/Face'
import Sale from '../../../components/world/Sale'
import { Mark, Range, Small } from '../../../components/world/parts'

const LIKES = [{ state: '', mood: 'sad', word: 'No' }, { state: 'met', mood: 'flat', word: 'Perhaps' }, { state: 'mine', mood: '', word: 'Yes' }]

function Head({ step, title, onBack, children }) {
  return (
    <header className="px-4 pb-4 pt-3">
      <div className="flex min-h-11 items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Back" className="-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><ArrowLeft size={20} aria-hidden="true" /></button>
        <div role="img" aria-label={`Step ${step} of 3`} className="flex flex-1 gap-1">{[1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? 'bg-go' : 'bg-raised'}`} />)}</div>
      </div>
      <h1 className="mt-2 font-display text-2xl">{title}</h1>
      {children && <p className="mt-1 text-muted">{children}</p>}
    </header>
  )
}

export default function NewStartup() {
  useTitle('Open a startup')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const change = params.get('change')
  const { loading, data: info, error, retry } = useLoad('/world/ideas')
  const [field, setField] = useState(null) // the chosen industry, or 'own'
  const [asked, setAsked] = useState(null) // what the ten people are asked
  const [r, setR] = useState(null) // what they said
  const [fail, setFail] = useState('')
  const [busy, setBusy] = useState(false)
  const [naming, setNaming] = useState(false)
  const turn = useRef(0)

  useEffect(() => { window.scrollTo(0, 0) }, [field, naming, asked?.name, Boolean(asked)]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // every change asks the ten again; only the newest answer counts
    if (!asked) return
    const n = ++turn.current
    const t = setTimeout(async () => {
      setBusy(true)
      setFail('')
      try { const d = await post('/world/ideas/read', asked); if (n === turn.current) setR(d) } catch (e) { if (n === turn.current) { setFail(e.message); if (!r) setAsked(null) } }
      if (n === turn.current) setBusy(false)
    }, r ? 260 : 0)
    return () => clearTimeout(t)
  }, [asked]) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <ErrorState error={error} onRetry={retry} />
  if (loading) return <div aria-busy="true" className="px-4 pt-6"><div className="skel h-7 w-48" /><div className="mt-6 grid grid-cols-3 gap-2">{Array.from({ length: 12 }, (_, i) => <div key={i} className="skel h-24 !rounded-xl" />)}</div></div>

  const start = (x) => { setR(null); setAsked({ place: 12, ...x }) }
  if (naming && r) return <Name r={r} change={change} onBack={() => setNaming(false)} onDone={(id) => navigate(`/world/s/${id}`, { replace: true })} onOld={() => { setNaming(false); setAsked({ ...asked }) }} />
  if (asked) return <Ten info={info} asked={asked} set={setAsked} r={r} busy={busy} fail={fail} onBack={() => { turn.current++; setAsked(null); setR(null); setBusy(false) }} onNext={() => setNaming(true)} />
  if (field === 'own') return <Own info={info} onBack={() => setField(null)} onAsk={(own, place) => start({ own, place })} fail={fail} />

  const chosen = info.industries.find((i) => i.id === field)
  if (chosen) return (
    <>
      <Head step={1} title={chosen.name} onBack={() => setField(null)}>Which one would you run?</Head>
      {fail && <div className="px-4 pb-4"><FormError>{fail}</FormError></div>}
      <ul className="border-t border-line">
        {chosen.ideas.map((i) => (
          <li key={i.name} className="border-b border-line">
            <button type="button" onClick={() => start({ name: i.name, place: i.best ?? 12 })} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface">
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">{i.name}</span>
                <span className="block text-sm text-soft">{i.line}</span>
                <span className="tnum mt-0.5 block text-sm text-muted">{rupees(i.price)}, {often(i.uses)}{i.open ? ` · ${i.open} open already` : ''}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <Small />
    </>
  )
  return (
    <>
      <Head step={1} title={change ? 'Another idea' : 'What will you open?'} onBack={() => navigate(change ? `/world/s/${change}` : '/world')}>{change ? 'The team, the money and what people think of you stay.' : `You start with ${rupees(info.start)} of game money. startsy gets 10% of the company for it.`}</Head>
      <ul className="grid grid-cols-3 gap-2 px-4 sm:grid-cols-4">
        {info.industries.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => { setFail(''); setField(i.id) }} className="flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-xl border border-line-strong p-2.5 text-left transition-colors hover:border-white/30 hover:bg-surface">
              <Mark mark={i.id} size={36} />
              <span className="text-[0.8125rem] leading-tight text-soft">{i.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {info.own && (
        <button type="button" onClick={() => setField('own')} className="mx-4 mt-3 flex min-h-14 w-[calc(100%-2rem)] items-center gap-3 rounded-xl border border-line-strong px-3 py-2.5 text-left transition-colors hover:border-white/30 hover:bg-surface">
          <PenLine size={20} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="flex-1"><span className="block text-ink">Use your own idea</span><span className="block text-sm text-muted">Answer six questions, and ten people react to it</span></span>
          <ChevronRight size={18} className="text-muted" aria-hidden="true" />
        </button>
      )}
      <Small />
    </>
  )
}

// Step 2: ten people react while you change the idea.
function Ten({ info, asked, set, r, busy, fail, onBack, onNext }) {
  const [who, setWho] = useState(null)
  const [price, setPrice] = useState(null)
  useEffect(() => { if (r) setPrice(r.price) }, [r])
  if (!r) return (
    <>
      <Head step={2} title="Asking ten people" onBack={onBack} />
      <div aria-busy="true" className="grid grid-cols-5 gap-3 px-4">{Array.from({ length: 10 }, (_, i) => <div key={i} className="skel mx-auto size-13" />)}</div>
    </>
  )
  const twist = info.twists.find((t) => t.id === asked.twist)
  const p = r.ten.find((x) => x.id === who) || r.ten.find((x) => x.helps === 0) || r.ten[0]
  const most = Math.max(...r.reasons.map((x) => x.n))
  return (
    <>
      <Head step={2} title={r.name || 'Your idea'} onBack={onBack}>{r.line}</Head>
      <section className="border-y border-line bg-surface px-4 py-5" aria-busy={busy}>
        <h2 aria-live="polite" className="font-display text-lg"><span className="tnum text-go">{r.helps}</span> of 10 would use it</h2>
        <p className="text-sm text-muted">They picture it finished and good. Nobody has paid yet.</p>
        <ul className={`mt-4 grid grid-cols-5 gap-y-3 transition-opacity ${busy ? 'opacity-50' : ''}`}>
          {r.ten.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => setWho(x.id)} aria-pressed={x.id === p.id} aria-label={`${x.name}, ${x.age}: ${LIKES[x.helps].word}`} className={`mx-auto flex w-full flex-col items-center rounded-lg pb-1 transition-colors ${x.id === p.id ? 'bg-raised' : 'hover:bg-raised/60'}`}>
                <Face who={x} state={LIKES[x.helps].state} mood={LIKES[x.helps].mood} size={54} />
                <span className={`max-w-full truncate px-0.5 text-xs ${x.id === p.id ? 'text-ink' : 'text-muted'}`}>{x.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite" className="mt-3 rounded-xl border border-line-strong bg-night px-3 py-2.5">
          <p key={p.id} className="rise text-ink">{p.says}</p>
          <p className="mt-0.5 text-sm text-muted">{p.name}, {p.age}, {p.work}</p>
        </div>
        <ul className="mt-4 space-y-2 text-sm">
          {r.reasons.map((x) => (
            <li key={x.why}>
              <span className="flex justify-between gap-3 text-soft">{x.text}<span className="tnum text-ink">{x.n}</span></span>
              <span aria-hidden="true" className="mt-1 block h-1 rounded-full bg-raised"><span className="block h-full origin-left rounded-full bg-[#8a8f8f] transition-transform duration-300" style={{ transform: `scaleX(${x.n / most})` }} /></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-4">
        <div className="sticky top-14 z-10 -mx-4 flex items-center justify-between gap-3 bg-night px-4 pb-2 pt-4 lg:top-0">
          <h2 className="font-display text-lg">Make it yours</h2>
          <p aria-hidden="true" className={`tnum flex items-center gap-2 text-sm text-soft transition-opacity ${busy ? 'opacity-50' : ''}`}><span className="flex gap-0.5">{[...r.ten].sort((a, b) => b.helps - a.helps).map((x) => <span key={x.id} className={`h-3 w-2 ${['bg-[#5b6161]', 'bg-ink', 'bg-go'][x.helps]}`} />)}</span>{r.helps} of 10</p>
        </div>
        {!asked.own && (
          <>
            <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label="One change">
              {info.twists.map((t) => <button key={t.id} type="button" className="chip" aria-pressed={asked.twist === t.id} onClick={() => set({ ...asked, twist: asked.twist === t.id ? '' : t.id, price: undefined })}>{t.name}</button>)}
            </div>
            <p className="mt-2 min-h-10 text-sm text-muted">{twist ? twist.line : 'One change makes it different from everybody else, and each one costs something.'}</p>
          </>
        )}
        {!r.online && (
          <div className="mt-3">
            <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Where</p>
            <Select label="Where" value={asked.place} onChange={(place) => set({ ...asked, place })} options={PLACE_KINDS.flatMap(([k]) => info.places.filter((x) => x.kind === k)).map((x) => ({ value: x.id, label: x.kind === 'V' ? x.name : `${x.name}, ${x.kindName}` }))} />
          </div>
        )}
        <div className="mt-4">
          <Range label="Price" value={price ?? r.price} say={rupees} min={r.low} max={r.high} step={r.high - r.low > 400 ? 10 : 1} onChange={(v) => { setPrice(v); set({ ...asked, price: v }) }} ends={[rupees(r.low), `usual ${rupees(r.usual)}, ${often(r.uses)}`, rupees(r.high)]} />
        </div>
        <h3 className="mt-6 text-[0.8125rem] font-medium text-soft">Where {rupees(r.price)} goes</h3>
        <div className="mt-2"><Sale sale={r.sale} price={r.price} /></div>
        {r.close.length > 0 && <p className="mt-3 text-sm text-soft">Close to yours: {r.close.map((c, i) => <span key={c.id}>{i > 0 && ', '}<Link to={`/world/s/${c.id}`} className="text-go hover:underline">{c.name}</Link> ({c.place})</span>)}.</p>}
        <div className="mt-5 space-y-3">
          <FormError>{fail || r.warning}</FormError>
          <button type="button" className="btn btn-go w-full" disabled={busy || Boolean(fail)} onClick={onNext}>Go with this</button>
        </div>
      </section>
      <Small />
    </>
  )
}

// Step 3: a name, what opening costs, and the shutter goes up. For a change of idea: who does it.
function Name({ r, change, onBack, onDone, onOld }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState(null)
  const [plan, setPlan] = useState(null)
  useEffect(() => { if (change) post(`/world/startups/${change}/moves`, { kind: 'change', readingId: r.readingId, dry: true }).then((d) => setPlan(d.plan), setFail) }, [change, r.readingId])
  const go = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFail(null)
    try {
      if (change) { await post(`/world/startups/${change}/moves`, { kind: 'change', readingId: r.readingId, hands: 'me' }); onDone(change) } else onDone((await post('/world/startups', { readingId: r.readingId, name })).id)
    } catch (err) { setBusy(false); if (err.status === 410) return onOld(); setFail(err) }
  }
  const where = r.online ? 'for all of India' : `in ${r.places[0].name}`
  return (
    <>
      <Head step={3} title={change ? 'Change the idea' : 'Give it a name'} onBack={onBack}>{r.name || r.line}, {rupees(r.price)}, {where}</Head>
      <form onSubmit={go} className="px-4">
        {!change && <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Something people can say on the phone" autoComplete="off" autoFocus required minLength={2} />}
        {change
          ? plan && <p className="text-soft">It takes {many(plan.days, 'day')} of your own work and {rupees(plan.money)}. {plan.warn}</p>
          : (
            <ul className="tnum mt-5 divide-y divide-line border-y border-line text-sm">
              <li className="flex justify-between py-2.5 text-soft">From startsy, for 10% of the company<span className="text-ink">₹5,00,000</span></li>
              <li className="flex justify-between py-2.5 text-soft">Opening: the place, tools and registration<span className="text-ink">{rupees(-r.setup)}</span></li>
              <li className="flex justify-between py-2.5 text-ink">Yours to spend<span className="font-medium">{rupees(500000 - r.setup)}</span></li>
            </ul>
          )}
        <div className="mt-5 space-y-3">
          <FormError>{fail?.message}</FormError>
          <button className="btn btn-go w-full" disabled={busy || (change ? !plan : name.trim().length < 2)} data-cta="world_open">{busy ? <Spinner label="Opening" /> : change ? 'Start the change' : `Open ${where}`}</button>
        </div>
      </form>
      <Small />
    </>
  )
}

// Your own idea: six questions, no typing of numbers you can't know.
const USES = [[0.1, 'Once a year'], [0.33, 'A few times a year'], [1, 'Once a month'], [4, 'Once a week'], [12, 'A few times a week'], [30, 'Every day']]
const REPLACES = [['nothing', 'Nothing yet, they go without'], ['some', 'Something that does part of it'], ['most', 'Something that does most of it']]
const KNOWN = [['everyone', 'Yes, everybody knows it'], ['some', 'Some do'], ['nobody', 'No, it is new to them']]
function Own({ info, onBack, onAsk, fail }) {
  const [x, setX] = useState({ what: '', industry: 'food', kind: 'food', needs: [], price: '', uses: 4, replaces: 'some', known: 'some', online: false })
  const put = (k) => (v) => setX((o) => ({ ...o, [k]: v }))
  const opts = (list) => list.map(([value, label]) => ({ value, label }))
  const toggle = (id) => setX((o) => ({ ...o, needs: o.needs.includes(id) ? o.needs.filter((n) => n !== id) : o.needs.length < 4 ? [...o.needs, id] : o.needs }))
  const ready = x.what.trim().length >= 10 && x.needs.length > 0 && Number(x.price) >= 1
  return (
    <>
      <Head step={1} title="Your own idea" onBack={onBack}>Answer like you would tell a neighbour.</Head>
      <form className="space-y-5 px-4" onSubmit={(e) => { e.preventDefault(); onAsk({ ...x, what: x.what.trim(), price: Math.round(Number(x.price)) }, 12) }}>
        <Field label="What is it, and for whom?" as="textarea" rows={3} maxLength={200} value={x.what} onChange={(e) => put('what')(e.target.value)} placeholder="A cart that repairs phones at the college gate" />
        <div className="grid gap-5 sm:grid-cols-2">
          <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Which field?</p><Select label="Field" value={x.industry} onChange={put('industry')} options={info.industries.map((i) => ({ value: i.id, label: i.name }))} /></div>
          <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">What kind of thing?</p><Select label="Kind" value={x.kind} onChange={put('kind')} options={info.kinds.map((k) => ({ value: k.id, label: k.name }))} /></div>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-[0.8125rem] font-medium text-soft">What does it help with? <span className="font-normal text-muted">The most important first, up to four</span></legend>
          <div className="flex flex-wrap gap-1.5">{info.needs.map((n) => <button key={n.id} type="button" className="chip" aria-pressed={x.needs.includes(n.id)} onClick={() => toggle(n.id)}>{x.needs.includes(n.id) && <span className="tnum">{x.needs.indexOf(n.id) + 1}</span>}{n.name}</button>)}</div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Price each time, in ₹" type="number" inputMode="numeric" min={1} max={200000} value={x.price} onChange={(e) => put('price')(e.target.value)} />
          <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">How often would one person use it?</p><Select label="How often" value={x.uses} onChange={put('uses')} options={opts(USES)} /></div>
        </div>
        <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">What do they use today?</p><Select label="What they use today" value={x.replaces} onChange={put('replaces')} options={opts(REPLACES)} /></div>
        <div><p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Do people know this kind of thing?</p><Select label="Known" value={x.known} onChange={put('known')} options={opts(KNOWN)} /></div>
        <label className="flex min-h-11 items-center gap-3 text-soft"><input type="checkbox" checked={x.online} onChange={(e) => put('online')(e.target.checked)} className="size-5 accent-go" />It works online, for all of India</label>
        <FormError>{fail}</FormError>
        <button className="btn btn-go w-full" disabled={!ready}>Ask ten people</button>
      </form>
      <Small />
    </>
  )
}
