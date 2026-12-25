// /world/india: all of India in dots. Who builds where, where to open next, and what is going on (founder, 2026-12-25: "a whole map of
// India to see what others are doing in other cities", "green dots can be the startups and white dots customers").
import { useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { CALAMITY, FOREVER, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, around, cityCost, gainOf, paperDone } from '../../../../web-backend/src/world/engine.js'
import { PAPERS, STAGES } from '../../../../web-backend/src/world/path.js'
import City, { Cities, suits } from '../City'
import Dots from '../Dots'
import { cheer } from '../Pictures'
import { latest, newsIcon, newsText } from '../Startups'
import { reach } from '../art/india'
import { ago, many, real } from '../format'
import { useMap } from '../map'
import { play, useWorld } from '../store'
import { Btn, Buy, Card, Icon, Money, Say, Tile } from '../ui'

const TAX = 1 // the licence without which nobody sells in a second city
const by = (id) => (x) => { x.at.push(id) }
function Branch({ s, id }) { // the button that opens a branch
  const { toast } = useOutletContext(), cost = cityCost(s, id), gain = gainOf(s, by(id))
  return <Buy cost={cost} label={gain > 0 ? `Back in ${real((cost / gain) * 60)}` : 'Open here'} disabled={!paperDone(s, TAX)} done="double" onBuy={() => { const r = play('city', id); if (r) { cheer(); toast('pin', `You are in ${CITY[id].name} now, city number ${s.at.length}.`) } return r }} />
}
function Paper({ s }) { // what is still missing before a second city
  const { show } = useOutletContext(), p = s.papers.find((x) => x[0] === TAX), early = PAPERS[TAX].from > s.stage
  if (paperDone(s, TAX)) return null
  return <div className="mb-3 flex items-center gap-2.5 border-b border-line pb-3 text-sm text-soft"><Icon name="stamp" className="text-gold" /><p className="min-w-0 flex-1">{p ? 'The tax desk is looking at your S Tax number.' : early ? `You can open in a second city from ${STAGES[PAPERS[TAX].from].name} on.` : 'Get your S Tax number first, then you may sell in every state.'}</p>{!p && !early && <Btn tone="quiet" small onClick={() => show({ page: 'admin', spot: `paper-${TAX}` })}>Get it</Btn>}</div>
}
function Next({ s, pick }) { // the three cities that would pay back soonest
  const list = CITIES.filter((c) => !s.at.includes(c.id)).map((c) => { const gain = gainOf(s, by(c.id)); return { c, gain, back: gain > 0 ? cityCost(s, c.id) / gain : Infinity } }).sort((a, b) => (a.back === b.back ? b.c.size - a.c.size : a.back - b.back)).slice(0, 3)
  return (
    <Card title={`${s.at.length} of ${CITIES.length} cities`} term="cities" spot="cities">
      <Paper s={s} />
      {!list.length && <p className="text-soft">You are everywhere. There is no city left in India without you.</p>}
      <ul className="space-y-3">
        {list.map(({ c, gain }) => (
          <li key={c.id} className="flex items-center gap-2.5">
            <button type="button" onClick={() => pick(c.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left"><Tile icon="pin" hue={s.hue} /><span className="min-w-0 flex-1"><span className="block truncate font-display leading-tight">{c.name}</span><span className={`block text-[0.8125rem] ${suits(s.biz, c.id)[1]}`}>{suits(s.biz, c.id)[0]}</span>{gain > 0 && <span className="tnum block text-[0.8125rem] text-go"><Money n={gain} plus /> an hour</span>}</span></button>
            <Branch s={s} id={c.id} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
function Now({ env, news, players, pick }) { // floods, festivals, and what the others are up to
  const sky = env.now.filter((x) => x.kind === 'calamity'), line = 'flex w-full items-center gap-2.5 rounded-xl py-1.5 text-left text-sm'
  return (
    <Card title="Happening now">
      <ul>
        {sky.map((x) => { const C = CALAMITY[x.what]; return <li key={x.id} className={line}><Icon name={C.icon} size={18} className={C.good ? 'text-gold' : 'text-alert'} /><span className="min-w-0 flex-1">{x.title || C.name} in {placeName(x.at)}</span>{x.to < FOREVER && <span className="tnum shrink-0 text-[0.8125rem] text-muted">{real((x.to - Date.now()) / 1000)} left</span>}</li> })}
        {news.slice(0, 6).map((x) => <li key={x.n}><button type="button" onClick={() => pick(x.kind === 'city' ? x.what : x.city)} className={`${line} hover:text-go`}><Icon name={newsIcon[x.kind]} size={18} className="text-muted" /><span className="min-w-0 flex-1"><Say>{newsText(x)}</Say></span><span className="shrink-0 text-[0.8125rem] text-muted">{ago(x.n)}</span></button></li>)}
      </ul>
      {!sky.length && !news.length && <p className="text-sm text-soft">A quiet moment, everywhere in India.</p>}
      <p className="mt-2 border-t border-line pt-2.5 text-[0.8125rem] text-muted">{players > 0 && `${many(players, 'founder')} ${players === 1 ? 'builds' : 'build'} here. `}One startup in every city is run by the game, so there is always somebody to overtake.</p>
    </Card>
  )
}

export default function India() {
  const { game: s, news: fresh, user } = useWorld(), map = useMap(), [picked, setPicked] = useState(null), env = around(s), news = latest(map.news, fresh)
  const key = JSON.stringify(Object.entries(reach(s)).map(([id, v]) => [id, Math.round(v * 40) / 40])), mine = useMemo(() => Object.fromEntries(JSON.parse(key)), [key]) // drawn again only when it shows
  const pick = (id) => { setPicked(id); if (id) document.querySelector('.w-mid')?.scrollTo({ top: 0, behavior: 'smooth' }) } // the map is above the lists on a phone
  return (
    <>
      <Dots mine={mine} cities={map.cities} home={[...s.at]} news={news[0] && Date.now() - news[0].n < 6e5 ? news[0].city : null} picked={picked} onPick={pick} />
      <main className="w-page">
        {picked ? (
          <City id={picked} biz={s.biz} there={map.cities[picked]} env={env} me={user} onClose={() => pick(null)}>
            {s.at.includes(picked) ? <p className="flex items-center gap-2.5 text-sm text-go"><Icon name="tick" size={18} />{picked === s.city ? 'This is your home city.' : 'You have a branch here.'}</p>
              : <div className="border-t border-line pt-3"><Paper s={s} /><div className="flex items-center gap-3"><p className="min-w-0 flex-1 text-sm text-soft">Open a branch here. Each one costs more than the one before.</p><Branch s={s} id={picked} /></div></div>}
            <Link to={`/world/friends?ranks=city&city=${picked}`} className="w-btn quiet !flex">The ranking of {CITY[picked].name}</Link>
          </City>
        ) : <Next s={s} pick={pick} />}
        {!picked && <Now env={env} news={news} players={map.players} pick={pick} />}
        <Cities value="" onChange={pick} more={(id) => (s.at.includes(id) ? ', you are here' : `, ${many(map.cities[id]?.n || 0, 'startup')}`)} />
      </main>
    </>
  )
}
