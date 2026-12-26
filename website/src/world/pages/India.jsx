// /world/india: all of India in dots. Who builds where, where to open next, and what is going on (founder, 2026-12-25: "a whole map of
// India to see what others are doing in other cities", "green dots can be the startups and white dots customers").
import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { CALAMITY, FOREVER, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, around, cityCost, gainOf, paperDone, shares } from '../../../../web-backend/src/world/engine.js'
import { PAPERS, STAGES } from '../../../../web-backend/src/world/path.js'
import City, { Cities, suits } from '../City'
import Dots from '../Dots'
import { cheer } from '../Pictures'
import { Rival } from '../Rivals'
import { latest, newsIcon, newsText } from '../Startups'
import { ago, many, real } from '../format'
import { reach, useMap } from '../map'
import { S, play, useWorld } from '../store'
import { Btn, Buy, Fold, Icon, Item, Money, Part, Say } from '../ui'

const TAX = 1 // the licence without which nobody sells in a second city
const by = (id) => (x) => { x.at.push(id) }
function Branch({ s, id, best }) { // the button that opens a branch
  const { toast } = useOutletContext()
  return <Buy name={`Open in ${CITY[id].name}`} label="Open here" cost={cityCost(s, id)} disabled={!paperDone(s, TAX)} best={best} done="double" onBuy={() => { const r = play('city', id); if (r) { cheer(); toast('pin', `You are in ${CITY[id].name} now, city number ${s.at.length}.`) } return r }} />
}
function Paper({ s }) { // what is still missing before a second city
  const { show } = useOutletContext(), applied = s.papers.some((x) => x[0] === TAX), early = PAPERS[TAX].from > s.stage
  return <Item icon={early ? 'lock' : 'stamp'} dark={early} hue={1} name={early ? 'A second city' : PAPERS[TAX].name} sub={applied ? 'The tax desk is looking at it' : early ? `Opens with ${STAGES[PAPERS[TAX].from].name}` : 'Needed for a second city'} right={!applied && !early && <Btn small className="shrink-0" onClick={() => show({ page: 'admin', spot: `paper-${TAX}` })}>Get it</Btn>} />
}
const Place = ({ s, c, gain, pick, best }) => <Item icon="pin" hue={s.hue} name={c.name} sub={<><span className={suits(s.biz, c.id)[1]}>{suits(s.biz, c.id)[0]}</span>{gain > 0 && <>, <Money n={gain} plus /> an hour</>}</>} onOpen={() => pick(c.id)} right={<Branch s={s} id={c.id} best={best} />} />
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
  const { game: s, news: fresh } = useWorld(), map = useMap(), [picked, setPicked] = useState(null), env = around(s), news = latest(map.news, fresh), ready = paperDone(s, TAX), here = s.at.includes(picked), rival = here && shares(s).find((x) => x.city === picked)
  const key = JSON.stringify(Object.entries(reach(s)).map(([id, v]) => [id, Math.round(v * 40) / 40])), mine = useMemo(() => Object.fromEntries(JSON.parse(key)), [key]) // drawn again only when it shows
  const pick = (id) => { setPicked(id); if (id) document.querySelector('.w-mid')?.scrollTo({ top: 0, behavior: 'smooth' }) } // the map is above the lists on a phone
  const list = CITIES.filter((c) => !s.at.includes(c.id)).map((c) => { const gain = gainOf(s, by(c.id)); return { c, gain, back: gain > 0 ? cityCost(s, c.id) / gain : Infinity } }).sort((a, b) => (a.back === b.back ? b.c.size - a.c.size : a.back - b.back)).slice(0, 3) // the three that would pay back soonest
  return (
    <>
      <Dots mine={mine} cities={map.cities} home={[...s.at]} news={news[0] && Date.now() - news[0].n < 6e5 ? news[0].city : null} tips={list.map((x) => x.c.id)} picked={picked} onPick={pick} />
      <main className="w-page"><Part does="city">
        {picked ? (
          <City id={picked} biz={s.biz} there={map.cities[picked]} here={here} env={env} me={S.id} ranks onClose={() => pick(null)} action={here ? <span className="flex shrink-0 items-center gap-1.5 text-[0.8125rem] text-go"><Icon name="tick" size={16} />{picked === s.city ? 'Home' : 'You are here'}</span> : <Branch s={s} id={picked} best />}>
            {rival ? <ul className="w-list border-t border-line"><Rival s={s} x={rival} name="Your customers" icon="people" /></ul> : !here && !ready && <ul className="border-t border-line px-3"><Paper s={s} /></ul>}
          </City>
        ) : (
          <>
            <ul className="w-box w-list" data-spot="cities">{!ready ? <Paper s={s} /> : list.length ? <Place s={s} {...list[0]} pick={pick} best /> : <Item icon="crown" hue={1} name="You are everywhere" sub="No city left in India without you" />}</ul>
            <Fold name="All cities" right={`${s.at.length} of ${CITIES.length}`}>
              {ready && list.length > 1 && <ul className="-mt-3">{list.slice(1).map((x) => <Place key={x.c.id} s={s} {...x} pick={pick} />)}</ul>}
              <Cities value="" onChange={pick} className="mt-2 w-full" more={(id) => (s.at.includes(id) ? ', you are here' : `, ${many(map.cities[id]?.n || 0, 'startup')}`)} />
            </Fold>
            <News env={env} news={news} players={map.players} pick={pick} />
          </>
        )}
      </Part></main>
    </>
  )
}
