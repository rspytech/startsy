// Dot's chai stall as something to play: three people at the counter, four things to hand over. The rules are in lib/stall.js, the
// pictures in lib/stall-art.js. It asks nothing of the server, and it stands still while the tab is in the background.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GOODS, MOST_LOST, hand, mood, open, over, pass } from '../lib/stall'
import { drawFace, drawGood, drawStreet } from '../lib/stall-art'
import { many } from '../world/format'
import { Money, Say } from '../world/light'
import { Dot } from './Dot'

const BEST = 'startsy.stall' // the most sold in one round, kept in this browser
const POSE = { idle: { eyes: 'n' }, good: { eyes: 'happy', arms: 'up' }, wrong: { eyes: 'dizzy' }, lost: { eyes: 'worried', sweat: true }, over: { eyes: 'sad' }, best: { eyes: 'star', arms: 'up' } }
const NAME = Object.fromEntries(GOODS.map((g) => [g.id, g.name]))
const crisp = (want) => { const r = window.devicePixelRatio || 1; return Math.max(2, Math.round(want * r)) / r } // CSS pixels for one drawn pixel: whole pixels of the screen, about so many

// One person's face: always the same for the same person. state: met, mine (served) or left
function Face({ who: { id, gender, age }, state, mood: look, size }) {
  const ref = useRef(null)
  useEffect(() => { drawFace(ref.current, { id, gender, age, kind: state, mood: look }) }, [id, gender, age, state, look])
  return <canvas ref={ref} width={18} height={18} aria-hidden="true" style={{ width: size, height: size, imageRendering: 'pixelated' }} className="shrink-0" />
}

function Good({ id, size, faded }) {
  const ref = useRef(null)
  useLayoutEffect(() => { drawGood(ref.current, id) }, [id])
  return <canvas ref={ref} width={12} height={12} aria-hidden="true" style={{ width: size, height: size, imageRendering: 'pixelated' }} className={faded ? 'opacity-20' : ''} />
}

// Somebody at the counter: what they want in a bubble, and how long they will still wait along its lower edge.
function Guest({ p, at, px }) {
  const left = Math.max(0, 1 - (at - p.since) / p.patience)
  const face = p.gone === 'lost' ? 'sad' : p.gone ? '' : mood(p, at)
  return (
    <div role="img" aria-label={p.gone === 'paid' ? 'Got it' : p.gone ? 'Walked off' : `Wants ${p.wants.slice(p.got).map((w) => NAME[w]).join(' and ')}`}
      className={`pop-in relative flex flex-col items-center ${p.gone === 'lost' ? 'opacity-50' : ''}`}>
      <div className={`relative mb-1.5 flex gap-1 overflow-hidden rounded-lg border border-line-strong bg-raised px-1.5 pb-2.5 pt-1.5 ${p.gone ? 'invisible' : ''}`}>
        {p.wants.map((w, i) => <Good key={i} id={w} size={12 * px} faded={i < p.got} />)}
        <span className={`absolute inset-x-0 bottom-0 h-1 origin-left ${face === 'sad' ? 'bg-alert' : 'bg-ink'}`} style={{ transform: `scaleX(${left})` }} />
      </div>
      {p.gone === 'paid' && <span className="sold tnum absolute left-1/2 top-4 font-display text-xl text-go" style={{ animationDuration: '600ms' }}><Money n={p.paid} plus /></span>}
      <Face who={p.who} state={p.gone === 'paid' ? 'mine' : p.gone ? 'left' : 'met'} mood={face} size={18 * px} />
    </div>
  )
}

// What Dot makes of the round: true for this game, or true in the world.
const verdict = (s, round) => [
  `At that pace it is §${(Math.round((s.sold / s.at) * 36) * 100).toLocaleString('en-IN')} an hour. Now take off milk, gas and rent.`,
  'Three walked off. In the world they would tell a friend, too.',
  s.tips ? `§${s.tips} of it is tips. People pay for not waiting.` : 'Nobody left a tip. The first ones served quickly do.',
  'One coconut brings as much as ten newspapers, and it is one tap either way.',
][(round - 1) % 4]

export default function Stall() {
  const box = useRef(null)
  const street = useRef(null)
  const [s, setS] = useState(open)
  const now = useRef(s) // the same, for the clock and the taps between two drawings
  const back = useRef(0)
  const [round, setRound] = useState(1)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST)) || 0)
  const [pose, setPose] = useState(POSE.idle)
  const [wrong, setWrong] = useState({})
  const [width, setWidth] = useState(0)
  const px = crisp(width > 420 && window.innerHeight > 700 ? 4 : 3)
  const W = Math.ceil(width / px)
  const done = over(s)

  const put = useCallback((next) => { if (next !== now.current) { now.current = next; setS(next) } }, [])
  const act = useCallback((p) => {
    clearTimeout(back.current)
    setPose(p)
    back.current = setTimeout(() => setPose(POSE.idle), 700)
  }, [])
  const give = useCallback((good) => {
    if (over(now.current)) return
    const next = hand(now.current, good)
    if (next === now.current) { act(POSE.wrong); setWrong((w) => ({ good, n: (w.n || 0) + 1 })) } else { act(POSE.good); put(next) }
  }, [act, put])

  useEffect(() => { const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width))); ro.observe(box.current); return () => ro.disconnect() }, [])
  useLayoutEffect(() => { if (W) drawStreet(street.current) }, [W])
  useEffect(() => {
    let last = performance.now()
    const t = setInterval(() => {
      const at = performance.now()
      const before = now.current
      const next = document.hidden ? before : pass(before, Math.min(0.25, (at - last) / 1000))
      last = at
      put(next)
      if (next.lost === before.lost) return
      if (!over(next)) return act(POSE.lost)
      clearTimeout(back.current)
      const most = Number(localStorage.getItem(BEST)) || 0
      setPose(next.sold > most ? POSE.best : POSE.over)
      if (next.sold > most) localStorage.setItem(BEST, next.sold)
    }, 100)
    return () => { clearInterval(t); clearTimeout(back.current) }
  }, [act, put])
  useEffect(() => {
    const on = (e) => { const g = GOODS[Number(e.key) - 1]; if (g && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) give(g.id) }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [give])
  const again = () => { setBest(Number(localStorage.getItem(BEST)) || 0); setRound((n) => n + 1); setPose(POSE.idle); put(open()) }

  return (
    <div>
      <div ref={box} className="relative overflow-hidden" style={{ height: 84 * px }}>
        <canvas ref={street} width={W || 1} height={84} aria-hidden="true" style={{ width: W * px, height: 84 * px, imageRendering: 'pixelated' }} className="absolute inset-0 max-w-none" />
        <div className="absolute inset-0 grid grid-cols-3 items-end px-1">
          {s.spots.map((p, i) => <div key={i} className="flex justify-center">{p && <Guest key={p.key} p={p} at={s.at} px={px} />}</div>)}
        </div>
        {done && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center bg-night/95 px-6 text-center">
            <p className="tnum font-display text-3xl"><Money n={s.sold} /></p>
            <p className="tnum mt-1 text-sm text-muted">{many(s.served, 'person', 'people')} served in {Math.round(s.at)} seconds. {s.sold > best ? 'Your best so far.' : <>Your best is <Money n={best} />.</>}</p>
            <p className="mt-3 text-soft"><Say>{verdict(s, round)}</Say></p>
            <button type="button" autoFocus className="btn btn-quiet mt-4 bg-night" data-cta="wait_again" onClick={again}>Once more</button>
          </div>
        )}
      </div>
      <div className="flex h-16 items-center gap-2 border-y border-line-strong bg-surface pl-1 pr-4">
        <Dot pose={pose} size={2} />
        <p className="tnum font-display text-2xl"><Money n={s.sold} /></p>
        <p className="ml-auto text-sm text-muted">Walked off</p>
        <span role="img" aria-label={`${s.lost} of ${MOST_LOST}`} className="flex gap-1.5">
          {Array.from({ length: MOST_LOST }, (_, i) => <span key={i} className={`size-3 border-2 ${i < s.lost ? 'border-alert bg-alert/30' : 'border-white/25'}`} />)}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2 px-3 pt-3">
        {GOODS.map((g, i) => (
          <button key={g.id} type="button" disabled={done} onPointerDown={(e) => { if (e.button === 0) give(g.id) }} onClick={(e) => { if (!e.detail) give(g.id) }}
            className="relative flex h-28 touch-manipulation select-none flex-col items-center justify-center rounded-xl border border-line-strong bg-surface transition-colors active:border-white/50 active:bg-raised disabled:opacity-40">
            <span key={wrong.good === g.id ? wrong.n : 0} className={wrong.good === g.id ? 'nudge' : ''}><Good id={g.id} size={12 * crisp(4)} /></span>
            <span className="mt-1.5 text-xs text-ink">{g.name}</span>
            <span className="tnum text-xs text-muted"><Money n={g.price} /></span>
            <span aria-hidden="true" className="absolute left-2 top-1 hidden text-xs text-muted [@media(pointer:fine)]:block">{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
