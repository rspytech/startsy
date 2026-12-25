// Dot as a guide (2026-12-17): after "Just looking" in his hello, Dot waits in the bottom corner, asks the visitor to
// scroll, then rides along: he hops onto the top edge of whatever part of the page is in view (each feature card, the
// "Starting made easy." words, the Community preview, the articles, the closing section) and says something about it
// (lines in dotLines.js, picked fresh each visit). Where nothing is under him he waits in the corner. He never stands
// on words: always on a top edge, in its right-hand lane (DOT.md). Poke him for a reaction; the small x hides him.
// Parts of the page opt in with `data-dot="<name>"` (names as in GUIDE).
// He also minds the shop (founder: "the website is my store, Dot manages it and greets the customer"): he notices
// what this visitor does and says so (BEHAVIOUR in dotLines.js): scrolling too fast, going up and down, waiting on
// the Join button, heading for the tab bar to leave, coming back from another tab, copying text, frantic clicking,
// resizing the window, going quiet (he dozes off, and wakes when they come back), and how fast they reached the end.
// One remark at a time, a pause between them, each kind at most twice a visit.
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { DOT, drawDot } from '../../lib/dot'
import { BEHAVIOUR, GUIDE, POKES, pick } from './dotLines'

export const GUIDE_PX = 4
const DOT_BOX = DOT.box({}) // screen pixels per Dot pixel while guiding (smaller than in the hello)
const CARDS = ['connect', 'post', 'hq']
const SECTIONS = ['intro', 'preview', 'articles', 'end']

// Where his feet go when there is nothing to stand on: the bottom-right corner (above the phone Join bar).
// Kept well clear of the screen edge, so his tuft, arms and signs (zz, !) are never cut off (founder, 2026-12-17).
export const EDGE = 24 // px between the screen edge and his widest part
export function parkSpot() {
  const half = (DOT.box({}).bw / 2 + 4) * GUIDE_PX
  return [window.innerWidth - half - EDGE, window.innerHeight - (window.innerWidth < 640 ? 92 : 24)]
}

// Which part of the page is in view, and the spot on its top edge where he can stand (or null: wait in the corner).
function whereNow(visited) {
  const h = window.innerHeight
  const mid = h / 2
  const el = (k) => document.querySelector(`[data-dot="${k}"]`)
  const end = el('end')?.getBoundingClientRect()
  if (end && end.top < h * 0.8) return ['end', end]
  // startsy world has its own Dot in it, so the guide steps aside there
  const world = el('world')?.getBoundingClientRect()
  if (world && world.top < h * 0.7 && world.bottom > h * 0.3) return ['world', null]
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

export default function DotGuide({ from, onClose }) {
  const canvasRef = useRef(null)
  const bubbleRef = useRef(null)
  const [line, setLine] = useState(null)
  const [gone, setGone] = useState(false)
  const st = useRef({ x: 0, y: 0, key: null, keyAt: 0, said: {}, visited: false, pose: null, poseUntil: 0, pokes: 0, blinkAt: 0, eye: { look: 0, lookY: 0 }, born: performance.now(), busyUntil: 0, sectionAt: 0, mirror: 1, lastRemark: 0, remarks: {}, activeAt: performance.now(), sleeping: 0 })

  const say = (l, ms = 9000) => { // long enough to read twice (founder: hold them longer)
    const s = st.current
    if (s.key === 'world') return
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
    if (from === 'skipped') say(pick('skipped', BEHAVIOUR.skipped), 9000)
    else say(pick(`guide-start-${touch ? 't' : 'm'}`, GUIDE.start[touch ? 'touch' : 'mouse']), 10000)
    const s0 = st.current
    s0.busyUntil = performance.now() + 7000

    // ---- what the visitor does ----
    // a remark about their behaviour: one at a time, 7 s apart (urgent ones sooner), each kind at most twice
    const remark = (kind, urgent) => {
      const s = st.current
      const now = performance.now()
      if ((s.remarks[kind] || 0) >= 2 || now < s.busyUntil - (urgent ? 5000 : 0) || now - s.lastRemark < (urgent ? 3000 : 9000) || (!urgent && now - s.sectionAt < 5000)) return
      s.remarks[kind] = (s.remarks[kind] || 0) + 1
      s.lastRemark = now
      s.busyUntil = now + 8000
      say(pick(`b-${kind}`, BEHAVIOUR[kind]), 8000)
    }
    // anything the visitor does wakes him (and he pretends he wasn't asleep)
    const active = () => {
      const s = st.current
      s.activeAt = performance.now()
      if (s.sleeping) {
        const wasAsleep = s.sleeping === 2
        s.sleeping = 0
        s.pose = null
        if (wasAsleep) { s.lastRemark = 0; s.busyUntil = 0; remark('wake', true) }
        else setLine(null)
      }
    }
    // scrolling: too fast, or up and down and up and down
    const trail = [] // [time, scrollY]
    let dir = 0
    let flips = []
    const onScroll = () => {
      active()
      const now = performance.now()
      const y = window.scrollY
      trail.push([now, y])
      while (trail.length && now - trail[0][0] > 400) trail.shift()
      const [t0, y0] = trail[0]
      const speed = now - t0 > 150 ? Math.abs(y - y0) / ((now - t0) / 1000) : 0 // px a second
      if (speed > window.innerHeight * 4.5 && now - st.current.born > 2500) remark('fast')
      if (trail.length > 1) {
        const d = Math.sign(y - trail[trail.length - 2][1])
        if (d && dir && d !== dir) flips.push(now)
        if (d) dir = d
        flips = flips.filter((t) => now - t < 6000)
        if (flips.length >= 4) { flips = []; remark('lost') }
      }
    }
    // the pointer resting on Join / Log in without pressing it
    let hoverT = null
    const onOver = (e) => {
      const a = e.target.closest?.('a[href]')
      clearTimeout(hoverT)
      if (!a || touch) return
      const href = a.getAttribute('href')
      if (href.startsWith('/signup')) hoverT = setTimeout(() => remark('hoverJoin', true), 1200)
      else if (href === '/login') hoverT = setTimeout(() => remark('hoverLogin', true), 700)
    }
    // the pointer leaving through the top of the window (towards the tabs and the close button)
    const onOut = (e) => { if (!e.relatedTarget && e.clientY <= 4 && !touch) remark('exit', true) }
    // back from another tab after a while
    let hiddenAt = 0
    const onVis = () => {
      if (document.hidden) { hiddenAt = performance.now(); return }
      if (hiddenAt && performance.now() - hiddenAt > 4000) { active(); st.current.lastRemark = 0; remark('tabBack', true) }
    }
    const onCopy = () => remark('copy', true)
    // four clicks in one second (not on Dot himself)
    let clicks = []
    const onDown = (e) => {
      active()
      if (e.target === canvasRef.current) return
      const now = performance.now()
      clicks = clicks.filter((t) => now - t < 1000).concat(now)
      if (clicks.length >= 4) { clicks = []; remark('rage', true) }
    }
    // resizing the window (laptops only: phones "resize" whenever the address bar slides away)
    let resizeT = null
    const onResize = () => { if (touch) return; clearTimeout(resizeT); resizeT = setTimeout(() => remark('resize'), 500) }
    const onKey = () => active()
    // quiet for 20 s: he asks if they are still there; 15 s more: he dozes off
    const idle = setInterval(() => {
      const s = st.current
      const quiet = performance.now() - s.activeAt
      if (!s.sleeping && quiet > 20000) { s.sleeping = 1; s.lastRemark = 0; s.busyUntil = 0; remark('idle', true) }
      else if (s.sleeping === 1 && quiet > 35000) { s.sleeping = 2; setLine(null); s.pose = { eyes: 'shut', mark: 'zz' }; s.poseUntil = Infinity }
    }, 1000)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerover', onOver)
    document.addEventListener('mouseout', onOut)
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('copy', onCopy)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    const stopWatching = () => {
      clearInterval(idle); clearTimeout(hoverT); clearTimeout(resizeT)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('mouseout', onOut)
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
    }

    const onMove = (e) => {
      active()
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
      // beside a card (founder: left or right of it, pointing at it), on whichever side has more room; for words he
      // waits in the corner. On phones the cards fill the width, so he stands over the card's edge.
      let mirror = 1 // -1: drawn mirrored, so his pointing arm points left
      let atCard = false
      const half = (DOT_BOX.bw / 2 + 4) * GUIDE_PX
      const mid = rect && rect.top + rect.height * 0.6
      if (isCard && mid > 140 && mid < window.innerHeight - 40) {
        const right = window.innerWidth - rect.right >= rect.left
        tx = right ? rect.right + half + 8 : rect.left - half - 8
        tx = Math.max(half + EDGE, Math.min(tx, window.innerWidth - half - EDGE))
        ty = mid
        mirror = right ? -1 : 1
        atCard = true
      } else [tx, ty] = parkSpot()
      // a new part of the page: after it has been in view for a moment, say something about it (once per visit each,
      // and never twice in a row about the same thing)
      if (key !== s.key) {
        if (s.key === 'top') s.said.top = false // going back up can be teased again next time
        s.key = key
        s.keyAt = now
        const away = key === 'world'
        cv.style.opacity = away ? 0 : 1
        cv.style.pointerEvents = away ? 'none' : ''
        if (away) setLine(null)
      } else if (now - s.keyAt > 350 && !s.said[key] && key !== 'start' && key !== 'gap' && now > s.busyUntil) {
        // (a behaviour remark still showing goes first; the part of the page waits its turn)
        s.said[key] = true
        s.sectionAt = now
        if (key === 'end') {
          // how they got here: raced to the bottom, or actually read it
          const quick = now - s.born < 25000
          say(quick ? pick('b-endFast', BEHAVIOUR.endFast) : pick('guide-end-slow', [...GUIDE.end, ...BEHAVIOUR.endSlow]))
        } else if (GUIDE[key]) say(pick(`guide-${key}`, GUIDE[key]))
      }
      if (!['top', 'start', 'gap'].includes(key)) s.visited = true
      // move: glide towards the spot; far away means he is mid-hop
      const dx = tx - s.x
      const dy = ty - s.y
      const far = Math.hypot(dx, dy) > 20
      s.x += dx * 0.14
      s.y += dy * 0.14
      const arc = far ? Math.min(40, Math.hypot(dx, dy) * 0.25) : 0
      cv.style.transform = `translate(${Math.round(s.x - DOT.CX * GUIDE_PX)}px, ${Math.round(s.y - arc - DOT.H * GUIDE_PX)}px) scaleX(${mirror})`
      // pose: his current reaction, else plain; eyes on the pointer; blink and breathe
      const base = now < s.poseUntil && s.pose ? s.pose : { eyes: 'n' }
      let pose
      if (far) pose = { ...base, mark: undefined, sq: 1, air: true, look: Math.sign(dx) * mirror }
      else if (atCard) {
        // beside a card: arm out towards it, eyes on it (the mirror turns "right" into "left")
        if (now > s.blinkAt + 1300) s.blinkAt = now + Math.random() * 400
        pose = { ...base, arms: 'point', look: 1, lookY: 0, sq: (now % 1072) < 120 ? -0.2 : 0, blink: base.eyes !== 'shut' && now - s.blinkAt > 0 && now - s.blinkAt < 120 }
      } else {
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
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); stopWatching() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- runs once; `from` never changes

  const poke = () => {
    const s = st.current
    s.activeAt = performance.now()
    if (s.sleeping) { s.sleeping = 0; s.pose = null }
    const tier = Math.min(s.pokes, POKES.length - 1)
    s.pokes += 1
    say(pick(`poke${tier}`, POKES[tier]), 3000)
  }
  const close = () => { setGone(true); setTimeout(onClose, 200) }

  return (
    <div className={`transition-opacity duration-200 ${gone ? 'opacity-0' : ''}`}>
      <canvas ref={canvasRef} width={DOT.W} height={DOT.H} onClick={poke} aria-label="Dot, the startsy mascot. Poke him." role="img"
        style={{ width: DOT.W * GUIDE_PX, height: DOT.H * GUIDE_PX, imageRendering: 'pixelated', transformOrigin: `${DOT.CX * GUIDE_PX}px 100%` }}
        className="fixed left-0 top-0 z-50 cursor-pointer transition-opacity duration-200" />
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
