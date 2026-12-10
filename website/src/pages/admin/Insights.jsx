// /admin/insights: how people find startsy.in, where they stop on the way to joining, what new members do first,
// who comes back, and what goes wrong for them. Numbers come from GET /admin/insights (web-backend/src/services/insights.js).
// Charts are plain SVG in the site's own colours: one main chart (day by day), everything else is lists and tables.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, TrendingDown } from 'lucide-react'
import { api } from '../../lib/api'
import { timeAgo } from '../../lib/format'
import { ErrorState, Spinner, useLoad } from '../../components/ui'

const RANGES = [7, 30, 90]
const fmt = (x) => (x == null ? '–' : Number(x).toLocaleString('en-IN'))
const pctText = (x) => (x == null ? '–' : `${x}%`)
const secs = (s) => (s == null ? '–' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`)
const shortDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function Section({ title, sub, children, className = '' }) {
  return (
    <section className={`border-b border-line px-4 py-6 ${className}`}>
      <h2 className="font-display text-lg text-ink">{title}</h2>
      {sub && <p className="mt-1 max-w-prose text-sm text-muted">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

// ---------- headline numbers ----------
function Delta({ n, prev, days, points = false }) {
  if (n == null || prev == null || (!points && !prev)) return <p className="mt-1 text-xs text-muted">No earlier period to compare</p>
  const diff = points ? Math.round((n - prev) * 10) / 10 : Math.round(((n - prev) / prev) * 100)
  if (!diff) return <p className="mt-1 text-xs text-muted">Same as the previous {days} days</p>
  const up = diff > 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <p className="mt-1 text-xs text-muted">
      <span className={`inline-flex items-center gap-0.5 ${up ? 'text-go' : 'text-alert'}`}><Icon size={14} aria-hidden="true" />{up ? '+' : '−'}{Math.abs(diff)}{points ? ' pts' : '%'}</span>{' '}
      vs previous {days} days
    </p>
  )
}

function StatCard({ label, value, children }) {
  return (
    <div className="rounded-xl border border-line-strong bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-medium leading-none text-ink">{value}</p>
      {children}
    </div>
  )
}

// ---------- the one main chart: a day-by-day line ----------
const METRICS = [['visitors', 'Visitors'], ['signups', 'Sign-ups'], ['activeMembers', 'Active members'], ['posts', 'Posts']]

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, v)))
  const f = v / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p
}

function DailyChart({ daily }) {
  const [metric, setMetric] = useState('visitors')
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
        {label} per day ·{' '}
        {/* the same person on two days counts twice, so people-counts get an average, not a total */}
        {metric === 'visitors' || metric === 'activeMembers'
          ? <>about <span className="tnum text-soft">{fmt(Math.round(total / (values.length || 1)))}</span> a day</>
          : <><span className="tnum text-soft">{fmt(total)}</span> in total</>}
      </p>
      <div ref={box} className="relative mt-2 touch-pan-y" onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)}>
        <svg width={w} height={H + AXIS} role="group" tabIndex={0} onKeyDown={key} onBlur={() => setAt(null)}
          aria-label={`${label} per day. Use the left and right arrow keys to read each day.`} className="block overflow-visible focus-visible:outline-none">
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
          <div role="status" className="pointer-events-none absolute top-0 z-10 w-44 rounded-lg border border-line-strong bg-raised px-3 py-2 text-sm"
            style={{ left: Math.min(Math.max(0, x(at) - 88), w - 176) }}>
            <p className="text-xs text-muted">{shortDate(d.date)}</p>
            <p className="tnum mt-0.5 text-lg font-medium text-ink">{fmt(d[metric])} <span className="text-sm font-normal text-soft">{label.toLowerCase()}</span></p>
            {METRICS.filter(([k]) => k !== metric).map(([k, l]) => (
              <p key={k} className="flex justify-between text-xs text-muted"><span>{l}</span><span className="tnum text-soft">{fmt(d[k])}</span></p>
            ))}
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Show the numbers as a table</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-line">
          <table className="tnum w-full text-left text-sm">
            <thead className="sticky top-0 bg-surface text-muted"><tr><th className="px-3 py-2 font-normal">Day</th>{METRICS.map(([k, l]) => <th key={k} className="px-3 py-2 text-right font-normal">{l}</th>)}</tr></thead>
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

function Funnel({ steps }) {
  const top = steps[0]?.n || 0
  const candidates = steps.filter((s, i) => i > 0 && steps[i - 1].n >= 10 && s.ofPrevious != null)
  const worst = candidates.length ? candidates.reduce((a, b) => (b.ofPrevious < a.ofPrevious ? b : a)) : null
  return (
    <ol className="flex flex-col gap-4">
      {steps.map((s, i) => (
        <li key={s.key}>
          {i === 5 && <p className="mb-4 border-t border-line pt-4 text-xs text-muted">From here on, counted from member records</p>}
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
            <span className="text-sm text-soft">{s.label}</span>
            <span className="tnum text-sm text-ink">{fmt(s.n)}{s.ofPrevious != null && <span className="text-muted"> · {pctText(s.ofPrevious)} of the step before</span>}</span>
          </div>
          <div className="mt-1.5"><Bar value={s.n} max={top} thick /></div>
          {worst?.key === s.key && worst.ofPrevious < 70 && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-alert"><TrendingDown size={14} aria-hidden="true" />Biggest drop: {Math.round(100 - s.ofPrevious)}% stop here</p>
          )}
        </li>
      ))}
    </ol>
  )
}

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

function Devices({ devices }) {
  const parts = [['phone', 'Phone', '#00de62'], ['tablet', 'Tablet', '#7c8183'], ['desktop', 'Computer', '#46494b']]
  const total = parts.reduce((a, [k]) => a + devices[k], 0)
  if (!total) return <p className="text-sm text-muted">No visits yet.</p>
  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={parts.map(([k, l]) => `${l} ${Math.round((devices[k] / total) * 100)}%`).join(', ')}>
        {parts.filter(([k]) => devices[k]).map(([k, , c]) => <span key={k} style={{ flexGrow: devices[k], background: c }} />)}
      </div>
      <ul className="mt-3 flex flex-col gap-1.5 text-sm">
        {parts.map(([k, l, c]) => (
          <li key={k} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: c }} aria-hidden="true" />
            <span className="text-soft">{l}</span>
            <span className="tnum ml-auto text-ink">{fmt(devices[k])}</span>
            <span className="tnum w-12 text-right text-muted">{Math.round((devices[k] / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- retention ----------
const cell = (v) => (v == null ? null : v === 0 ? ['bg-raised', 'text-muted'] : v < 25 ? ['bg-go/20', 'text-ink'] : v < 50 ? ['bg-go/40', 'text-ink'] : v < 75 ? ['bg-go/60', 'text-on-go'] : ['bg-go/85', 'text-on-go'])

function Retention({ rows }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="tnum w-full min-w-[440px] border-separate border-spacing-0.5 text-center text-sm">
          <thead className="text-muted">
            <tr><th className="px-2 py-1.5 text-left font-normal">Week they joined</th><th className="px-2 py-1.5 font-normal">People</th>{[1, 2, 3, 4].map((k) => <th key={k} className="px-2 py-1.5 font-normal">Week {k}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.week}>
                <td className="px-2 py-1.5 text-left text-soft">{shortDate(r.week)}</td>
                <td className="px-2 py-1.5 text-ink">{fmt(r.joined)}</td>
                {[0, 1, 2, 3].map((k) => {
                  const v = r.joined ? r.weeks[k] : null
                  const c = cell(v)
                  return <td key={k} className={`rounded px-2 py-1.5 ${c ? c.join(' ') : 'text-muted'}`}>{c ? `${v}%` : ''}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        Share of each week's new members who posted, commented, messaged or visited again in a later week:
        {[['bg-raised', '0%'], ['bg-go/20', 'under 25%'], ['bg-go/40', '25–49%'], ['bg-go/60', '50–74%'], ['bg-go/85', '75% or more']].map(([c, l]) => (
          <span key={l} className="inline-flex items-center gap-1"><span className={`size-3 rounded-sm ${c}`} aria-hidden="true" />{l}</span>
        ))}
      </p>
    </div>
  )
}

// ---------- page ----------
export default function Insights() {
  const [days, setDays] = useState(30)
  const { data, error, loading, retry } = useLoad(() => api(`/admin/insights?days=${days}`), [days])
  if (!data && loading) return <div className="flex justify-center py-16"><Spinner label="Loading insights" /></div>
  if (!data && error) return <ErrorState error={error} onRetry={retry} />
  const h = data.headline
  const empty = !h.visitors.n
  const publicCtas = data.ctas.filter((c) => c.area === 'public')
  const memberCtas = data.ctas.filter((c) => c.area === 'member')
  return (
    <div className={`transition-opacity duration-200 ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4">
        <div className="flex gap-1.5" role="group" aria-label="Period">
          {RANGES.map((d) => <button key={d} className="chip !min-h-9" aria-pressed={days === d} onClick={() => setDays(d)}>Last {d} days</button>)}
        </div>
        <p className="flex items-center gap-2 text-sm text-muted">
          <span className={`size-2 rounded-full ${h.liveNow ? 'bg-go' : 'bg-raised'}`} aria-hidden="true" />
          <span className="tnum text-soft">{fmt(h.liveNow)}</span> on the site now
        </p>
      </div>

      {empty && (
        <p className="border-b border-line px-4 py-4 text-sm text-soft">
          No visits counted in this period yet. The visit counter starts the day this version goes live; member numbers
          below are already complete.
        </p>
      )}

      {data.notes.length > 0 && (
        <Section title="What to look at first">
          <ul className="flex flex-col gap-2.5">
            {data.notes.map((n) => <li key={n} className="border-l-2 border-go pl-3 text-soft">{n}</li>)}
          </ul>
        </Section>
      )}

      <div className="grid grid-cols-2 gap-3 border-b border-line px-4 py-6 md:grid-cols-3">
        <StatCard label="Visitors" value={fmt(h.visitors.n)}><Delta {...h.visitors} days={days} /></StatCard>
        <StatCard label="New members" value={fmt(h.signups.n)}><Delta {...h.signups} days={days} /></StatCard>
        <StatCard label="Visitors who joined" value={pctText(h.conversion.n)}><Delta {...h.conversion} days={days} points /></StatCard>
        <StatCard label="Posted in their first week" value={pctText(h.activated.n)}><Delta {...h.activated} days={days} points /></StatCard>
        <StatCard label="Active members" value={fmt(h.activeMembers.n)}><p className="mt-1 text-xs text-muted">Used the site in this period</p></StatCard>
        <StatCard label="All members" value={fmt(h.members.n)}><p className="tnum mt-1 text-xs text-muted">{fmt(h.members.founders)} founders · {fmt(h.members.builders)} builders</p></StatCard>
      </div>

      <Section title="Day by day"><DailyChart daily={data.daily} /></Section>

      <Section title="From visit to member" sub="Each step counts people, not clicks. The first five come from the visit counter, the rest from member records.">
        <Funnel steps={data.funnel} />
      </Section>

      <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
        <Section title="Where visitors come from" sub="The site that sent them, or the link's utm_source. Direct means typed in or opened from an app.">
          <Ranked rows={data.sources.map((s) => ({ key: s.source, label: s.source, value: s.visitors, extra: `${fmt(s.signups)} joined (${pctText(s.conversion)})` }))} empty="No visits yet." />
        </Section>
        <Section title="Devices"><Devices devices={data.devices} /></Section>
      </div>

      <Section title="The home page" sub={`How far people scroll. Half of visitors leave within ${secs(data.landing.medianSeconds)}.`}>
        <ul className="flex flex-col gap-4">
          {data.landing.sections.map((s) => (
            <li key={s.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <span className="text-soft">Saw the {s.label.toLowerCase()}</span>
                <span className="tnum text-ink">{pctText(s.all)} <span className="text-muted">· phones {pctText(s.phone)} · computers {pctText(s.desktop)}</span></span>
              </div>
              <div className="mt-1.5"><Bar value={s.all || 0} /></div>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
        <Section title="Ways in" sub="Presses on each Join and Log in button.">
          <Ranked rows={publicCtas.map((c) => ({ key: c.cta, label: c.label, value: c.clicks }))} empty="No presses yet." />
        </Section>
        <Section title="Inside the Community" sub="Presses on the first-step buttons for new members.">
          <Ranked rows={memberCtas.map((c) => ({ key: c.cta, label: c.label, value: c.clicks }))} empty="No presses yet." />
        </Section>
      </div>

      <Section title="New members' first steps" sub="Of the people who joined in this period and finished their profile.">
        {data.firstSteps.length ? (
          <ul className="flex flex-col gap-4">
            {data.firstSteps.map((s) => (
              <li key={s.label}>
                <div className="flex items-baseline justify-between gap-4 text-sm"><span className="text-soft">{s.label}</span><span className="tnum text-ink">{pctText(s.share)} <span className="text-muted">· {fmt(s.n)}</span></span></div>
                <div className="mt-1.5"><Bar value={s.share || 0} /></div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Nobody joined in this period.</p>}
        <p className="mt-5 text-sm text-soft">
          <span className="tnum text-ink">{fmt(data.composer.opened)}</span> members opened the post box;{' '}
          <span className="tnum text-ink">{fmt(data.composer.posted)}</span> of them posted ({pctText(data.composer.share)}).
        </p>
      </Section>

      <Section title="Who comes back" sub="Members grouped by the week they joined (last 8 weeks).">
        <Retention rows={data.retention} />
      </Section>

      <Section title="What members do" sub={`Counts for this period and the ${days} days before it.`}>
        <div className="overflow-x-auto">
          <table className="tnum w-full min-w-[420px] text-sm">
            <thead className="text-muted"><tr className="text-right"><th className="py-2 text-left font-normal">Feature</th><th className="py-2 font-normal">This period</th><th className="py-2 font-normal">Before</th><th className="py-2 font-normal">Per active member</th></tr></thead>
            <tbody>
              {data.features.map((f) => (
                <tr key={f.label} className="border-t border-line text-right">
                  <td className="py-2 text-left text-soft">{f.label}</td><td className="py-2 text-ink">{fmt(f.n)}</td><td className="py-2 text-muted">{fmt(f.prev)}</td><td className="py-2 text-muted">{fmt(f.perActiveMember)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Pages" sub="Most opened pages. Time is how long half of the visits stayed on the page, while it was on screen.">
        {data.pages.length ? (
          <div className="overflow-x-auto">
            <table className="tnum w-full min-w-[420px] text-sm">
              <thead className="text-muted"><tr className="text-right"><th className="py-2 text-left font-normal">Page</th><th className="py-2 font-normal">Views</th><th className="py-2 font-normal">Visitors</th><th className="py-2 font-normal">Time on page</th></tr></thead>
              <tbody>
                {data.pages.map((p) => (
                  <tr key={p.path} className="border-t border-line text-right">
                    <td className="py-2 text-left font-mono text-xs text-soft">{p.path}</td><td className="py-2 text-ink">{fmt(p.views)}</td><td className="py-2 text-muted">{fmt(p.visitors)}</td><td className="py-2 text-muted">{secs(p.medianSeconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-muted">No visits yet.</p>}
      </Section>

      <Section title="What went wrong for people" sub="Error messages people saw on the site, most frequent first.">
        {data.problems.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {data.problems.map((p) => (
              <li key={p.message} className="py-3 first:pt-0">
                <p className="text-ink">{p.message}</p>
                <p className="tnum mt-0.5 text-xs text-muted">{fmt(p.times)} times · {fmt(p.people)} people · {p.pages.join(', ')} · last {timeAgo(p.last)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">No errors seen in this period.</p>}
      </Section>

      <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
        <Section title="Waiting for a reply" sub="Recent posts and questions with no comment yet.">
          {data.waiting.length ? (
            <ul className="flex flex-col gap-1">
              {data.waiting.map((p) => (
                <li key={p.id}><Link to={`/post/${p.id}`} className="-mx-2 block rounded-lg px-2 py-2 hover:bg-surface"><span className="block text-xs text-muted">{p.type === 'question' ? 'Question' : 'Post'} · {timeAgo(p.createdAt)}</span><span className="line-clamp-2 text-soft">{p.text}</span></Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Everything recent has a reply.</p>}
        </Section>
        <Section title="Posts that started conversations" sub="Most comments in this period.">
          {data.topPosts.length ? (
            <ul className="flex flex-col gap-1">
              {data.topPosts.map((p) => (
                <li key={p.id}><Link to={`/post/${p.id}`} className="-mx-2 block rounded-lg px-2 py-2 hover:bg-surface"><span className="tnum block text-xs text-muted">{fmt(p.comments)} {p.comments === 1 ? 'comment' : 'comments'} · {fmt(p.upvotes)} {p.upvotes === 1 ? 'upvote' : 'upvotes'}</span><span className="line-clamp-2 text-soft">{p.text}</span></Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">No posts in this period.</p>}
        </Section>
      </div>

      <p className="px-4 pt-6 text-xs text-muted">
        How this is counted: startsy.in counts visits itself (no outside analytics). A visitor is one browser, kept as a
        random number in that browser; no IP addresses or cookies from other companies. Visit records are deleted after
        90 days. Browsers that ask not to be tracked, and your own visits, are not counted. Days follow India time.
      </p>
    </div>
  )
}
