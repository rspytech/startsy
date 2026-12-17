// Dot as a guide (2026-12-17): after "Just looking" in his hello, Dot waits in the bottom corner, asks the visitor to
// scroll, then rides along: he hops onto the top edge of whatever part of the page is in view (each feature card, the
// "Starting made easy." words, the Community preview, the articles, the closing section) and says something about it
// (lines in dotLines.js, picked fresh each visit). Where nothing is under him he waits in the corner. He never stands
// on words: always on a top edge, in its right-hand lane (DOT.md). Poke him for a reaction; the small x hides him.
// Parts of the page opt in with `data-dot="<name>"` (names as in GUIDE).
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { DOT, drawDot } from '../../lib/dot'
import { GUIDE, POKES, pick } from './dotLines'

export const GUIDE_PX = 4 // screen pixels per Dot pixel while guiding (smaller than in the hello)
const CARDS = ['connect', 'post', 'hq']
const SECTIONS = ['intro', 'preview', 'articles', 'end']

// Where his feet go when there is nothing to stand on: the bottom-right corner (above the phone Join bar).
export function parkSpot() {
  return [window.innerWidth - 36, window.innerHeight - (window.innerWidth < 640 ? 92 : 20)]
}

// Which part of the page is in view, and the spot on its top edge where he can stand (or null: wait in the corner).
function whereNow(visited) {
  const h = window.innerHeight
  const mid = h / 2
  const el = (k) => document.querySelector(`[data-dot="${k}"]`)
  const end = el('end')?.getBoundingClientRect()
  if (end && end.top < h * 0.8) return ['end', end]
  let best = null
  for (const k of CARDS) {
    const r = el(k)?.getBoundingClientRect()
    if (!r || r.top > h * 0.8 || r.bottom < h * 0.2) continue
    const d = Math.abs(r.top + r.height / 2 - mid)
    if (!best || d < best[2]) best = [k, r, d]
  }
  if (best) return [best[0], best[1], true]
  for (const k of SECTIONS) {
    const r = el(k)?.getBoundingClientRect()
    if (r && r.top <= mid && r.bottom >= mid * 0.6) return [k, r]
  }
  // above the cards: the very top of the page (teased if he has been further down), else a gap between parts
  if (window.scrollY < 400) return [visited ? 'top' : 'start', null]
  return ['gap', null]
}

export default function DotGuide({ onClose }) {
  const canvasRef = useRef(null)
  const bubbleRef = useRef(null)
  const [line, setLine] = useState(null)
  const [gone, setGone] = useState(false)
  const st = useRef({ x: 0, y: 0, key: null, keyAt: 0, said: {}, visited: false, pose: null, poseUntil: 0, pokes: 0, blinkAt: 0, eye: { look: 0, lookY: 0 } })

  const say = (l, ms = 5000) => {
    const s = st.current
    s.pose = l[2]
    s.poseUntil = performance.now() + ms
    setLine({ l, until: ms })
  }
  useEffect(() => {
    if (!line) return
    const t = setTimeout(() => setLine(null), line.until)
    return () => clearTimeout(t)
  }, [line])

  useEffect(() => {
    const [x, y] = parkSpot()
    Object.assign(st.current, { x, y })
    const touch = window.matchMedia('(pointer: coarse)').matches
    say(pick(`guide-start-${touch ? 't' : 'm'}`, GUIDE.start[touch ? 'touch' : 'mouse']), 8000)
    const onMove = (e) => {
      const s = st.current
      const dx = e.clientX - s.x
      const dy = e.clientY - (s.y - 24)
      s.eye = { look: dx > 50 ? 1 : dx < -50 ? -1 : 0, lookY: dy > 60 ? 1 : 0 }
    }
    window.addEventListener('pointermove', onMove)
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    let raf
    const frame = (now) => {
      const s = st.current
      // where to go
      const [key, rect, isCard] = whereNow(s.visited)
      let tx
      let ty
      // only cards have an edge you can see, so only cards are stood on; for words he waits in the corner
      if (isCard && rect.top > 110 && rect.top < window.innerHeight - 60) {
        tx = Math.min(rect.left + rect.width * 0.86, window.innerWidth - 36)
        ty = rect.top
      } else [tx, ty] = parkSpot()
      // a new part of the page: after it has been in view for a moment, say something about it (once per visit each,
      // and never twice in a row about the same thing)
      if (key !== s.key) {
        if (s.key === 'top') s.said.top = false // going back up can be teased again next time
        s.key = key
        s.keyAt = now
      } else if (now - s.keyAt > 350 && !s.said[key] && key !== 'start' && key !== 'gap') {
        s.said[key] = true
        if (GUIDE[key]) say(pick(`guide-${key}`, GUIDE[key]))
      }
      if (!['top', 'start', 'gap'].includes(key)) s.visited = true
      // move: glide towards the spot; far away means he is mid-hop
      const dx = tx - s.x
      const dy = ty - s.y
      const far = Math.hypot(dx, dy) > 20
      s.x += dx * 0.14
      s.y += dy * 0.14
      const arc = far ? Math.min(40, Math.hypot(dx, dy) * 0.25) : 0
      cv.style.transform = `translate(${Math.round(s.x - DOT.CX * GUIDE_PX)}px, ${Math.round(s.y - arc - DOT.H * GUIDE_PX)}px)`
      // pose: his current reaction, else plain; eyes on the pointer; blink and breathe
      const base = now < s.poseUntil && s.pose ? s.pose : { eyes: 'n' }
      let pose
      if (far) pose = { ...base, mark: undefined, sq: 1, air: true, look: Math.sign(dx) }
      else {
        if (now > s.blinkAt + 1300) s.blinkAt = now + Math.random() * 400
        const eye = base.look != null || base.lookY != null ? {} : s.eye
        pose = { ...base, ...eye, sq: (now % 1072) < 120 ? -0.2 : 0, blink: base.eyes !== 'shut' && now - s.blinkAt > 0 && now - s.blinkAt < 120 }
      }
      drawDot(ctx, { ...pose, t: now / 1000 })
      // the speech bubble rides above his head (below him when he is near the top of the screen)
      const b = bubbleRef.current
      if (b) {
        const w = b.offsetWidth
        const left = Math.max(12, Math.min(s.x + 30 - w, window.innerWidth - 12 - w))
        const above = s.y - arc - 70 - b.offsetHeight > 70
        b.style.transform = `translate(${Math.round(left)}px, ${Math.round(above ? s.y - arc - 70 - b.offsetHeight : s.y + 10)}px)`
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove) }
  }, [])

  const poke = () => {
    const s = st.current
    const tier = Math.min(s.pokes, POKES.length - 1)
    s.pokes += 1
    say(pick(`poke${tier}`, POKES[tier]), 3000)
  }
  const close = () => { setGone(true); setTimeout(onClose, 200) }

  return (
    <div className={`transition-opacity duration-200 ${gone ? 'opacity-0' : ''}`}>
      <canvas ref={canvasRef} width={DOT.W} height={DOT.H} onClick={poke} aria-label="Dot, the startsy mascot. Poke him." role="img"
        style={{ width: DOT.W * GUIDE_PX, height: DOT.H * GUIDE_PX, imageRendering: 'pixelated' }}
        className="fixed left-0 top-0 z-50 cursor-pointer" />
      {line && (
        // outer box: placed every frame next to Dot; inner box: the entrance animation (it uses transform too)
        <div ref={bubbleRef} aria-live="polite" className="pointer-events-none fixed left-0 top-0 z-50 w-max max-w-[min(17rem,calc(100vw-24px))]">
          <div key={line.l[0]} className="relative animate-[dotline_200ms_ease-out_both] rounded-xl border border-white/10 bg-[#1e2020] py-3 pl-4 pr-9 font-roboto text-white">
          <p className="font-alata text-base leading-snug">{line.l[0]}</p>
          {line.l[1] && <p className="mt-1 text-sm leading-snug text-[#ccc]">{line.l[1]}</p>}
          <button type="button" data-cta="guide_hide" aria-label="Hide Dot" onClick={close}
            className="pointer-events-auto absolute right-1.5 top-1.5 rounded-full p-1.5 text-zinc-500 hover:text-white focus-visible:outline-2 focus-visible:outline-[#00de62]">
            <X size={14} aria-hidden="true" />
          </button>
          </div>
        </div>
      )}
    </div>
  )
}
