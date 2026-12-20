// /search (2026-12-21): first the levels game, then its ranking, then people to follow.
// The game: each member plays the role they picked at sign-up (both roles: a switch). Three levels, Easy, Medium and Hard;
// a round is five situations that fit any industry, new ones every time, marked one by one on the server
// (web-backend/src/config/play.js, routes/play.js). Four right passes the level and opens the next. Passing puts the level
// in the member's tag everywhere (RoleTag: L1 as is, L2 green, L3 gold). Points: the best passed round on each level.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Flame, Lock, Search as SearchIcon, Trophy, X } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { DOT, drawDot } from '../../lib/dot'
import RoleTag, { levelTone } from '../../components/RoleTag'
import { Avatar, Empty, ErrorState, FormError, Spinner, useLoad, useTitle } from '../../components/ui'

const LEVELS = [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']]
const MAX = 360 // the most points one role can have (60 + 120 + 180)
const ROLE = { founder: 'Founder', builder: 'Builder' }
const MEDAL = { 1: 'text-gold', 2: 'text-[#cfd4d8]', 3: 'text-[#d9a273]' }
const any = (list) => list[Math.floor(Math.random() * list.length)]

const SAY = {
  map: ['Five situations. Four right and the level is yours.', 'New situations every round. No peeking at last time.', 'Answer fast for bonus points. Think first, though.'],
  right: ['Exactly that.', 'Spot on.', 'You have done this before.', 'Correct. I am taking notes.'],
  wrong: ['Close. Read the why.', 'Not this one. Happens to the best.', 'Now you know. That is the point.'],
  pass: ['Level done. Your tag just changed.', 'Passed. Everyone can see it now.'],
  fail: ['Not this time. New situations are waiting.', 'Almost. Try a fresh set.'],
}
const POSE = {
  map: { eyes: 'determined', arms: 'hips' },
  think: { eyes: 'n', lookY: 1 },
  right: { eyes: 'happy', mouth: 'grin', arms: 'up' },
  wrong: { eyes: 'worried', sweat: true },
  pass: { eyes: 'star', mouth: 'grin', blush: true, mark: 'spark', arms: 'up' },
  fail: { eyes: 'sad', arms: 'down' },
}

// Dot in one pose, blinking now and then.
function Dot({ pose, size = 3 }) {
  const ref = useRef(null)
  useEffect(() => {
    const ctx = ref.current.getContext('2d')
    drawDot(ctx, pose)
    if (pose.eyes === 'shut' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let off
    const blink = setInterval(() => { drawDot(ctx, { ...pose, blink: true }); off = setTimeout(() => drawDot(ctx, pose), 130) }, 3200)
    return () => { clearInterval(blink); clearTimeout(off) }
  }, [pose])
  return <canvas ref={ref} width={DOT.W} height={DOT.H} aria-hidden="true" style={{ width: DOT.W * size, height: DOT.H * size, imageRendering: 'pixelated' }} className="shrink-0" />
}

function Says({ pose, line }) {
  return (
    <div className="flex items-end gap-2">
      <Dot pose={pose} size={2.5} />
      {line && <p key={line} className="rise mb-3 rounded-xl rounded-bl-sm border border-line-strong bg-raised px-3 py-2 text-sm text-soft">{line}</p>}
    </div>
  )
}

// Little green squares bursting out of a passed level.
function Burst() {
  const bits = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    const r = 46 + (i % 3) * 18
    return { '--x': `${Math.round(Math.cos(a) * r)}px`, '--y': `${Math.round(Math.sin(a) * r)}px`, '--d': `${(i % 4) * 40}ms` }
  })
  return <span aria-hidden="true" className="pointer-events-none absolute inset-0">{bits.map((s, i) => <span key={i} className={`bit ${i % 3 === 0 ? 'bg-gold' : 'bg-go'}`} style={s} />)}</span>
}

// ---------- the levels ----------
function LevelMap({ info, track, onTrack, onPlay, busy, error }) {
  const done = info.levels[track] || 0
  const best = info.best[track] || {}
  const xp = info.xp[track] || 0
  const [chosen, setChosen] = useState(null)
  const level = chosen && chosen <= done + 1 ? chosen : Math.min(done + 1, 3)
  const [line] = useState(() => any(SAY.map))
  return (
    <>
      {info.tracks.length > 1 && (
        <div className="mt-4 flex gap-1.5" role="group" aria-label="Which game">
          {info.tracks.map((t) => <button key={t} className="chip" aria-pressed={t === track} onClick={() => { onTrack(t); setChosen(null) }}>{ROLE[t]} game</button>)}
        </div>
      )}
      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-soft"><span className="tnum font-medium text-ink">{xp}</span> points</span>
          <span className="tnum text-muted">most is {MAX}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Points" aria-valuemin={0} aria-valuemax={MAX} aria-valuenow={xp}>
          <div className="h-full origin-left rounded-full bg-go transition-transform duration-500" style={{ transform: `scaleX(${xp / MAX})` }} />
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-3 gap-2">
        {LEVELS.map(([n, name]) => {
          const passed = n <= done
          const open = n <= done + 1
          const on = n === level
          return (
            <li key={n}>
              <button type="button" disabled={!open} onClick={() => setChosen(n)} aria-pressed={on}
                aria-label={`Level ${n}, ${name}${passed ? ', passed' : open ? '' : ', locked'}`}
                className={`flex h-full w-full flex-col items-start rounded-xl border p-3 text-left transition-colors ${on ? 'border-ink bg-raised' : 'border-line-strong hover:border-white/30'} ${open ? '' : 'opacity-60'}`}>
                <span className={`text-2xl font-medium leading-none ${open ? levelTone(n) || 'text-ink' : 'text-muted'}`}>L{n}</span>
                <span className="mt-1 text-sm text-soft">{name}</span>
                <span className="mt-3 flex items-center gap-1 text-xs text-muted">
                  {passed ? <><Check size={14} className="text-go" aria-hidden="true" /><span className="tnum">Best {best[n]?.points || 0}</span></>
                    : open ? 'Open' : <><Lock size={13} aria-hidden="true" />Pass L{n - 1}</>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <Says pose={POSE.map} line={line} />
        <button className="btn btn-go" data-cta="play_start" disabled={busy} onClick={() => onPlay(track, level)}>
          {busy ? <Spinner label="Starting" /> : done >= level ? `Play level ${level} again` : `Play level ${level}`}
        </button>
      </div>
      <FormError>{error}</FormError>
    </>
  )
}

// ---------- a round ----------
function Round({ round, onDone }) {
  const [at, setAt] = useState(0)
  const [marks, setMarks] = useState([]) // { pick, right, correct, why }
  const [picked, setPicked] = useState(null)
  const [error, setError] = useState('')
  const [line, setLine] = useState(null)
  const next = useRef(null)
  const top = useRef(null)
  const q = round.questions[at]
  const mark = marks[at]
  let streak = 0
  for (let i = marks.length - 1; i >= 0 && marks[i].right; i--) streak++

  const choose = async (i) => {
    if (picked !== null || mark) return
    setPicked(i)
    setError('')
    try {
      const d = await api(`/play/${round.id}/answer`, { method: 'POST', body: { pick: i } })
      setMarks((m) => [...m, { pick: i, ...d }])
      setLine(any(d.right ? SAY.right : SAY.wrong))
      if (d.result) round.result = d.result
      setTimeout(() => { next.current?.focus({ preventScroll: true }); next.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, 80)
    } catch (e) { setError(e.message) } finally { setPicked(null) }
  }
  const go = () => {
    if (round.result) return onDone(round.result)
    setAt(at + 1)
    setLine(null)
    top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  const tone = (i) => {
    if (!mark) return picked === i ? 'border-ink bg-raised' : 'border-line-strong hover:border-white/30 hover:bg-raised'
    if (i === mark.correct) return 'border-go bg-go/10 text-ink'
    if (i === mark.pick) return 'nudge border-alert text-ink'
    return 'border-line text-muted'
  }

  return (
    <div ref={top} className="mt-4 scroll-mt-16">
      <div className="flex items-center justify-between text-sm">
        <span className="text-soft"><span className={`font-medium ${levelTone(round.level) || 'text-ink'}`}>L{round.level}</span> · {LEVELS[round.level - 1][1]}</span>
        {streak >= 2 && <span key={streak} className="pop-in tnum flex items-center gap-1 text-go"><Flame size={15} aria-hidden="true" />{streak} in a row</span>}
      </div>
      <ol className="mt-2 grid grid-cols-5 gap-1.5" aria-label="Situations">
        {round.questions.map((_, i) => (
          <li key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${marks[i] ? (marks[i].right ? 'bg-go' : 'bg-alert') : i === at ? 'bg-ink' : 'bg-raised'}`}>
            <span className="sr-only">{marks[i] ? (marks[i].right ? 'right' : 'wrong') : i === at ? 'now' : 'to come'}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted">
        <span>Speed bonus</span>
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-raised"><span className="drain block h-full rounded-full bg-gold/70" style={{ animationDuration: `${round.seconds}s` }} /></span>
      </div>

      <div key={at} className="rise mt-5">
        <p className="text-sm text-muted">Situation {at + 1} of {round.questions.length}</p>
        <h3 className="mt-1 text-lg leading-snug text-ink">{q.ask}</h3>
        <ul className="mt-4 flex flex-col gap-2">
          {q.options.map((o, i) => (
            <li key={i}>
              <button type="button" onClick={() => choose(i)} disabled={!!mark || picked !== null} aria-pressed={mark ? mark.pick === i : picked === i}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:cursor-default ${tone(i)}`}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs ${mark && i === mark.correct ? 'border-go bg-go text-on-go' : mark && i === mark.pick ? 'border-alert bg-alert text-night' : 'border-line-strong text-muted'}`} aria-hidden="true">
                  {mark && i === mark.correct ? <Check size={15} strokeWidth={2.5} /> : mark && i === mark.pick ? <X size={15} strokeWidth={2.5} /> : 'ABCD'[i]}
                </span>
                <span>{o}</span>
                {picked === i && <span className="ml-auto"><Spinner label="Checking" /></span>}
              </button>
            </li>
          ))}
        </ul>
        <FormError>{error}</FormError>
        {mark && (
          <div className="rise mt-4" aria-live="polite">
            <Says pose={mark.right ? POSE.right : POSE.wrong} line={line} />
            <p className="mt-2 text-soft"><span className={`font-medium ${mark.right ? 'text-go' : 'text-alert'}`}>{mark.right ? 'Right.' : 'Not quite.'}</span> {mark.why}</p>
            <div className="mt-4 flex justify-end">
              <button ref={next} className="btn btn-go min-w-32 scroll-mb-24 lg:scroll-mb-6" onClick={go}>{round.result ? 'See result' : 'Next'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- the result ----------
function Result({ res, track, user, onNext, onAgain, onBack }) {
  const [line] = useState(() => any(res.passed ? SAY.pass : SAY.fail))
  const tagUser = { roles: [track], levels: { [track]: res.level } }
  return (
    <div className="rise mt-4" aria-live="polite">
      <div className="flex items-center gap-4">
        <div className="relative grid size-24 shrink-0 place-items-center rounded-2xl border border-line-strong bg-raised">
          {res.newLevel > 0 && <Burst />}
          <span className="tnum font-display text-3xl text-ink">{res.right}<span className="text-lg text-muted">/{res.of}</span></span>
        </div>
        <div className="min-w-0">
          <p className={`font-display text-xl ${res.passed ? 'text-ink' : 'text-soft'}`}>{res.passed ? <>Level <span className="font-sans font-medium">{res.played}</span> passed</> : `${res.pass} right passes the level`}</p>
          {res.newLevel > 0 && <p className="drop-in mt-1 text-sm text-muted" style={{ '--d': '300ms' }}>Your tag now says <span className="text-soft"><RoleTag user={{ ...user, levels: { ...user.levels, ...tagUser.levels } }} /></span></p>}
          {!res.passed && <p className="mt-1 text-sm text-muted">The next round brings new situations.</p>}
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
        {[
          ['This round', `${res.points}`, !res.passed ? 'pass to count' : res.bonus ? `incl. ${res.bonus} for speed` : 'points'],
          ['Your points', `${res.xp}`, res.gained > 0 ? `+${res.gained}` : 'best rounds count'],
          ['Ranking', res.place ? `#${res.place.rank}` : '–', res.place ? `${ROLE[track]}s` : 'pass a level'],
        ].map(([k, v, s]) => (
          <div key={k} className="rounded-xl border border-line bg-surface px-2 py-3">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="tnum mt-1 font-display text-xl text-ink">{v}</dd>
            <dd className={`mt-0.5 text-xs ${s.startsWith('+') ? 'text-go' : 'text-muted'}`}>{s}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <Says pose={res.passed ? POSE.pass : POSE.fail} line={line} />
        <div className="flex flex-wrap gap-2">
          <button className="btn px-3 text-muted hover:text-ink" onClick={onBack}>All levels</button>
          {res.passed && res.played < 3 && <button className="btn btn-quiet" data-cta="play_again" onClick={onAgain}>Play again</button>}
          {res.passed && res.played < 3
            ? <button className="btn btn-go" data-cta="play_next" onClick={() => onNext(res.played + 1)}>Play level {res.played + 1}</button>
            : <button className="btn btn-go" data-cta="play_again" onClick={onAgain}>Play again</button>}
        </div>
      </div>
    </div>
  )
}

function LevelGame({ onScore }) {
  const { user, setUser } = useAuth()
  const info = useLoad('/play')
  const [track, setTrack] = useState(null)
  const [round, setRound] = useState(null)
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const box = useRef(null)
  const d = info.data
  const t = track && d?.tracks.includes(track) ? track : d?.tracks[0]

  const play = async (tr, level) => {
    setBusy(true)
    setError('')
    try {
      const r = await api('/play/start', { method: 'POST', body: { track: tr, level } })
      setRes(null)
      setRound(r)
      box.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const done = (result) => {
    setRes({ ...result, track: round.track, played: round.level })
    setRound(null)
    // the new level shows in your own tag at once; the lists catch up on their next load
    setUser((u) => ({ ...u, levels: { ...u.levels, [round.track]: result.level } }))
    info.set({
      ...d,
      levels: { ...d.levels, [round.track]: result.level },
      xp: { ...d.xp, [round.track]: result.xp },
      best: { ...d.best, [round.track]: { ...d.best[round.track], [round.level]: { ...(d.best[round.track]?.[round.level] || {}), points: Math.max(result.passed ? result.points : 0, d.best[round.track]?.[round.level]?.points || 0) } } },
    })
    onScore(round.track)
    requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }

  return (
    <section ref={box} aria-labelledby="game-title" className="scroll-mt-16 border-b border-line px-4 py-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="game-title" className="font-display text-xl text-ink">Level up</h2>
          <p className="mt-0.5 text-sm text-muted">{t ? `The ${ROLE[t].toLowerCase()} game: real situations from any industry` : 'Situations from any industry'}</p>
        </div>
        <Trophy size={20} className="mt-1 text-gold" aria-hidden="true" />
      </div>
      {info.error ? <ErrorState error={info.error} onRetry={info.retry} />
        : !d ? <div className="mt-4 grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="skel h-24 rounded-xl" />)}</div>
        : !t ? <Empty title="Pick a role first" action={<Link to="/settings" className="btn btn-go">Open Settings</Link>}>The game follows the role on your profile: Founder, Builder or both.</Empty>
        : round ? <Round key={round.id} round={round} onDone={done} />
        : res ? <Result res={res} track={res.track} user={user} onNext={(l) => play(res.track, l)} onAgain={() => play(res.track, res.played)} onBack={() => setRes(null)} />
        : <LevelMap info={d} track={t} onTrack={setTrack} onPlay={play} busy={busy} error={error} />}
    </section>
  )
}

// ---------- the ranking ----------
function Ranking({ initial, version, myId }) {
  const [pickedTrack, setTrack] = useState(null)
  const track = pickedTrack || initial
  const board = useLoad(`/play/board?track=${track}`, [track, version])
  const b = board.data
  const Row = ({ r, me }) => (
    <li className={`flex items-center gap-3 px-4 py-2.5 ${me ? 'bg-surface' : ''}`}>
      <span className={`tnum w-6 shrink-0 text-center font-medium ${MEDAL[r.rank] || "text-muted"}`}>{r.rank}</span>
      {r.user ? <Link to={`/u/${r.user.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar user={r.user} size={36} />
        <span className="min-w-0">
          <span className="block truncate text-ink">{r.user.name || r.user.username}{me && <span className="text-muted"> (you)</span>}</span>
          <span className="block truncate text-xs text-muted"><RoleTag user={r.user} /></span>
        </span>
      </Link> : <span className="min-w-0 flex-1 text-ink">You</span>}
      <span className="tnum shrink-0 text-sm text-soft">{r.xp}<span className="text-muted"> pts</span></span>
    </li>
  )
  const inTop = b?.top.some((r) => r.user?.id === myId)
  return (
    <section aria-labelledby="rank-title" className="border-b border-line py-5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4">
        <h2 id="rank-title" className="font-display text-xl text-ink">Ranking</h2>
        <div className="flex gap-1.5" role="group" aria-label="Which ranking">
          {['founder', 'builder'].map((t) => <button key={t} className="chip !min-h-9" aria-pressed={t === track} onClick={() => setTrack(t)}>{ROLE[t]}s</button>)}
        </div>
      </div>
      {board.error ? <ErrorState error={board.error} onRetry={board.retry} />
        : !b ? <div className="mt-3 flex flex-col gap-2 px-4">{[0, 1, 2].map((i) => <div key={i} className="skel h-10" />)}</div>
        : !b.top.length ? <Empty title="Nobody on the board yet">Pass level 1 of the {ROLE[track].toLowerCase()} game to be first.</Empty>
        : <>
          <p className="tnum mt-1 px-4 text-sm text-muted">{b.players} {b.players === 1 ? 'player' : 'players'} · best rounds on each level count</p>
          <ol className="mt-2">
            {b.top.map((r) => <Row key={r.rank} r={r} me={r.user?.id === myId} />)}
            {b.me && !inTop && <><li aria-hidden="true" className="px-4 text-muted">⋮</li><Row r={{ ...b.me, user: null }} me /></>}
          </ol>
        </>}
    </section>
  )
}

// ---------- people ----------
function PersonRow({ u }) {
  const [following, setFollowing] = useState(!!u.following)
  const [busy, setBusy] = useState(false)
  const toggle = async () => {
    setBusy(true)
    setFollowing(!following)
    try { await api(`/users/${u.username}/follow`, { method: following ? 'DELETE' : 'POST' }) } catch { setFollowing(following) } finally { setBusy(false) }
  }
  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
      <Link to={`/u/${u.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar user={u} size={44} />
        <span className="min-w-0">
          <span className="block truncate text-ink">{u.name || u.username}</span>
          <span className="block truncate text-sm text-muted"><RoleTag user={u} />{u.place ? ` · ${u.place}` : ''}</span>
          {u.line && <span className="block truncate text-sm text-soft">{u.line}</span>}
        </span>
      </Link>
      <button className={`btn !min-h-9 shrink-0 px-4 text-sm ${following ? 'btn-quiet' : 'btn-go'}`} data-cta="search_follow" disabled={busy} onClick={toggle} aria-pressed={following}>
        {following ? 'Following' : 'Follow'}
      </button>
    </li>
  )
}

function People() {
  const [q, setQ] = useState('')
  const [found, setFound] = useState({ q: '', people: null, error: null })
  const suggested = useLoad('/users/suggested')
  const term = q.trim()
  useEffect(() => {
    if (term.length < 2) return
    let live = true
    const t = setTimeout(() => {
      api(`/users/search?q=${encodeURIComponent(term)}`).then(
        (d) => live && setFound({ q: term, people: d.people, error: null }),
        (error) => live && setFound({ q: term, people: [], error }),
      )
    }, 250)
    return () => { live = false; clearTimeout(t) }
  }, [term])
  const searching = term.length >= 2
  const list = searching ? (found.q === term ? found.people : null) : suggested.data?.people
  return (
    <section aria-labelledby="people-title" className="py-5">
      <h2 id="people-title" className="px-4 font-display text-xl text-ink">People to follow</h2>
      <div className="relative mx-4 mt-3">
        <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input type="search" className="field !pl-10" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60}
          placeholder="Name, college, city, startup or skill" aria-label="Search people" enterKeyHint="search" />
      </div>
      <p className="mt-3 px-4 text-sm text-muted" aria-live="polite">
        {searching ? (list ? `${list.length === 20 ? '20 or more' : list.length} ${list.length === 1 ? 'person' : 'people'}` : 'Searching') : 'Suggested for you'}
      </p>
      {found.error && searching ? <ErrorState error={found.error} />
        : !list ? <div className="mt-2 flex flex-col gap-2 px-4">{[0, 1, 2].map((i) => <div key={i} className="skel h-14" />)}</div>
        : !list.length ? <Empty title={searching ? 'No one found' : 'You follow everyone we would suggest'}>{searching ? 'Try a first name, a college or a skill.' : 'Search for someone by name above.'}</Empty>
        : <ul className="mt-1">{list.map((u) => <PersonRow key={u.id} u={u} />)}</ul>}
    </section>
  )
}

export default function Search() {
  useTitle('Search')
  const { user } = useAuth()
  const [version, setVersion] = useState(0)
  const [rankTrack, setRankTrack] = useState(user.roles?.includes('founder') ? 'founder' : 'builder')
  return (
    <>
      <h1 className="border-b border-line px-4 py-4 font-display text-2xl">Search</h1>
      <LevelGame onScore={(t) => { setRankTrack(t); setVersion((v) => v + 1) }} />
      <Ranking key={rankTrack} initial={rankTrack} version={version} myId={user.id} />
      <People />
    </>
  )
}
