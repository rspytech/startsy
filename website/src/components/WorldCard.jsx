// startsy world on top of the Community: your startup in a piece of its town that stands out of the card, where you are in India and
// one button. Whoever doesn't run one yet sees a cart grow into a headquarters. Until the server has answered: empty streets and grey
// lines, then the houses come out of the ground.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { tierOf } from '../world/art/town'
import { Piece } from '../world/light'
import { useLoad } from './ui'

const NEWCOMER = { hue: 0, icon: 'chai', name: 'Your startup' }
let up = false // the town comes out of the ground once a visit, not every time you come back to this page

function Town({ mine, known, high }) {
  const at = useRef(0) // when the server had answered
  const most = mine ? tierOf(mine.stage) : 5
  const now = (t) => {
    if (known) at.current ||= t
    const gone = known ? t - at.current : 0, k = up ? 1 : Math.min(1, gone / 1.1)
    up = k === 1
    return { up: k, tier: mine ? most : Math.min(5, Math.floor(Math.max(0, gone - 1.5) / 1.5)) }
  }
  return <Piece me={mine || NEWCOMER} city={mine?.city || 'pune'} most={most} high={high} now={now} label={mine ? `${mine.name} in ${mine.where}, drawn from above` : 'A cart in a small town grows into a tower'} />
}

export default function WorldCard() {
  const { data: d, loading, error } = useLoad('/world/card')
  const box = useRef(null)
  const [wide, setWide] = useState(null)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 560)); ro.observe(box.current); return () => ro.disconnect() }, [])
  const known = !loading || Boolean(d) || Boolean(error)
  const mine = d?.mine?.icon ? d.mine : null
  const small = mine ? `Number ${d.place} of ${d.of} in India` : d?.players > 1 ? `${d.players} members already play` : ''
  const line = mine
    ? d.letters ? `${d.letters === 1 ? 'A letter is' : `${d.letters} letters are`} waiting for you in ${mine.where}.` : mine.job ? `You are its ${mine.job}. See what the others have done.` : mine.team ? `Your people are at work in ${mine.where}. See what they have earned.` : `People are standing in line in ${mine.where}.`
    : d?.played ? 'Your next startup can open today. Your reputation comes along.' : 'Start with a cart and grow it into a company.'
  // On a phone the town rises from behind the card; from 560 px on it stands on the card's right side, over its top edge.
  return (
    <section ref={box} aria-labelledby="world-title" className="border-b border-line px-4 pb-5 pt-2">
      <div className={`group relative ${wide ? 'flex items-end' : ''}`}>
        {wide && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-48 rounded-xl border border-line-strong bg-surface transition-colors group-hover:border-white/25" />}
        <div className={`relative ${wide ? 'order-2 mb-1.5 w-[352px] shrink-0' : '-mx-4'}`}>
          {wide === null ? <div className="h-[246px]" /> : <Town mine={mine} known={known} high={wide ? 308 : 246} />}
        </div>
        <div className={`relative flex flex-col items-start ${wide ? 'h-48 min-w-0 flex-1 justify-center pl-5' : 'rounded-xl border border-line-strong bg-surface p-4'}`}>
          <h2 id="world-title" className="max-w-full truncate font-display text-xl leading-tight text-ink">{mine ? mine.name : 'startsy world'}</h2>
          {!known ? <div aria-busy="true" className="w-full"><div className="skel mt-2 h-4 w-40" /><div className="skel mt-3 h-4 w-full max-w-64" /><div className={`skel mt-5 h-11 !rounded-full ${wide ? 'w-36' : 'w-full'}`} /></div> : (
            <>
              {small && <p className="tnum mt-0.5 text-sm text-muted">{small}</p>}
              <p className="mt-1.5 text-soft">{line}</p>
              <Link to="/world" data-cta="world_home" className={`btn btn-go mt-4 ${wide ? 'px-7' : 'w-full'}`}>{mine || d?.played ? 'Open startsy world' : 'Play'}</Link>
            </>
          )}
        </div>
        <Link to="/world" tabIndex={-1} aria-hidden="true" data-cta="world_home" className="absolute inset-x-0 top-0 h-[246px]" />
      </div>
    </section>
  )
}
