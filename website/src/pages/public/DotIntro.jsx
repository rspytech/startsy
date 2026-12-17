// Dot's hello (2026-12-17): the first time someone opens startsy.in, Dot (the founder's mascot, `lib/dot.js`,
// rules in the founder's DOT.md) wakes up on a card, hops through a few moments every first-time founder knows,
// reacting to each, then hops into the full stop of the startsy logo and turns back into the plain square.
// Dot never talks: the words are captions on the card he stands on; the wit is about founder life, never the visitor.
// Skip is always there (Esc too); a tap or Enter moves on. Shown once per browser, never to members, people who turn
// off motion, or robots (search engines read the page under it). `?intro=1` shows it again, for checking.
import { useEffect, useRef, useState } from 'react'
import { useLenis } from 'lenis/react'
import { ArrowRight } from 'lucide-react'
import { DOT, drawDot } from '../../lib/dot'

const SEEN = 'startsy.intro'
const PX = 7 // screen pixels per Dot pixel (DOT.md: 7 in reels)

// [caption, small line under it, Dot's pose]. Poses follow DOT.md's "core set".
const BEATS = [
  ['meet Dot.', 'small, like every big idea once was.', { eyes: 'wink', mouth: 'tongue', blush: true, arms: 'wave' }],
  ['New idea at 2 am.', 'Sleep is for people without ideas.', { eyes: 'star', mark: 'spark' }],
  ['An agency quoted ₹2 lakh for a login page.', 'He has thoughts.', { eyes: 'angry', mark: 'anger' }],
  ['He posted about it. 0 replies.', 'Not even his mum.', { eyes: 'sad', tear: true }],
  ['On startsy, people reply.', 'Founders, and the builders who join them.', { eyes: 'wide', mouth: 'o', mark: '!' }],
  ['He found a builder and shipped anyway.', 'Under ₹2 lakh. Well under.', { eyes: 'determined', arms: 'thumb' }],
  ['your turn.', '', { eyes: 'determined', arms: 'hips' }],
]
const HOP = { crouch: 200, air: 350, land: 150, settle: 150 } // ms; signs appear only after he lands

export function shouldShowIntro() {
  if (typeof window === 'undefined') return false
  try {
    if (new URLSearchParams(window.location.search).has('intro')) return true
    if (localStorage.getItem(SEEN) || localStorage.getItem('startsy.web.refresh')) return false // seen, or a member
  } catch { return false }
  if (navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent)) return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const ease = (u) => 1 - (1 - u) ** 3

export default function DotIntro({ onDone }) {
  const lenis = useLenis()
  const [beat, setBeat] = useState(-1) // -1 = waking up on the card
  const [phase, setPhase] = useState('play') // 'play' | 'outro' | 'skip'
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const st = useRef({ beat: -1, start: performance.now(), prev: {}, blinkAt: 0, outro: null })
  const last = beat === BEATS.length - 1

  // Freeze the page under the intro (glide scrolling and phone scrolling), and remember it was shown.
  useEffect(() => {
    try { localStorage.setItem(SEEN, '1') } catch { /* private mode: it may show again, that's all */ }
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    lenis?.stop()
    boxRef.current?.focus({ preventScroll: true }) // keyboard and screen readers start inside the intro
    return () => { html.style.overflow = before; lenis?.start() }
  }, [lenis])

  const goTo = (n) => {
    const s = st.current
    s.prev = n > 0 ? BEATS[n - 1][2] : { eyes: 'n' }
    s.beat = n
    s.start = performance.now()
    setBeat(n)
  }

  // Waking up, then each beat moves on by itself after a pause long enough to read it.
  useEffect(() => {
    if (phase !== 'play') return
    if (beat < 0) { const t = setTimeout(() => goTo(0), 1700); return () => clearTimeout(t) }
    if (last) return
    const [a, b] = BEATS[beat]
    const t = setTimeout(() => goTo(beat + 1), 1900 + (a.length + b.length) * 38)
    return () => clearTimeout(t)
  }, [beat, phase, last])

  // Draw every frame: wake-up, the hop between beats, blinking, breathing, and the flight into the logo.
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
        if (k < HOP.crouch) pose = { ...o.from, sq: -1 }
        else if (k < HOP.crouch + 700) {
          const u = ease((k - HOP.crouch) / 700)
          pose = { ...o.from, mark: undefined, sq: 1, air: true }
          const sc = 1 + (o.scale - 1) * u
          cv.style.transform = `translate(${o.dx * u}px, ${o.dy * u - Math.sin(Math.PI * u) * 60}px) scale(${sc})`
        } else if (k < HOP.crouch + 900) pose = { eyes: 'shut', sq: -0.2 }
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
        const next = BEATS[s.beat][2]
        if (e < HOP.crouch) pose = { ...s.prev, mark: undefined, sq: -1 }
        else if (e < HOP.crouch + HOP.air) {
          const u = (e - HOP.crouch) / HOP.air
          pose = { ...s.prev, mark: undefined, sq: 1, air: true }
          lift = Math.round(Math.sin(Math.PI * u) * 6) // whole Dot pixels, so he stays on the grid
        } else if (e < HOP.crouch + HOP.air + HOP.land) pose = { ...next, mark: undefined, sq: -1 }
        else if (e < HOP.crouch + HOP.air + HOP.land + HOP.settle) pose = { ...next, mark: undefined, sq: -0.2 }
        else {
          // idle: a small breath every ~1.07 s (two beats at 112 BPM) and a blink every 1-1.5 s
          const breath = (e % 1072) < 120 ? -0.2 : 0
          if (now > s.blinkAt + 1300) s.blinkAt = now + Math.random() * 400
          pose = { ...next, sq: breath, blink: now - s.blinkAt > 0 && now - s.blinkAt < 120 }
        }
      }
      cv.style.transform = `translate(${shake}px, ${-lift * PX}px)`
      drawDot(ctx, { ...pose, t })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  const finish = (how) => {
    if (phase !== 'play') return
    if (how === 'skip') { setPhase('skip'); setTimeout(onDone, 250); return }
    // where the logo's full stop is: 77.05% across, 78.4% down the logo mark, 14.1% of its width (DOT.md)
    const logo = document.querySelector('nav a[aria-label="startsy home"] img')?.getBoundingClientRect()
    const cv = canvasRef.current.getBoundingClientRect()
    const b = DOT.box({})
    const cx = cv.left + (b.bx + b.bw / 2) * PX
    const cy = cv.top + (b.by + b.bh / 2) * PX
    const s = st.current
    s.outro = logo
      ? { start: performance.now(), from: BEATS[s.beat]?.[2] || {}, dx: logo.left + logo.width * 0.7705 - cx, dy: logo.top + logo.height * 0.784 - cy, scale: (logo.width * 0.141) / (b.bw * PX) }
      : { start: performance.now(), from: {}, dx: 0, dy: 0, scale: 1 }
    canvasRef.current.style.transformOrigin = `${(b.bx + b.bw / 2) * PX}px ${(b.by + b.bh / 2) * PX}px`
    setPhase('outro')
    setTimeout(onDone, HOP.crouch + 700 + 600)
  }
  const next = () => {
    if (phase !== 'play') return
    if (beat < 0) goTo(0)
    else if (last) finish('home')
    else goTo(beat + 1)
  }
  const nextRef = useRef(next)
  nextRef.current = next
  const finishRef = useRef(finish)
  finishRef.current = finish
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') finishRef.current('skip')
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); nextRef.current() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const touch = window.matchMedia('(pointer: coarse)').matches
  const [caption, small] = beat >= 0 ? BEATS[beat] : ['', '']
  const fading = phase !== 'play'
  return (
    <div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Meet Dot, the startsy mascot" onClick={next}
      className={`fixed inset-0 z-[60] flex cursor-pointer select-none flex-col items-center justify-center px-5 font-roboto text-white outline-none transition-colors ${phase === 'skip' ? 'opacity-0 duration-200' : ''} ${phase === 'outro' ? 'bg-transparent duration-700' : 'bg-[#16181a] duration-200'}`}>
      <button type="button" data-cta="intro_skip" onClick={(e) => { e.stopPropagation(); finish('skip') }}
        className={`absolute right-4 top-4 rounded-3xl border border-zinc-600 bg-[#16181a] px-4 py-2 text-sm text-zinc-200 transition-opacity hover:border-[#00de62] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00de62] sm:right-6 sm:top-5 ${fading ? 'opacity-0' : ''}`}>
        Skip intro
      </button>

      <div className="relative mt-24 w-full max-w-md">
        {/* Dot stands on the card's top edge, in its right-hand lane, clear of the words (DOT.md: placement) */}
        <canvas ref={canvasRef} width={DOT.W} height={DOT.H} aria-hidden="true"
          style={{ width: DOT.W * PX, height: DOT.H * PX, imageRendering: 'pixelated', left: `calc(84% - ${DOT.CX * PX}px)`, bottom: `calc(100% - ${PX}px)` }}
          className="pointer-events-none absolute z-10" />
        <div className={`min-h-[8.5rem] rounded-xl border border-white/10 bg-[#1e2020] px-5 py-5 transition-opacity duration-300 ${fading ? 'opacity-0' : ''}`}>
          {beat >= 0 && (
            <div key={beat} className="animate-[dotline_250ms_ease-out_both]" aria-live="polite">
              <p className="font-alata text-2xl leading-snug text-white">{caption}</p>
              {small && <p className="mt-2 text-base text-[#ccc]">{small}</p>}
            </div>
          )}
        </div>
        <div className={`mt-5 flex min-h-12 items-center justify-center text-sm text-zinc-400 transition-opacity ${fading ? 'opacity-0' : ''}`}>
          {last ? (
            <button type="button" data-cta="intro_done" onClick={(e) => { e.stopPropagation(); finish('home') }}
              className="inline-flex items-center gap-2 rounded-3xl bg-[#00de62] px-5 py-3 font-alata text-base text-[#16181a] hover:bg-[#00c457] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00de62]">
              Show me startsy <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : beat >= 0 && (
            <span>{touch ? 'Tap' : 'Click'} to go faster · {beat + 1} of {BEATS.length}</span>
          )}
        </div>
      </div>
    </div>
  )
}
