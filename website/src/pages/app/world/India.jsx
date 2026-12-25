// /world/india (docs/WORLD.md): everybody in one picture, one small square for each of the 5,000 people. No borders.
// Drag, pinch or use the buttons to look closer; tap somebody and the place they live in lights up. The list does the same.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus } from 'lucide-react'
import { useNewDay } from '../../../lib/live'
import { PLACE_KINDS, getLights, many } from '../../../lib/world'
import { drawIndia } from '../../../lib/world-art'
import { ErrorState, Stuck, useLoad, useTitle } from '../../../components/ui'
import { RowLink, Small } from '../../../components/world/parts'
import { Top } from './Team'

const START = { zoom: 1, dx: 0, dy: 0 }
const buying = (n) => `${n.toLocaleString('en-IN')} ${n === 1 ? 'buys' : 'buy'} from you`
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function India() {
  useTitle('All of India')
  const { data, error, retry } = useLoad('/world')
  const [lights, setLights] = useState(null)
  const [fail, setFail] = useState(null)
  const [list, setList] = useState(false)
  const [here, setHere] = useState(null)
  const load = useCallback(() => getLights().then((l) => { setLights(l); setFail(null) }, setFail), [])
  useEffect(() => { load() }, [load])
  useNewDay(load, '/world/lights')
  const places = data?.places
  const count = useMemo(() => { // per place: people, your customers, startups
    const c = new Map(places?.map((p) => [p.id, { people: 0, mine: 0, met: 0, shops: [] }]))
    if (!lights || !places) return c
    for (const p of lights.people) { const x = c.get(p.place); if (!x) continue; x.people++; const s = lights.states.get(p.id); if (s === 2) x.mine++; else if (s === 1) x.met++ }
    for (const s of lights.shops) c.get(s.placeId)?.shops.push(s)
    return c
  }, [lights, places])
  if ((error && !data) || (fail && !lights)) return <ErrorState error={error || fail} onRetry={() => { retry(); load() }} />
  const place = here != null && places?.find((p) => p.id === here)
  const x = place && count.get(here)
  const all = [...count.values()].reduce((s, c) => ({ mine: s.mine + c.mine, met: s.met + c.met }), { mine: 0, met: 0 })
  return (
    <>
      <div className="relative">
        <Top title="All of India">{many(lights?.people.length || 5000, 'person', 'people')}, {many(places?.length || 46, 'place')}</Top>
        <div className="absolute right-4 top-1/2 flex -translate-y-1/2 gap-1.5" role="group" aria-label="Show as">
          <button type="button" className="chip" aria-pressed={!list} onClick={() => setList(false)}>Map</button>
          <button type="button" className="chip" aria-pressed={list} onClick={() => setList(true)}>List</button>
        </div>
      </div>
      {list ? (
        <>
          {PLACE_KINDS.map(([kind, title]) => (
            <section key={kind} className="border-b border-line pb-3 pt-5">
              <h2 className="px-4 font-display text-lg">{title}</h2>
              <ul>
                {places?.filter((p) => p.kind === kind).map((p) => {
                  const c = count.get(p.id)
                  return <li key={p.id}><RowLink to={`/world?town=${p.id}`} title={p.name} right={c.mine > 0 && <span className="tnum text-sm text-go">{buying(c.mine)}</span>}>{c.shops.length ? many(c.shops.length, 'startup') : 'No startup yet'}</RowLink></li>
                })}
              </ul>
            </section>
          ))}
          <Small />
        </>
      ) : !lights || !places ? <div className="skel m-4 h-[calc(100dvh-220px)]" aria-busy="true" aria-label="Loading the map"><Stuck /></div> : (
        <Lights lights={lights} places={places} town={data.town?.place.id} here={here} onPick={setHere}>
          {place ? (
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg leading-tight">{place.name}</p>
                <p className="tnum text-sm text-muted">{many(x.people, 'person', 'people')}, {x.shops.length ? many(x.shops.length, 'startup') : 'no startup yet'}{x.mine ? <span className="text-go">, {buying(x.mine)}</span> : ''}</p>
              </div>
              <Link to={`/world?town=${place.id}`} className="btn btn-go shrink-0">Go there</Link>
            </div>
          ) : (
            <p className="tnum flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-soft">
              {all.mine || all.met ? <>{all.mine > 0 && <Dot3 cls="bg-go">{buying(all.mine)}</Dot3>}{all.met > 0 && <Dot3 cls="bg-ink">{all.met} you have met</Dot3>}</> : 'Every square is a person. Tap one to see where they live.'}
            </p>
          )}
        </Lights>
      )}
    </>
  )
}
const Dot3 = ({ cls, children }) => <span className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-2 ${cls}`} />{children}</span>

function Lights({ lights, places, town, here, onPick, children }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const at = useRef(null) // where a place is drawn, from the last drawing
  const fingers = useRef(new Map())
  const moved = useRef(0)
  const run = useRef(0)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [look, setLook] = useState(START)
  const [lit, setLit] = useState(() => (still() ? 1 : 0)) // the lights come on once
  const [labels, setLabels] = useState([])

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (still()) return
    const t0 = performance.now()
    let id = requestAnimationFrame(function step(t) { const k = Math.min(1, (t - t0) / 900); setLit(k); if (k < 1) id = requestAnimationFrame(step) })
    return () => cancelAnimationFrame(id)
  }, [])

  const hold = useCallback(({ zoom, dx, dy }) => { // never lose India out of sight
    const z = Math.min(9, Math.max(1, zoom))
    const far = (side) => (side / 2) * (1 - 1 / z)
    return { zoom: z, dx: Math.max(-far(size.w), Math.min(far(size.w), dx)), dy: Math.max(-far(size.h), Math.min(far(size.h), dy)) }
  }, [size])
  // Zoom so that the point under the finger stays where it is.
  const closer = useCallback((o, by, x = size.w / 2, y = size.h / 2) => {
    const z = Math.min(9, Math.max(1, o.zoom * by))
    const px = x - size.w / 2
    const py = y - size.h / 2
    return hold({ zoom: z, dx: o.dx + px / z - px / o.zoom, dy: o.dy + py / z - py / o.zoom })
  }, [size, hold])
  const glide = (to) => { // a short move to somewhere
    cancelAnimationFrame(run.current)
    if (still()) return setLook(to)
    const from = look
    const t0 = performance.now()
    run.current = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - t0) / 280)
      const e = 1 - (1 - k) ** 4
      setLook({ zoom: from.zoom + (to.zoom - from.zoom) * e, dx: from.dx + (to.dx - from.dx) * e, dy: from.dy + (to.dy - from.dy) * e })
      if (k < 1) run.current = requestAnimationFrame(step)
    })
  }
  useEffect(() => () => cancelAnimationFrame(run.current), [])
  useEffect(() => { // the wheel zooms (React's own wheel event can't stop the page from scrolling)
    const el = canvas.current
    const wheel = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(); setLook((o) => closer(o, Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top)) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [closer])

  useLayoutEffect(() => {
    if (!size.w) return
    const dpr = window.devicePixelRatio || 1
    const grow = Math.sqrt(look.zoom)
    const f = drawIndia(canvas.current, lights.people, {
      scale: dpr, pad: 14, ...look,
      colour: (p) => {
        if (lit < 1 && ((p.id * 7919) % 1000) / 1000 > lit) return null
        const s = lights.states.get(p.id)
        if (s === 2) return { c: '#00de62', top: 2 }
        if (s === 3) return { c: '#f26d6d', hollow: true, top: 2 }
        if (s === 1) return { c: '#ffffff', top: 1 }
        return here == null ? '#8a8f8f' : p.place === here ? { c: '#d6dada', top: 1 } : '#474c4c'
      },
      size: (p) => (lights.states.has(p.id) ? 3 : 1.7) * grow,
    })
    at.current = f
    // Names, the important ones first; one that would cover another waits until you look closer.
    const shops = new Set(lights.shops.map((s) => s.placeId))
    const weight = (p) => (p.id === here ? 9 : p.id === town ? 8 : shops.has(p.id) ? 6 : { M: 5, C: 3, T: 2, V: 1 }[p.kind])
    const boxes = []
    const out = []
    for (const p of [...places].sort((a, b) => weight(b) - weight(a))) {
      if (p.kind === 'V' && p.id !== here && look.zoom < 2) continue
      const [x, y] = f(p)
      const w = p.name.length * 6.4 + 12
      const b = [x + 5, y - 9, x + 5 + w, y + 9]
      if (b[0] < 0 || b[2] > size.w || b[1] < 0 || b[3] > size.h - 74) continue
      if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] + 2 && b[3] > o[1] - 2)) continue
      boxes.push(b)
      out.push({ id: p.id, name: p.name, x: b[0], y, strong: p.id === here || p.id === town || shops.has(p.id) })
    }
    setLabels(out)
  }, [lights, places, look, size, here, town, lit])

  const point = (e) => { const r = canvas.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const down = (e) => { cancelAnimationFrame(run.current); canvas.current.setPointerCapture(e.pointerId); if (!fingers.current.size) moved.current = 0; fingers.current.set(e.pointerId, point(e)) }
  const move = (e) => {
    const old = fingers.current.get(e.pointerId)
    if (!old) return
    const now = point(e)
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    moved.current += Math.abs(now.x - old.x) + Math.abs(now.y - old.y)
    fingers.current.set(e.pointerId, now)
    if (other) {
      const by = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y))
      setLook((o) => closer(o, by, (now.x + other.x) / 2, (now.y + other.y) / 2))
    } else setLook((o) => hold({ ...o, dx: o.dx + (now.x - old.x) / o.zoom, dy: o.dy + (now.y - old.y) / o.zoom }))
  }
  const up = (e) => {
    const was = fingers.current.get(e.pointerId)
    fingers.current.delete(e.pointerId)
    if (!was || moved.current > 8 || fingers.current.size || e.type === 'pointercancel') return
    let best = null
    for (const p of lights.people) { const [x, y] = at.current(p); const d = Math.hypot(x - was.x, y - was.y); if (d < (best?.d ?? 26)) best = { d, place: p.place } }
    onPick(best ? best.place : null)
  }
  const chosen = (id) => { // a name was pressed: light it up and come a little closer
    onPick(id)
    const [x, y] = at.current(places.find((p) => p.id === id))
    const z = Math.max(look.zoom, 2.4)
    glide(hold({ zoom: z, dx: look.dx - (x - size.w / 2) / look.zoom, dy: look.dy - (y - size.h / 2) / look.zoom }))
  }
  return (
    <div ref={box} className="relative h-[calc(100dvh-176px)] min-h-96 overflow-hidden lg:h-[calc(100dvh-64px)]">
      <canvas ref={canvas} width={Math.round(size.w * (window.devicePixelRatio || 1)) || 1} height={Math.round(size.h * (window.devicePixelRatio || 1)) || 1} role="img" aria-label="A map of India made of 5,000 people. Use the list for the same without the picture."
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: size.w, height: size.h }} className="block cursor-grab touch-none active:cursor-grabbing" />
      {labels.map((l) => (
        <button key={l.id} type="button" onClick={() => chosen(l.id)} style={{ transform: `translate(${l.x}px, ${l.y}px) translateY(-50%)` }}
          className={`absolute left-0 top-0 whitespace-nowrap rounded px-1 text-[11px] leading-[18px] before:absolute before:-inset-2 hover:text-ink ${l.strong ? 'bg-night/80 font-medium text-ink' : 'bg-night/60 text-soft'}`}>{l.name}</button>
      ))}
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-lg border border-line-strong bg-surface">
        <button type="button" aria-label="Closer" disabled={look.zoom >= 9} onClick={() => glide(closer(look, 1.8))} className="grid size-11 place-items-center text-soft hover:bg-raised hover:text-ink disabled:text-muted/50"><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Further away" disabled={look.zoom <= 1} onClick={() => glide(closer(look, 1 / 1.8))} className="grid size-11 place-items-center border-t border-line-strong text-soft hover:bg-raised hover:text-ink disabled:text-muted/50"><Minus size={18} aria-hidden="true" /></button>
      </div>
      <div className="absolute inset-x-3 bottom-3 rounded-xl border border-line-strong bg-surface px-3 py-3" aria-live="polite">{children}</div>
    </div>
  )
}
