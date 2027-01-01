// /world/india: all of India in dots, and behind every dot its city as a living town. Who builds where, what a city of your own there would
// change, and the three ways in (founder, 2026-12-25: "a whole map of India to see what others are doing in other cities"; 2026-12-27: "what
// happens when we expand to other cities, what difference does it make, how do we enter the market").
import { useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { OPEN } from '../../../../web-backend/src/world/deals.js'
import { trades } from '../../../../web-backend/src/world/supply.js'
import { thing } from '../../../../web-backend/src/world/life.js'
import { CALAMITY, FOREVER, isIn, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, around, calm, canGrow, cityCost, clock, expand, grownIn, growCost, growth, opener, origins, paperDone, shares } from '../../../../web-backend/src/world/engine.js'
import { BACK, GROWS, HOUR, PARTNER } from '../../../../web-backend/src/world/numbers.js'
import { PAPERS } from '../../../../web-backend/src/world/path.js'
import City, { Cities, suits } from '../City'
import { Account } from '../Crew'
import Living from '../Living'
import { cheer } from '../Pictures'
import { Rival } from '../Rivals'
import { byWhom, latest, newsIcon, newsText } from '../Startups'
import { ago, many, num, pct, real, small } from '../format'
import { pathOf, reach, useMap, useMore, useThings } from '../map'
import { S, play, useWorld } from '../store'
import { Thing } from '../Things'
import { Bar, Btn, Buy, Figures, Fold, Icon, Item, Money, Part, Say, Seg, Tile, Why } from '../ui'

const TAX = 1 // the licence without which nobody sells in a second city
const alike = (there, s) => there?.same?.[s.biz] || 0 // so many do the same there
const lookUp = () => document.querySelector('.w-mid')?.scrollTo({ top: 0, behavior: 'smooth' }) // the picture is above the lists on a phone
function Paper({ s }) { // what is still missing before a second city
  const { show } = useOutletContext(), applied = s.papers.some((x) => x[0] === TAX)
  return <Item icon="stamp" hue={1} name={PAPERS[TAX].name} sub={applied ? 'The tax desk is looking at it' : <>For a second city, <Money n={PAPERS[TAX].cost} /></>} right={!applied && <Btn small tone={s.cash < PAPERS[TAX].cost ? 'quiet' : undefined} className="shrink-0" onClick={() => show({ page: 'admin', spot: `paper-${TAX}` })}>Get it</Btn>} />
}

// ---- a city you are not in yet: how to get in, what that brings, and one button -------------------------------------------------------------------------
const WAYS = [['Own branch', 'You pay for all of it, and every customer there is yours.'], ['Franchise', 'Somebody there opens it under your name. Half the price, half the customers.'], ['Partner', 'A partner who is at home there opens the door. Half the price, all the customers.']]
function Helpers({ there }) { // who could be that partner
  const { open } = useOutletContext(), list = (there?.top || []).filter((c) => c.id !== S.id && (c.game || c.stage >= OPEN) && trades(S.game.biz, c.biz)).slice(0, 2)
  if (!S.user) return <Account>Partners are other founders. Make a free account first, and your startup comes along.</Account>
  if (S.seat >= 0) return <p className="text-sm text-muted">The founder makes the deals.</p>
  if (!list.length) return <p className="text-sm text-soft">Nobody at home there can use what you make, or makes what you need. Try a branch or a franchise.</p>
  return <ul className="w-list -mx-3 -mb-3 border-t border-line">{list.map((c) => <Item key={c.id} pic={<Tile biz={c.biz} hue={c.hue} dark={c.game} />} name={c.name} sub={byWhom(c)} onOpen={() => open({ deal: { who: c } })} right={<Btn small className="shrink-0" onClick={() => open({ deal: { who: c } })}>Make a deal</Btn>} />)}</ul>
}
function Enter({ s, id, there, opened }) {
  const help = opener(s, id), [way, setWay] = useState(help ? PARTNER : 0), name = CITY[id].name, r = calm(s), cost = cityCost(s, id, way), { want, net } = expand(s, id, way, alike(there, s))
  const buy = () => { const done = play('city', id, way); if (done) { const now = calm(S.game); cheer(); lookUp(); opened({ id, want: [r.want, now.want], net: [r.net, now.net] }) } return done }
  return (
    <div className="space-y-3 border-t border-line px-3 py-3" data-spot="cities">
      <h3 className="font-display leading-tight">How do you enter?<Why term="entry" /></h3>
      <Seg label="How do you enter?" value={way} onChange={setWay} options={WAYS.map(([text], i) => [i, text])} />
      <p className="min-h-10 text-sm leading-snug text-soft">{way === PARTNER && help ? `${help.name} is at home there and opens the door. Half the price, all the customers.` : WAYS[way][1]}</p>
      {way === PARTNER && !help ? <Helpers there={there} /> : (
        <>
          <Figures list={[['Customers', `+${small(want)}`, 'demand'], ['Net profit', `${net < 0 ? '−' : '+'}§${num(Math.abs(net))}`, 'net', net > 0 ? 'text-go' : 'text-alert'], ['Paid back in', net > 0 ? real((cost / net) * HOUR) : 'Never', 'payback']]} />
          {paperDone(s, TAX) ? <Buy name={`Open in ${name}`} label={`Open in ${name}`} cost={cost} best className="wide" done="double" onBuy={buy} /> : <ul className="-mb-3"><Paper s={s} /></ul>}
        </>
      )}
    </div>
  )
}
function Opened({ x, s, next }) { // what it has changed
  const { open } = useOutletContext()
  const line = (name, [was, now], show) => <p className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">{name}</span><span className="tnum flex items-center gap-1.5 whitespace-nowrap"><span className="text-muted">{show(was)}</span><Icon name="open" size={14} className="-rotate-90 text-muted" /><span className="font-medium text-go">{show(now)}</span></span></p>
  return (
    <div className="space-y-2.5 border-t border-line px-3 py-3" aria-live="polite">
      <p className="font-display text-gold">City number {s.at.length}. A new team starts there today</p>
      {line('Customers an hour', x.want, (n) => small(n))}
      {line('Net profit an hour', x.net, (n) => <Money n={n} />)}
      <div className="flex gap-2"><Btn tone="quiet" className="flex-1" onClick={next}>All of India</Btn><Btn tone="quiet" className="flex-1" onClick={() => open({ tell: { what: 'city', city: x.id } })}>Post</Btn></div>
    </div>
  )
}

// ---- a city you are in, and all of them ---------------------------------------------------------------------------------------------------------------
const from = (s) => { const list = origins(s).sort((a, b) => b.rev - a.rev), all = list.reduce((n, x) => n + x.rev, 0); return list.map((x) => ({ ...x, part: x.rev / all })) } // the city that brings the most first
const STEPS = Array.from({ length: GROWS.MOST }, (_, k) => k)
function Grow({ s, id, toast }) { // founder, 2026-12-28: "I must be able to do something for increasing the customers/revenue"
  const name = CITY[id].name, level = grownIn(s, id), more = canGrow(s, id) && growth(s, id), cost = growCost(s, id)
  if (s.at.length < 2) return null
  const buy = () => { const done = play('grow', id); if (done) { cheer(); toast('chart', `${name} brings §${num(more.rev)} an hour more now.`) } return done }
  return (
    <div className="space-y-3 border-t border-line px-3 py-3" data-spot="cities">
      <div className="flex items-center justify-between gap-3"><h3 className="font-display leading-tight">Grow in {name}<Why term="grow" /></h3><span className="flex gap-1" role="img" aria-label={`${level} of ${GROWS.MOST} steps`}>{STEPS.map((k) => <i key={k} className={`h-1.5 w-4 rounded-full ${k < level ? 'bg-go' : 'bg-white/10'}`} />)}</span></div>
      {more ? (
        <>
          <Figures list={[['Revenue', `+§${num(more.rev)}`, 'revenue', 'text-go'], ['Customers', `+${small(more.want)}`, 'demand'], ['Paid back in', more.net > 0 ? real((cost / more.net) * HOUR) : 'Never', 'payback']]} />
          <Buy name={`Grow in ${name}`} label="Grow" cost={cost} best={more.net > 0} className="wide" done="double" onBuy={buy} />
        </>
      ) : <p className="text-sm text-muted">As big as it gets here.</p>}
    </div>
  )
}
function Here({ s, id }) {
  const { toast } = useOutletContext(), x = from(s).find((c) => c.city === id), rival = shares(s).find((c) => c.city === id), name = CITY[id].name, franchise = s.franchise?.includes(id)
  return (
    <>
      <ul className="w-list border-t border-line">
        <Item icon="chart" hue={s.hue} name={<><Money n={x.rev} /> an hour</>} sub={`${small(x.want)} customers, ${pct(x.part)} of all your revenue`} />
        {rival && <Rival s={s} x={rival} name="Your share of the city" icon="people" />}
        {franchise && <Item icon="shake" hue={s.hue} name="A franchise" sub="Buy it back: all of its customers are yours, and you can grow here" right={<Buy name={`Buy back the branch in ${name}`} label="Buy back" cost={cityCost(s, id, BACK)} done="double" onBuy={() => play('city', id, BACK)} />} />}
      </ul>
      {!franchise && <Grow s={s} id={id} toast={toast} />}
    </>
  )
}
function Things({ id, see }) { // what founders have bought or given there
  const navigate = useNavigate(), drawn = useThings(id), list = [...drawn, ...useMore(id)], of = (x) => (x.mine ? 'yours' : x.name || 'a member')
  return list.length > 0 && <Fold bare name="Homes, cars and more" right={list.length}><ul className="-my-2">{list.map((x, i) => <Item key={i} pic={<Thing id={x.what} hue={x.hue} className="!h-10 !w-14 shrink-0" />} name={thing(x.what).name} sub={x.mine && thing(x.what).kind !== 'gifts' ? 'Yours' : thing(x.what).kind === 'gifts' ? `Given by ${x.mine ? 'you' : x.name || 'a member'}` : `Of ${of(x)}`} onOpen={() => (i < drawn.length ? see(x) : navigate(pathOf(x)))} />)}</ul></Fold>
}
function Yours({ s, pick }) {
  const list = from(s), [best] = list.filter((x) => canGrow(s, x.city)).map((x) => ({ ...x, more: growth(s, x.city) })).filter((x) => x.more.net > 0).sort((a, b) => growCost(s, a.city) / a.more.net - growCost(s, b.city) / b.more.net) // the step that pays back soonest
  return (
    <Fold name="Your cities" right={`${s.at.length} of ${CITIES.length}`}>
      {best && <ul className="-mt-3"><Item icon="chart" hue={s.hue} name={CITY[best.city].name} sub={<>Grow there, <Money n={best.more.rev} plus /> an hour</>} onOpen={() => pick(best.city)} right={<Btn small className="shrink-0" onClick={() => pick(best.city)}>Look</Btn>} /></ul>}
      <ul className={best ? 'mt-1' : '-mt-2'}>{list.map((x) => (
        <li key={x.city}><button type="button" onClick={() => pick(x.city)} className="flex min-h-14 w-full items-center gap-3 py-1.5 text-left text-sm hover:text-go">
          <span className="min-w-0 flex-1">
            <span className="flex justify-between gap-3"><span className="truncate">{CITY[x.city].name}{s.franchise?.includes(x.city) && <span className="text-muted">, franchise</span>}</span><span className="tnum shrink-0"><Money n={x.rev} /> an hour</span></span>
            <span className="tnum mb-1.5 block text-[0.8125rem] text-muted">{small(x.want)} customers</span>
            <Bar k={x.part} thin />
          </span>
          <Icon name="right" size={18} className="text-muted" />
        </button></li>
      ))}</ul>
    </Fold>
  )
}
function News({ env, news, players, pick }) { // floods, festivals, and what the others are up to
  const sky = env.now.filter((x) => x.kind === 'calamity'), line = 'flex min-h-10 w-full items-center gap-2.5 text-left text-sm'
  return (
    <Fold name="News" right={sky.length + news.length || ''}>
      <ul className="-mt-2">
        {sky.map((x) => { const C = CALAMITY[x.what]; return <li key={x.id} className={line}><Icon name={C.icon} size={18} className={C.good ? 'text-gold' : 'text-alert'} /><span className="min-w-0 flex-1">{x.title || C.name} in {placeName(x.at)}</span>{x.to < FOREVER && <span className="tnum shrink-0 text-[0.8125rem] text-muted">{real((x.to - Date.now()) / 1000)} left</span>}</li> })}
        {news.slice(0, 6).map((x) => <li key={x.n}><button type="button" onClick={() => pick(x.kind === 'city' ? x.what : x.city)} className={`${line} hover:text-go`}><Icon name={newsIcon[x.kind]} size={18} className="text-muted" /><span className="min-w-0 flex-1"><Say>{newsText(x)}</Say></span><span className="shrink-0 text-[0.8125rem] text-muted">{ago(x.n)}</span></button></li>)}
      </ul>
      <p className="mt-1 text-[0.8125rem] text-muted">{players > 0 && `${many(players, 'founder')} ${players === 1 ? 'builds' : 'build'} here. `}One startup in every city is run by the game.</p>
    </Fold>
  )
}

export default function India() {
  const { game: s, news: fresh } = useWorld(), map = useMap(), { state } = useLocation(), navigate = useNavigate(), picked = CITY[state?.city] ? state.city : null, [done, setDone] = useState(null)
  const env = around(s), news = latest(map.news, fresh), ready = paperDone(s, TAX), there = map.cities[picked], here = s.at.includes(picked)
  const key = JSON.stringify(Object.entries(reach(s)).map(([id, v]) => [id, Math.round(v * 40) / 40])), mine = useMemo(() => Object.fromEntries(JSON.parse(key)), [key]) // drawn again only when it shows
  const pick = useCallback((id) => { // the address remembers it: whoever visits a startup there comes back into the same town
    navigate('/world/india', { replace: true, state: id ? { city: id } : null })
    if (id) lookUp()
  }, [navigate])
  const list = !ready ? [] : CITIES.filter((c) => !s.at.includes(c.id)).map((c) => { const way = opener(s, c.id) ? PARTNER : 0, gain = expand(s, c.id, way, alike(map.cities[c.id], s)).net; return { c, gain, back: gain > 0 ? cityCost(s, c.id, way) / gain : Infinity } }).sort((a, b) => (a.back === b.back ? b.c.size - a.c.size : a.back - b.back)).slice(0, 3) // the three that would pay back soonest
  const place = ({ c, gain }, best) => <Item key={c.id} icon="pin" hue={s.hue} name={c.name} sub={<><span className={suits(s.biz, c.id)[1]}>{suits(s.biz, c.id)[0]}</span>{gain > 0 && <>, <Money n={gain} plus /> an hour</>}</>} onOpen={() => pick(c.id)} right={best && <Btn small className="shrink-0" onClick={() => pick(c.id)}>Look</Btn>} />
  return (
    <>
      <Living mine={mine} signs={map.signs} cities={map.cities} home={[...s.at]} news={news[0] && Date.now() - news[0].n < 6e5 ? news[0].city : null} tips={list.map((x) => x.c.id)} picked={picked} find={state?.see} onPick={pick} visit hour={clock(s.t).hour} sky={env.now.filter((x) => x.kind === 'calamity' && isIn(x.at, picked)).map((x) => x.what)} />
      <main className="w-page"><Part does="city">
        {picked ? (
          <City id={picked} biz={s.biz} there={there} here={here} env={env} me={S.id} ranks onClose={() => pick(null)} action={here && <span className="flex shrink-0 items-center gap-1.5 text-[0.8125rem] text-go"><Icon name="tick" size={16} />{picked === s.city ? 'Home' : 'You are here'}</span>}>
            {!here ? <Enter key={picked} s={s} id={picked} there={there} opened={setDone} /> : done?.id === picked ? <Opened x={done} s={s} next={() => { setDone(null); pick(null) }} /> : <Here s={s} id={picked} />}
            <Things id={picked} see={(x) => { navigate('/world/india', { replace: true, state: { city: picked, see: `${x.id}:${x.what}` } }); lookUp() }} />
          </City>
        ) : (
          <>
            <ul className="w-box w-list" data-spot="cities">{!ready ? <Paper s={s} /> : list.length ? place(list[0], true) : <Item icon="crown" hue={1} name="You are everywhere" sub="No city left in India without you" />}</ul>
            {s.at.length > 1 && <Yours s={s} pick={pick} />}
            <Fold name="All cities" right={CITIES.length}>
              {list.length > 1 && <ul className="-mt-3">{list.slice(1).map((x) => place(x))}</ul>}
              <Cities value="" onChange={pick} className="mt-2 w-full" more={(id) => (s.at.includes(id) ? 'You are here' : `${many(map.cities[id]?.n || 0, 'startup')}`)} />
            </Fold>
            <News env={env} news={news} players={map.players} pick={pick} />
          </>
        )}
      </Part></main>
    </>
  )
}
