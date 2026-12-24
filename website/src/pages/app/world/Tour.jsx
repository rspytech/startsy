// The short tour on the real town page: Dot explains one thing at a time, the rest of the page goes dark, and the lit part
// works, so you can already tap somebody. Skip ends it; "How to play" starts it again.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { STATE } from '../../../lib/world'
import { Dot } from '../../../components/Dot'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const steps = (town) => [
  { at: 'town', pose: { eyes: 'happy', arms: 'wave' }, title: `Welcome to ${town.place.name}`, text: 'The green one by the crossing is you. Everybody else has work, a family, money worries and opinions. They live here whether you play or not.' },
  { at: 'town', pose: { eyes: 'n', arms: 'point' }, title: 'Tap somebody', colours: true, text: 'Anybody will do. Ask what is on their mind. A speech bubble means they are full of it.', done: 'You have met somebody. What they tell you is your best guide to what to build.' },
  { at: 'town', pose: { eyes: 'worried', arms: 'hips' }, title: 'Watch the prices', text: 'Petrol, power, the market, the bank. When one gets dearer or stops, every startup in town feels it. Tap a price to see who.' },
  { at: 'next', pose: { eyes: 'determined', arms: 'hips' }, title: 'How to play', text: 'Pick an idea and show it to ten people. Build it, open it, tell people. Then hear why they say no, and fix that. That is the whole game.' },
  { at: 'team', pose: { eyes: 'heart', arms: 'thumb' }, title: 'Play it together', text: 'The other players are real people. Hire builders, join a team or take a small job here. Tap a name to follow them and write to each other. Every team gets its own chat.' },
  { at: 'today', pose: { eyes: 'wink', arms: 'wave' }, title: 'It goes on without you', text: 'Festivals come, prices move, customers stay or leave. Look in tomorrow and see what happened.' },
]

export default function Tour({ town, next, look, talked, paused, onEnd }) { // paused: a panel is open over it
  const all = steps(town)
  const [n, setN] = useState(0)
  const [hole, setHole] = useState(null)
  const [met] = useState(talked)
  const panel = useRef(null)
  const navigate = useNavigate()
  const s = all[n]
  const last = n === all.length - 1

  useLayoutEffect(() => {
    const el = document.querySelector(`[data-tour="${s.at}"]`)
    if (!el) return setHole(null)
    const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - (s.at === 'town' || s.at === 'today' ? 64 : 140))
    window.scrollTo({ top, behavior: still() ? 'auto' : 'smooth' })
    let frame
    const follow = () => {
      const r = el.getBoundingClientRect()
      const gap = s.at === 'town' ? 0 : 6
      const now = [r.left - gap, r.top - gap, r.right + gap, r.bottom + gap].map(Math.round)
      setHole((h) => (h && h.join() === now.join() ? h : now))
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [s.at])
  useEffect(() => { if (!paused) panel.current?.focus({ preventScroll: true }) }, [n, paused])
  useEffect(() => {
    const keys = (e) => {
      if (paused) return
      if (e.key === 'Escape') return onEnd('skip')
      if (e.key !== 'Tab') return
      const buttons = [...panel.current.querySelectorAll('button')], at = buttons.indexOf(document.activeElement)
      e.preventDefault() // the page behind is dark: the keyboard stays with the tour
      buttons[e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length].focus()
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  })

  const [a, b, c, d] = hole || [0, 0, 0, 0]
  const clip = hole ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${a}px ${b}px, ${c}px ${b}px, ${c}px ${d}px, ${a}px ${d}px, ${a}px ${b}px)` : undefined
  return createPortal( // outside the page: its slide-in would hold fixed things down
    <>
      <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/70" style={{ clipPath: clip }} />
      {hole && s.at !== 'town' && <div aria-hidden="true" className="pointer-events-none fixed z-40 rounded-xl border-2 border-go" style={{ left: a, top: b, width: c - a, height: d - b }} />}
      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-50 px-3 lg:bottom-6">
        <div key={n} ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Tour, step ${n + 1} of ${all.length}: ${s.title}`}
          className="rise pointer-events-auto mx-auto max-w-md rounded-2xl border border-line-strong bg-surface p-4 outline-none shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
          <div className="flex items-start gap-3">
            <div className="-ml-4 -mt-3"><Dot pose={s.pose} look={look} size={2} /></div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight">{s.title}</p>
              <p className="mt-1 text-sm text-soft">{s.done && talked > met ? s.done : s.text}</p>
              {s.colours && talked === met && <ul className="mt-2 grid grid-cols-1 gap-1 text-[0.8125rem] text-muted min-[400px]:grid-cols-2">{Object.values(STATE).map((x) => <li key={x.name} className="flex items-center gap-2"><span aria-hidden="true" className={`size-2.5 shrink-0 ${x.dot}`} />{x.name}</li>)}</ul>}
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="tnum mr-auto whitespace-nowrap text-sm text-muted">{n + 1} of {all.length}</span>
            {!last && <button type="button" className="btn btn-quiet !min-h-10 !px-4" onClick={() => onEnd('skip')}>Skip</button>}
            {last && <button type="button" className="btn btn-quiet !min-h-10 !px-3.5" onClick={() => { onEnd('done'); window.scrollTo({ top: 0 }) }}>Look around</button>}
            <button type="button" className="btn btn-go !min-h-10 !px-5" onClick={() => { if (!last) return setN(n + 1); onEnd('done'); navigate(next.to, { state: next.state }) }}>{last ? next.label : 'Next'}</button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  )
}
