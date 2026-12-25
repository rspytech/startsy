// /world (docs/WORLD.md): a town of startsy world. On top the town itself; under it your startup, what to do next, what
// people say and the news. The first time: make your player, then a short tour on the real page.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronDown, Map as MapIcon, Route, Trophy, Users, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../../lib/api'
import { isFresh } from '../../../lib/seen'
import { useLive, useNewDay } from '../../../lib/live'
import { track } from '../../../lib/track'
import { BUILDING, PLACE_KINDS, STATE, forget, inWords, keepLook, keepTown, lasts, many } from '../../../lib/world'
import { useStuck } from '../../../lib/waiting'
import { Says } from '../../../components/Dot'
import { ErrorState, useLoad, useTitle } from '../../../components/ui'
import PersonSheet from '../../../components/world/PersonSheet'
import Sheet from '../../../components/world/Sheet'
import Town from '../../../components/world/Town'
import { LittleIndia, Mark, News, RowLink, Section, Small, Street } from '../../../components/world/parts'
import PlayerCard from './PlayerCard'
import Tour from './Tour'

const POSE = { party: { eyes: 'happy', mouth: 'grin', arms: 'up' }, hello: { eyes: 'happy', arms: 'wave' }, go: { eyes: 'determined', arms: 'hips' }, think: { eyes: 'n', lookY: 1 }, worried: { eyes: 'worried', sweat: true } }

// What I would do now: one sentence and one button.
function nextStep({ player, mine, teams, job, last }, opened) {
  if (opened && mine && !mine.customers) return { pose: 'party', line: `${mine.name} is open. Nobody has heard of it yet, so go and tell people.`, to: `/world/s/${mine.id}`, state: { move: 'tell' }, label: 'Tell people' }
  if (job) return { pose: 'go', line: `Under way: ${job.title}. ${job.daysLeft > 0 ? `${many(job.daysLeft, 'day')} to go.` : 'It ends today.'}${job.todo ? '' : ' Meanwhile, tap somebody in the town and ask.'}`, to: `/world/j/${job.id}`, label: job.todo ? 'Go on with it' : 'See how it goes' }
  if (mine) {
    const to = `/world/s/${mine.id}`
    if (!mine.launched) return mine.made === 'Not ready'
      ? { pose: 'go', line: `${mine.name} has a sign and nothing to sell yet. Build it first.`, to, label: 'Start building' }
      : mine.made === 'Rough' ? { pose: 'go', line: `${mine.name} works, and it is still rough. A little more, then open.`, to, label: 'Go on building' }
      : { pose: 'hello', line: 'It works. Open the shutter and let people in.', to, label: 'Open to customers' }
    if (mine.daysLeft != null && mine.daysLeft < 45) return { pose: 'worried', line: `The money lasts ${many(mine.daysLeft, 'more day')}. Let's do something about it.`, to, label: 'Look at the numbers' }
    if (!mine.customers) return { pose: 'think', line: 'We are open, and nobody has bought yet. Tell people, or ask why.', to, label: 'What next?' }
    return { pose: 'go', line: "They buy. Now let's hear why the others don't.", to, label: 'What next?' }
  }
  if (teams.length) return { pose: 'go', line: `You are on the team of ${teams[0].name}. See what needs doing.`, to: `/world/s/${teams[0].id}`, label: 'Open your team' }
  const wait = last?.again && new Date(last.again) > new Date()
  if (player.path === 'join' || wait) return { pose: 'go', line: wait ? `You can open again in ${many(Math.ceil((new Date(last.again) - Date.now()) / 864e5), 'real day')}. Until then, somebody needs your hands.` : 'Founders here need hands. Find a team, or start with a small job.', to: '/world/team', label: 'Find a team' }
  return { pose: 'hello', line: last ? `${last.name} is closed. You know more now than last time.` : '₹5,00,000 of game money is waiting. What will you open?', to: '/world/new', label: 'Open a startup' }
}

export default function World() {
  useTitle('startsy world')
  const [params, setParams] = useSearchParams()
  const { state: came } = useLocation()
  const navigate = useNavigate()
  const chosen = params.get('town')
  const path = `/world${chosen != null ? `?town=${chosen}` : ''}`
  const { loading, data, error, retry, set } = useLoad(path)
  useNewDay(retry, path)
  useLive('resync', () => { if (!isFresh(path)) retry() })
  const [sheet, setSheet] = useState(null)
  const [away, setAway] = useState(null)
  const [pop, setPop] = useState(null)
  const [tour, setTour] = useState(false)
  const [talked, setTalked] = useState(0)
  const [more, setMore] = useState(false)
  const had = useRef(null)
  const close = useCallback(() => setSheet(null), [])

  useEffect(forget, [])

  useEffect(() => { if (data?.away) setAway(data.away) }, [data?.away])
  useEffect(() => { if (data?.player) keepLook(data.player.look) }, [data?.player])
  useEffect(() => { if (data?.player && chosen == null) keepTown(data.town) }, [data?.player, data?.town, chosen])
  const mine = data?.mine
  const opened = came?.opened && mine?.id
  useEffect(() => { if (opened) setPop({ id: opened, text: 'Open', key: 'open' }) }, [opened]) // the shutter just went up
  useEffect(() => { // somebody bought since the last look: a small number rises from the shop
    if (!mine) return
    if (had.current?.id === mine.id && mine.customers > had.current.n) setPop({ id: mine.id, text: `+${mine.customers - had.current.n}`, key: Date.now() })
    had.current = { id: mine.id, n: mine.customers }
  }, [mine])

  if (error && !data) return <ErrorState error={error} onRetry={retry} />
  if (loading && !data) return <Loading />
  const { player, town, prices } = data
  const born = async (p) => {
    if (came?.then) { set({ ...data, player: p }); return navigate(came.then, { replace: true }) }
    try { set(await api(path)) } catch { set({ ...data, player: p }); retry() } // their own town first, then the tour of it
    setTour(true)
  }
  if (!player) return <PlayerCard data={data} back={Boolean(came?.then)} onDone={born} />

  const endTour = (how) => {
    setTour(false)
    if (!player.toured) { api('/world/player/tour', { method: 'POST', body: { done: true } }).catch(() => {}); set({ ...data, player: { ...player, toured: true } }) }
    track('click', { cta: how === 'skip' ? 'world_skip' : 'world_toured' })
  }
  const met = (id, state) => { // they are not a stranger any more: only their colour changes, so the town isn't asked for again
    setTalked((n) => n + 1)
    set({ ...data, town: { ...town, people: town.people.map((x) => (x[0] === id ? [id, state, x[2]] : x)) } })
  }
  const next = nextStep(data, came?.opened)
  const touring = tour || !player.toured
  const lines = more ? data.street : data.street.slice(0, 2)

  return (
    <>
      <h1 className="sr-only">startsy world: {town.place.name}</h1>
      <div className="relative border-b border-line" data-tour="town">
        <Town town={town} look={player.look} prices={prices} pop={pop}
          onPerson={(id) => setSheet({ what: 'person', id })} onBuilding={(id) => setSheet({ what: 'building', id })} onShop={(id) => navigate(`/world/s/${id}`)} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
          <div className="pointer-events-auto flex flex-col items-start gap-1.5">
            <button type="button" onClick={() => setSheet({ what: 'towns' })} className="flex min-h-9 items-center gap-1 rounded-lg bg-night/85 px-2.5 font-display text-lg leading-none hover:bg-night">
              {town.place.name}<ChevronDown size={18} className="text-muted" aria-label="Change town" />
            </button>
            <button type="button" data-tour="today" onClick={() => setSheet({ what: 'today' })} className="tnum flex min-h-8 items-center gap-1.5 rounded-lg bg-night/85 px-2.5 text-xs text-soft hover:text-ink">
              <CalendarDays size={14} aria-hidden="true" />{data.date}{town.festivals[0] ? `, ${town.festivals[0]}` : ''}
            </button>
          </div>
          <Link to="/world/india" aria-label="All of India" className="pointer-events-auto rounded-lg bg-night/85 p-1 hover:bg-night"><LittleIndia place={town.place.id} /></Link>
        </div>
      </div>

      {(data.catchingUp || data.paused) && <p role="status" className="border-b border-line bg-surface px-4 py-2 text-sm text-soft">{data.paused ? 'The world is resting. It goes on soon.' : 'The world slept while nobody was here. It is catching up now.'}</p>}
      {away && (
        <p className="flex items-center justify-between gap-3 border-b border-line bg-surface py-1.5 pl-4 pr-1.5 text-sm text-soft">
          <span>While you were away, {many(away.days, 'day')} went by: {away.won ? `${many(away.won, 'new customer')}` : 'nobody new'}{away.lost ? `, ${away.lost} left` : ''}.</span>
          <button type="button" aria-label="Close" onClick={() => setAway(null)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><X size={18} aria-hidden="true" /></button>
        </p>
      )}
      {[mine, ...data.teams].filter(Boolean).map((s, i) => (
        <Link key={s.id} to={`/world/s/${s.id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 transition-colors hover:bg-surface">
          <Mark mark={s.mark} mine={i === 0} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-ink">{s.name}</span>
            <span className="block truncate text-sm text-muted">{s.launched ? `${many(s.customers, 'customer')}${s.happy ? ` · ${s.happy}` : ''}` : `Not open yet · ${s.made}`}{s === mine ? '' : ' · your team'}</span>
          </span>
          {s.cash != null && (
            <span className="tnum shrink-0 text-right">
              <span className="block text-ink">{inWords(s.cash)}</span>
              <span className={`block text-sm ${s.daysLeft != null && s.daysLeft < 45 ? 'text-alert' : 'text-muted'}`}>{s.daysLeft != null ? `${lasts(s.daysLeft)} left` : s.launched ? 'earning' : 'to spend'}</span>
            </span>
          )}
        </Link>
      ))}

      <section aria-label="What next" className="border-b border-line px-4 pb-5 pt-4">
        <Says pose={POSE[next.pose]} line={next.line} look={player.look} />
        <Link to={next.to} state={next.state} data-tour="next" className="btn btn-go mt-3 w-full">{next.label}</Link>
      </section>

      <Section title="On the street" right={data.street.length > 2 && !more ? <button type="button" onClick={() => setMore(true)} className="min-h-8 text-sm text-muted hover:text-ink">Show more</button> : null}>
        <Street lines={lines} onPerson={(id) => setSheet({ what: 'person', id })} empty="Quiet today. Tap somebody in the town and ask." />
      </Section>
      <Section title="News of the world"><News items={data.news.slice(0, 3)} short /></Section>

      <nav aria-label="startsy world" className="border-b border-line py-2">
        <div data-tour="team">
          <RowLink to="/world/team" icon={Users} title="Team up" right={data.offers > 0 && <span className="tnum rounded-full bg-go px-2 text-xs font-medium leading-5 text-on-go">{data.offers}</span>}>{data.offers ? `${many(data.offers, 'offer')} waiting for you` : 'Hire builders, join a team, take a job'}</RowLink>
        </div>
        <RowLink to="/world/boards" icon={Trophy} title="Boards">{many(data.startups, 'startup')} by {many(data.players, 'player')}</RowLink>
        <RowLink to="/world/india" icon={MapIcon} title="All of India">Everybody in one picture, and 46 places to visit</RowLink>
        <RowLink onClick={() => { window.scrollTo({ top: 0 }); setTour(true) }} icon={Route} title="How to play">The tour again, in six steps</RowLink>
      </nav>
      <Small />

      {sheet?.what === 'person' && <PersonSheet id={sheet.id} onClose={close} onTalked={met} />}
      {sheet?.what === 'building' && <BuildingSheet id={sheet.id} prices={prices} onClose={close} />}
      {sheet?.what === 'today' && <TodaySheet data={data} onClose={close} />}
      {sheet?.what === 'towns' && <TownsSheet places={data.places} now={town.place.id} home={player.home} onClose={close} onPick={(id) => { setParams({ town: id }, { replace: true }); close() }} />}
      {touring && <Tour town={town} next={next} look={player.look} talked={talked} paused={Boolean(sheet)} onEnd={endTour} />}
    </>
  )
}

function Loading() {
  useStuck()
  return (
    <div aria-busy="true" aria-label="Loading the world">
      <div className="skel h-[min(60vh,450px)] !rounded-none" />
      <div className="flex items-center gap-3 px-4 py-4"><div className="skel size-10" /><div className="flex-1 space-y-2"><div className="skel h-3 w-32" /><div className="skel h-3 w-20" /></div></div>
      <div className="px-4"><div className="skel h-11 !rounded-full" /></div>
    </div>
  )
}

const change = (p) => { const d = Math.round((p.price / p.start - 1) * 100); return !d ? 'The usual price' : `${Math.abs(d)}% ${d > 0 ? 'more' : 'less'} than usual` }
const works = (p) => (p.works <= 0 ? 'Not working right now' : p.works < 1 ? 'Working badly right now' : '')
const priceOf = (p) => (p.id === 'bank' ? `${p.price}%` : p.price ? `₹${p.price.toLocaleString('en-IN')}` : 'Free')
const unitOf = (p) => (p.id === 'bank' ? 'a year on a loan' : p.unit)

function BuildingSheet({ id, prices, onClose }) {
  const p = prices.find((x) => x.id === id)
  if (!p) return null
  return (
    <Sheet title={p.name} onClose={onClose}>
      <p className="tnum font-display text-3xl">{priceOf(p)} <span className="font-sans text-base text-muted">{unitOf(p)}</span></p>
      <p className={`mt-1 text-sm ${works(p) || p.up > 0 ? 'text-alert' : p.up < 0 ? 'text-go' : 'text-muted'}`}>{works(p) || change(p)}</p>
      <p className="mt-4 text-soft">{BUILDING[id]}</p>
    </Sheet>
  )
}

function TodaySheet({ data, onClose }) {
  const minutes = Math.round((24 * 60) / data.pace)
  return (
    <Sheet title={data.date} onClose={onClose}>
      <p className="text-soft">Day {data.day} of this world. A new one comes every {minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min` : ''}` : `${minutes} minutes`}, whether you are here or not.</p>
      {data.festivals.length > 0 && <p className="mt-3 text-soft">Going on now: <span className="text-ink">{data.festivals.join(', ')}</span>. It changes what people need and what they have left to spend.</p>}
      <h3 className="mt-5 font-medium text-ink">What everything stands on</h3>
      <ul className="mt-1 divide-y divide-line">
        {data.prices.map((p) => (
          <li key={p.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0"><span className="text-soft">{p.name}</span>{works(p) && <span className="text-alert"> · {works(p).toLowerCase()}</span>}</span>
            <span className="tnum shrink-0 text-right text-ink">{priceOf(p)} <span className="text-muted">{p.price ? unitOf(p) : ''}</span>{p.up !== 0 && <span className={`block text-xs ${p.up > 0 ? 'text-alert' : 'text-go'}`}>{change(p)}</span>}</span>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 font-medium text-ink">How people are doing</h3>
      <ul className="tnum mt-1 divide-y divide-line text-sm">
        {[['Cost of living, 100 at the start', data.economy.living], ['People with work', `${data.economy.jobs}%`], ['What startups sold in 30 days', inWords(data.economy.sales)], ['Startups open', data.economy.open]].map(([l, v]) => <li key={l} className="flex justify-between gap-3 py-2"><span className="text-soft">{l}</span><span className="text-ink">{v}</span></li>)}
      </ul>
      <h3 className="mt-5 font-medium text-ink">The colours</h3>
      <ul className="mt-2 space-y-1.5 text-sm text-soft">{Object.values(STATE).map((s) => <li key={s.name} className="flex items-center gap-2"><span aria-hidden="true" className={`size-3 ${s.dot}`} />{s.name}</li>)}</ul>
    </Sheet>
  )
}

function TownsSheet({ places, now, home, onPick, onClose }) {
  return (
    <Sheet title="Where to?" onClose={onClose}>
      {PLACE_KINDS.map(([kind, title]) => (
        <section key={kind} className="mb-5 last:mb-0">
          <h3 className="text-sm text-muted">{title}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {places.filter((p) => p.kind === kind).map((p) => <button key={p.id} type="button" className="chip" aria-pressed={p.id === now} onClick={() => onPick(p.id)}>{p.name}{p.id === home && <span className="text-xs opacity-70">home</span>}</button>)}
          </div>
        </section>
      ))}
    </Sheet>
  )
}
