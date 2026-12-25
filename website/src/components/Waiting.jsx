// The waiting place: it covers the page while the server wakes up or has too much to do, and says honestly why. Your town rises
// again house by house, about as fast as the server gets up, and Dot needs a hand at his chai stall (Stall.jsx). Whoever only
// watches goes on by themselves the moment the page is there. Whoever plays is never pulled out: a button waits for them.
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { wait } from '../lib/waiting'
import { Says } from './Dot'
import { Piece } from '../world/light'
import Stall from './Stall'

const SAYS = {
  waking: ['startsy is waking up', { eyes: 'sleepy' }, 'This is a pilot on a small free server. It falls asleep when nobody is here, and getting up takes about a minute.'],
  busy: ['startsy is busy right now', { eyes: 'worried', sweat: true }, 'This is a pilot on a small free server, and many people are here at once. Your turn is coming.'],
  offline: ["You're offline", { eyes: 'sad' }, "There is no internet on your side right now. We go on by ourselves once you're back."],
  long: ['Longer than usual', { eyes: 'worried' }, 'This should have been over by now. Nothing of yours is lost. Stay with me, or come back in a while.'],
  up: ['startsy is up', { eyes: 'happy', arms: 'up' }, 'There we are. In you go.'],
  turn: ['It is your turn', { eyes: 'happy', arms: 'up' }, 'There we are. In you go.'],
  failed: ['startsy did not answer', { eyes: 'sad' }, 'Something went wrong on the way. Please try once more.'],
}
// Your startup as this browser saw it last (world/store.js keeps it), or anybody's.
function lastTown() {
  try { const t = JSON.parse(localStorage.getItem('startsy.town')); if (typeof t.tier === 'number') return t } catch { /* none here yet */ }
  return { tier: 2, hue: 0, icon: 'chai', name: 'Your startup', city: 'pune' }
}

export default function Waiting({ online, ready, next, onClose }) {
  const box = useRef(null)
  const [town] = useState(lastTown)
  const [playing, setPlaying] = useState(false)
  const [sec, setSec] = useState(() => (Date.now() - wait.since) / 1000)
  const [up, setUp] = useState(0) // once the server is there, what is missing of the town shoots up: 0 to 1

  useEffect(() => {
    const d = box.current
    d.showModal()
    d.firstChild.focus({ preventScroll: true })
    return () => d.close()
  }, [])
  useEffect(() => {
    if (ready) return
    const t = setInterval(() => setSec((Date.now() - wait.since) / 1000), 250)
    return () => clearInterval(t)
  }, [ready])
  useEffect(() => {
    if (!ready || playing) return
    const t = setTimeout(onClose, 1400)
    const from = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      setUp(Math.min(1, Math.max(0, now - from) / 700))
      if (now - from < 700) frame = requestAnimationFrame(step)
    })
    return () => { clearTimeout(t); cancelAnimationFrame(frame) }
  }, [ready, playing, onClose])

  const [title, pose, line] = SAYS[ready ? (!wait.ok ? 'failed' : wait.why === 'waking' ? 'up' : 'turn') : !online ? 'offline' : sec > 120 ? 'long' : wait.why]
  const slow = Math.min(0.9, 0.34 + sec / 107) // the first houses stand after a few seconds, the last after about a minute
  const grown = slow + (1 - slow) * up

  return (
    <dialog ref={box} aria-labelledby="waiting" onCancel={(e) => { e.preventDefault(); onClose() }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-night text-ink backdrop:bg-night">
      <div tabIndex={-1} className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center pb-[max(1rem,env(safe-area-inset-bottom))] outline-none">
        <div className="flex h-[4.5rem] shrink-0 items-center gap-3 pl-4 pr-2">
          <div className="min-w-0 flex-1">
            <h1 id="waiting" className="font-display text-xl leading-tight">{title}</h1>
            <p role="status" className="sr-only">{ready ? title : ''}</p>
            <p className="tnum text-sm text-muted">{Math.round(sec)} seconds {ready ? 'in all' : 'so far'}</p>
          </div>
          {ready && playing
            ? <button type="button" className="btn btn-go mr-2 shrink-0" onClick={onClose}>{wait.ok ? next : 'Go back'}</button>
            : <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><X size={20} aria-hidden="true" /></button>}
        </div>
        {playing ? <Stall /> : (
          <>
            <Piece me={town} city={town.city} most={town.tier} high={320} now={() => ({ up: grown, tier: town.tier })} label={`${town.name}, drawn from above`} />
            <div className="px-4">
              <div className="flex min-h-[7rem] flex-col justify-end"><Says pose={pose} line={line} /></div>
              <button type="button" className="btn btn-go mt-1 w-full" data-cta="wait_play" onClick={() => setPlaying(true)}>Help Dot at his chai stall</button>
              <p className="mt-2.5 text-center text-sm text-muted">Hand people what they ask for before they walk off.</p>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
