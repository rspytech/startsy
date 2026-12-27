// Admin -> World -> Control (founder, 2026-12-25: "I should be able to manipulate the whole game like calamities, customers wilingness
// to buy, unforseen issues, banks and neccesary commodities"; 2026-12-26: one step after the other instead of long forms). Seven tiles say
// how things are; each opens a window: choose, where and how much, then what it would do. That is worked out here with the rules of the
// game itself, for a middling startup of each business and for the startups there really are. Players feel a change within seconds, are
// not told that it came from the owner, and every change can be taken back.
import { useId, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { Field, FormError } from '../../components/ui'
import { BUSINESSES, BUSINESS_IDS } from '../../../../web-backend/src/world/businesses.js'
import { CITIES, MINDS } from '../../../../web-backend/src/world/cities.js'
import { BANK, CALAMITIES, CALAMITY, FORCES, FOREVER, GOODS, ISSUE, ISSUES, LIMITS, NORMAL, conditions, isIn, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, answersTo, create, loanSum, rates, worthOf } from '../../../../web-backend/src/world/engine.js'
import { EVENTS } from '../../../../web-backend/src/world/events.js'
import { ago, lower, many, num, real } from '../../world/format'
import { brief } from '../../world/steps'
import { Btn, Does, Figures, Fold, Hits, Icon, Item, Money, Pick, Seg, Sheet, Switch } from '../../world/ui'
import { PLACES, TRADES, up, when } from './worldLists'

const TIMES = [15, 30, 60, 120, 360, 720, 1440, 4320, 10080].map((m) => [m, m < 60 ? `${m} minutes` : m < 1440 ? `${m / 60} hour${m > 60 ? 's' : ''}` : `${m / 1440} day${m > 1440 ? 's' : ''}`])
const KEEPS = ['goods', 'want', 'bank', 'dial'] // these stay until they are changed again; the others have an end

const HARD = [[0.5, 'Easy'], [1, 'Usual'], [1.5, 'Hard'], [2, 'Brutal']] // how much a decision can hurt

// ---- a change in words --------------------------------------------------------------------------------------------------------------------------
const than = (x, more = 'more', less = 'less') => (x === 1 ? 'as usual' : `${Math.round(Math.abs(x - 1) * 100)}% ${x > 1 ? more : less}`)
const signed = (x) => (x === 1 ? 'As usual' : `${x > 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)}%`)
const whom = (id) => (id === 'all' ? 'Everybody' : MINDS.find((m) => m.id === id)?.name || (BUSINESSES[id] ? brief(id) : up(placeName(id))))
const good = (id) => GOODS.find((g) => g.id === id)
const inWords = ({ kind, what, at, x, force, title }) => {
  if (kind === 'goods') return `${good(what).name}: ${signed(x)}`
  if (kind === 'want') return `${whom(what)}: buy ${than(x)}`
  if (kind === 'bank') return { open: x ? 'The S Bank lends money' : 'The S Bank lends nothing', hours: `Loans up to ${x} hours of net profit`, days: `Loans paid back in ${x} days`, fee: `A loan costs ${Math.round(x * 100)}%` }[what] || 'What investors pay' // until 2026-12-27
  if (kind === 'dial' && what === 'hard') return `Decisions: ${lower(HARD.find(([v]) => v === x)?.[1] || 'usual')}`
  if (kind === 'dial') return what === 'nature' ? (x ? 'Calamities by themselves' : 'No calamities by themselves') : x ? `Issues by themselves: ×${x}` : 'No issues by themselves'
  if (kind === 'calamity') return `${title || CALAMITY[what].name}, ${lower(FORCES[force || 2])}, in ${placeName(at)}`
  if (kind === 'issue') return `${title || ISSUE[what].name} for ${placeName(at) || (BUSINESSES[at] ? lower(brief(at)) : 'one startup')}`
  return 'A calamity was ended early'
}
const iconOf = ({ kind, what }) => ({ goods: () => good(what).icon, want: () => 'people', bank: () => 'bank', dial: () => (what === 'hard' ? 'scale' : 'wrench'), calamity: () => CALAMITY[what].icon, issue: () => ISSUE[what].icon })[kind]?.() || 'tick'

// ---- what it would do -----------------------------------------------------------------------------------------------------------------------------------
const middling = (biz, city, env) => ({ ...create({ biz, name: '', city }), stage: 4, line: [40, 28, 16, 6, 0, 0], chan: [20, 15, 10, 6, 0, 0, 0, 0], team: [14, 6, 5, 4, 0], staff: {}, papers: [[0, 0], [1, 0]], env })
const cityIn = (place) => (CITY[place] ? place : CITIES.filter((c) => isIn(place, c.id)).sort((a, b) => b.size - a.size)[0].id)
const same = (a, b) => a.kind === b.kind && a.what === b.what && (KEEPS.includes(a.kind) || a.at === b.at)
function planned({ env, log }, lines) { // the world with these changes in it
  const now = Date.now()
  return { ...conditions([...log.filter((l) => !lines.some((x) => same(l, x))), ...lines.map((x, i) => ({ ...x, id: `plan${i}`, from: now, to: FOREVER }))], now), made: env.made }
}
function Effect({ line, lasts = 'Until changed' }) {
  const { data, open } = useOutletContext(), place = line.at || (placeName(line.what) ? line.what : 'all'), env = planned(data, [line]), city = cityIn(place)
  const rows = BUSINESS_IDS.map((b) => { const was = rates(middling(b, city, data.env)), is = rates(middling(b, city, env)); return { b, by: (is.net - was.net) / rates(middling(b, city, NORMAL)).net, part: (is.net - was.net) / was.rev } })
  const of = Object.fromEntries(rows.map((r) => [r.b, r.part])), felt = rows.filter((r) => Math.abs(r.by) >= 0.005).sort((a, b) => b.by - a.by), hit = open.filter((x) => isIn(place, x.city) && Math.abs(of[x.biz]) >= 0.001), all = hit.reduce((n, x) => n + x.rev * of[x.biz], 0)
  if (!felt.length) return <p className="w-box px-3 py-3 text-sm text-muted">Nothing would change.</p>
  return (
    <>
      <Figures list={[['Startups', `${num(hit.length)} of ${num(open.length)}`], ['Profit an hour', `${all < 0 ? '−' : '+'}§${num(Math.abs(all))}`, null, all < 0 ? 'text-alert' : 'text-go'], ['Lasts', lasts]]} />
      <Fold name="Each business" right={felt.length}>
        <ul className="space-y-1.5 text-[0.8125rem]">{felt.map(({ b, by }) => <li key={b} className="flex items-center gap-2"><Icon name={BUSINESSES[b].icon} size={16} className="text-muted" /><span className="min-w-0 flex-1 truncate text-soft">{brief(b)}</span><span className={`tnum shrink-0 ${by < 0 ? 'text-alert' : 'text-go'}`}>{by < 0 ? '−' : '+'}{Math.round(Math.abs(by) * 100)}%</span></li>)}</ul>
        <p className="mt-2.5 text-xs text-muted">Net profit of a middling startup. At −100% nothing is left.</p>
      </Fold>
    </>
  )
}

// ---- a window in steps, and sending what was chosen in it -------------------------------------------------------------------------------------------
function useSend(done) {
  const set = useOutletContext()?.set, [state, setState] = useState({}) // without the frame: the page of one startup
  const send = async (path, bodies, ok) => {
    setState({ busy: true })
    try { for (const body of [].concat(bodies)) { const now = await api(`/admin/world/${path}`, { method: 'POST', body }); set?.(now) } setState({}); if (ok) done?.(ok) } catch (e) { setState({ error: e.message }) }
  }
  return [send, state]
}
export const Steps = ({ title, sub, step, of, onBack, onClose, children }) => (
  <Sheet title={title} sub={sub} onClose={onClose}>
    {of > 1 && <span role="img" aria-label={`Step ${step + 1} of ${of}`} className="flex gap-1.5">{Array.from({ length: of }, (_, i) => <i key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-go' : 'bg-white/15'}`} />)}</span>}
    {children}
    {step > 0 && <Btn tone="quiet" className="w-full" onClick={onBack}>Back</Btn>}
  </Sheet>
)
const Go = ({ state, disabled, onClick, children }) => <><FormError>{state?.error}</FormError><Btn className="w-full" disabled={disabled || state?.busy} onClick={onClick}>{children}</Btn></>
const Row = ({ label, children }) => <div className="flex min-h-11 items-center justify-between gap-3"><span className="text-sm text-soft">{label}</span>{children}</div>
const Tiles = ({ list, onPick }) => <ul className="grid grid-cols-2 gap-2">{list.map((x) => <li key={x.id}><button type="button" onClick={() => onPick(x.id)} className="w-box flex min-h-12 w-full items-center gap-2.5 px-3 py-2 text-left text-sm leading-tight transition-colors hover:border-white/30"><Icon name={x.icon} size={18} className="text-muted" />{x.name}</button></li>)}</ul>
function Range({ label, value, say, min, max, step, usual, onChange }) {
  const id = useId(), at = (usual - min) / (max - min)
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm text-soft">{label}<span className="tnum shrink-0 font-display text-lg text-ink">{say(value)}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={say(value)} onChange={(e) => onChange(Math.round(Number(e.target.value) * 100) / 100)} className="h-9 w-full accent-go" />
      <span aria-hidden="true" className="relative -mt-2.5 block h-2"><i className="absolute top-0 h-2 w-0.5 -translate-x-1/2 rounded bg-muted" style={{ left: `calc(${at * 100}% + ${(0.5 - at) * 16}px)` }} /></span>
    </div>
  )
}
const Advanced = ({ time, minutes, onMinutes, words, onWords, like }) => ( // how long, and the owner's own words
  <Fold name="Advanced">
    <div className="space-y-3">
      <Row label={time}><Pick label={time} value={minutes} onChange={(v) => onMinutes(Number(v))} options={TIMES} /></Row>
      <Field label="Headline" value={words.title} maxLength={40} placeholder={like[0]} onChange={(e) => onWords({ ...words, title: e.target.value })} />
      <Field as="textarea" rows={2} label="What happened" value={words.text} maxLength={160} placeholder={like[1]} onChange={(e) => onWords({ ...words, text: e.target.value })} />
    </div>
  </Fold>
)
const own = ({ title, text }) => ({ ...(title.trim() && { title: title.trim() }), ...(text.trim() && { text: text.trim() }) })
const placeOf = (q) => (placeName(q.get('at')) ? q.get('at') : 'all')

// ---- the seven windows ------------------------------------------------------------------------------------------------------------------------------------
function Calamity({ onClose, onDone }) {
  const { data } = useOutletContext(), [q] = useSearchParams(), [step, setStep] = useState(0), [what, setWhat] = useState(null), [at, setAt] = useState(placeOf(q)), [force, setForce] = useState(2), [minutes, setMinutes] = useState(60), [words, setWords] = useState({ title: '', text: '' }), [send, state] = useSend(onDone)
  const C = CALAMITY[what], line = { kind: 'calamity', what, at, force }, nature = data.log.find((l) => l.kind === 'dial' && l.what === 'nature' && l.to > Date.now())?.x ?? 1
  return (
    <Steps title={C?.name || 'Calamity'} sub={['Which one?', C?.text, `${FORCES[force]}, in ${placeName(at)}`][step]} step={step} of={3} onBack={() => setStep(step - 1)} onClose={onClose}>
      {step === 0 && <><Tiles list={CALAMITIES} onPick={(id) => { setWhat(id); setStep(1) }} /><Row label="Also by themselves, up to two a day"><Switch label="Calamities by themselves" on={!!nature} onChange={(v) => send('change', { kind: 'dial', what: 'nature', x: v ? 1 : 0 })} /></Row><FormError>{state.error}</FormError></>}
      {step === 1 && <><Row label="Where"><Pick label="Where" value={at} onChange={setAt} options={PLACES} /></Row><Seg label="How strong" value={force} onChange={setForce} options={[1, 2, 3].map((f) => [f, FORCES[f]])} /><Advanced time="How long" minutes={minutes} onMinutes={setMinutes} words={words} onWords={setWords} like={[C.name, C.text]} /><Go onClick={() => setStep(2)}>Preview</Go></>}
      {step === 2 && <><Effect line={line} lasts={TIMES.find(([m]) => m === minutes)[1]} /><Go state={state} onClick={() => send('change', { ...line, minutes, ...own(words) }, `${inWords({ ...line, title: words.title.trim() })}, has begun.`)}>Start it</Go></>}
    </Steps>
  )
}
function Demand({ onClose, onDone }) {
  const { data } = useOutletContext(), [q] = useSearchParams(), [step, setStep] = useState(0), [what, setWhat] = useState(placeOf(q)), now = data.env.want[what] ?? 1, [edit, setEdit] = useState(null), x = edit ?? now, [send, state] = useSend(onDone), line = { kind: 'want', what, x }
  return (
    <Steps title="Demand" sub={step ? inWords(line) : 'How much people want to buy'} step={step} of={2} onBack={() => setStep(0)} onClose={onClose}>
      {step === 0 ? (
        <>
          <Row label="Who"><Pick label="Who" value={what} onChange={(v) => { setWhat(v); setEdit(null) }} options={[['all', 'Everybody'], ['Kinds of customers', MINDS.map((m) => [m.id, m.name])], ...PLACES.slice(1), ['Businesses', TRADES]]} /></Row>
          <Range label="They buy" value={x} say={signed} min={LIMITS.want[0]} max={LIMITS.want[1]} step={0.05} usual={1} onChange={setEdit} />
          <Go disabled={x === now} onClick={() => setStep(1)}>Preview</Go>
        </>
      ) : <><Effect line={line} /><Go state={state} onClick={() => send('change', line, `${inWords(line)} from now on.`)}>Change it</Go></>}
    </Steps>
  )
}
export function Issue({ only, biz, onClose, onDone }) { // only: for one startup, which does this business
  const ctx = useOutletContext(), [q] = useSearchParams(), [step, setStep] = useState(0), [what, setWhat] = useState(null), [to, setTo] = useState(only || placeOf(q)), [minutes, setMinutes] = useState(60), [words, setWords] = useState({ title: '', text: '' }), [send, state] = useSend(onDone)
  const I = ISSUE[what], often = ctx?.data.env.issues, meets = ctx?.open.filter((x) => (BUSINESSES[to] ? x.biz === to : isIn(to, x.city))).length
  return (
    <Steps title={I?.name || 'Issue'} sub={step ? I.title || `Something breaks${biz ? '' : ', in every business something else'}` : 'Which one?'} step={step} of={2} onBack={() => setStep(0)} onClose={onClose}>
      {step === 0 ? (
        <>
          <Tiles list={ISSUES} onPick={(id) => { setWhat(id); setStep(1) }} />
          {!only && <Row label="Also by themselves"><Pick label="How often issues turn up by themselves" value={often} onChange={(v) => send('change', { kind: 'dial', what: 'issues', x: Number(v) })} options={Array.from({ length: (LIMITS.dial.issues[1] - LIMITS.dial.issues[0]) * 2 + 1 }, (_, i) => LIMITS.dial.issues[0] + i / 2).map((v) => [v, v === 0 ? 'Never' : v === 1 ? 'As usual' : `×${v}`])} /></Row>}
          <FormError>{state.error}</FormError>
        </>
      ) : (
        <>
          <div><Hits list={I.hits} /><p className="mt-2 text-sm text-muted">Until it is repaired, {real(I.lasts)} at most.{I.takes > 0 && ' Some cash is gone too.'}</p></div>
          {!only && <Row label={<>For whom<span className="block text-[0.8125rem] text-muted">{many(meets, 'startup')}</span></>}><Pick label="For whom" value={to} onChange={setTo} options={[...PLACES, ['Businesses', TRADES]]} /></Row>}
          <Advanced time="Goes around for" minutes={minutes} onMinutes={setMinutes} words={words} onWords={setWords} like={[I.title || 'The machine has stopped', I.text || 'Nobody knows why yet']} />
          <Go state={state} onClick={() => send('change', { kind: 'issue', what, at: only || to, minutes, ...own(words) }, 'It is on its way. Everybody meets it once, when they play.')}>Send it</Go>
        </>
      )}
    </Steps>
  )
}
const TERMS = [['hours', 'Most they lend', 5, (v) => `${v} h of profit`], ['days', 'Paid back in', 1, (v) => `${v} days`], ['fee', 'A loan costs', 0.01, (v) => `${Math.round(v * 100)}%`]]
function Bank({ onClose, onDone }) {
  const { data } = useOutletContext(), [step, setStep] = useState(0), [edit, setEdit] = useState({}), [send, state] = useSend(onDone), now = data.env.bank, is = { ...now, ...edit }, lines = Object.entries(edit).filter(([k, x]) => x !== now[k]).map(([what, x]) => ({ kind: 'bank', what, x })), put = (k) => (v) => setEdit((e) => ({ ...e, [k]: v }))
  const range = (k, name, by, say) => <Range key={k} label={name} value={is[k]} say={say} min={LIMITS.bank[k][0]} max={LIMITS.bank[k][1]} step={by} usual={BANK[k]} onChange={put(k)} />
  const seen = (e) => { const loan = loanSum(middling('kitchen', 'indore', e)); return [loan, (loan * (1 + e.bank.fee)) / e.bank.days] }, [was, then] = step ? [seen(data.env), seen(planned(data, lines))] : []
  return (
    <Steps title="S Bank" sub={step ? 'For a middling cloud kitchen' : 'Loans'} step={step} of={2} onBack={() => setStep(0)} onClose={onClose}>
      {step === 0 ? (
        <>
          <Row label="Lends money"><Switch label="The S Bank lends money" on={!!is.open} onChange={(v) => put('open')(v ? 1 : 0)} /></Row>
          <div className="space-y-4">{TERMS.map((t) => range(...t))}</div>
          <Go disabled={!lines.length} onClick={() => setStep(1)}>Preview</Go>
        </>
      ) : (
        <>
          <dl className="w-box w-list text-sm">{['May borrow', 'Pays back a day'].map((name, i) => <div key={name} className="flex min-h-11 items-center justify-between gap-3 border-t border-line first:border-0"><dt className="text-muted">{name}</dt><dd className="flex items-center gap-2">{Math.round(then[i]) !== Math.round(was[i]) && <><Money n={was[i]} className="text-muted" /><Icon name="right" size={14} className="text-muted" /></>}<Money n={then[i]} /></dd></div>)}</dl>
          <Go state={state} onClick={() => send('change', lines, 'Changed for everybody. Running loans go on as agreed.')}>Change it</Go>
        </>
      )}
    </Steps>
  )
}
function Goods({ onClose, onDone }) {
  const { data } = useOutletContext(), [what, setWhat] = useState(null), [edit, setEdit] = useState(null), [send, state] = useSend(onDone), on = (g) => data.log.find((l) => l.kind === 'goods' && l.what === g && l.to > Date.now())?.x ?? 1, now = what && on(what), x = edit ?? now, line = { kind: 'goods', what, x }
  return (
    <Steps title={what ? good(what).name : 'Commodities'} sub={what ? undefined : "Today's price, 100 is usual"} step={what ? 1 : 0} of={2} onBack={() => { setWhat(null); setEdit(null) }} onClose={onClose}>
      {what ? (
        <>
          <Range label="Price" value={x} say={signed} min={LIMITS.goods[0]} max={LIMITS.goods[1]} step={0.05} usual={1} onChange={setEdit} />
          {x !== now && <Effect line={line} />}
          <Go state={state} disabled={x === now} onClick={() => send('change', line, `${inWords(line)} from now on.`)}>Change the price</Go>
        </>
      ) : <ul className="-my-2">{GOODS.map((g) => <Item key={g.id} icon={g.icon} dark name={g.name} sub={on(g.id) !== 1 && `Yours: ${signed(on(g.id))}`} onOpen={() => setWhat(g.id)} right={<span className="tnum flex items-center gap-2 text-soft">{Math.round(data.env.goods[g.id] * 100)}<Icon name="right" size={18} className="text-muted" /></span>} />)}</ul>}
    </Steps>
  )
}
function Decisions({ onClose, onDone }) { // founder, 2026-12-28: "an option for setting the difficult of the decisions"
  const { data } = useOutletContext(), now = data.env.hard ?? 1, [x, setX] = useState(now), [send, state] = useSend(onDone), s = middling('kitchen', 'indore', { ...data.env, hard: x }), i = EVENTS.findIndex((e) => e.options.some((o) => o.odds) && e.options.some((o) => o.costs) && !e.biz)
  return (
    <Sheet title="Decisions" sub="How much a wrong answer hurts" onClose={onClose}>
      <Seg className="w-full" label="How hard" value={x} onChange={setX} options={HARD} />
      <p className="text-sm text-muted">{x === 1 ? 'As the questions were written.' : `What an answer costs and what goes wrong counts ${{ 0.5: 'half', 1.5: 'one and a half times', 2: 'twice' }[x]}, and gambles work ${x > 1 ? 'less' : 'more'} often. What an answer brings stays the same.`}</p>
      <section className="w-box space-y-3 px-3.5 py-3">
        <p><span className="block text-[0.8125rem] text-muted">For example, a middling cloud kitchen</span><span className="font-display leading-tight">{EVENTS[i].title}</span></p>
        <ul className="space-y-3 text-sm">{answersTo(s, i).map((o) => (
          <li key={o.label} className="space-y-1.5"><span className="flex items-center justify-between gap-3">{o.label}{o.costs ? <Money n={worthOf(s, o.costs)} /> : <span className="text-muted">Free</span>}</span><Does list={o.does} s={s} />
            {o.odds && <span className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-muted">Works {Math.round(o.odds * 100)}% of the time, else <Does list={o.else} s={s} /></span>}</li>
        ))}</ul>
      </section>
      <Go state={state} disabled={x === now} onClick={() => send('change', { kind: 'dial', what: 'hard', x }, `${inWords({ kind: 'dial', what: 'hard', x })} from now on.`)}>Change it</Go>
    </Sheet>
  )
}
const GIFTS = { boost: ['bolt', 'Everything doubles', 'For ten minutes'], festival: ['lamp', 'More customers', '+50% for a day in the game'], cash: ['bills', 'Cash', 'An hour of their gross profit'] }
export function Present({ id, name, onClose, onDone }) { // id, name: for one startup
  const before = useOutletContext()?.data.presents || [], [kind, setKind] = useState(null), [text, setText] = useState(''), [send, state] = useSend(onDone)
  return (
    <Steps title={kind ? GIFTS[kind][1] : 'Present'} sub={kind ? GIFTS[kind][2] : id ? `For ${name}` : 'For everybody'} step={kind ? 1 : 0} of={2} onBack={() => setKind(null)} onClose={onClose}>
      {kind ? (
        <>
          <Field label="Your words" as="textarea" rows={3} maxLength={140} value={text} onChange={(e) => setText(e.target.value)} hint="In a letter from the startsy team." />
          <Go state={state} disabled={text.trim().length < 3} onClick={() => send('present', { kind, text: text.trim(), ...(id && { id }) }, `It is on its way to ${id ? name : 'everybody'}.`)}>{id ? 'Send it' : 'Send it to everybody'}</Go>
        </>
      ) : (
        <>
          <ul className="-mt-2">{Object.entries(GIFTS).map(([k, [icon, title, more]]) => <Item key={k} icon={icon} dark name={title} sub={more} onOpen={() => setKind(k)} right={<Icon name="right" size={18} className="text-muted" />} />)}</ul>
          {!id && before.length > 0 && <Fold name="Sent before" right={before.length}><ul className="space-y-2 text-sm">{[...before].reverse().map((p) => <li key={p.id} className="flex items-start gap-2.5"><Icon name={GIFTS[p.kind][0]} size={18} className="mt-0.5 text-muted" /><span className="min-w-0 flex-1 text-soft">“{p.text}”</span><span className="shrink-0 text-xs text-muted">{ago(p.at)}</span></li>)}</ul></Fold>}
        </>
      )}
    </Steps>
  )
}

// ---- the page ---------------------------------------------------------------------------------------------------------------------------------------------
export default function Control() {
  const { data } = useOutletContext(), [q, setQ] = useSearchParams(), [open, setOpen] = useState(null), [said, setSaid] = useState(''), now = Date.now(), place = placeOf(q)
  const mine = (kind) => data.log.filter((l) => l.kind === kind && l.to > now && (kind === 'issue' || l.x !== (kind === 'bank' ? BANK[l.what] : 1))), on = data.env.now.filter((x) => x.kind === 'calamity'), sent = data.presents.at(-1)
  const state = (list) => (list.length ? [`${list.length} changed`, 'text-gold'] : ['As usual'])
  const TILES = [
    ['calamity', 'alert', 'Calamity', Calamity, on.length > 1 ? [`${on.length} now`, 'text-alert'] : on.length ? [on[0].title || CALAMITY[on[0].what].name, CALAMITY[on[0].what].good ? 'text-gold' : 'text-alert'] : ['None now']],
    ['want', 'people', 'Demand', Demand, state(mine('want'))], ['issue', 'wrench', 'Issue', Issue, mine('issue').length ? [`${mine('issue').length} going around`, 'text-alert'] : ['None sent']],
    ['bank', 'bank', 'S Bank', Bank, data.env.bank.open ? state(mine('bank')) : ['Closed', 'text-alert']], ['goods', 'milk', 'Commodities', Goods, state(mine('goods'))], ['hard', 'scale', 'Decisions', Decisions, [HARD.find(([v]) => v === (data.env.hard ?? 1))?.[1] || 'As usual', (data.env.hard ?? 1) === 1 ? undefined : 'text-gold']], ['present', 'gift', 'Present', Present, [sent ? ago(sent.at) : 'None yet']],
  ], Window = TILES.find(([k]) => k === open)?.[3], close = () => setOpen(null)
  return (
    <>
      {place !== 'all' && <button type="button" className="chip" onClick={() => setQ({}, { replace: true })}><Icon name="pin" size={16} />In {placeName(place)}<Icon name="close" size={14} alt="Everywhere again" /></button>}
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">{TILES.map(([k, icon, name, , [text, tone = 'text-muted']]) => <li key={k}><button type="button" onClick={() => { setSaid(''); setOpen(k) }} className="w-box flex w-full items-center gap-3 px-3.5 py-3.5 max-[359px]:gap-2 max-[359px]:px-2.5 text-left transition-colors hover:border-white/30"><Icon name={icon} size={22} className="text-soft" /><span className="min-w-0"><span className="block font-display text-base leading-tight">{name}</span><span className={`mt-0.5 block truncate text-[0.8125rem] ${tone}`}>{text}</span></span></button></li>)}</ul>
      <p role="status" className="flex items-center gap-2 text-sm text-go empty:hidden">{said && <><Icon name="tick" size={18} />{said}</>}</p>
      <OnNow quiet="Everything is as usual." />
      <Log />
      {Window && <Window onClose={close} onDone={(text) => { setSaid(text); close() }} />}
    </>
  )
}

// ---- what is on, and what was -----------------------------------------------------------------------------------------------------------------------------------
export function OnNow({ quiet }) { // everything that isn't as usual at the moment, each with the way to end it. quiet: what to say when there is nothing
  const { data } = useOutletContext(), [send, state] = useSend(), now = Date.now(), list = [...data.env.now, ...data.log.filter((l) => l.to > now && KEEPS.includes(l.kind))]
  if (!list.length) return quiet ? <p className="px-1 text-sm text-muted">{quiet}</p> : null
  return (
    <section>
      <h2 className="mb-2 px-1 font-display text-lg">On now</h2>
      <ul className="w-box w-list">{list.map((l) => (
        <li key={l.id} className="w-item text-sm">
          <Icon name={iconOf(l)} size={20} className={l.kind === 'calamity' ? (CALAMITY[l.what].good ? 'text-gold' : 'text-alert') : 'text-muted'} />
          <span className="min-w-0 flex-1">{inWords(l)}<span className="block text-xs text-muted">{l.to >= FOREVER ? 'Until you change it' : `${real((l.to - now) / 1000)} left`}{l.id.startsWith('wild') && ', by itself'}</span></span>
          <Btn small tone="quiet" disabled={state.busy} onClick={() => send(`change/${l.id}/end`, {})}>End it</Btn>
        </li>
      ))}</ul>
      <FormError>{state.error}</FormError>
    </section>
  )
}
function Log() {
  const { data } = useOutletContext(), [send, state] = useSend(), now = Date.now()
  if (!data.log.length) return null
  return (
    <Fold name="What you changed" right={data.log.length}>
      <ul className="-my-2">{data.log.map((l) => (
        <li key={l.id} className="w-item text-sm">
          <Icon name={iconOf(l)} size={18} className="text-muted" />
          <span className="min-w-0 flex-1 text-soft">{inWords(l)}<span className="block text-xs text-muted">{when(l.from)}{l.to <= now ? `, over ${ago(l.to)}` : ''}</span></span>
          {l.to > now && l.kind !== 'stop' && <Btn small tone="quiet" disabled={state.busy} onClick={() => send(`change/${l.id}/end`, {})}>Take back</Btn>}
        </li>
      ))}</ul>
      <FormError>{state.error}</FormError>
    </Fold>
  )
}
