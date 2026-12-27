// Admin -> World (owner only): the control room of startsy world (founder, 2026-12-25: "I should be able to have a complete view of
// whats happing, drilldown if i click on it and I should be able to manipulate the whole game"). Four parts: Live (here), Startups, Control
// and Fund. Every number leads to the startups behind it; what is not needed at every look is one line until it is opened.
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
import { Bar, Btn, Explains, Fold, Icon, Item, Money, Say, Tile, Why } from '../../world/ui'
import '../../world/world.css'
import Control, { OnNow } from './WorldControl'
import Fund from './Fund'
import Startups, { Startup } from './WorldStartups'
import { STATES } from './worldLists'

const PARTS = [['', 'Live'], ['startups', 'Startups'], ['control', 'Control'], ['fund', 'Fund']]
export default function World() {
  return (
    <Explains of={null}>{() => (
      <Routes>
        <Route element={<Frame />}>
          <Route index element={<Live />} />
          <Route path="startups" element={<Startups />} />
          <Route path="control" element={<Control />} />
          <Route path="fund" element={<Fund />} />
        </Route>
        <Route path="startups/:id" element={<Startup />} />
      </Routes>
    )}</Explains>
  )
}
function Frame() {
  const { data, error, loading, retry, set } = useLoad('/admin/world'), again = () => api('/admin/world').then(set, () => {})
  const open = useMemo(() => (data?.list || []).filter((x) => x.name), [data])
  useLive('world', again)
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  return (
    <div className="space-y-4 px-4 pb-8 pt-2">
      <nav aria-label="startsy world" className="w-seg max-w-lg">{PARTS.map(([to, name]) => <NavLink key={to} end to={`/admin/world${to && `/${to}`}`}><span>{name}{to === 'fund' && data.waiting > 0 && <b className="ml-1.5 rounded-full bg-go px-1.5 py-0.5 text-[0.6875rem] font-medium text-night">{data.waiting}<span className="sr-only"> waiting</span></b>}</span></NavLink>)}</nav>
      <Outlet context={{ data, open, again, set: (part) => set({ ...data, ...part }) }} />
    </div>
  )
}

const to = (q) => `/admin/world/startups?${new URLSearchParams(q)}`
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0)
const Count = ({ name, value, more, q }) => ( // a number that opens the startups behind it
  <Link to={to(q)} className="w-box px-3.5 py-3 transition-colors hover:border-white/30">
    <span className="flex items-center justify-between gap-2 text-[0.8125rem] text-muted">{name}<Icon name="right" size={15} /></span>
    <span className="tnum mt-0.5 block font-display text-2xl leading-tight">{value}</span><span className="block text-xs text-muted">{more}</span>
  </Link>
)
const Line = ({ q, icon, name, n, most }) => ( // one bar that opens the startups behind it
  <Link to={to(q)} className="-mx-2 flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors hover:bg-raised">
    {icon && <Icon name={icon} size={18} className="text-muted" />}<span className="w-32 shrink-0 truncate text-soft">{name}</span><Bar k={n / Math.max(1, most)} thin className="min-w-0 flex-1" /><span className="tnum w-8 shrink-0 text-right">{n}</span>
  </Link>
)
function Live() {
  const { data, open } = useOutletContext(), stages = STAGES.map((s, k) => open.filter((x) => x.stage === k).length), rev = sum(open, (x) => x.rev), spend = sum(open, (x) => x.spend)
  const inLayer = (l) => Object.keys(BUSINESSES).filter((b) => BUSINESSES[b].layer === Number(l)), by = (biz) => open.filter((x) => x.biz === biz).length, most = Math.max(...Object.keys(BUSINESSES).map(by))
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Count name="Playing now" value={data.online} more={`${num(data.today)} today`} q={{ state: 'now' }} />
        <Count name="Startups" value={open.length} more={many(data.players, 'player')} q={{}} />
        <Count name="Came back" value={data.returned.share === null ? '–' : `${data.returned.share}%`} more="the next day" q={{ state: 'back' }} />
        <Count name="Through a friend" value={data.invited} more="players" q={{ state: 'friend' }} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Map open={open} env={data.env} />
        <div className="min-w-0 space-y-3">
          <OnNow />
          <ComeBack first={data.first} />
          <Fold name="Money" right={<><Money n={rev - spend} plus /> an hour</>}>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              {[['Revenue', rev, 'revenue'], ['Expenses', spend, 'expenses'], ['Cash', sum(open, (x) => x.cash)], ['Owed to the S Bank', sum(open, (x) => x.loan), 'loan'], ['Worth', sum(open, (x) => x.value), 'valuation']].map(([name, v, term]) => <div key={name}><dt className="text-[0.8125rem] text-muted">{name}{term && <Why term={term} />}</dt><dd className="font-display text-lg"><Money n={v} /></dd></div>)}
            </dl>
            <div className="mt-3 flex flex-wrap gap-1.5">{['red', 'issue', 'loan', 'quiet'].map((k) => <Link key={k} to={to({ state: k })} className="chip">{STATES[k][0]}<span className="tnum text-ink">{open.filter(STATES[k][1]).length}</span></Link>)}</div>
          </Fold>
          <Fold name="Stages" right={STAGES[Math.max(0, stages.findLastIndex((n) => n))].name}>{STAGES.map((s, k) => <Line key={s.name} q={{ stage: k }} name={s.name} n={stages[k]} most={Math.max(...stages)} />)}</Fold>
          <Fold name="Businesses" right={`${Object.keys(BUSINESSES).filter(by).length} of 25`}>
            <div className="space-y-3">{Object.entries(LAYERS).map(([l, L]) => <div key={l}><h3 className="flex justify-between text-sm text-muted">{L.name}<Link to={to({ layer: l })} className="text-soft hover:text-ink">All {sum(inLayer(l), by)}</Link></h3>{inLayer(l).map((b) => <Line key={b} q={{ biz: b }} icon={BUSINESSES[b].icon} name={brief(b)} n={by(b)} most={most} />)}</div>)}</div>
          </Fold>
          {data.news.length > 0 && <Fold name="News" right={ago(data.news[0].n)}><ul className="-my-2">{data.news.map((x) => <li key={x.n} className="w-item text-sm"><Link to={`/admin/world/startups/${x.id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-go"><Icon name={newsIcon[x.kind]} size={18} className="text-muted" /><span className="min-w-0 flex-1"><Say>{newsText(x)}</Say></span></Link><span className="shrink-0 text-xs text-muted">{ago(x.n)}</span></li>)}</ul></Fold>}
        </div>
      </div>
    </>
  )
}
function Map({ open, env }) {
  const [city, setCity] = useState(null), navigate = useNavigate()
  const cities = useMemo(() => { const all = {}; for (const x of [...open].sort((a, b) => b.value - a.value)) { const c = (all[x.city] ||= { n: 0, top: [] }); c.n++; c.top.push(x) } return all }, [open])
  const here = city && (cities[city] || { n: 0, top: [] }), on = city ? env.now.filter((x) => x.kind === 'calamity' && isIn(x.at, city)) : []
  return (
    <section className="w-box overflow-hidden">
      <div className="relative h-[clamp(280px,42svh,430px)] bg-[#0c0e0e]"><Dots cities={cities} picked={city} onPick={setCity} /></div>
      {!city ? <p className="border-t border-line px-3.5 py-3 text-sm text-muted">Tap a city to look into it.</p> : (
        <div className="space-y-3 border-t border-line p-3.5">
          <div className="flex items-baseline justify-between gap-3"><h2 className="font-display text-lg leading-tight">{CITY[city].name}</h2><p className="text-sm text-muted">{here.n ? many(here.n, 'startup') : 'No startup yet'}</p></div>
          {on.map((x) => <p key={x.id} className={`flex items-center gap-2 text-sm ${CALAMITY[x.what].good ? 'text-gold' : 'text-alert'}`}><Icon name={CALAMITY[x.what].icon} size={16} />{x.title || CALAMITY[x.what].name}</p>)}
          {here.n > 0 && <ul className="-mt-2 mb-1">{here.top.slice(0, 3).map((x) => <Item key={x.who.id} pic={<Tile biz={x.biz} hue={x.hue} size={36} />} name={x.name} sub={STAGES[x.stage].name} to={`/admin/world/startups/${x.who.id}`} right={<Money n={x.value} className="text-sm" />} />)}</ul>}
          <div className="flex gap-2">{here.n > 3 && <Btn small tone="quiet" className="flex-1" onClick={() => navigate(to({ place: city }))}>All {here.n}</Btn>}<Btn small tone="quiet" className="flex-1" onClick={() => navigate(`/admin/world/control?at=${city}`)}>Change things</Btn></div>
        </div>
      )}
    </section>
  )
}

// The number to watch with the first players: one mark for each of the first ten founders. The aim: five of them play on three days
// of their first week besides the first one.
function ComeBack({ first }) {
  const back = first.filter((x) => x.days >= 4).length, still = first.filter((x) => x.days < 4 && !x.over).length, about = 'Of the first ten members who open a startup, at least five should play on three more days of their first week. Admins are never counted on these pages.'
  return (
    <section className="w-box px-3.5 py-3">
      <h2 className="flex items-center justify-between gap-3 text-soft"><span>Do they come back?<Why name="Do they come back?" what={about} /></span><span className="tnum text-sm text-muted">{back} of 10, goal 5</span></h2>
      <span role="img" aria-label={`${back} came back, ${still} are still in their first week, ${first.length - back - still} did not come back`} className="mt-2.5 flex gap-1">{Array.from({ length: 10 }, (_, i) => <i key={i} className={`h-2 flex-1 rounded-full ${i < back ? 'bg-go' : i < back + still ? 'bg-ink' : i < first.length ? 'bg-[#5b6161]' : 'bg-white/10'}`} />)}</span>
      {still > 0 && <p className="mt-2 text-xs text-muted">{many(still, 'is', 'are')} still in their first week</p>}
    </section>
  )
}
