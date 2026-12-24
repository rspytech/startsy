// "What do you want to do next?": the ten moves of a startup, and the form of each. The server says what a move costs, whom it
// reaches and what speaks against it, while you change it; nothing happens before the green button.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ChevronRight } from 'lucide-react'
import { PLACE_KINDS, WORK, amounts, many, nextMove, post, rupees, when } from '../../../lib/world'
import { Field, FormError, Select, Spinner, useLoad } from '../../../components/ui'
import Sheet from '../../../components/world/Sheet'
import { Range } from '../../../components/world/parts'

const FIXED = ['trust', 'easier', 'explain', 'showy', 'offline', 'place', 'grow', 'change'] // cost and days are set
const PLAYED = ['build', 'tell', 'serve', 'trust', 'easier', 'explain', 'showy', 'offline'] // whoever does it plays three moments

const PICK = <span className="mt-0.5 block text-sm text-go">Dot would do this now</span>

export default function Moves({ s, act, kind: first, hands, onPrice, onClose }) {
  const [kind, setKind] = useState(first || null)
  const navigate = useNavigate()
  const f = s.full
  const m = f.moves.find((x) => x.kind === kind)
  if (m) return <Form key={kind} s={s} m={m} act={act} hands={hands} onBack={first ? null : () => setKind(null)} onClose={onClose} />
  const best = nextMove(s).move
  const can = f.moves.filter((x) => !(x.kind === 'serve' && !s.customers) && !(x.kind === 'place' && (s.online || s.places.length >= 6)) && !(x.kind === 'offline' && !f.net && !f.upi))
  const list = [...can].sort((a, b) => (b.kind === best) - (a.kind === best))
  const pick = (x) => (x.kind === 'change' ? navigate(`/world/new?change=${s.id}`) : setKind(x.kind))
  const row = 'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-raised'
  return (
    <Sheet title="What do you want to do next?" onClose={onClose}>
      <ul className="-mx-4 -my-4 divide-y divide-line">
        {list.map((x) => (
          <li key={x.kind}>
            <button type="button" onClick={() => pick(x)} className={row}>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3"><span className="text-ink">{x.name}</span><span className="tnum shrink-0 text-sm text-muted">{x.range ? 'from ' : ''}{rupees(x.range ? 1000 : x.money)}</span></span>
                <span className="block text-sm text-muted">{x.line}</span>
                {x.kind === best && PICK}
              </span>
              <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
            </button>
          </li>
        ))}
        <li><button type="button" onClick={onPrice} className={row}><span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-3"><span className="text-ink">Change the price</span><span className="tnum shrink-0 text-sm text-muted">now {rupees(s.price)}</span></span><span className="block text-sm text-muted">Costs nothing and works at once. Once a week.</span>{best === 'price' && PICK}</span><ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" /></button></li>
      </ul>
    </Sheet>
  )
}

const Chips = ({ label, options, value, onChange }) => ( // one of them, or none
  <div role="group" aria-label={label}>
    <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">{label}</p>
    <div className="flex flex-wrap gap-1.5">{options.map((o) => <button key={o.value} type="button" className="chip disabled:opacity-40" disabled={o.off} aria-pressed={Array.isArray(value) ? value.includes(o.value) : value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
  </div>
)

function Form({ s, m, act, hands: wanted, onBack, onClose }) {
  const navigate = useNavigate()
  const f = s.full
  const { kind } = m
  const crew = s.team.map((t, i) => ({ id: f.team[i]?.userId, name: t.user.name.split(' ')[0], busy: f.team[i]?.busy })).filter((t) => t.id)
  const who = [{ value: 'me', label: f.busy ? 'You (busy)' : 'You', off: f.busy }, ...crew.map((t) => ({ value: t.id, label: t.busy ? `${t.name} (busy)` : t.name, off: t.busy })), ...(s.helper ? [{ value: 'helper', label: 'Your helper' }] : []), { value: 'open', label: 'Anyone, for a fee' }]
  const [x, setX] = useState({ hands: wanted || (who.find((w) => !w.off)?.value ?? 'open'), via: null, who: { likes: true }, kinds: [], place: null, days: m.range ? m.days : null, bold: false, fee: 3000, title: '' })
  const [plan, setPlan] = useState(null)
  const [stop, setStop] = useState('')
  const [fail, setFail] = useState('')
  const [busy, setBusy] = useState(false)
  const put = (k, v) => setX((o) => ({ ...o, [k]: v }))
  const { data: book } = useLoad(kind === 'tell' ? `/world/startups/${s.id}/notebook` : async () => null, [kind])
  const { data: ideas } = useLoad(kind === 'place' ? '/world/ideas' : async () => null, [kind])
  const heard = book?.often.filter((o) => o.text.startsWith('Notices new things through: ')).map((o) => ({ ...o, text: o.text.slice(28) }))[0]
  const via = f.channels.find((c) => (x.via || f.via ? c.id === (x.via || f.via) : c.name.toLowerCase() === heard?.text.toLowerCase())) || f.channels.find((c) => c.id === 'whatsapp') // chosen now, used last time, or named most often in talks
  const target = Object.fromEntries(Object.entries(x.who).filter(([, v]) => v))
  const body = { kind, ...(x.days && { days: x.days }), ...(x.money && { money: x.money }), ...(kind === 'tell' && { via: via.id, who: target, bold: x.bold, ...(s.online && { kinds: x.kinds }) }), ...(kind === 'place' && x.place != null && { place: x.place }) }
  const asked = JSON.stringify(body)
  const ready = kind !== 'place' || x.place != null
  useEffect(() => { // what it would cost and reach, asked again after every change
    if (!ready) return
    let live = true
    const t = setTimeout(() => post(`/world/startups/${s.id}/moves`, { ...JSON.parse(asked), dry: true }).then((d) => { if (live) { setPlan(d.plan); setStop('') } }, (e) => { if (live) { setPlan(null); setStop(e.message) } }), plan ? 220 : 0)
    return () => { live = false; clearTimeout(t) }
  }, [asked, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const open = x.hands === 'open'
  const cost = plan ? plan.money + (open ? x.fee : 0) : null
  const short = cost != null && cost > f.free
  const go = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFail('')
    try {
      const d = await act('moves', { ...body, hands: x.hands, ...(open && { fee: x.fee }), ...(open && x.title.trim() && { title: x.title.trim() }) })
      const job = d.full.jobs[0]
      if (x.hands === 'me' && PLAYED.includes(kind) && job) navigate(`/world/j/${job.id}`)
      else onClose()
    } catch (err) { setFail(err.message); setBusy(false) }
  }
  const sum = x.money || plan?.money || m.money
  return (
    <Sheet title={m.name} onClose={onClose} onBack={onBack}
      foot={(
        <div className="space-y-2">
          <FormError>{fail}</FormError>
          <button form="move" className="btn btn-go w-full" disabled={busy || !plan || short || !ready}>{busy ? <Spinner label="Starting" /> : cost == null ? 'Start' : `${open ? 'Post the job' : 'Start'} for ${rupees(cost)}`}</button>
          <p className={`tnum text-center text-[0.8125rem] ${short ? 'text-alert' : 'text-muted'}`}>{short ? `You have ${rupees(f.free)} to spend.` : `${rupees(f.free)} to spend`}</p>
        </div>
      )}>
      <form id="move" onSubmit={go} className="space-y-5">
        <p className="text-soft">{m.line}</p>
        {kind === 'tell' && (
          <>
            <div>
              <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Where?</p>
              <Select label="Where" value={via.id} onChange={(v) => put('via', v)} options={f.channels.map((c) => ({ value: c.id, label: `${c.name}, ${rupees(c.each)} a person` }))} />
              <p className="mt-1.5 text-sm text-muted">{heard ? `In your notebook: ${heard.n} of ${book.of} people you met hear about new things through ${heard.text}.` : 'Not sure? Ask people in the town where they hear about new things.'}</p>
            </div>
            <Chips label="For whom?" value={x.who.gender || ''} onChange={(gender) => put('who', { ...x.who, gender })} options={[{ value: '', label: 'Women and men' }, { value: 'F', label: 'Women' }, { value: 'M', label: 'Men' }]} />
            <Select label="Which people" value={x.who.job || ''} onChange={(job) => put('who', { ...x.who, job })} options={WORK.map(([value, label]) => ({ value, label }))} />
            {s.online && <Chips label="In which places? None chosen means all" value={x.kinds} onChange={(k) => put('kinds', x.kinds.includes(k) ? x.kinds.filter((y) => y !== k) : [...x.kinds, k])} options={PLACE_KINDS.map(([value, label]) => ({ value, label }))} />}
            <label className="flex cursor-pointer items-start gap-3 text-sm text-soft"><input type="checkbox" checked={Boolean(x.who.likes)} onChange={(e) => put('who', { ...x.who, likes: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-go" /><span>Only people who really want to {s.needs[0].helps}<span className="block text-muted">Half as dear again for each person</span></span></label>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-soft"><input type="checkbox" checked={x.bold} onChange={(e) => put('bold', e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-go" /><span>Promise a lot<span className="block text-muted">More people try it. They leave sooner if it isn't true</span></span></label>
          </>
        )}
        {kind === 'place' && (
          <div>
            <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Where?</p>
            {ideas ? <Select label="Where" value={x.place} onChange={(v) => put('place', v)} options={[{ value: null, label: 'Choose a place' }, ...PLACE_KINDS.flatMap(([k]) => ideas.places.filter((p) => p.kind === k && !s.places.some((q) => q.id === p.id))).map((p) => ({ value: p.id, label: p.kind === 'V' ? p.name : `${p.name}, ${p.kindName}` }))]} /> : <div className="skel h-11 !rounded-lg" />}
          </div>
        )}
        {!FIXED.includes(kind) && (
          <>
            <Range label="Money" value={sum} say={rupees} steps={amounts(1000, Math.max(f.free, m.money))} onChange={(v) => put('money', v)} />
            <div>
              <Range label="Time" value={x.days} say={(d) => many(d, 'day')} min={m.range[0]} max={m.range[1]} onChange={(v) => put('days', v)} />
              <p className="text-sm text-muted">Let it last until you come back. When it is done, nobody works until you start something new.</p>
            </div>
          </>
        )}
        <div>
          <Chips label="Who does it?" value={x.hands} onChange={(v) => put('hands', v)} options={who} />
          <p className="mt-1.5 text-sm text-muted">{open ? 'Builders see it on the job board. Whoever takes it plays the work, and gets the fee when it is done.' : x.hands === 'helper' ? 'Your helper does average work and never asks you anything.' : x.hands === 'me' ? (PLAYED.includes(kind) ? 'You decide a few things on the way. They decide how good it gets.' : 'It needs your hands until it is done.') : 'They get the money and decide how it is done.'}</p>
        </div>
        {open && (
          <>
            <Field label="What should it say on the board?" value={x.title} onChange={(e) => put('title', e.target.value)} maxLength={80} placeholder={m.name} />
            <Range label="Fee" value={x.fee} say={rupees} steps={[500, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000, 15000, 20000, 30000]} onChange={(v) => put('fee', v)} />
          </>
        )}
        {stop && <FormError>{stop}</FormError>}
        {plan && (
          <div aria-live="polite" className="rounded-xl border border-line-strong px-3 py-2.5 text-sm">
            <p className="tnum text-ink">{rupees(plan.money)} over {many(plan.days, 'day')}{plan.readyAt && `, ready ${when(plan.readyAt)}`}.{plan.reach != null && ` About ${many(plan.reach, 'person', 'people')} see it, ${rupees(plan.money / Math.max(1, plan.reach))} each.`}</p>
            {plan.warn && <p className="mt-1.5 flex items-start gap-2 text-soft"><AlertCircle size={16} className="mt-0.5 shrink-0 text-alert" aria-hidden="true" />{plan.warn}</p>}
          </div>
        )}
      </form>
    </Sheet>
  )
}
