// Small pieces shared by the pages of startsy world: a startup's sign, news, what people say, a 60-day line.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { india } from '../../lib/india'
import { inWords, many, rupees, useWidth } from '../../lib/world'
import { SIGNS, drawIndia } from '../../lib/world-art'
import Face from './Face'

// The startup's sign, the same as on its roof in town. Green is yours.
export function Mark({ mark, mine = false, size = 40 }) {
  const rows = SIGNS[mark] || SIGNS.own
  const w = rows[0].length
  const h = rows.length
  const d = rows.flatMap((r, y) => [...r].map((b, x) => (b === '1' ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className={`grid shrink-0 place-items-center rounded-lg ${mine ? 'bg-go text-on-go' : 'bg-raised text-ink'}`}>
      <svg viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" fill="currentColor" style={{ width: Math.round(size * 0.055) * w || w, height: Math.round(size * 0.055) * h || h }}><path d={d} /></svg>
    </span>
  )
}

// A slider with its value on top. `steps`: only these values (money: 1,000, 2,000, 5,000 ...). `mark`: a small line at this value.
export function Range({ label, value, say = (v) => v, min, max, step = 1, steps, onChange, ends, mark }) {
  const id = useId()
  const list = steps && [...new Set([...steps, value])].sort((a, b) => a - b)
  const on = (e) => { const v = Number(e.target.value); onChange(list ? list[v] : v) }
  const at = (mark - min) / (max - min)
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-[0.8125rem] font-medium text-soft">{label}<span className="tnum font-display text-xl text-ink">{say(value)}</span></label>
      <input id={id} type="range" min={list ? 0 : min} max={list ? list.length - 1 : max} step={list ? 1 : step} value={list ? list.indexOf(value) : value} aria-valuetext={String(say(value))} onChange={on} className="h-11 w-full accent-go" />
      {mark != null && <span aria-hidden="true" className="relative -mt-3 block h-2"><span className="absolute top-0 h-2 w-0.5 -translate-x-1/2 bg-muted" style={{ left: `calc(${at * 100}% + ${(0.5 - at) * 16}px)` }} /></span>}
      {ends && <p className="tnum -mt-1 flex justify-between gap-2 text-xs text-muted">{ends.map((e, i) => <span key={i}>{e}</span>)}</p>}
    </div>
  )
}
// How good something is, in little squares.
export const Steps = ({ n, of }) => <span aria-hidden="true" className="flex gap-0.5">{Array.from({ length: of }, (_, i) => <span key={i} className={`size-2.5 ${i <= n ? 'bg-go' : 'bg-raised'}`} />)}</span>

export const Small = ({ children = 'Game people and game money. Nothing here is real rupees.' }) => <p className="px-4 py-6 text-center text-xs text-muted">{children}</p>

export function Section({ title, right, children, id, className = '' }) {
  return (
    <section id={id} className={`border-b border-line pb-5 pt-6 ${className}`}>
      <div className="flex items-baseline justify-between gap-3 px-4">
        <h2 className="font-display text-lg">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  )
}

// A row that opens another page or a panel.
export function RowLink({ to, onClick, icon: Icon, title, children, right, cta }) {
  const inside = (
    <>
      {Icon && <Icon size={20} className="shrink-0 text-muted" aria-hidden="true" />}
      <span className="min-w-0 flex-1">
        <span className="block text-ink">{title}</span>
        {children && <span className="block text-sm text-muted">{children}</span>}
      </span>
      {right}
      <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
    </>
  )
  const cls = 'flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface'
  return to ? <Link to={to} className={cls} data-cta={cta}>{inside}</Link> : <button type="button" onClick={onClick} className={cls} data-cta={cta}>{inside}</button>
}

export function StartupRow({ s, right }) {
  return (
    <Link to={`/world/s/${s.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface">
      <Mark mark={s.mark} mine={s.isMine} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ink">{s.name}</span>
        <span className="block truncate text-sm text-muted">{s.founder ? `${s.founder.name} · ` : ''}{s.place}{s.online ? ', online' : ''}{s.launched === false ? ' · not open yet' : ''}</span>
      </span>
      {right ?? <span className="tnum shrink-0 text-right text-sm text-soft">{many(s.customers || 0, 'customer')}</span>}
    </Link>
  )
}

const MOOD = { bad: 'left', sad: 'left', good: 'mine' }
export function Street({ lines, onPerson, empty }) {
  if (!lines?.length) return <p className="px-4 pt-3 text-sm text-muted">{empty || 'Nobody is saying much today.'}</p>
  return (
    <ul className="mt-2">
      {lines.map((l, i) => (
        <li key={l.id || i}>
          <button type="button" onClick={() => onPerson(l.who.id)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface">
            <Face who={l.who} state={MOOD[l.mood] || 'met'} mood={MOOD[l.mood] === 'left' ? 'sad' : ''} />
            <span className="min-w-0 flex-1">
              <span className="block text-ink">{l.text}</span>
              <span className="block text-sm text-muted">{l.who.name}, {l.who.age}, {l.who.work}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function News({ items, short = false }) {
  if (!items?.length) return <p className="px-4 pt-3 text-sm text-muted">No news yet. The first startup to open makes it.</p>
  return (
    <ul className="mt-2">
      {items.map((n) => {
        const inside = <><span className="min-w-0 flex-1 text-soft">{n.text}</span><span className="shrink-0 text-xs leading-6 text-muted">{n.date}</span></>
        const cls = `flex items-start gap-3 px-4 ${short ? 'py-1.5' : 'py-2.5'}`
        return <li key={n.id}>{n.startupId ? <Link to={`/world/s/${n.startupId}`} className={`${cls} transition-colors hover:bg-surface`}>{inside}</Link> : <div className={cls}>{inside}</div>}</li>
      })}
    </ul>
  )
}

// India made of people, drawn in the browser; the place you are in is green.
export function LittleIndia({ place, width = 56, many: n = 620, className = '' }) {
  const ref = useRef(null)
  const dots = useMemo(() => india(n), [n])
  const height = Math.round(width * 1.13)
  useEffect(() => { drawIndia(ref.current, dots, { colour: (p) => (p.place === place ? { c: '#00de62', top: 1 } : '#8a8f8f'), size: (p) => (p.place === place ? 1.4 : 0.8), scale: 3, pad: 2 }) }, [dots, place])
  return <canvas ref={ref} width={width * 3} height={height * 3} aria-hidden="true" style={{ width, height }} className={className} />
}

// One line over the last days, with the numbers one switch away: customers, money, sales.
const WHAT = [['customers', 'Customers', (v) => many(v, 'customer')], ['cash', 'Money', inWords], ['income', 'Sales a day', rupees]]
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p }
export function Trend({ rows, only }) {
  const list = WHAT.filter(([k]) => rows[0]?.[k] != null && (!only || only.includes(k)))
  const [what, setWhat] = useState(list[0]?.[0])
  const [at, setAt] = useState(null)
  const box = useRef(null)
  const w = useWidth(box)
  if (rows.length < 2) return <p className="px-4 pt-3 text-sm text-muted">The line starts after two days.</p>
  const say = list.find(([k]) => k === what)[2]
  const H = 120, T = 8, R = 8
  const values = rows.map((r) => r[what])
  const low = Math.min(0, ...values)
  const top = nice(Math.max(1, ...values))
  const x = (i) => (i / (rows.length - 1)) * (w - R)
  const y = (v) => T + (1 - (v - low) / (top - low)) * (H - T)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const last = rows.length - 1
  const pick = (e) => { const r = box.current.getBoundingClientRect(); setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / (w - R)) * last)))) }
  const keys = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setAt((i) => Math.max(0, Math.min(last, (i ?? last) + (e.key === 'ArrowRight' ? 1 : -1)))) } }
  const now = at ?? last
  return (
    <div className="px-4">
      {list.length > 1 && <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Show">{list.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={what === k} onClick={() => { setWhat(k); setAt(null) }}>{l}</button>)}</div>}
      <p className="mt-3 text-sm text-muted" role="status"><span className="tnum text-ink">{say(values[now])}</span> on {rows[now].date}</p>
      <div ref={box} className="mt-1 touch-pan-y" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)}>
        <svg width={w} height={H + 20} tabIndex={0} onKeyDown={keys} onBlur={() => setAt(null)} role="group" aria-label={`${list.find(([k]) => k === what)[1]}, day by day. Left and right arrow keys read each day.`} className="block overflow-visible">
          <line x1={0} x2={w} y1={y(0)} y2={y(0)} stroke="rgb(255 255 255 / 0.14)" />
          <path d={`${line}L${x(last)},${y(0)}L0,${y(0)}Z`} fill="rgb(0 222 98 / 0.1)" />
          <path d={line} fill="none" stroke="#00de62" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {at != null && <line x1={x(at)} x2={x(at)} y1={T} y2={H} stroke="rgb(255 255 255 / 0.32)" />}
          <circle cx={x(now)} cy={y(values[now])} r={4} fill="#00de62" stroke="#0a0a0a" strokeWidth={2} />
          <text x={0} y={H + 16} className="fill-muted text-[11px]">{rows[0].date}</text>
          <text x={w - R} y={H + 16} textAnchor="end" className="fill-muted text-[11px]">{rows[last].date}</text>
        </svg>
      </div>
    </div>
  )
}
