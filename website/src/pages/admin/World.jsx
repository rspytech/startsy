// Admin -> World (owner only): the control room of startsy world (founder, 2026-12-25: "I should be able to have a complete view of
// whats happing, drilldown if i click on it and I should be able to manipulate the whole game"). Here: the frame and what is going on
// right now. Every number leads to the startups behind it (WorldStartups.jsx); the controls are in WorldControl.jsx.
import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, Route, Routes, useNavigate, useOutletContext } from 'react-router-dom'
import { api } from '../../lib/api'
import { useLive } from '../../lib/live'
import { ErrorState, PostSkeleton, useLoad } from '../../components/ui'
import { BUSINESSES, LAYERS } from '../../../../web-backend/src/world/businesses.js'
import { CALAMITY, isIn } from '../../../../web-backend/src/world/economy.js'
import { CITY } from '../../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import Dots from '../../world/Dots'
import { newsIcon, newsText } from '../../world/Startups'
import { ago, many, num } from '../../world/format'
import { brief } from '../../world/steps'
import { Bar, Card, Explains, Icon, Money, Say, Tile } from '../../world/ui'
import '../../world/world.css'
import Control, { Log, OnNow } from './WorldControl'
import Startups, { Startup } from './WorldStartups'
import { STATES } from './worldLists'

const PAGES = [['', 'Now'], ['startups', 'Startups'], ['control', 'Change things'], ['log', 'Log']]
const inLayer = (l) => Object.keys(BUSINESSES).filter((b) => BUSINESSES[b].layer === Number(l))

export default function World() {
  return (
    <Explains of={null}>{() => (
      <Routes>
        <Route element={<Frame />}>
          <Route index element={<Now />} />
          <Route path="startups" element={<Startups />} />
          <Route path="control" element={<Control />} />
          <Route path="log" element={<Log />} />
        </Route>
        <Route path="startups/:id" element={<Startup />} />
      </Routes>
    )}</Explains>
  )
}
function Frame() {
  const { data, error, loading, retry, set } = useLoad('/admin/world')
  const open = useMemo(() => (data?.list || []).filter((x) => x.name), [data])
  useLive('world', () => api('/admin/world').then(set, () => {}))
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  return (
    <div className="space-y-4 px-4 py-4">
      <nav aria-label="startsy world" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">{PAGES.map(([to, name]) => <NavLink key={to} end to={`/admin/world${to && `/${to}`}`} className="chip shrink-0">{name}</NavLink>)}</nav>
      <Outlet context={{ data, open, set: (part) => set({ ...data, ...part }) }} />
    </div>
  )
}

const to = (q) => `/admin/world/startups?${new URLSearchParams(q)}`
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0)
const Count = ({ name, value, more, q }) => ( // a number that opens the startups behind it
  <Link to={to(q)} className="group w-box px-4 py-3 transition-colors hover:bg-raised">
    <span className="flex items-center justify-between gap-2 text-sm text-muted">{name}<Icon name="right" size={16} className="opacity-50 transition-opacity group-hover:opacity-100" /></span>
    <span className="tnum mt-1 block font-display text-2xl leading-tight"><Say>{value}</Say></span>
    {more && <span className="mt-0.5 block text-xs text-muted">{more}</span>}
  </Link>
)
const Line = ({ q, icon, name, n, most, children }) => ( // one bar that opens the startups behind it
  <Link to={to(q)} className="-mx-2 flex min-h-9 items-center gap-2.5 rounded-lg px-2 py-1 text-sm transition-colors hover:bg-raised">
    {icon && <Icon name={icon} size={18} className="text-muted" />}<span className="w-32 shrink-0 truncate text-soft">{name}</span>
    <Bar k={n / Math.max(1, most)} thin className="min-w-0 flex-1" /><span className="tnum w-8 shrink-0 text-right">{n}</span>{children}
  </Link>
)

function Now() {
  const { data, open } = useOutletContext(), n = (state) => open.filter(STATES[state][1]).length, stages = STAGES.map((s, k) => open.filter((x) => x.stage === k).length)
  const rev = sum(open, (x) => x.rev), spend = sum(open, (x) => x.spend), by = (biz) => open.filter((x) => x.biz === biz).length, most = Math.max(...Object.keys(BUSINESSES).map(by))
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Count name="Playing now" value={data.online} more={`${num(data.today)} today`} q={{ state: 'now' }} />
        <Count name="Startups open" value={open.length} more={`${many(data.players, 'member has', 'members have')} played`} q={{}} />
        <Count name="Came back" value={data.returned.share === null ? '–' : `${data.returned.share}%`} more={`${data.returned.n} of ${data.returned.of} the next day`} q={{ state: 'back' }} />
        <Count name="Through a friend" value={data.invited} more="of all who play" q={{ state: 'friend' }} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Map open={open} env={data.env} />
        <div className="min-w-0 space-y-4">
          <OnNow />
          <Card title="All startups together, in an hour of the game">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-2">
              {[['Revenue', rev], ['Expenses', spend], ['Net profit', rev - spend], ['Cash in the bank', sum(open, (x) => x.cash)], ['Owed to the S Bank', sum(open, (x) => x.loan)], ['Worth', sum(open, (x) => x.value)]].map(([name, v]) => <div key={name}><dt className="text-sm text-muted">{name}</dt><dd className={`font-display text-lg ${v < 0 ? 'text-alert' : ''}`}><Money n={v} /></dd></div>)}
            </dl>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">{['red', 'issue', 'loan', 'quiet'].map((k) => <Link key={k} to={to({ state: k })} className="chip">{STATES[k][0]}<span className="tnum text-ink">{n(k)}</span></Link>)}</div>
          </Card>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="How far they are">{STAGES.map((s, k) => <Line key={s.name} q={{ stage: k }} name={s.name} n={stages[k]} most={Math.max(...stages)} />)}</Card>
        <ComeBack first={data.first} />
      </div>
      <Card title="What they do">
        <div className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
          {Object.entries(LAYERS).map(([l, L]) => <div key={l}><h3 className="mb-1 flex justify-between text-sm text-muted">{L.name}<Link to={to({ layer: l })} className="text-soft hover:text-ink">All {sum(inLayer(l), by)}</Link></h3>{inLayer(l).map((b) => <Line key={b} q={{ biz: b }} icon={BUSINESSES[b].icon} name={brief(b)} n={by(b)} most={most} />)}</div>)}
        </div>
      </Card>
      <Card title="What has just happened">
        {data.news.length ? <ul className="space-y-1">{data.news.map((x) => <li key={x.n}><Link to={`/admin/world/startups/${x.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-raised"><Icon name={newsIcon[x.kind]} size={18} className="text-muted" /><span className="min-w-0 flex-1 text-soft"><Say>{newsText(x)}</Say></span><span className="shrink-0 text-xs text-muted">{ago(x.n)}</span></Link></li>)}</ul>
          : <p className="text-sm text-muted">Nothing since the server started. A new startup, a new stage, a funding round or a new city shows up here.</p>}
      </Card>
    </>
  )
}

function Map({ open, env }) {
  const [city, setCity] = useState(null), navigate = useNavigate()
  const cities = useMemo(() => { const all = {}; for (const x of [...open].sort((a, b) => b.value - a.value)) { const c = (all[x.city] ||= { n: 0, top: [] }); c.n++; c.top.push(x) } return all }, [open])
  const here = city && (cities[city] || { n: 0, top: [] }), on = city ? env.now.filter((x) => x.kind === 'calamity' && isIn(x.at, city)) : []
  return (
    <section className="w-box overflow-hidden">
      <div className="[&>.w-scene]:h-[clamp(300px,46svh,430px)]"><Dots cities={cities} picked={city} onPick={setCity} /></div>
      <div className="border-t border-line p-4">
        {!city ? <p className="text-sm text-muted">Every green dot is a startup, a bigger one is worth more. Tap a city to look into it.</p> : (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3"><h2 className="font-display text-lg leading-tight">{CITY[city].name}</h2><p className="text-sm text-muted">{here.n ? many(here.n, 'startup') : 'No startup yet'}</p></div>
            {on.map((x) => <p key={x.id} className={`flex items-center gap-2 text-sm ${CALAMITY[x.what].good ? 'text-gold' : 'text-alert'}`}><Icon name={CALAMITY[x.what].icon} size={16} />{x.title || CALAMITY[x.what].name}</p>)}
            {here.n > 0 && <p className="text-sm text-soft">Together <Money n={sum(here.top, (x) => x.rev)} className="text-ink" /> of revenue and <Money n={sum(here.top, (x) => x.rev - x.spend)} className="text-ink" /> of net profit an hour.</p>}
            <ul>{here.top.slice(0, 3).map((x) => <li key={x.who.id}><Link to={`/admin/world/startups/${x.who.id}`} className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-raised"><Tile biz={x.biz} hue={x.hue} size={32} /><span className="min-w-0 flex-1 truncate text-sm">{x.name}</span><Money n={x.value} className="text-sm" /></Link></li>)}</ul>
            <div className="flex flex-wrap gap-2">{here.n > 0 && <button type="button" className="btn btn-quiet flex-1" onClick={() => navigate(to({ place: city }))}>All of them</button>}<button type="button" className="btn btn-quiet flex-1" onClick={() => navigate(`/admin/world/control?at=${city}`)}>Change something here</button></div>
          </div>
        )}
      </div>
    </section>
  )
}

// The number to watch with the first players: one square for each of the first ten founders. The aim: five of them play on three days
// of their first week besides the first one.
function ComeBack({ first }) {
  const back = first.filter((x) => x.days >= 4).length, still = first.filter((x) => x.days < 4 && !x.over).length, gone = first.length - back - still
  const far = [back && `${back} did`, still && many(still, 'is still in that week', 'are still in that week'), gone && `${gone} did not`].filter(Boolean)
  return (
    <Card title="Do they come back?" right={<span aria-hidden="true" className="flex gap-0.5">{Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-4 w-2.5 rounded-sm ${i < back ? 'bg-go' : i < back + still ? 'bg-ink' : i < first.length ? 'bg-[#5b6161]' : 'border border-line-strong'}`} />)}</span>}>
      <p className="text-sm text-muted">Of the first ten members who open a startup, at least five should come back on three more days of their first week. <span className="text-soft">{far.length ? `So far: ${far.join(', ')}.` : 'Nobody has opened one yet.'}</span></p>
      <p className="mt-2 text-sm text-muted">Admins are never counted on these pages.</p>
    </Card>
  )
}
