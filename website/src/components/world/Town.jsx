// A town of startsy world as a picture you can use: tap a person to talk, a building to see what it does, a shop to see
// whose it is. Drawn by lib/world-art.js, again twice a second while it is on screen (still with reduced motion).
// `slab`: the town cut out as a model on a clear background, for the Community page and the entry page. A model is shown
// whole, so its pixels get as big as the space allows.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { BUILDING, STATE, crisp, drawYou, fit, useBeat, useWidth } from '../../lib/world'
import { drawTown } from '../../lib/world-art'

const TAG = { fuel: 'Petrol', bank: 'Bank', phone: 'Network', mandi: 'Market', public: 'Hospital' }
const cost = (p) => (p.id === 'bank' ? `${p.price}%` : p.price ? `₹${p.price}` : 'free')

export default function Town({ town, look = '', prices, onPerson, onBuilding, onShop, pop, slab = 0, cut, artHeight, oy, rise, className = '' }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const spots = useRef(null)
  const tick = useRef(1)
  const you = useMemo(() => document.createElement('canvas'), [])
  const [tags, setTags] = useState(null)
  const [ring, setRing] = useState(null) // the person chosen with the arrow keys
  const width = useWidth(box)
  const model = slab ? Math.ceil((cut || slab * 2) * 32) + 8 : 0 // how wide the model is
  const scale = model ? fit(width / model, 2.5) : crisp()
  const W = model ? (width ? model : 0) : Math.ceil(width / scale)
  const H = artHeight || Math.max(236, Math.min(300, Math.floor((window.innerHeight * 0.6) / scale)))
  const people = useMemo(() => town?.people.map(([id, kind, talks]) => ({ id, kind, talks })) || [], [town])
  const active = Boolean(onPerson || onBuilding || onShop)

  const draw = useCallback(() => {
    if (!town || !W || !canvas.current) return null
    drawYou(you, look, { eyes: 'n', blink: tick.current % 9 === 0 })
    spots.current = drawTown(canvas.current, { kind: town.place.kind, seed: town.place.id, festival: town.festival, shops: town.shops, people, you, tick: tick.current, slab, cut, rise, ox: W / 2, oy: oy || Math.round(H * 0.595) })
    return spots.current
  }, [town, people, look, W, H, you, slab, cut, oy, rise])
  useLayoutEffect(() => { const s = draw(); if (s) setTags(s) }, [draw])
  useBeat(box, () => { tick.current++; draw(); if (ring) setRing((r) => ({ ...r, n: tick.current })) })

  // What is under the finger: people first, then shops and buildings.
  const under = (e) => {
    const r = canvas.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / scale
    const y = (e.clientY - r.top) / scale
    let best = null
    const near = (what, id, [a, b], reach) => { const d = Math.hypot(a - x, b - y) / reach; if (d < 1 && !(best?.d <= d)) best = { d, what, id } }
    if (onPerson) spots.current.people.forEach(([id, a, b]) => near('person', id, [a, b], e.nativeEvent.pointerType === 'mouse' ? 8 : 13))
    if (best) return best
    if (onShop) Object.entries(spots.current.shops).forEach(([id, p]) => near('shop', id, [p[0], p[1] + 14], 30))
    if (onBuilding) Object.keys(BUILDING).forEach((id) => spots.current[id] && near('building', id, [spots.current[id][0], spots.current[id][1] + 14], 30))
    return best
  }
  const open = (t) => t && ({ person: onPerson, shop: onShop, building: onBuilding })[t.what]?.(t.what === 'person' ? Number(t.id) : t.id)
  const keys = (e) => {
    const list = [...(spots.current?.people || [])].sort((a, b) => a[1] - b[1])
    if (!onPerson || !list.length) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const i = list.findIndex(([id]) => id === ring?.id)
      setRing({ id: list[(i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length][0], n: 0 })
    } else if ((e.key === 'Enter' || e.key === ' ') && ring) { e.preventDefault(); onPerson(ring.id) }
  }
  useEffect(() => { setRing(null) }, [town?.place.id])

  const at = ring && spots.current?.people.find(([id]) => id === ring.id)
  const chosen = ring && people.find((p) => p.id === ring.id)
  const place = ([x, y], up = 0) => ({ left: Math.min(Math.max(x * scale, 34), width - 34), top: Math.max(y * scale - up, 18) })

  return (
    <div ref={box} className={`relative overflow-hidden ${className}`} style={{ height: H * scale }}>
      <canvas ref={canvas} width={W || 1} height={H} tabIndex={onPerson ? 0 : undefined} role={active ? 'application' : 'img'}
        aria-label={`${town?.place.name || 'Town'}, drawn from above${onPerson ? '. Left and right arrow keys move between people, Enter talks to one.' : '.'}`}
        onClick={active ? (e) => open(under(e)) : undefined}
        onPointerMove={active ? (e) => { if (e.pointerType === 'mouse') canvas.current.style.cursor = under(e) ? 'pointer' : '' } : undefined}
        onKeyDown={keys} onBlur={() => setRing(null)}
        style={{ width: W * scale, height: H * scale, imageRendering: 'pixelated' }} className="mx-auto block max-w-none focus-visible:outline-offset-[-2px]" />
      {at && <span aria-hidden="true" className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 border-2 border-ink" style={{ left: at[1] * scale, top: at[2] * scale }} />}
      {onPerson && <span role="status" className="sr-only">{chosen ? `${STATE[chosen.kind].name}${chosen.talks ? ', has something to say' : ''}` : ''}</span>}
      {tags && prices && Object.keys(TAG).map((id) => {
        const p = prices.find((x) => x.id === id)
        if (!p || !tags[id]) return null
        return (
          <button key={id} type="button" onClick={() => onBuilding(id)} style={place(tags[id], 6)}
            className="tnum absolute flex -translate-x-1/2 -translate-y-full items-center gap-0.5 whitespace-nowrap rounded-md bg-night/85 px-1.5 text-[11px] leading-5 text-soft before:absolute before:-inset-2.5 hover:text-ink">
            {TAG[id]} {p.works <= 0 ? <span className="text-alert">down</span> : p.works < 1 ? <span className="text-alert">slow</span> : cost(p)}
            {p.up !== 0 && p.works > 0 && (p.up > 0 ? <ArrowUp size={11} strokeWidth={3} className="text-alert" aria-label="dearer than usual" /> : <ArrowDown size={11} strokeWidth={3} className="text-go" aria-label="cheaper than usual" />)}
          </button>
        )
      })}
      {tags && onShop && town.shops.filter((s) => tags.shops[s.id]).map((s) => (
        <button key={s.id} type="button" onClick={() => onShop(s.id)} style={place(tags.shops[s.id], 8)}
          className={`absolute max-w-28 -translate-x-1/2 -translate-y-full truncate rounded-md bg-night/85 px-1.5 text-[11px] font-medium leading-5 ${s.mine ? 'text-go' : 'text-ink'}`}>
          {s.name}
        </button>
      ))}
      {pop && tags?.shops[pop.id] && (
        <span key={pop.key} aria-hidden="true" style={place(tags.shops[pop.id], 34)} className="sold pointer-events-none absolute whitespace-nowrap font-display text-lg text-go">{pop.text}</span>
      )}
    </div>
  )
}
