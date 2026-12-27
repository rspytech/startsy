// /world/ranks: who is worth the most. ?of=week, city or friends shows another list, &city= another city.
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { Avatar, Spinner, useLoad } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { CITY, valueOf } from '../../../../web-backend/src/world/engine.js'
import { Cities } from '../City'
import { Account } from '../Crew'
import { Thing } from '../Things'
import { Model, TownScene } from '../Pictures'
import { Row, byWhom } from '../Startups'
import { roomFor, tierOf } from '../art/town'
import { lower } from '../format'
import { pathOf } from '../map'
import { useWorld } from '../store'
import { Btn, Icon, Item, Money, Pick, Why } from '../ui'

function Podium({ list }) { // number one in the middle, as pixel models of what they have built, all three to the same scale
  const low = Math.max(...list.slice(0, 3).map((c) => roomFor(tierOf(c.stage || 0))))
  return (
    <div className="w-scene podium">
      {[1, 0, 2].map((i) => { const c = list[i]; return c ? (
        <Link key={c.id} to={pathOf(c)} aria-label={`Number ${i + 1}: ${c.by && c.worth ? c.by : c.name}`}>
          {c.worth ? c.best ? <Thing id={c.best[0]} hue={c.best[1]} className="!h-[min(6rem,var(--mh))] lg:!h-56" /> : <Avatar user={{ ...c, name: c.by }} size={56} /> : <Model s={c} height="var(--mh)" low={low} />}
          <span className="block w-full truncate pb-1 font-display text-[0.8125rem] leading-tight">{!i && <Icon name="crown" size={14} className="mr-1 inline align-[-2px] text-gold" />}{c.worth ? c.by : c.name}</span>
          <span className={`tnum grid w-full place-items-center rounded-t-lg font-display ${i ? 'bg-white/10 text-soft' : 'bg-gold text-night'}`} style={{ height: [46, 30, 20][i] }}>{i + 1}</span>
        </Link>
      ) : <span key={i} /> })}
    </div>
  )
}
const LISTS = [['india', 'All of India'], ['week', 'New this week'], ['city', 'One city'], ['friends', 'Your friends'], ['rich', 'Richest founders']]
function Richest({ data, me }) { // what the founders themselves have, not their companies. For members only
  const { open } = useOutletContext()
  if (!data.list.length) return <p className="px-1 text-soft">Nobody yet. The first one gets the whole podium.</p>
  return (
    <>
      {data.place && <div className="flex items-center justify-between gap-3 px-1"><p className="text-soft">You are number {data.place} of {data.of}.</p><Btn tone="quiet" small className="shrink-0" onClick={() => open({ tell: { what: 'rich', n: data.place } })}>Post</Btn></div>}
      <ol className="w-box w-list">{data.list.map((x, i) => <Item key={x.id} pic={<><span className={`tnum w-5 shrink-0 text-center font-display ${i ? 'text-muted' : 'text-gold'}`}>{i + 1}</span><Avatar user={{ ...x, name: x.by }} size={40} /></>} name={x.id === me ? `${x.by}, you` : x.by} sub={x.name || 'Between two startups'} to={`/world/s/${x.username}`} right={<Money n={x.worth} className="shrink-0 text-[0.9375rem] font-medium" />} />)}</ol>
    </>
  )
}
export default function Ranks() {
  const { game: s, id, crew, user } = useWorld(), me = useAuth().user?.username, [params, setParams] = useSearchParams(), set = (x) => setParams(x, { replace: true })
  const of = LISTS.some(([v]) => v === params.get('of')) ? params.get('of') : 'india', city = CITY[params.get('city')] ? params.get('city') : s.city
  const { data, error, retry } = useLoad(of !== 'rich' ? `/world/ranks?of=${of}${of === 'city' ? `&city=${city}` : ''}` : me ? '/world/rich' : []), rich = of === 'rich', mine = !rich && data?.place && !data.list.some((c) => c.id === id)
  return (
    <>
      {rich && !me ? <TownScene /> : <Podium list={data?.list || []} />}
      <main className="w-page">
        <div className="flex items-center gap-2"><Pick label="Which ranking" value={of} onChange={(v) => set({ of: v })} options={LISTS.filter(([v]) => me || v !== 'friends')} className="flex-1" />{of === 'city' && <Cities value={city} onChange={(v) => set({ of: 'city', city: v })} className="flex-1" />}<Why term={rich ? 'networth' : 'valuation'} /></div>
        {rich && !me && <Account>The richest founders are members of startsy. Make a free account, and your startup comes along.</Account>}
        {rich && data?.list && <Richest data={data} me={user} />}
        {!rich && data?.list.length > 0 && <ol className="w-box w-list">{data.list.map((c, i) => <Row key={c.id} c={c} place={i + 1} me={id} more={of === 'city' ? byWhom(c) : `${CITY[c.city].name}, ${lower(byWhom(c))}`} />)}{mine && <Row c={{ ...s, id, username: crew?.[0].username || me, value: valueOf(s), cities: s.at.length }} place={data.place} me={id} more={`You, of ${data.of}`} />}</ol>}
        {!rich && data && !data.list.length && <p className="px-1 text-soft">Nobody yet. The first one gets the whole podium.</p>}
        {!data && (me || !rich) && (error ? <div className="px-1 text-soft">{error.message}<Btn tone="quiet" small className="mt-3 !flex" onClick={retry}>Try again</Btn></div> : <div className="grid place-items-center py-8"><Spinner aside /></div>)}
      </main>
    </>
  )
}
