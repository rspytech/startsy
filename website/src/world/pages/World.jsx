// /world: your street. Serve people by hand, see whether too many or too few want to buy, and the best next steps.
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { RUSH, advice, calm, live, working } from '../../../../web-backend/src/world/engine.js'
import { Split, hourOf } from '../Books'
import { TownScene, serve } from '../Pictures'
import { meOf } from '../art/picture'
import { lower, num, real } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { doing } from '../steps'
import { S, play, tapWorth, useWorld } from '../store'
import { bottleneck, slowest } from '../terms'
import { Bar, Btn, Buy, Card, Icon, Money, Say, Tile, Why } from '../ui'

const Side = ({ icon, name, term, n, k, colour, more }) => ( // one side of the scales
  <div className="flex items-center gap-2.5">
    <Icon name={icon} size={22} className="text-muted" />
    <div className="min-w-0 flex-1">
      <p className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span>{name}<Why term={term} /></span><span className="tnum text-soft">{num(n)} an hour</span></p>
      <Bar k={k} colour={colour} />
      {more && <p className="mt-1.5 text-[0.8125rem] text-muted">{more}</p>}
    </div>
  </div>
)
const VERDICT = {
  capacity: ['angry', (name) => `More people want ${name} than you can serve.`, 'Serve more', (i) => ({ page: 'product', spot: `line-${i}` })],
  demand: ['horn', () => 'Your team stands around. More people must hear of you.', 'Get more people', () => ({ page: 'marketing' })],
  '': ['tick', () => 'Both sides fit. Now make both of them bigger.'],
}
function Balance({ s }) {
  const { show } = useOutletContext(), r = live(s), { cap, i } = slowest(r), name = lower(BUSINESSES[s.biz].lines[i].name), top = Math.max(cap, r.want) || 1, [icon, text, label, to] = VERDICT[bottleneck(r)]
  return (
    <Card title="This hour" term="bottleneck">
      <div className="space-y-3">
        <Side icon="people" name="Want to buy" term="demand" n={r.want} k={r.want / top} colour="#ffffff" />
        <Side icon="box" name="You can serve" term="capacity" n={cap} k={cap / top} more={r.lines.filter(Boolean).length > 1 && `with ${name}, your slowest product`} />
      </div>
      <div className="mt-3.5 flex items-center gap-2.5"><Icon name={icon} className={icon === 'tick' ? 'text-go' : 'text-gold'} /><p className="min-w-0 flex-1 text-sm text-soft">{text(name)}</p>{label && s.stage > 0 && <Btn tone="quiet" small className="shrink-0" onClick={() => show(to(i))}>{label}</Btn>}</div>
    </Card>
  )
}
export function Moves({ s, most = 3 }) { // what pays back soonest, of all pages together
  const { show } = useOutletContext(), r = calm(s), list = advice(s, Math.max(s.cash, 40) + Math.max(0, r.net) * 6).slice(0, most)
  if (!list.length) return null
  return (
    <Card title="Best next steps" spot="moves">
      <ul className="space-y-3">
        {list.map((a) => {
          const d = doing(s, a.do)
          return (
            <li key={a.do.join()} className="flex items-center gap-2.5">
              <Tile icon={d.icon} hue={s.hue} />
              <div className="min-w-0 flex-1"><p className="truncate font-display leading-tight">{d.name}</p><p className="text-[0.8125rem] text-muted"><Say>{d.more}</Say></p>{working(s) && <p className="tnum text-[0.8125rem] text-go"><Money n={a.gain} plus /> an hour</p>}</div>
              {d.choose || d.page === 'india' ? <Btn className="w-[104px] shrink-0" onClick={() => show(d)}>Look</Btn> : <Buy cost={a.cost} label={working(s) ? `Back in ${real(a.back * 60)}` : 'Buy'} onBuy={() => play(...a.do)} />}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
export const Doors = ({ letters }) => ( // the three ways out of your own street
  <nav className="grid grid-cols-3 gap-2" aria-label="More of the world">
    {[['india', 'map', 'India'], ['friends', 'people', 'Friends'], ['friends?ranks', 'trophy', 'Ranks']].map(([to, icon, name]) => (
      <Link key={to} to={`/world/${to}`} data-spot={`to-${to}`} className="w-box relative flex flex-col items-center gap-1.5 px-2 py-3 text-sm font-medium transition-colors hover:bg-raised"><Icon name={icon} size={24} className="text-soft" />{name}{to === 'friends' && letters > 0 && <span className="w-count">{letters}</span>}</Link>
    ))}
  </nav>
)

export default function World() {
  const { game: s, letters, asked } = useWorld(), map = useMap(), navigate = useNavigate(), B = BUSINESSES[s.biz], [worth, somebody] = tapWorth(s), hot = working(s), rest = s.coolUntil - s.t
  const others = nearby(map, s.city, S.user)
  const press = (e) => { if (e.type === 'pointerdown' ? e.button === 0 : e.detail === 0) serve() } // at once, not when the finger is lifted
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">
        <div>
          <div className="flex"><button type="button" data-spot="serve" className="w-btn w-serve" onPointerDown={press} onClick={press} aria-label={`${B.serve}: ${num(worth)} S bills`}><Icon name={B.lines[0].icon} size={26} />{somebody ? <><span>{B.serve}</span><Money n={worth} plus /></> : <span>Nobody in line yet</span>}</button></div>
          {hot && (
            <div className="mt-2 flex items-center gap-2 px-1 text-[0.8125rem] text-muted">
              <Icon name="bolt" size={18} className="text-gold" /><Bar k={rest > RUSH.rest ? (rest - RUSH.rest) / RUSH.lasts : rest > 0 ? 0 : s.heat / RUSH.need} colour="#f0bf45" className="flex-1" />
              <span className="w-32 text-right">{rest > RUSH.rest ? 'Rush hour, all ×2' : rest > 0 ? `Again in ${rest} s` : 'Tap for a rush hour'}</span>
            </div>
          )}
        </div>
        {hot && <Balance s={s} />}
        <Moves s={s} />
        {hot && <Card title="Where the money goes" term="expenses" right={s.stage > 0 && <Link to="/world/finance" className="text-sm font-medium text-soft hover:text-ink">Finance</Link>}><p className="mb-2.5 text-sm text-soft">In an average hour you take in <Money n={calm(s).rev} className="text-ink" /></p><Split b={hourOf(calm(s))} /></Card>}
        <Doors letters={letters.length + asked.length} />
      </main>
    </>
  )
}
