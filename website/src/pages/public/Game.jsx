// "Put your business sense to the test" (2026-12-20): the startup game on the home page, just before "Starting made easy.". Seven situations that
// fit any industry (customers, pricing, money, people), one decision each. The player types a name first. The path along the top is the game's map: seven
// squares with Dot standing on the one you are at. Pick, and he hops on. At the end he runs back to the start and walks
// the path again, and each square turns green (right) or red; tapping a square makes him hop there and explain it.
// The situations, the marking and the ranking live on the server (web-backend/src/config/game.js, routes/game.js), so the
// answers are not in the page. Dot's lines: GAME in dotLines.js. While this is on screen DotGuide steps aside.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLenis } from 'lenis/react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { seenRef } from '../../lib/track'
import { FormError, Spinner, useLoad } from '../../components/ui'
import { DOT, drawDot } from '../../lib/dot'
import { GAME, pick } from './dotLines'

const STORE = 'startsy.game' // { player: random number for this browser, name, best: the game that counts }
const EASE = [0.22, 1, 0.36, 1]
const TOTAL = 7
const STEP = 300 // ms per square while Dot walks the path at the end
const seen = seenRef('game')

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

function load() {
  let s = {}
  try { s = JSON.parse(localStorage.getItem(STORE)) || {} } catch { /* broken or blocked: start fresh */ }
  if (!s.player) s.player = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  return s
}
const save = (s) => { try { localStorage.setItem(STORE, JSON.stringify(s)) } catch { /* private mode */ } }

// ---------- Dot on the path ----------
// Draws Dot on square `at`. When `at` changes he crouches, hops over in an arc and lands with a squash.
function DotOnPath({ at, pose, line, slabs, still }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const bubble = useRef(null)
  const now = useRef({ at, pose })
  useEffect(() => { now.current = { at, pose } }, [at, pose])

  useEffect(() => {
    const ctx = canvas.current.getContext('2d')
    const s = { x: null, from: 0, to: -1, t0: 0, blink: 0 }
    let raf = 0
    const draw = (t) => {
      const px = canvas.current.offsetWidth / DOT.W
      const slab = slabs.current[now.current.at]
      const goal = slab ? slab.offsetLeft + slab.offsetWidth / 2 : 0
      if (s.x === null || still) Object.assign(s, { x: goal, from: goal, to: now.current.at })
      if (s.to !== now.current.at) Object.assign(s, { from: s.x, to: now.current.at, t0: t })
      // the hop: crouch 80 ms, air, land 110 ms; a long way back takes a little longer, not much
      const air = Math.min(420, 190 + Math.abs(goal - s.from) * 0.35)
      const dt = t - s.t0
      const u = Math.max(0, Math.min(1, (dt - 80) / air))
      const hopping = s.t0 > 0 && dt < 80 + air + 110 && !still
      let lift = 0
      let p = { ...now.current.pose, t: t / 1000 }
      if (hopping) {
        s.x = s.from + (goal - s.from) * u
        lift = 4 * u * (1 - u) * Math.min(44, 14 + Math.abs(goal - s.from) * 0.2)
        if (dt < 80) p.sq = -0.5
        else if (u < 1) p = { ...p, sq: 0.2, air: true, mark: undefined, arms: 'up', look: Math.sign(goal - s.from) }
        else p.sq = -0.5
      } else {
        s.x = goal
        if (!still) {
          if (t > s.blink + 130) s.blink = t + 1400 + Math.random() * 1800
          p.blink = t > s.blink && p.eyes !== 'shut'
          p.sq = t % 1072 < 120 ? -0.2 : 0
        }
      }
      drawDot(ctx, p)
      canvas.current.style.transform = `translate(${Math.round(s.x - DOT.CX * px)}px, ${Math.round(px - lift)}px)`
      const b = bubble.current
      if (b) {
        const max = box.current.offsetWidth - b.offsetWidth
        const left = Math.max(0, Math.min(s.x - 28, max))
        b.style.opacity = hopping ? 0 : 1
        b.style.transform = `translateX(${Math.round(left)}px)`
        b.style.setProperty('--tail', `${Math.round(Math.max(12, Math.min(s.x - left - 4, b.offsetWidth - 20)))}px`)
      }
    }
    const loop = (t) => { draw(t); raf = requestAnimationFrame(loop) }
    // only runs while the path is on screen
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) raf = requestAnimationFrame(loop)
    })
    io.observe(box.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [slabs, still])

  return (
    <div ref={box} className="pointer-events-none relative h-[124px] sm:h-[148px]">
      <div ref={bubble} aria-live="polite" className="absolute bottom-[58px] left-0 w-max max-w-full sm:bottom-[78px]">
        {line && (
          <p key={line} className="relative animate-[dotline_200ms_ease-out_both] rounded-lg bg-raised px-3 py-2 font-roboto text-sm leading-snug text-soft">
            {line}
            <span aria-hidden="true" className="absolute -bottom-1 left-[var(--tail)] h-2 w-2 bg-raised" />
          </p>
        )}
      </div>
      <canvas ref={canvas} width={DOT.W} height={DOT.H} role="img" aria-label="Dot, the startsy mascot"
        style={{ imageRendering: 'pixelated' }} className="absolute bottom-0 left-0 z-10 h-[72px] w-[96px] sm:h-[96px] sm:w-[128px]" />
    </div>
  )
}

// The seven squares. While playing they only show how far you are; afterwards they are buttons, one per situation.
function Path({ at, done, marks, onOpen, slabs, topics }) {
  const tone = (i) => (marks[i] === true ? 'bg-go' : marks[i] === false ? 'bg-alert' : i < done ? 'bg-ink/70' : 'bg-ink/15')
  return (
    <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {Array.from({ length: TOTAL }, (_, i) => {
        const bar = <span className={`block h-2 rounded-[2px] transition-[background-color,transform] duration-200 ${tone(i)} ${at === i ? 'translate-y-0.5' : ''}`} />
        const Mark = marks[i] ? Check : X
        return (
          <li key={i} ref={(el) => { slabs.current[i] = el }}>
            {onOpen ? (
              <button type="button" aria-current={at === i ? 'step' : undefined} onClick={() => onOpen(i)}
                aria-label={`Situation ${i + 1}, ${topics[i]}: ${marks[i] ? 'right' : 'wrong'}`}
                className={`block w-full cursor-pointer pb-2 transition-colors duration-150 ${at === i ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                {bar}
                <span className="mt-2.5 flex h-6 items-center justify-center"><Mark size={16} strokeWidth={2} aria-hidden="true" /></span>
              </button>
            ) : bar}
          </li>
        )
      })}
    </ol>
  )
}

function Clock({ since }) {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT(Date.now() - since), 500)
    return () => clearInterval(id)
  }, [since])
  return <span aria-hidden="true">{clock(t)}</span>
}

// The panel under the path grows and shrinks smoothly when its content changes.
function Panel({ children, still }) {
  const inner = useRef(null)
  const [height, setHeight] = useState('auto')
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => inner.current && setHeight(inner.current.offsetHeight))
    ro.observe(inner.current)
    return () => ro.disconnect()
  }, [])
  return (
    <motion.div initial={false} animate={{ height }} transition={{ duration: still ? 0 : 0.35, ease: EASE }} className="-mx-1 overflow-hidden px-1">
      <div ref={inner}>{children}</div>
    </motion.div>
  )
}

// ---------- one situation ----------
function Situation({ q, picked, onPick, still }) {
  const title = useRef(null)
  useEffect(() => { title.current?.focus({ preventScroll: true }) }, [])
  const slide = still ? 0 : 28
  return (
    <motion.div initial={{ opacity: 0, x: slide }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -slide, transition: { duration: 0.14 } }}
      transition={{ duration: 0.3, ease: EASE }} className="pb-1 pt-5">
      <h3 ref={title} tabIndex={-1} className="max-w-[60ch] text-pretty font-roboto text-[1.0625rem] font-normal leading-relaxed text-soft outline-none sm:text-lg">
        {q.story} <span className="text-ink">{q.ask}</span>
      </h3>
      <div className="mt-5 grid gap-2">
        {q.options.map((text, i) => (
          <motion.button key={text} type="button" disabled={picked !== null} aria-pressed={picked === i} onClick={() => onPick(i)}
            initial={{ opacity: 0, y: still ? 0 : 8 }} animate={{ opacity: picked !== null && picked !== i ? 0.35 : 1, y: 0 }}
            transition={{ duration: 0.24, ease: EASE, delay: picked === null ? 0.06 + i * 0.045 : 0 }}
            className={`min-h-12 rounded-lg border px-4 py-3 text-left font-roboto text-[0.9375rem] leading-snug transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.99] ${picked === i ? 'border-go bg-go text-on-go' : 'border-line-strong text-ink hover:border-ink/40 hover:bg-raised'}`}>
            {text}
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}

// ---------- the results ----------
// Your place, above the ranking, with a way to take your name off it.
function MyPlace({ game, player, name, res, onBoard }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const send = async (value) => {
    setBusy(true)
    setError('')
    try { onBoard(await api(`/game/${game.id}/name`, { method: 'POST', body: { player, name: value } })) } catch (e) { setError(e.message) }
    setBusy(false)
  }
  return (
    <div className="rise mt-4 font-roboto text-soft">
      {res.name ? <><span className="text-ink">{res.name}</span>, you're number {res.rank}.{' '}</> : 'Your name is off the ranking. '}
      <button type="button" disabled={busy} onClick={() => send(res.name ? '' : name)} className="text-muted underline hover:text-ink">{res.name ? 'Take my name off' : 'Put it back'}</button>
      <FormError>{error}</FormError>
    </div>
  )
}

// Before the first game: a name is required (founder, 2026-12-20).
function NameForm({ name, setName, busy, onStart }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onStart() }}>
      <label htmlFor="game-name" className="font-roboto text-ink">What's your name?</label>
      <div className="mt-2 flex max-w-md flex-wrap gap-2">
        <input id="game-name" className="field min-w-40 flex-1" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={20} autoComplete="given-name" aria-describedby="game-name-note" />
        <button data-cta="game_play" disabled={busy} className="btn btn-go">{busy ? 'Setting up' : 'Start the game'} <ArrowRight size={18} aria-hidden="true" /></button>
      </div>
      <p id="game-name-note" className="mt-2 text-sm text-muted">Your name goes on the ranking, where every visitor can see it</p>
    </form>
  )
}

function Lesson({ q, l, still }) {
  const right = l.picked === l.right
  const slide = still ? 0 : 20
  return (
    <motion.div initial={{ opacity: 0, x: slide }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -slide, transition: { duration: 0.12 } }} transition={{ duration: 0.28, ease: EASE }}>
      <h4 className="font-alata text-xl text-ink">{q.topic}</h4>
      <p className="mt-2 max-w-[62ch] font-roboto text-muted">{q.story} {q.ask}</p>
      <dl className="mt-5 grid max-w-[66ch] gap-5 font-roboto">
        {!right && (
          <div className="grid grid-cols-[20px_1fr] gap-x-3">
            <X size={18} aria-hidden="true" className="mt-[3px] text-alert" />
            <dt className="text-ink"><span className="sr-only">Your answer: </span>{q.options[l.picked]}</dt>
            <dd className="col-start-2 mt-1 text-soft">{l.then}</dd>
          </div>
        )}
        <div className="grid grid-cols-[20px_1fr] gap-x-3">
          <Check size={18} aria-hidden="true" className="mt-[3px] text-go" />
          <dt className="text-ink"><span className="sr-only">{right ? 'Your answer, and the right one: ' : 'The right answer: '}</span>{q.options[l.right]}</dt>
          <dd className="col-start-2 mt-1 text-soft">{l.how}</dd>
        </div>
      </dl>
      {/* the rule ends with Dot's own square: he is startsy's full stop */}
      <p className="mt-6 font-alata text-2xl leading-tight text-ink">{l.rule}<span aria-hidden="true" className="ml-1 inline-block h-[0.2em] w-[0.2em] bg-go" /></p>
    </motion.div>
  )
}

// The top of the card once the game is over; the number counts up as Dot walks the path.
function Score({ res, shown }) {
  const head = useRef(null)
  useEffect(() => { head.current?.focus({ preventScroll: true }) }, [])
  const right = res.lessons.slice(0, shown).filter((l) => l.picked === l.right).length
  return (
    <div className="rise">
      <h3 ref={head} tabIndex={-1} aria-label={`${res.score} of ${TOTAL} right`} className="font-alata text-3xl text-ink outline-none">
        <span key={right} className="tnum count-up">{right}</span> of {TOTAL} right
      </h3>
      <p className="mt-1 font-roboto text-soft">
        In {clock(res.ms)}{res.ahead !== null && res.counted ? `, better than ${res.ahead}% of players` : ''}.{' '}
        {!res.counted ? 'This one was practice: your first game is the one on the ranking.'
          : !res.canRank ? 'Too quick to go on the ranking, but the lessons are yours.' : res.name && `You're number ${res.rank} on the ranking.`}
      </p>
    </div>
  )
}

function Results({ game, res, view, onView, onAgain, still }) {
  const { status } = useAuth()
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.25 }} className="pb-1 pt-4">
      <AnimatePresence mode="wait" initial={false}>
        <Lesson key={view} q={game.questions[view]} l={res.lessons[view]} still={still} />
      </AnimatePresence>
      <div className="mt-7 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-quiet" disabled={view === 0} onClick={() => onView(view - 1)}><ArrowLeft size={18} aria-hidden="true" /> Back</button>
        {view === TOTAL - 1
          ? <button type="button" data-cta="game_again" className="btn btn-quiet" onClick={onAgain}>Play again</button>
          : <button type="button" className="btn btn-quiet" onClick={() => onView(view + 1)}>Next situation <ArrowRight size={18} aria-hidden="true" /></button>}
      </div>
      {status !== 'in' && (
        <p className="mt-6 border-t border-line pt-5 font-roboto text-soft">
          Facing one of these for real? <Link to="/signup" data-cta="game_join" className="text-go underline">Join startsy</Link> and ask founders who have been there.
        </p>
      )}
    </motion.div>
  )
}

// ---------- the ranking ----------
function Ranking({ info, error, myId, me, onHide, still, children }) {
  const { user } = useAuth()
  const rows = info?.top || []
  const outside = me?.name && !rows.some((t) => t.id === myId)
  const row = (t, place, mine) => (
    <motion.li key={t.id} layout={still ? false : 'position'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: EASE }}
      className={`grid min-h-11 grid-cols-[24px_1fr_auto_44px] items-center gap-x-3 border-t border-line font-roboto ${mine ? 'text-go' : 'text-soft'} ${place > 5 && !mine ? 'max-lg:hidden' : ''}`}>
      <span className={`tnum ${mine ? '' : 'text-muted'}`}>{place}</span>
      <span className={`flex min-w-0 items-center gap-2 ${mine ? '' : 'text-ink'}`}>
        <span className="truncate">{t.name}</span>
        {mine && <span className="text-sm">you</span>}
        {user?.isAdmin && !mine && <button type="button" onClick={() => onHide(t.id)} aria-label={`Take ${t.name} off the ranking`} title="Take this name off" className="p-1.5 text-muted hover:text-ink"><X size={14} aria-hidden="true" /></button>}
      </span>
      <span className="tnum">{t.score}/{TOTAL}</span>
      <span className={`tnum text-right ${mine ? '' : 'text-muted'}`}>{clock(t.ms)}</span>
    </motion.li>
  )
  return (
    <div>
      <h3 className="font-alata text-xl text-ink">Ranking</h3>
      <p className="mt-1 font-roboto text-soft">
        {info ? info.played
          ? <><span key={info.played} className="tnum count-up text-ink">{info.played.toLocaleString('en-IN')}</span> {info.played === 1 ? 'person has' : 'people have'} played</>
          : 'Nobody has played yet' : error ? 'The ranking could not load right now' : 'Loading the ranking'}
      </p>
      {children}
      <ol className="mt-4 border-b border-line" aria-label="Best players, most right answers first, then fastest">
        {rows.map((t, i) => row(t, i + 1, t.id === myId))}
        {outside && row({ id: myId, name: me.name, score: me.score, ms: me.ms }, me.rank, true)}
        {info && !rows.length && <li className="border-t border-line py-4 font-roboto text-muted">First place is free</li>}
        {!info && !error && Array.from({ length: 5 }, (_, i) => <li key={i} className="flex h-11 items-center border-t border-line"><span className="skel h-3 w-2/3" /></li>)}
      </ol>
      <p className="mt-3 text-sm text-muted">Most right answers first, then the fastest</p>
    </div>
  )
}

// ---------- the game ----------
export default function Game({ sectionRef }) {
  const still = useReducedMotion()
  const lenis = useLenis()
  const { user } = useAuth()
  const [store, setStore] = useState(load)
  const board = useLoad(() => api('/game', { auth: false }), [])
  const [fresh, setFresh] = useState(null) // a newer ranking than the one loaded with the page
  const info = fresh || board.data
  const [phase, setPhase] = useState('idle') // idle | starting | play | marking | result
  const [game, setGame] = useState(null) // { id, questions, at: when it started }
  const [answers, setAnswers] = useState([])
  const [picked, setPicked] = useState(null)
  const [res, setRes] = useState(null)
  const [shown, setShown] = useState(0) // how many squares Dot has already turned green or red
  const [at, setAt] = useState(0) // the square he stands on
  const [dot, setDot] = useState(() => pick(store.best ? 'game-back' : 'game-idle', store.best ? GAME.back : GAME.idle))
  const [error, setError] = useState('')
  const [typed, setTyped] = useState(null) // the name box; null = not touched yet
  const name = typed ?? store.name ?? user?.name?.split(' ')[0].slice(0, 20) ?? ''
  const stage = useRef(null)
  const slabs = useRef([])
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  // keep the path and the situation in view (the options can be a screen below the story on a phone)
  const toStage = useCallback((always) => {
    const top = stage.current.getBoundingClientRect().top
    if (!always && top >= 56) return
    const y = Math.max(0, window.scrollY + top - 72)
    if (lenis) lenis.scrollTo(y, { duration: 0.8, force: true })
    else window.scrollTo({ top: y })
  }, [lenis])

  const start = async () => {
    setPhase('starting')
    setError('')
    const slow = setTimeout(() => alive.current && setDot(pick('game-slow', GAME.slow)), 2500)
    try {
      const g = await api('/game/start', { method: 'POST', body: { player: store.player, name } })
      if (!alive.current) return
      const s = { ...store, name }
      setStore(s)
      save(s)
      setGame({ ...g, at: Date.now() })
      setAnswers([])
      setPicked(null)
      setRes(null)
      setShown(0)
      setAt(0)
      const [hello, pose] = pick('game-q0', GAME.situations[0])
      setDot([hello.replace('{name}', name.trim()), pose])
      setPhase('play')
      toStage(true)
    } catch (e) { if (alive.current) { setError(e.message); setPhase('idle') } } finally { clearTimeout(slow) }
  }

  const finish = async (list) => {
    setPhase('marking')
    setError('')
    setDot(pick('game-marking', GAME.marking))
    let r
    try { r = await api(`/game/${game.id}/finish`, { method: 'POST', body: { player: store.player, answers: list } }) } catch (e) { if (alive.current) setError(e.message); return }
    if (!alive.current) return
    const first = Math.max(0, r.lessons.findIndex((l) => l.picked !== l.right))
    setRes(r)
    setFresh(r)
    if (r.counted) { const s = { ...store, best: { id: r.id, score: r.score, ms: r.ms, name: r.name, rank: r.rank } }; setStore(s); save(s) }
    if (still) { setShown(TOTAL); setAt(first) }
    setPhase('result')
    toStage(true)
    const verdict = r.score === TOTAL ? 'perfect' : r.score >= 5 ? 'high' : r.score >= 3 ? 'mid' : 'low'
    if (!still) {
      // the walk: back to the first square, then along the path, turning each one as he lands on it
      setDot([null, { eyes: 'wide' }])
      setAt(0)
      await wait(620)
      for (let i = 0; i < TOTAL && alive.current; i++) {
        setAt(i)
        if (i) await wait(STEP)
        setShown(i + 1)
        setDot([null, r.lessons[i].picked === r.lessons[i].right ? { eyes: 'happy', arms: 'up' } : { eyes: 'wide', mouth: 'o' }])
        await wait(80)
      }
      await wait(250)
      if (!alive.current) return
      setAt(first)
    }
    setDot(pick(`game-${verdict}`, GAME[verdict]))
  }

  const onPick = async (i) => {
    if (picked !== null) return
    setPicked(i)
    setDot((d) => [d[0], GAME.nod[answers.length % GAME.nod.length]])
    await wait(still ? 250 : 480)
    if (!alive.current) return
    const list = [...answers, i]
    setAnswers(list)
    setPicked(null)
    if (list.length === TOTAL) return finish(list)
    setAt(list.length)
    setDot(pick(`game-q${list.length}`, GAME.situations[list.length]))
    toStage()
  }

  const open = (i) => {
    if (i === at || shown < TOTAL) return
    const ok = res.lessons[i].picked === res.lessons[i].right
    setAt(i)
    setDot(pick(ok ? 'game-right' : 'game-wrong', ok ? GAME.right : GAME.wrong))
    toStage()
  }

  const onBoard = (b) => {
    setFresh(b)
    setRes((r) => ({ ...r, name: b.name, rank: b.rank }))
    const s = { ...store, best: { ...store.best, name: b.name, rank: b.rank } }
    setStore(s)
    save(s)
  }
  const onHide = async (id) => { try { setFresh(await api(`/admin/game/${id}/hide-name`, { method: 'POST' })) } catch { /* the name simply stays */ } }

  const playing = phase === 'play' || phase === 'marking'
  const marks = res && phase === 'result' ? res.lessons.map((l, i) => (i < shown ? l.picked === l.right : null)) : []
  const best = store.best

  return (
    <section ref={(el) => { sectionRef.current = el; return seen(el) }} data-dot="game" aria-labelledby="game-title" className="relative z-10 mx-auto max-w-5xl px-4 text-white">
      <h2 id="game-title" className="font-alata text-3xl text-zinc-50 sm:text-4xl">Put your business sense to the test</h2>
      <p className="mt-3 max-w-[62ch] font-roboto text-lg text-[#ccc]">
        Seven situations about customers, pricing, money and people, in any industry. Decide on each one, then see what it would have done to your startup.
      </p>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
        <div ref={stage} className="rounded-xl border border-line-strong bg-surface p-4 sm:p-6">
          {phase === 'result' ? <Score res={res} shown={shown} /> : <div className="tnum flex h-6 items-center justify-between font-roboto text-sm text-muted">
            <span>{playing ? `${Math.min(answers.length + 1, TOTAL)} of ${TOTAL}` : 'About 3 minutes, no account needed'}</span>
            {phase === 'play' && <Clock since={game.at} />}
          </div>}
          <div className="relative">{/* Dot finds his square by its place in here */}
          <DotOnPath at={at} pose={dot[1]} line={dot[0]} slabs={slabs} still={still} />
          <Path at={at} done={answers.length} marks={marks} slabs={slabs} topics={game?.questions.map((q) => q.topic) || []}
            onOpen={phase === 'result' && shown === TOTAL ? open : null} />
          </div>
          <Panel still={still}>
            <AnimatePresence mode="wait" initial={false}>
              {phase === 'play' && <Situation key={`q${answers.length}`} q={game.questions[answers.length]} picked={picked} onPick={onPick} still={still} />}
              {phase === 'marking' && (
                <motion.div key="marking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex min-h-40 flex-col items-start justify-center gap-4 pt-5">
                  {error ? <><FormError>{error}</FormError><button type="button" className="btn btn-quiet" onClick={() => finish(answers)}>Try again</button></> : <Spinner label="Checking your answers" />}
                </motion.div>
              )}
              {phase === 'result' && <Results key="result" game={game} res={res} view={shown === TOTAL ? at : Math.max(0, res.lessons.findIndex((l) => l.picked !== l.right))} onView={open} onAgain={start} still={still} />}
              {(phase === 'idle' || phase === 'starting') && (
                <motion.div key="idle" exit={{ opacity: 0, transition: { duration: 0.12 } }} className="pb-1 pt-6">
                  {best ? (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                      <button type="button" data-cta="game_again" disabled={phase === 'starting'} onClick={start} className="btn btn-go">{phase === 'starting' ? 'Setting up' : 'Play again'} <ArrowRight size={18} aria-hidden="true" /></button>
                      <p className="font-roboto text-soft">{store.name}, you got {best.score} of {TOTAL} right in {clock(best.ms)}</p>
                    </div>
                  ) : <NameForm name={name} setName={setTyped} busy={phase === 'starting'} onStart={start} />}
                  <div className="mt-3 empty:hidden"><FormError>{error}</FormError></div>
                </motion.div>
              )}
            </AnimatePresence>
          </Panel>
        </div>
        <Ranking info={info} error={board.error} myId={best?.id} me={best} onHide={onHide} still={still}>
          {phase === 'result' && res.canRank && <MyPlace game={game} player={store.player} name={store.name} res={res} onBoard={onBoard} />}
        </Ranking>
      </div>
    </section>
  )
}
