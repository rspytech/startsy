// startsy world on top of the Community (docs/WORLD.md): your town as a small model that stands out of its card, what just
// happened there and one button. Whoever doesn't play yet sees a sample town and "Play". Until the server has answered:
// empty streets and grey lines, then the houses rise.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useNewDay } from '../lib/live'
import { SAMPLE, lookNow, many, useWidth } from '../lib/world'
import Town from './world/Town'
import { useLoad } from './ui'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
let risen = false // the town rises out of the card once a visit, not every time you come back to this page

export default function WorldCard() {
  const { data: d, loading, error, retry } = useLoad('/world/card')
  useNewDay(retry, '/world/card')
  const box = useRef(null)
  const width = useWidth(box)
  const wide = width >= 560
  const known = !loading || Boolean(d) || Boolean(error)
  const ready = known && width > 0
  const [t, setT] = useState(() => (risen || still() ? 1 : 0))
  useEffect(() => {
    if (!ready || risen) return
    const t0 = performance.now()
    let id = requestAnimationFrame(function step(now) { const k = Math.min(1, (now - t0) / 1100); setT(k); if (k < 1) id = requestAnimationFrame(step); else risen = true })
    return () => cancelAnimationFrame(id)
  }, [ready])
  const rise = useMemo(() => (!known ? () => 0 : t === 1 ? null : (far) => { const k = Math.min(1, Math.max(0, t * 2.75 - far * 0.26)); return 1 - (1 - k) ** 3 }), [t, known]) // from the crossing outwards

  const town = d?.playing && d.town ? d.town : SAMPLE
  const mine = d?.mine
  const line = !d?.playing
    ? '5,000 people live here. Open a startup and find out whether they really want it.'
    : d.job ? `Under way: ${d.job.title}. ${d.job.daysLeft > 0 ? `${many(d.job.daysLeft, 'day')} to go.` : 'It ends today.'}`
      : d.news?.[0]?.text || 'Quiet today. Go and ask somebody what is missing.'
  const small = !d?.playing ? d?.players > 1 && `${many(d.players, 'member')} already play` : [d.date && `${d.date} in ${town.place.name}`, mine && (mine.launched ? many(mine.customers, 'customer') : 'not open yet')].filter(Boolean).join(' · ')
  // On a phone the town rises from behind the card; from 560 px on it stands on the card's right side, over its top edge.
  return (
    <section ref={box} aria-labelledby="world-title" className="border-b border-line px-4 pb-5 pt-2">
      <div className={`group relative ${wide ? 'flex items-end' : ''}`}>
        {wide && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-48 rounded-xl border border-line-strong bg-surface transition-colors group-hover:border-white/25" />}
        <div className={`relative ${wide ? 'order-2 mb-1.5 w-[352px] shrink-0' : '-mx-4'}`}>
          {width > 0 ? <Town town={town} look={d?.playing ? lookNow() : ''} slab={7} cut={10.5} artHeight={wide ? 308 : 246} oy={184} rise={rise} /> : <div className="h-[246px]" />}
        </div>
        <div className={`relative flex flex-col items-start ${wide ? 'h-48 min-w-0 flex-1 justify-center pl-5' : 'rounded-xl border border-line-strong bg-surface p-4'}`}>
          <h2 id="world-title" className="max-w-full truncate font-display text-xl leading-tight text-ink">{mine ? mine.name : 'startsy world'}</h2>
          {!known ? <div aria-busy="true" className="w-full"><div className="skel mt-2 h-4 w-40" /><div className="skel mt-3 h-4 w-full max-w-64" /><div className={`skel mt-5 h-11 !rounded-full ${wide ? 'w-36' : 'w-full'}`} /></div> : (
            <>
              {small && <p className="tnum mt-0.5 text-sm text-muted">{small}</p>}
              <p className={`mt-1.5 text-soft ${wide ? 'line-clamp-2' : 'line-clamp-3'}`}>{line}</p>
              <Link to="/world" data-cta="world_home" className={`btn btn-go mt-4 ${wide ? 'px-7' : 'w-full'}`}>{d?.playing ? 'Open the world' : 'Play'}</Link>
            </>
          )}
        </div>
        <Link to="/world" tabIndex={-1} aria-hidden="true" data-cta="world_home" className="absolute inset-x-0 top-0 h-[246px]" />
      </div>
    </section>
  )
}
