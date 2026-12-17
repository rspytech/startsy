// Dot's hello (2026-12-17). Dot is the founder's pixel mascot (`lib/dot.js`, the founder's DOT.md): the square full stop
// from the startsy logo. The founder asked for a Dot with his own, obviously witty and sarcastic personality who
// talks, reacts and can be played with. He stands on a card and hops from line to line, then hops into the full stop
// of the startsy logo and turns back into the plain square, or ("Just looking") hops down to the bottom corner and
// hands over to DotGuide, who follows the visitor down the page. His lines are in dotLines.js, picked fresh each visit.
// Who gets what (on every visit to the home page):
//   first  : a first-time visitor, three steps: something new about startsy, a happy Dot (they clicked), a dancing
//            Dot with Join or "Just looking"
//   back   : a visitor who saw the tour and still has not joined, a short nudge
//   member : someone signed in on this browser, "why scroll all this again?", ending in Open startsy
// Playing with him: his eyes follow the pointer, poking him gets a reaction, trying to scroll gets a remark, and if
// nobody does anything he falls asleep. A small Skip sits at the top (Esc too): he goes to his corner. A tap moves on.
// Never for people who turn off motion, or for robots (search engines read the page under it). `?intro=first|back|member`
// shows one again, for checking.
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLenis } from 'lenis/react'
import { ArrowRight } from 'lucide-react'
import { DOT, drawDot } from '../../lib/dot'
import { ASLEEP, LAST, POKES, SCRIPTS, SCROLLED, opener, pick } from './dotLines'
import { parkSpot, GUIDE_PX } from './DotGuide'

const PX = 7 // screen pixels per Dot pixel (DOT.md: 7 in reels)
const KEY = { first: 'startsy.intro', back: 'startsy.intro', member: 'startsy.intro.member' }

const HOP = { crouch: 200, air: 350, land: 150, settle: 150 } // ms; signs appear only after he lands

// Which hello this visitor gets, or null.
export function introKind() {
  if (typeof window === 'undefined') return null
  const asked = new URLSearchParams(window.location.search).get('intro')
  if (asked in SCRIPTS) return asked
  if (navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent)) return null
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  // every visit (founder, 2026-12-17); the tour only the first time
  try {
    if (localStorage.getItem('startsy.web.refresh')) return 'member'
    return localStorage.getItem(KEY.first) ? 'back' : 'first'
  } catch { return null }
}

const ease = (u) => 1 - (1 - u) ** 3

export default function DotIntro({ kind = 'first', onDone }) {
  const lenis = useLenis()
  const navigate = useNavigate()
  // his lines for this visit; the first one fitted to the visitor (where they came from, visit count, time of day)
  const [script] = useState(() => {
    let visits = 1
    try { visits = Number(localStorage.getItem('startsy.visits') || 0) + 1 } catch { /* private mode */ }
    const lines = SCRIPTS[kind].map((options, i) => pick(`${kind}${i}`, options))
    const hello = opener(kind, visits)
    if (hello) lines[0] = hello
    return lines
  })
  const [beat, setBeat] = useState(-1) // -1 = waking up on the card
  const [quip, setQuip] = useState(null) // a reaction shown instead of the current line for a moment
  const [phase, setPhase] = useState('play') // 'play' | 'outro' | 'skip'
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const st = useRef({ beat: -1, start: performance.now(), prev: {}, blinkAt: 0, outro: null, pose: null, poseAt: 0, eye: { look: 0, lookY: 0 }, pokes: 0, scrolled: false })
  const last = beat === script.length - 1

  // Freeze the page under the intro (glide scrolling and phone scrolling), and remember it was shown today.
  useEffect(() => {
    try {
      localStorage.setItem(KEY[kind], new Date().toDateString())
      localStorage.setItem('startsy.visits', String(Number(localStorage.getItem('startsy.visits') || 0) + 1))
    } catch { /* private mode: it may show again */ }
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    lenis?.stop()
    boxRef.current?.focus({ preventScroll: true }) // keyboard and screen readers start inside the intro
    return () => { html.style.overflow = before; lenis?.start() }
  }, [lenis, kind])

  const goTo = (n) => {
    const s = st.current
    s.prev = s.pose || (n > 0 ? script[n - 1][2] : { eyes: 'n' })
    s.pose = null
    s.beat = n
    s.start = performance.now()
    setQuip(null)
    setBeat(n)
  }
  // A reaction: he lands it with a little jump, shows it for a while, then goes back to what he was saying.
  const react = (line, ms = 3800) => {
    const s = st.current
    s.prev = s.pose || script[s.beat]?.[2] || {}
    s.pose = line[2]
    s.start = performance.now() - HOP.crouch - HOP.air // skip the long hop: straight to the landing squash
    setQuip({ line, until: ms })
  }
  useEffect(() => {
    if (!quip || !quip.until || quip.until === Infinity) return
    const t = setTimeout(() => { st.current.pose = null; setQuip(null) }, quip.until)
    return () => clearTimeout(t)
  }, [quip])

  // Waking up, then each line moves on by itself after a pause long enough to read it. While he is reacting to
  // something, the story waits. On the last line, if nobody does anything for 9 s, he falls asleep.
  useEffect(() => {
    if (phase !== 'play' || quip) return
    if (beat < 0) { const t = setTimeout(() => goTo(0), 1700); return () => clearTimeout(t) }
    // he waits for a click on the last line, and on the first visit's first line (the next line thanks them for it)
    if (last || (kind === 'first' && beat === 0)) { const t = setTimeout(() => react(pick('asleep', ASLEEP), Infinity), last ? 9000 : 15000); return () => clearTimeout(t) }
    const [a, b] = script[beat]
    const t = setTimeout(() => goTo(beat + 1), 3200 + (a.length + b.length) * 55) // time to read it twice (founder: hold them longer)
    return () => clearTimeout(t)
  }, [beat, phase, last, quip]) // eslint-disable-line react-hooks/exhaustive-deps

  // His eyes follow the pointer, and trying to scroll gets a remark (once).
  useEffect(() => {
    const onMove = (e) => {
      const r = canvasRef.current?.getBoundingClientRect()
      if (!r) return
      const b = DOT.box({})
      const dx = e.clientX - (r.left + (b.bx + b.bw / 2) * PX)
      const dy = e.clientY - (r.top + (b.by + b.bh / 2) * PX)
      st.current.eye = { look: dx > 50 ? 1 : dx < -50 ? -1 : 0, lookY: dy > 80 ? 1 : 0 }
    }
    const onScroll = () => {
      const s = st.current
      if (s.scrolled || s.outro || s.beat < 0) return
      s.scrolled = true
      react(pick('scrolled', SCROLLED), 3200)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('wheel', onScroll, { passive: true })
    window.addEventListener('touchmove', onScroll, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('wheel', onScroll); window.removeEventListener('touchmove', onScroll) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Draw every frame: wake-up, the hop between lines, blinking, breathing, eyes on the pointer, and the flight home.
  useEffect(() => {
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    let raf
    const frame = (now) => {
      const s = st.current
      const e = now - s.start
      const t = now / 1000
      let pose
      let lift = 0
      let shake = 0
      if (s.outro) {
        // hop off the card into the logo's full stop, shrinking to fit; land, close eyes, become the plain square
        const o = s.outro
        const k = now - o.start
        if (k < HOP.crouch) pose = { ...o.from, mark: undefined, sq: -1 }
        else if (k < HOP.crouch + 700) {
          const u = ease((k - HOP.crouch) / 700)
          pose = { eyes: 'happy', sq: 1, air: true }
          cv.style.transform = `translate(${o.dx * u}px, ${o.dy * u - Math.sin(Math.PI * u) * 60}px) scale(${1 + (o.scale - 1) * u})`
        } else if (o.guide) pose = { eyes: 'n', look: -1, sq: k < HOP.crouch + 850 ? -1 : 0 } // landed in the corner
        else if (k < HOP.crouch + 900) pose = { eyes: 'shut', sq: -0.2 }
        else pose = { bare: true }
        drawDot(ctx, { ...pose, t })
        raf = requestAnimationFrame(frame)
        return
      }
      if (s.beat < 0) {
        // the plain logo square blinks awake, shakes a little, looks around
        if (e < 500) pose = { bare: true }
        else if (e < 650) pose = { eyes: 'shut' }
        else if (e < 950) { pose = { eyes: 'n' }; shake = Math.round(Math.sin(e / 18)) * 2 }
        else if (e < 1300) pose = { eyes: 'n', look: -1 }
        else pose = { eyes: 'n', look: 1 }
      } else {
        const next = s.pose || script[s.beat][2]
        if (e < HOP.crouch) pose = { ...s.prev, mark: undefined, sq: -1 }
        else if (e < HOP.crouch + HOP.air) {
          const u = (e - HOP.crouch) / HOP.air
          pose = { ...s.prev, mark: undefined, sq: 1, air: true }
          lift = Math.round(Math.sin(Math.PI * u) * 6) // whole Dot pixels, so he stays on the grid
        } else if (e < HOP.crouch + HOP.air + HOP.land) pose = { ...next, mark: undefined, sq: -1 }
        else if (e < HOP.crouch + HOP.air + HOP.land + HOP.settle) pose = { ...next, mark: undefined, sq: -0.2 }
        else {
          // idle: a small breath every ~1.07 s (two beats at 112 BPM), a blink every 1-1.5 s, eyes on the pointer
          const breath = (e % 1072) < 120 ? -0.2 : 0
          if (now > s.blinkAt + 1300) s.blinkAt = now + Math.random() * 400
          const eye = next.look != null || next.lookY != null ? {} : s.eye
          pose = { ...next, ...eye, sq: breath, blink: next.eyes !== 'shut' && now - s.blinkAt > 0 && now - s.blinkAt < 120 }
          if (next.eyes === 'dizzy' || next.mark === 'anger') shake = Math.round(Math.sin(now / 25)) // tremble (DOT.md)
          if (next.dance) {
            // the happy dance, one move per beat at 112 BPM: arm left, both up, arm right, both up, bobbing side to side
            const b = Math.floor(e / 268) % 4
            pose = { ...pose, arms: ['L', 'up', 'R', 'up'][b], sq: b % 2 ? 0.2 : -0.3, look: b === 0 ? -1 : b === 2 ? 1 : 0 }
            lift = b % 2 ? 2 : 0
            shake = b === 0 ? -PX : b === 2 ? PX : 0
          }
        }
      }
      cv.style.transform = `translate(${shake}px, ${-lift * PX}px)`
      drawDot(ctx, { ...pose, t })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (how, to) => {
    if (phase !== 'play') return
    if (how === 'skip' || to) { setPhase('skip'); setTimeout(() => { onDone(null); if (to) navigate(to) }, 250); return }
    const cv = canvasRef.current.getBoundingClientRect()
    const b = DOT.box({})
    const cx = cv.left + (b.bx + b.bw / 2) * PX
    const cy = cv.top + (b.by + b.bh / 2) * PX
    const s = st.current
    const from = s.pose || script[s.beat]?.[2] || {}
    let to2 = null
    if (how === 'guide' || how === 'skipped') {
      // "Just looking": hop down to the corner where DotGuide picks him up, at the guide's size
      const [fx, fy] = parkSpot()
      to2 = { x: fx, y: fy - (DOT.H - 1 - (b.by + b.bh / 2)) * GUIDE_PX, scale: GUIDE_PX / PX, guide: true }
    } else {
      // the logo's full stop: 77.05% across, 78.4% down the logo mark, 14.1% of its width (DOT.md)
      const logo = document.querySelector('nav a[aria-label="startsy home"] img')?.getBoundingClientRect()
      if (logo) to2 = { x: logo.left + logo.width * 0.7705, y: logo.top + logo.height * 0.784, scale: (logo.width * 0.141) / (b.bw * PX) }
    }
    s.outro = to2
      ? { start: performance.now(), from, dx: to2.x - cx, dy: to2.y - cy, scale: to2.scale, guide: to2.guide }
      : { start: performance.now(), from, dx: 0, dy: 0, scale: 1 }
    canvasRef.current.style.transformOrigin = `${(b.bx + b.bw / 2) * PX}px ${(b.by + b.bh / 2) * PX}px`
    setPhase('outro')
    // "Just looking" and Skip both send him to his corner: the shop manager stays in the shop (founder, 2026-12-17)
    const toGuide = how === 'guide' || how === 'skipped'
    setTimeout(() => onDone(toGuide ? how : null), HOP.crouch + 700 + (toGuide ? 250 : 600))
  }
  const next = () => {
    if (phase !== 'play') return
    if (quip) { st.current.pose = null; setQuip(null); return } // a tap ends a reaction (and wakes him up)
    if (beat < 0) goTo(0)
    else if (!last) goTo(beat + 1)
  }
  const poke = (e) => {
    e.stopPropagation()
    if (phase !== 'play' || beat < 0) return
    const s = st.current
    const tier = Math.min(s.pokes, POKES.length - 1)
    react(pick(`poke${tier}`, POKES[tier]))
    s.pokes += 1
  }
  const nextRef = useRef(next)
  nextRef.current = next
  const finishRef = useRef(finish)
  finishRef.current = finish
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') finishRef.current('skipped')
      else if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && e.target === boxRef.current) { e.preventDefault(); nextRef.current() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const touch = window.matchMedia('(pointer: coarse)').matches
  const shown = quip?.line || (beat >= 0 ? script[beat] : null)
  const fading = phase !== 'play'
  const end = LAST[kind]
  return (
    <div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Dot, the startsy mascot, says hello" onClick={next}
      className={`fixed inset-0 z-[60] flex cursor-pointer select-none flex-col items-center justify-center px-5 font-roboto text-white outline-none transition-colors ${phase === 'skip' ? 'opacity-0 duration-200' : ''} ${phase === 'outro' ? 'bg-transparent duration-700' : 'bg-[#16181a] duration-200'}`}>
      <button type="button" data-cta="intro_skip" onClick={(e) => { e.stopPropagation(); finish('skipped') }}
        className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-[#00de62] ${fading ? 'opacity-0' : ''}`}>
        Skip
      </button>

      <div className="relative mt-24 w-full max-w-md">
        {/* Dot stands on the card's top edge, in its right-hand lane, clear of the words (DOT.md: placement). He is
            pokeable, so his canvas takes taps; the card's words are his. */}
        <canvas ref={canvasRef} width={DOT.W} height={DOT.H} onClick={poke} aria-hidden="true"
          style={{ width: DOT.W * PX, height: DOT.H * PX, imageRendering: 'pixelated', left: `calc(84% - ${DOT.CX * PX}px)`, bottom: `calc(100% - ${PX}px)` }}
          className="absolute z-10 cursor-grab active:cursor-grabbing" />
        <div className={`min-h-[8.5rem] rounded-xl border border-white/10 bg-[#1e2020] px-5 py-5 transition-opacity duration-300 ${fading ? 'opacity-0' : ''}`}>
          {shown && (
            <div key={shown[0]} className="animate-[dotline_250ms_ease-out_both]" aria-live="polite">
              <p className="font-alata text-2xl leading-snug text-white">{shown[0]}</p>
              {shown[1] && <p className="mt-2 text-base text-[#ccc]">{shown[1]}</p>}
            </div>
          )}
        </div>
        <div className={`mt-5 flex min-h-12 flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-zinc-400 transition-opacity ${fading ? 'opacity-0' : ''}`}>
          {last ? (
            <>
              <button type="button" data-cta={end.go[2]} onClick={(e) => { e.stopPropagation(); finish('go', end.go[1]) }}
                className="inline-flex items-center gap-2 rounded-3xl bg-[#00de62] px-5 py-3 font-alata text-base text-[#16181a] hover:bg-[#00c457] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00de62]">
                {end.go[0]} <ArrowRight size={18} aria-hidden="true" />
              </button>
              <button type="button" data-cta="intro_stay" onClick={(e) => { e.stopPropagation(); finish('guide') }}
                className="px-2 py-3 text-zinc-300 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-[#00de62]">
                {end.stay}
              </button>
            </>
          ) : beat >= 0 && !quip ? (
            <span>{beat === 0 ? `${touch ? 'Tap' : 'Click'} for more. Poke Dot at your own risk.` : `${beat + 1} of ${script.length}`}</span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
