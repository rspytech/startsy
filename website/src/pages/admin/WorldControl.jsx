// Admin -> World -> Change things (founder, 2026-12-25: "I should be able to manipulate the whole game like calamities, customers
// wilingness to buy, unforseen issues, banks and neccesary commodities"). Every form shows what the change would do before it is sent:
// worked out here with the rules of the game itself, for a middling startup of each business and for the startups there really are.
// Players feel a change within seconds, are not told that it came from the owner, and every change can be taken back.
import { useId, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { Field, FormError, Select } from '../../components/ui'
import { BUSINESSES, BUSINESS_IDS } from '../../../../web-backend/src/world/businesses.js'
import { CITIES, MINDS } from '../../../../web-backend/src/world/cities.js'
import { BANK, CALAMITIES, CALAMITY, FORCES, FOREVER, GOODS, ISSUE, ISSUES, LIMITS, NORMAL, conditions, isIn, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, create, loanSum, offerCash, pitch, rates } from '../../../../web-backend/src/world/engine.js'
import { change } from '../../world/effects'
import { ago, lower, num, real } from '../../world/format'
import { brief } from '../../world/steps'
import { Card, Icon, Money, Seg, Switch } from '../../world/ui'
import { PLACES, when } from './worldLists'

const up = (t) => t[0].toUpperCase() + t.slice(1)
const TRADES = BUSINESS_IDS.map((b) => ({ value: b, label: brief(b) }))
const TIMES = [15, 30, 60, 120, 360, 720, 1440, 4320, 10080].map((m) => ({ value: m, label: m < 60 ? `${m} minutes` : m < 1440 ? `${m / 60} hour${m > 60 ? 's' : ''}` : `${m / 1440} day${m > 1440 ? 's' : ''}` }))
const KEEPS = ['goods', 'want', 'bank', 'dial'] // these stay until they are changed again; the others have an end

// ---- a change in words --------------------------------------------------------------------------------------------------------------------------
const than = (x, more = 'more', less = 'less') => (x === 1 ? 'as much as usual' : `${Math.round(Math.abs(x - 1) * 100)}% ${x > 1 ? more : less}`)
const whom = (id) => (id === 'all' ? 'Everybody' : MINDS.find((m) => m.id === id)?.name || (BUSINESSES[id] ? brief(id) : up(placeName(id))))
const inWords = ({ kind, what, at, x, force, title }) => {
  if (kind === 'goods') return `${GOODS.find((g) => g.id === what).name} cost ${than(x)}`
  if (kind === 'want') return `${whom(what)}: people buy ${than(x)}`
  if (kind === 'bank') return { open: x ? 'The S Bank lends money' : 'The S Bank lends nothing', hours: `The S Bank lends ${x} hours of net profit`, days: `Loans are paid back in ${x} days`, fee: `A loan costs ${Math.round(x * 100)}%`, mood: `Investors pay ${than(x)}` }[what]
  if (kind === 'dial') return what === 'nature' ? (x ? 'Calamities also happen by themselves' : 'No calamities by themselves') : x ? `Issues turn up ${x} times as often as usual` : 'No issues by themselves'
  if (kind === 'calamity') return `${title || CALAMITY[what].name}, ${lower(FORCES[force || 2])}, in ${placeName(at)}`
  if (kind === 'issue') return `${title || ISSUE[what].name} for ${placeName(at) || (BUSINESSES[at] ? lower(brief(at)) : 'one startup')}`
  return 'A calamity was ended early'
}
const iconOf = ({ kind, what }) => ({ goods: () => GOODS.find((g) => g.id === what).icon, want: () => 'people', bank: () => 'bank', dial: () => 'wrench', calamity: () => CALAMITY[what].icon, issue: () => ISSUE[what].icon })[kind]?.() || 'tick'

// ---- sending one, and how it went ---------------------------------------------------------------------------------------------------------------------
function useSend() {
  const set = useOutletContext()?.set, [state, setState] = useState({}) // without the frame: the page of one startup
  const send = async (path, bodies, ok) => {
    setState({ busy: true })
    try { for (const body of [].concat(bodies)) { const now = await api(`/admin/world/${path}`, { method: 'POST', body }); set?.(now) } setState({ ok }); return true } catch (e) { setState({ error: e.message }); return false }
  }
  return [send, state]
}
const Went = ({ state }) => <div role="status">{state.ok && <p className="flex items-center gap-2 text-sm text-go"><Icon name="tick" size={18} />{state.ok}</p>}<FormError>{state.error}</FormError></div>

// ---- what it would do -----------------------------------------------------------------------------------------------------------------------------------
const middling = (biz, city, env) => ({ ...create({ biz, name: '', city }), stage: 4, line: [40, 28, 16, 6, 0, 0], chan: [20, 15, 10, 6, 0, 0, 0, 0], team: [14, 6, 5, 4, 0], who: [1, 1, 1, 1, 0], papers: [[0, 0], [1, 0]], env })
const cityIn = (place) => (CITY[place] ? place : CITIES.filter((c) => isIn(place, c.id)).sort((a, b) => b.size - a.size)[0].id)
const same = (a, b) => a.kind === b.kind && a.what === b.what && (KEEPS.includes(a.kind) || a.at === b.at)
function planned({ env, log }, lines) { // the world with these changes in it
  const now = Date.now()
  return { ...conditions([...log.filter((l) => !lines.some((x) => same(l, x))), ...lines.map((x, i) => ({ ...x, id: `plan${i}`, from: now, to: FOREVER }))], now), made: env.made, many: env.many }
}
function Effect({ lines, place = 'all' }) {
  const { data, open } = useOutletContext(), [every, setEvery] = useState(false), env = planned(data, lines), city = cityIn(place)
  const rows = BUSINESS_IDS.map((b) => { const was = rates(middling(b, city, data.env)), is = rates(middling(b, city, env)); return { b, by: (is.net - was.net) / rates(middling(b, city, NORMAL)).net, part: (is.net - was.net) / was.rev } })
  const of = Object.fromEntries(rows.map((r) => [r.b, r.part])), felt = rows.filter((r) => Math.abs(r.by) >= 0.005).sort((a, b) => b.by - a.by), hit = open.filter((x) => isIn(place, x.city) && Math.abs(of[x.biz]) >= 0.001), all = hit.reduce((n, x) => n + x.rev * of[x.biz], 0)
  const few = felt.length > 8 && !every
  if (!felt.length) return <p className="rounded-lg border border-line p-3 text-sm text-muted">Nothing would change.</p>
  return (
    <div className="rounded-lg border border-line p-3">
      <h3 className="text-sm">What it would do to net profit</h3>
      <p className="mt-0.5 text-sm text-muted">{hit.length ? <>{hit.length} of {num(open.length)} startups would feel it. Together they would earn <Money n={Math.abs(all)} className={all < 0 ? 'text-alert' : 'text-go'} /> {all < 0 ? 'less' : 'more'} an hour.</> : 'No startup of a member is there at the moment.'}</p>
      <ul className="mt-2.5 grid gap-x-8 gap-y-1 text-[0.8125rem] sm:grid-cols-2">{(few ? [...felt.slice(0, 4), ...felt.slice(-4)] : felt).map(({ b, by }) => <li key={b} className="flex items-center gap-2"><Icon name={BUSINESSES[b].icon} size={16} className="text-muted" /><span className="min-w-0 flex-1 truncate text-soft">{brief(b)}</span><span className={`tnum shrink-0 ${by < 0 ? 'text-alert' : 'text-go'}`}>{by < 0 ? '−' : '+'}{Math.round(Math.abs(by) * 100)}%</span></li>)}</ul>
      {few && <button type="button" className="mt-2 text-sm text-go hover:underline" onClick={() => setEvery(true)}>Show all {felt.length}</button>}
      <p className="mt-2 text-xs text-muted">For a middling startup of each business, measured against what it earns on a usual day. At −100% nothing is left.</p>
    </div>
  )
}
function Range({ label, value, say, min, max, step, usual, onChange }) {
  const id = useId(), at = (usual - min) / (max - min)
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm text-soft">{label}<span className="tnum shrink-0 font-display text-base text-ink">{say(value)}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={say(value)} onChange={(e) => onChange(Number(e.target.value))} className="h-9 w-full accent-go" />
      <span aria-hidden="true" className="relative -mt-2.5 block h-2"><i className="absolute top-0 h-2 w-0.5 -translate-x-1/2 rounded bg-muted" style={{ left: `calc(${at * 100}% + ${(0.5 - at) * 16}px)` }} /></span>
    </div>
  )
}
const Words = ({ title, text, onTitle, onText, like }) => ( // the owner's own words for a calamity or an issue
  <details className="rounded-lg border border-line px-3 py-2">
    <summary className="cursor-pointer py-1 text-sm text-soft">Write your own words</summary>
    <div className="space-y-3 pb-2 pt-2"><Field label="Headline" value={title} maxLength={40} placeholder={like[0]} onChange={(e) => onTitle(e.target.value)} /><Field as="textarea" rows={2} label="What happened" value={text} maxLength={160} placeholder={like[1]} onChange={(e) => onText(e.target.value)} /></div>
  </details>
)
const own = (title, text) => ({ ...(title.trim() && { title: title.trim() }), ...(text.trim() && { text: text.trim() }) })
const Pick = ({ list, value, onPick }) => <ul className="grid grid-cols-[repeat(auto-fill,minmax(134px,1fr))] gap-1.5">{list.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === value} onClick={() => onPick(x.id)} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-line-strong px-3 py-1.5 text-left text-sm leading-tight text-soft transition-colors hover:text-ink aria-pressed:border-go aria-pressed:text-ink"><Icon name={x.icon} size={18} className={x.id === value ? 'text-go' : 'text-muted'} />{x.name}</button></li>)}</ul>

// ---- the five things and the presents -------------------------------------------------------------------------------------------------------------------
const placeOf = (q) => (PLACES.some((p) => p.value === q.get('at')) ? q.get('at') : 'all')
function Calamities() {
  const { data } = useOutletContext(), [q] = useSearchParams(), [what, setWhat] = useState('festival'), [at, setAt] = useState(placeOf(q)), [force, setForce] = useState(2), [minutes, setMinutes] = useState(60), [title, setTitle] = useState(''), [text, setText] = useState(''), [send, state] = useSend()
  const C = CALAMITY[what], line = { kind: 'calamity', what, at, force }, nature = data.log.find((l) => l.kind === 'dial' && l.what === 'nature' && l.to > Date.now())?.x ?? 1
  return (
    <>
      <Card title="Start one">
        <div className="space-y-4">
          <Pick list={CALAMITIES} value={what} onPick={setWhat} />
          <p className="text-sm text-soft">{C.text} <span className="text-muted">Founders can do something about half of it: “{C.ease}”.</span></p>
          <div className="grid grid-cols-2 gap-2">
            <Select label="Where" value={at} onChange={setAt} options={PLACES} />
            <Select label="How long" value={minutes} onChange={setMinutes} options={TIMES} />
            <Seg label="How strong" className="col-span-2" value={force} onChange={setForce} options={[1, 2, 3].map((f) => [f, FORCES[f]])} />
          </div>
          <Words title={title} text={text} onTitle={setTitle} onText={setText} like={[C.name, C.text]} />
          <Effect lines={[line]} place={at} />
          <Went state={state} />
          <button type="button" className="btn btn-go w-full" disabled={state.busy} onClick={() => send('change', { ...line, minutes, ...own(title, text) }, `${inWords({ ...line, title: title.trim() })}, has begun.`)}>Start it</button>
        </div>
      </Card>
      <Card><div className="flex items-center gap-4"><p className="min-w-0 flex-1 text-sm text-soft">Calamities also happen by themselves<span className="block text-muted">None, one or two short ones a day, never in all of India at once.</span></p><Switch label="Calamities by themselves" on={!!nature} onChange={(v) => send('change', { kind: 'dial', what: 'nature', x: v ? 1 : 0 }, '')} /></div></Card>
    </>
  )
}
function Willing() {
  const { data } = useOutletContext(), [q] = useSearchParams(), [what, setWhat] = useState(placeOf(q)), now = data.env.want[what] ?? 1, [edit, setEdit] = useState(null), x = edit ?? now, [send, state] = useSend()
  const line = { kind: 'want', what, x }, place = placeName(what) ? what : 'all'
  return (
    <Card title="How willing people are to buy">
      <div className="space-y-4">
        <Select label="Who" value={what} onChange={(v) => { setWhat(v); setEdit(null) }} options={[{ value: 'all', label: 'Everybody in India' }, ...MINDS.map((m) => ({ value: m.id, label: `${m.name} customers` })), ...PLACES.slice(1), ...TRADES.map((t) => ({ ...t, label: `Whoever wants: ${t.label}` }))]} />
        <Range label={whom(what)} value={x} say={(v) => (v === 1 ? 'As usual' : `Buy ${than(v)}`)} min={LIMITS.want[0]} max={LIMITS.want[1]} step={0.05} usual={1} onChange={(v) => setEdit(Math.round(v * 100) / 100)} />
        {x !== now && <Effect lines={[line]} place={place} />}
        <Went state={state} />
        <button type="button" className="btn btn-go w-full" disabled={state.busy || x === now} onClick={async () => { if (await send('change', line, `${inWords(line)} from now on.`)) setEdit(null) }}>Change it</button>
      </div>
    </Card>
  )
}
export function SendIssue({ at: only, biz }) { // only: for one startup
  const [q] = useSearchParams(), [what, setWhat] = useState('breakdown'), [to, setTo] = useState(only || placeOf(q)), [minutes, setMinutes] = useState(60), [title, setTitle] = useState(''), [text, setText] = useState(''), [send, state] = useSend()
  const I = ISSUE[what], line = { kind: 'issue', what, at: only || to }
  return (
    <div className="space-y-4">
      <Pick list={ISSUES} value={what} onPick={setWhat} />
      <p className="text-sm text-soft">{I.title ? `${I.title}. ${I.text}` : `Something breaks${biz ? '' : ', in every business something else'}.`} <span className="text-muted">{I.hits.map(([k, m]) => change(k, m)).join(', ')}, until it is repaired or {real(I.lasts)} are over.{I.takes > 0 && ' A part of the cash is gone.'}</span></p>
      {!only && <Select label="For whom" value={to} onChange={setTo} options={[...PLACES, ...TRADES.map((t) => ({ ...t, label: `Everybody with: ${t.label}` }))]} />}
      <Select label="For how long it goes around" value={minutes} onChange={setMinutes} options={TIMES.map((t) => ({ ...t, label: `${only ? 'If they play' : 'Whoever plays'} in the next ${t.label.replace(/^1 /, '')}` }))} />
      <Words title={title} text={text} onTitle={setTitle} onText={setText} like={[I.title || 'The machine has stopped', I.text || 'Nobody knows why yet']} />
      <Went state={state} />
      <button type="button" className={`btn w-full ${only ? 'btn-quiet' : 'btn-go'}`} disabled={state.busy} onClick={() => send('change', { ...line, minutes, ...own(title, text) }, 'It is on its way. Everybody meets it once.')}>Send it</button>
    </div>
  )
}
function Issues() {
  const { data } = useOutletContext(), now = data.env.issues, [edit, setEdit] = useState(null), x = edit ?? now, [send, state] = useSend(), line = { kind: 'dial', what: 'issues', x }
  return (
    <>
      <Card title="Send one"><SendIssue /></Card>
      <Card title="How often they turn up by themselves">
        <div className="space-y-3">
          <Range label="Every 10 to 20 minutes of play is usual" value={x} say={(v) => (v === 0 ? 'Never' : v === 1 ? 'As usual' : `${v} times as often`)} min={LIMITS.dial.issues[0]} max={LIMITS.dial.issues[1]} step={0.5} usual={1} onChange={setEdit} />
          <Went state={state} />
          <button type="button" className="btn btn-go w-full" disabled={state.busy || x === now} onClick={async () => { if (await send('change', line, `${inWords(line)}.`)) setEdit(null) }}>Change it</button>
        </div>
      </Card>
    </>
  )
}
const MONEY = [ // [which, name, its steps, how it is said]
  ['hours', 'How much they lend, in hours of net profit', 5, (v) => `${v} hours`], ['days', 'How long it is paid back', 1, (v) => `${v} days`], ['fee', 'What a loan costs', 0.01, (v) => `${Math.round(v * 100)}%`], ['mood', 'What investors pay for a company', 0.05, (v) => (v === 1 ? 'As usual' : than(v))],
]
function Banks() {
  const { data } = useOutletContext(), [edit, setEdit] = useState({}), [send, state] = useSend(), now = data.env.bank, is = { ...now, ...edit }, lines = Object.entries(edit).filter(([k, x]) => x !== now[k]).map(([what, x]) => ({ kind: 'bank', what, x })), env = lines.length > 0 && planned(data, lines)
  const put = (k, v) => setEdit((e) => ({ ...e, [k]: Math.round(v * 100) / 100 }))
  const seen = (e) => { const s = { ...middling('kitchen', 'indore', e), rounds: [[0, 0, 0, 0, 0, 0]] }, loan = loanSum(s); return [loan, (loan * (1 + e.bank.fee)) / e.bank.days, offerCash(pitch(s), 1, 2)] }, [was, then] = env ? [seen(data.env), seen(env)] : []
  return (
    <Card title="The S Bank and the investors">
      <div className="space-y-4">
        <div className="flex items-center gap-4"><p className="min-w-0 flex-1 text-sm text-soft">The S Bank lends money<span className="block text-muted">Loans that are running go on as agreed.</span></p><Switch label="The S Bank lends money" on={!!is.open} onChange={(v) => put('open', v ? 1 : 0)} /></div>
        {MONEY.map(([k, name, step, say]) => <Range key={k} label={name} value={is[k]} say={say} min={LIMITS.bank[k][0]} max={LIMITS.bank[k][1]} step={step} usual={BANK[k]} onChange={(v) => put(k, v)} />)}
        {env && (
          <div className="rounded-lg border border-line p-3">
            <h3 className="text-sm">What it would do, for a middling cloud kitchen</h3>
            <dl className="mt-1.5 text-sm">{['May borrow', 'Pays back a day', 'The next funding round brings'].map((name, i) => <div key={name} className="flex items-baseline justify-between gap-3 border-t border-line py-1.5 first:border-0"><dt className="text-muted">{name}</dt><dd className="text-right">{Math.round(then[i]) !== Math.round(was[i]) && <span className="mr-2 text-xs text-muted">now <Money n={was[i]} /></span>}<Money n={then[i]} /></dd></div>)}</dl>
          </div>
        )}
        <Went state={state} />
        <button type="button" className="btn btn-go w-full" disabled={state.busy || !lines.length} onClick={async () => { if (await send('change', lines, 'Changed for everybody.')) setEdit({}) }}>Change it</button>
      </div>
    </Card>
  )
}
function Goods() {
  const { data } = useOutletContext(), [edit, setEdit] = useState({}), [send, state] = useSend(), on = (g) => data.log.find((l) => l.kind === 'goods' && l.what === g && l.to > Date.now())?.x ?? 1
  const lines = Object.entries(edit).filter(([g, x]) => x !== on(g)).map(([what, x]) => ({ kind: 'goods', what, x }))
  return (
    <Card title="What necessary commodities cost">
      <div className="space-y-4">
        <p className="text-sm text-muted">They are what COGS is made of. Prices also go up and down by up to 12% by themselves: the number behind each name is today's price, 100 is usual.</p>
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-1">{GOODS.map((g) => <Range key={g.id} label={<span className="flex items-center gap-2"><Icon name={g.icon} size={17} className="text-muted" />{g.name}<span className="tnum text-muted">{Math.round(data.env.goods[g.id] * 100)}</span></span>} value={edit[g.id] ?? on(g.id)} say={(v) => (v === 1 ? 'As usual' : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`)} min={LIMITS.goods[0]} max={LIMITS.goods[1]} step={0.05} usual={1} onChange={(v) => setEdit((e) => ({ ...e, [g.id]: Math.round(v * 100) / 100 }))} />)}</div>
        {lines.length > 0 && <Effect lines={lines} />}
        <Went state={state} />
        <button type="button" className="btn btn-go w-full" disabled={state.busy || !lines.length} onClick={async () => { if (await send('change', lines, 'The new prices count from now on.')) setEdit({}) }}>Change the prices</button>
      </div>
    </Card>
  )
}
const GIFTS = [['boost', 'Everything doubles', 'for ten minutes'], ['festival', 'Half as many customers again', 'for a day in the game'], ['cash', 'Cash', 'an hour of their gross profit']]
export function Present({ id, name }) {
  const [kind, setKind] = useState('boost'), [text, setText] = useState(''), [send, state] = useSend()
  return (
    <div className="space-y-4">
      <ul className="space-y-1.5">{GIFTS.map(([k, title, more]) => <li key={k}><button type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-line-strong px-3 py-1.5 text-left text-sm text-soft transition-colors hover:text-ink aria-pressed:border-go aria-pressed:text-ink"><Icon name={{ boost: 'bolt', festival: 'lamp', cash: 'bills' }[k]} size={18} className={kind === k ? 'text-go' : 'text-muted'} />{title}<span className="ml-auto text-right text-[0.8125rem] text-muted">{more}</span></button></li>)}</ul>
      <Field label="A few words to go with it" as="textarea" rows={2} maxLength={140} value={text} onChange={(e) => setText(e.target.value)} hint="They read it in a letter from the startsy team." />
      <Went state={state} />
      <button type="button" className={`btn w-full ${id ? 'btn-quiet' : 'btn-go'}`} disabled={state.busy || text.trim().length < 3} onClick={async () => { if (await send('present', { kind, text: text.trim(), ...(id && { id }) }, id ? `It is on its way to ${name}.` : 'It is on its way to everybody.')) setText('') }}>{id ? 'Send it' : 'Send it to everybody'}</button>
    </div>
  )
}
function Presents() {
  const { data } = useOutletContext()
  return (
    <>
      <Card title="A present for everybody"><Present /></Card>
      {data.presents.length > 0 && <Card title="Sent before"><ul className="space-y-2 text-sm">{[...data.presents].reverse().map((p) => <li key={p.id} className="flex items-start gap-2.5"><Icon name="gift" size={18} className="mt-0.5 text-muted" /><span className="min-w-0 flex-1 text-soft">{GIFTS.find(([k]) => k === p.kind)[1]}: “{p.text}”</span><span className="shrink-0 text-xs text-muted">{ago(p.at)}</span></li>)}</ul></Card>}
    </>
  )
}

const PARTS = [['calamity', 'Calamities', Calamities], ['want', 'Willingness to buy', Willing], ['issue', 'Issues', Issues], ['bank', 'Banks', Banks], ['goods', 'Commodities', Goods], ['present', 'Presents', Presents]]
export default function Control() {
  const [q, setQ] = useSearchParams(), [part, , Part] = PARTS.find(([k]) => k === q.get('part')) || PARTS[0]
  return (
    <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="What to change">{PARTS.map(([k, name]) => <button key={k} type="button" className="chip" aria-pressed={k === part} onClick={() => { const next = new URLSearchParams(q); next.set('part', k); setQ(next, { replace: true }) }}>{name}</button>)}</div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><div key={part} className="space-y-4"><Part /></div><OnNow /></div>
    </>
  )
}

// ---- what is on, and what was -----------------------------------------------------------------------------------------------------------------------------------
export function OnNow() { // everything that isn't as usual at the moment, each with the way to end it
  const { data } = useOutletContext(), [send, state] = useSend(), now = Date.now(), list = [...data.env.now, ...data.log.filter((l) => l.to > now && KEEPS.includes(l.kind))]
  return (
    <Card title="On at the moment">
      {list.length === 0 && <p className="text-sm text-muted">Everything is as usual: no calamity, no change of yours.</p>}
      <ul className="space-y-3">{list.map((l) => (
        <li key={l.id} className="flex items-start gap-2.5 text-sm">
          <Icon name={iconOf(l)} size={18} className={`mt-0.5 ${l.kind === 'calamity' ? (CALAMITY[l.what].good ? 'text-gold' : 'text-alert') : 'text-muted'}`} />
          <span className="min-w-0 flex-1 text-soft">{inWords(l)}<span className="block text-xs text-muted">{l.to >= FOREVER ? 'Until you change it' : `${real((l.to - now) / 1000)} left`}{l.id.startsWith('wild') && ', came by itself'}</span></span>
          <button type="button" className="shrink-0 text-go hover:underline disabled:opacity-50" disabled={state.busy} onClick={() => send(`change/${l.id}/end`, {}, '')}>End it</button>
        </li>
      ))}</ul>
      <FormError>{state.error}</FormError>
    </Card>
  )
}
export function Log() {
  const { data } = useOutletContext(), [send, state] = useSend(), now = Date.now()
  return (
    <Card title="What you changed">
      {data.log.length === 0 && <p className="text-sm text-muted">Nothing yet. Every change you make shows up here for two weeks, and what is still on can be taken back.</p>}
      <ul className="divide-y divide-line">{data.log.map((l) => (
        <li key={l.id} className="flex items-start gap-2.5 py-2.5 text-sm first:pt-0 last:pb-0">
          <Icon name={iconOf(l)} size={18} className="mt-0.5 text-muted" />
          <span className="min-w-0 flex-1"><span className="text-soft">{inWords(l)}</span><span className="block text-xs text-muted">{when(l.from)}{l.to <= now ? `, over ${ago(l.to)}` : ''}</span></span>
          {l.to > now && l.kind !== 'stop' && <button type="button" className="shrink-0 text-go hover:underline disabled:opacity-50" disabled={state.busy} onClick={() => send(`change/${l.id}/end`, {}, '')}>Take it back</button>}
        </li>
      ))}</ul>
      <FormError>{state.error}</FormError>
    </Card>
  )
}
