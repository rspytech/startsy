// /admin/insights: a dashboard of numbers and charts, no notes. How many people opened the home page, scrolled to
// the end, pressed Join or Log in, how many members there are and how many of them did something.
// Numbers come from GET /admin/insights (`dash` in web-backend/src/services/insights.js). Plain SVG, site colours.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../../lib/api'
import { Avatar, ErrorState, Field, FormError, Spinner, useLoad } from '../../components/ui'

const fmt = (x) => (x == null ? '–' : Number(x).toLocaleString('en-IN'))
// A day (2026-12-20) or, when one day is shown, an hour ("14").
const hourOf = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
const shortDate = (d) => d.length === 2 ? hourOf(Number(d)) : new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function Section({ title, children, className = '' }) {
  return (
    <section className={`border-b border-line px-4 py-6 ${className}`}>
      <h2 className="font-display text-lg text-ink">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

// ---------- headline numbers ----------
const before = (days) => (days === 1 ? 'the day before' : `the previous ${days} days`)
function Delta({ n, prev, days, points = false }) {
  if (n == null || prev == null || (!points && !prev)) return <p className="mt-1 text-xs text-muted">Nothing before to compare</p>
  const diff = points ? Math.round((n - prev) * 10) / 10 : Math.round(((n - prev) / prev) * 100)
  if (!diff) return <p className="mt-1 text-xs text-muted">Same as {before(days)}</p>
  const up = diff > 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <p className="mt-1 text-xs text-muted">
      <span className={`inline-flex items-center gap-0.5 ${up ? 'text-go' : 'text-alert'}`}><Icon size={14} aria-hidden="true" />{up ? '+' : '−'}{Math.abs(diff)}{points ? ' pts' : '%'}</span>{' '}
      vs {before(days)}
    </p>
  )
}

function StatCard({ label, value, children, className = '' }) {
  return (
    <div className={`rounded-xl border border-line-strong bg-surface p-4 ${className}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-medium leading-none text-ink">{value}</p>
      {children}
    </div>
  )
}

// ---------- the one main chart: a day-by-day line ----------
const METRICS = [['opened', 'Opened the home page'], ['bottom', 'Scrolled to the end'], ['pressed', 'Pressed Join or Log in'], ['active', 'Active members']]

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, v)))
  const f = v / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p
}

function DailyChart({ daily, hourly }) {
  const each = hourly ? 'hour' : 'day'
  const [metric, setMetric] = useState('opened')
  const [at, setAt] = useState(null)
  const box = useRef(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const H = 200, L = 36, R = 44, T = 12, AXIS = 28
  const values = daily.map((d) => d[metric])
  const max = niceMax(Math.max(1, ...values))
  const ticks = [0, max / 2, max].filter(Number.isInteger)
  const step = daily.length > 1 ? (w - L - R) / (daily.length - 1) : 0
  const x = (i) => L + i * step
  const y = (v) => T + (1 - v / max) * (H - T)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const area = `${line}L${x(values.length - 1)},${H}L${x(0)},${H}Z`
  const last = values.length - 1
  const pick = (clientX) => {
    const r = box.current.getBoundingClientRect()
    setAt(Math.max(0, Math.min(last, Math.round((clientX - r.left - L) / (step || 1)))))
  }
  const key = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    setAt((i) => Math.max(0, Math.min(last, (i ?? last) + (e.key === 'ArrowRight' ? 1 : -1))))
  }
  const label = METRICS.find((m) => m[0] === metric)[1]
  const total = values.reduce((a, b) => a + b, 0)
  const d = at != null ? daily[at] : null
  const xLabels = [0, Math.floor(last / 2), last].filter((v, i, a) => a.indexOf(v) === i)
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Show">
        {METRICS.map(([k, l]) => <button key={k} className="chip !min-h-9" aria-pressed={metric === k} onClick={() => { setMetric(k); setAt(null) }}>{l}</button>)}
      </div>
      <p className="mt-4 text-sm text-muted">
        {label} per {each} ·{' '}
        {/* the same person on two days counts twice, so this is an average or a peak, not a total */}
        {hourly
          ? <>busiest at <span className="text-soft">{total ? shortDate(daily[values.indexOf(Math.max(...values))].date) : '–'}</span></>
          : <>about <span className="tnum text-soft">{fmt(Math.round(total / (values.length || 1)))}</span> a day</>}
      </p>
      <div ref={box} className="relative mt-2 touch-pan-y" onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)}>
        <svg width={w} height={H + AXIS} role="group" tabIndex={0} onKeyDown={key} onBlur={() => setAt(null)}
          aria-label={`${label} per ${each}. Use the left and right arrow keys to read each ${each}.`} className="block overflow-visible focus-visible:outline-none">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.08)" />
              <text x={L - 8} y={y(t)} dy="0.32em" textAnchor="end" className="tnum fill-muted text-[11px]">{fmt(t)}</text>
            </g>
          ))}
          {xLabels.map((i) => (
            <text key={i} x={x(i)} y={H + 18} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'} className="fill-muted text-[11px]">{shortDate(daily[i].date)}</text>
          ))}
          <path d={area} fill="rgb(0 222 98 / 0.1)" />
          <path d={line} fill="none" stroke="#00de62" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(last)} cy={y(values[last])} r={4} fill="#00de62" stroke="#0a0a0a" strokeWidth={2} />
          <text x={x(last) + 8} y={y(values[last])} dy="0.32em" className="tnum fill-soft text-[12px]">{fmt(values[last])}</text>
          {d && (
            <g aria-hidden="true">
              <line x1={x(at)} x2={x(at)} y1={T} y2={H} stroke="rgb(255 255 255 / 0.32)" />
              <circle cx={x(at)} cy={y(values[at])} r={4} fill="#00de62" stroke="#0a0a0a" strokeWidth={2} />
            </g>
          )}
        </svg>
        {d && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 w-56 rounded-lg border border-line-strong bg-raised px-3 py-2 text-sm"
            style={{ left: Math.min(Math.max(0, x(at) - 112), w - 224) }}>
            <p className="text-xs text-muted">{shortDate(d.date)}</p>
            <p className="tnum mt-0.5 text-lg font-medium text-ink">{fmt(d[metric])} <span className="text-sm font-normal text-soft">{label.toLowerCase()}</span></p>
            {METRICS.filter(([k]) => k !== metric).map(([k, l]) => (
              <p key={k} className="flex justify-between gap-3 text-xs text-muted"><span>{l}</span><span className="tnum text-soft">{fmt(d[k])}</span></p>
            ))}
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Show the numbers as a table</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-line">
          <table className="tnum w-full text-left text-sm">
            <thead className="sticky top-0 bg-surface text-muted"><tr><th className="px-3 py-2 font-normal">{hourly ? 'Hour' : 'Day'}</th>{METRICS.map(([k, l]) => <th key={k} className="px-3 py-2 text-right font-normal">{l}</th>)}</tr></thead>
            <tbody>{[...daily].reverse().map((r) => <tr key={r.date} className="border-t border-line"><td className="px-3 py-1.5 text-soft">{shortDate(r.date)}</td>{METRICS.map(([k]) => <td key={k} className="px-3 py-1.5 text-right text-ink">{fmt(r[k])}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  )
}

// ---------- bars ----------
// A thin bar on a quiet track, for "how much of the whole" rows. Square at the start, rounded at the end.
const Bar = ({ value, max = 100, thick = false }) => (
  <div className={`w-full rounded-r bg-raised ${thick ? 'h-3' : 'h-1.5'}`}>
    <div className={`rounded-r bg-go ${thick ? 'h-3' : 'h-1.5'}`} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
  </div>
)

function Ranked({ rows, empty }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>
  const max = Math.max(...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-soft">{r.label}</span>
            <span className="tnum shrink-0 text-ink">{fmt(r.value)}{r.extra && <span className="text-muted"> · {r.extra}</span>}</span>
          </div>
          <div className="mt-1"><Bar value={r.value} max={max} /></div>
        </li>
      ))}
    </ul>
  )
}

// One bar split into parts, with a legend: for shares of a whole (devices, member roles).
const SPLIT_COLOURS = ['#00de62', '#7c8183', '#46494b', '#2a2c2d']
function Split({ parts, empty }) {
  const total = parts.reduce((a, p) => a + p.n, 0)
  if (!total) return <p className="text-sm text-muted">{empty}</p>
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((p.n / total) * 100)}%`).join(', ')}>
        {parts.map((p, i) => p.n > 0 && <span key={p.key} style={{ flexGrow: p.n, background: SPLIT_COLOURS[i] }} />)}
      </div>
      <ul className="mt-3 flex flex-col gap-1.5 text-sm">
        {parts.map((p, i) => (
          <li key={p.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: SPLIT_COLOURS[i] }} aria-hidden="true" />
            <span className="text-soft">{p.label}</span>
            <span className="tnum ml-auto text-ink">{fmt(p.n)}</span>
            <span className="tnum w-12 text-right text-muted">{Math.round((p.n / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// From everyone who came to everyone who joined. Bars are measured against the first row; the % of the home page row
// is of everyone who came, every later % is of the people who opened the home page (pressing Join needs no scrolling).
function Steps({ rows }) {
  const top = rows[0]?.n || 0
  return (
    <ol className="flex flex-col gap-4">
      {rows.map((r, i) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="text-soft">{r.label}</span>
            <span className="tnum text-ink">{fmt(r.n)}{i > 0 && <span className="text-muted"> · {pctOf(r.n, rows[i === 1 ? 0 : 1].n)}</span>}</span>
          </div>
          <div className="mt-1.5"><Bar value={r.n} max={top} thick /></div>
        </li>
      ))}
    </ol>
  )
}

// ---------- page ----------
const pctOf = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–')
const WAY_LABEL = { founder: 'Join as a Founder', builder: 'Join as a Builder', join: 'Join (top menu, phone bar, blog)', login: 'Log in' }
const ACTION_LABEL = { posted: 'Posted', commented: 'Commented', upvoted: 'Upvoted', followed: 'Followed someone', messaged: 'Sent a message', hq: 'Handed in HQ work', world: 'Played startsy world' }

// ---------- which days ----------
const iso = (ms) => new Date(ms + 5.5 * 36e5).toISOString().slice(0, 10) // India's calendar day
const shift = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10)
const longDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })

function Period({ range, setRange, live }) {
  const today = iso(Date.now())
  const oldest = shift(today, -89) // visit records are kept for 90 days
  const [custom, setCustom] = useState(false)
  const [from, setFrom] = useState(shift(today, -6))
  const [to, setTo] = useState(today)
  const one = range.from && range.from === range.to
  const preset = (r) => { setCustom(false); setRange(r) }
  const day = (d) => preset({ from: d, to: d })
  const is = (r) => !custom && range.days === r.days && range.from === r.from && range.to === r.to
  const bad = !from || !to || from > to
  const presets = [['Today', { from: today, to: today }], ['Yesterday', { from: shift(today, -1), to: shift(today, -1) }], ...[7, 30, 90].map((days) => [`Last ${days} days`, { days }])]
  return (
    <div className="border-b border-line px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Period">
          {presets.map(([l, r]) => <button key={l} className="chip !min-h-9" aria-pressed={is(r)} onClick={() => preset(r)}>{l}</button>)}
          <button className="chip !min-h-9" aria-pressed={custom} aria-expanded={custom} onClick={() => setCustom(!custom)}>Pick dates</button>
        </div>
        <p className="flex items-center gap-2 text-sm text-muted">
          <span className={`size-2 rounded-full ${live ? 'bg-go' : 'bg-raised'}`} aria-hidden="true" />
          <span className="tnum text-soft">{fmt(live)}</span> on the site now
        </p>
      </div>
      {custom && (
        <form className="rise mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (!bad) setRange({ from, to }) }}>
          <Field label="From" type="date" min={oldest} max={today} value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
          <Field label="To" type="date" min={oldest} max={today} value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
          <button className="btn btn-go" disabled={bad}>Show</button>
          <p className="w-full text-sm text-muted">{from && to && from > to ? 'The first day must be before the last day.' : 'Pick the same day twice to see that day hour by hour.'}</p>
        </form>
      )}
      <div className="mt-3 flex items-center gap-1 text-soft">
        {one && <button className="grid size-9 place-items-center rounded-full hover:bg-surface disabled:opacity-30" aria-label="Day before" disabled={range.from <= oldest} onClick={() => day(shift(range.from, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>}
        <p aria-live="polite">{range.days ? `The last ${range.days} days` : one ? longDate(range.from) : `${longDate(range.from)} to ${longDate(range.to)}`}</p>
        {one && <button className="grid size-9 place-items-center rounded-full hover:bg-surface disabled:opacity-30" aria-label="Day after" disabled={range.from >= today} onClick={() => day(shift(range.from, 1))}><ChevronRight size={18} aria-hidden="true" /></button>}
      </div>
    </div>
  )
}

// Who did something, busiest first, with what they did.
const DID = { posted: ['post', 'posts'], commented: ['comment', 'comments'], upvoted: ['upvote', 'upvotes'], followed: ['follow', 'follows'], messaged: ['message', 'messages'], hq: ['hand-in', 'hand-ins'], world: ['day in startsy world', 'days in startsy world'] }
function Who({ people }) {
  const [all, setAll] = useState(false)
  if (!people.length) return <p className="text-sm text-muted">Nobody did anything in this period.</p>
  return (
    <>
      <ul>
        {(all ? people : people.slice(0, 8)).map((p) => (
          <li key={p.id} className="border-b border-line last:border-b-0">
            <Link to={`/admin/users/${p.id}`} className="flex items-center gap-3 py-2.5 hover:text-ink">
              <Avatar user={p} size={32} />
              <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                <span className="block truncate text-soft">{p.name || p.username}</span>
                <span className="tnum block text-sm text-muted">{Object.entries(DID).filter(([k]) => p.did[k]).map(([k, w]) => `${fmt(p.did[k])} ${w[p.did[k] === 1 ? 0 : 1]}`).join(', ')}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {people.length > 8 && <button className="btn btn-quiet mt-3" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${people.length}`}</button>}
    </>
  )
}

export default function Insights() {
  const [range, setRange] = useState({ days: 30 })
  const { data: fresh, error, loading, retry } = useLoad(() => api(`/admin/insights?${new URLSearchParams(range)}`), [range])
  // Keep the last numbers on screen (dimmed) while another period loads, or if it fails.
  const shown = useRef(null)
  if (fresh) shown.current = fresh
  const data = shown.current
  if (!data && loading) return <div className="flex justify-center py-16"><Spinner label="Loading insights" /></div>
  if (!data && error) return <ErrorState error={error} onRetry={retry} />
  const d = data.dash
  const m = d.members
  const { days, hourly } = data.range
  return (
    <div className={`transition-opacity duration-200 ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      <Period range={range} setRange={setRange} live={data.headline.liveNow} />
      {error && <div className="px-4 pt-4"><FormError>{error.message}</FormError></div>}

      <div className="grid grid-cols-2 gap-3 border-b border-line px-4 py-6 md:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Opened the home page" value={fmt(d.opened.n)}><Delta {...d.opened} days={days} /></StatCard>
        <StatCard label="Scrolled to the end" value={fmt(d.bottom.n)}><p className="tnum mt-1 text-xs text-muted">{pctOf(d.bottom.n, d.opened.n)} of those who opened it</p></StatCard>
        <StatCard label="Pressed Join or Log in" value={fmt(d.pressed.n)}><Delta {...d.pressed} days={days} /></StatCard>
        <StatCard label="Members" value={fmt(m.n)}><p className="tnum mt-1 text-xs text-muted">+{fmt(d.joined.n)} in {days === 1 ? 'this day' : `these ${days} days`}</p></StatCard>
        <StatCard label="Active members" value={fmt(d.active.n)}><p className="tnum mt-1 text-xs text-muted">{pctOf(d.active.n, m.n)} of all members</p><Delta {...d.active} days={days} /></StatCard>
        <StatCard label="Downloaded the Android app" value={fmt(d.downloads?.n ?? 0)}><p className="tnum mt-1 text-xs text-muted">{fmt(d.downloads?.times ?? 0)} download{d.downloads?.times === 1 ? '' : 's'} in all</p><Delta n={d.downloads?.n} prev={d.downloads?.prev} days={days} /></StatCard>
      </div>

      <Section title={hourly ? 'Hour by hour' : 'Day by day'}><DailyChart key={String(hourly)} daily={d.daily} hourly={hourly} /></Section>

      <Section title="From visit to member">
        <Steps rows={[
          { key: 'visitors', label: 'Came to startsy.in', n: d.visitors.n },
          { key: 'opened', label: 'Opened the home page', n: d.opened.n },
          { key: 'bottom', label: 'Scrolled to the end', n: d.bottom.n },
          { key: 'pressed', label: 'Pressed Join or Log in', n: d.pressed.n },
          { key: 'joined', label: 'Created an account', n: d.joined.n },
        ]} />
      </Section>

      <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
        <Section title="Join and Log in presses">
          <Ranked rows={d.waysIn.map((w) => ({ key: w.key, label: WAY_LABEL[w.key], value: w.n }))} empty="No presses yet." />
        </Section>
        <Section title="Members">
          <Split empty="No members yet." parts={[
            { key: 'founder', label: 'Founders', n: m.founder },
            { key: 'builder', label: 'Builders', n: m.builder },
            { key: 'both', label: 'Founder and builder', n: m.both },
            { key: 'none', label: 'Profile not finished', n: m.noRole },
          ]} />
        </Section>
      </div>

      <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
        <Section title="What active members did">
          <Ranked rows={d.activeBy.map((a) => ({ key: a.key, label: ACTION_LABEL[a.key], value: a.n }))} empty="Nobody did anything yet." />
        </Section>
        <Section title="Where visitors come from">
          <Ranked rows={data.sources.map((x) => ({ key: x.source, label: x.source, value: x.visitors }))} empty="No visits yet." />
        </Section>
      </div>

      <Section title="Who was active"><Who people={d.who} /></Section>

      <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
      <Section title="Your links">
        <Ranked rows={data.links.map((l) => ({ key: l.id, label: l.name, value: l.visitors, extra: `${fmt(l.joined)} joined` }))} empty="None of your links was opened in this period." />
        <Link to="/admin/links" className="btn btn-quiet mt-5">Make or see links</Link>
      </Section>
      <Section title="Devices">
        <Split empty="No visits yet." parts={[
          { key: 'phone', label: 'Phone', n: data.devices.phone },
          { key: 'tablet', label: 'Tablet', n: data.devices.tablet },
          { key: 'desktop', label: 'Computer', n: data.devices.desktop },
        ]} />
      </Section>
      </div>
    </div>
  )
}
