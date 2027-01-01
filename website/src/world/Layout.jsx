// startsy world: the frame around every page of the game. On top the money, below it the parts of the page, then the picture and the page,
// and at the bottom one line with the next thing to do and the five pages (founder, 2026-12-25: World, Product or Service, Marketing, Finance,
// Admin; 2026-12-26: never more than two rows of navigation, one thing at a time, the rest behind a tap). It also shows what can happen
// at any moment: a surprise, an issue that has to be repaired, a calamity, a falling gift, the way up to the next stage, Dot.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CALAMITY, EASE, FOREVER, FORCES, ISSUE, issueText, placeName } from '../../../web-backend/src/world/economy.js'
import { CITY, answersTo, bringsOf, brinkOf, calamities, calm, clock, dealsOf, harmOf, live, repairCost, working, worthOf } from '../../../web-backend/src/world/engine.js'
import { EVENTS } from '../../../web-backend/src/world/events.js'
import { BADGES, GIFTS, GIFT_FROM, STAGES } from '../../../web-backend/src/world/path.js'
import { useAuth } from '../lib/auth'
import Broken from '../components/Broken'
import { Stuck } from '../components/ui'
import Badges from './Badges'
import { Split, hourOf } from './Books'
import { Freed, Together, Welcome, called, first as firstOf, outside } from './Crew'
import { Deal, Shake, knockOn, knocks, signed } from './Deals'
import { Bought, BuyFirm, useSwitch } from './Firms'
import Guide from './Guide'
import { Leaks, Lessons, Rules } from './Money'
import { AddFriend } from './Invite'
import { DotFace, Model, cheer } from './Pictures'
import Tell from './Tell'
import { Flash, Tips } from './Flash'
import { coach } from './coach'
import { change, helps } from './effects'
import { clockOf, lower, many, num, pct, real, small, words } from './format'
import { choices, choose, sound } from './sound'
import { S, can, changed, guest, home as goHome, mend, on, open as openHere, play, tapsLeft, tell as say, useWorld, whose } from './store'
import { DUTIES, TEAM, brief, goal, goals, nextGoal } from './steps'
import { runwayOf, spends } from './terms'
import { iconUrl } from './art/icons'
import { Bar, Bill, Btn, Cash, Does, Explains, Figures, Hits, Icon, Item, Money, Say, Sheet, Tile, Why, hueOf, pointAt } from './ui'

const DOCK = [['', 'World', 'city'], ['product', '', 'box'], ['marketing', 'Marketing', 'horn'], ['finance', 'Finance', 'bank'], ['admin', 'Admin', 'case']]
const PARTS = { // the parts of a page, three or four
  '': [['', 'Town'], ['india', 'India'], ['ranks', 'Ranks'], ['life', 'Life']],
  product: [['', 'Products'], ['price', 'Price'], ['quality', 'Quality']],
  marketing: [['', 'Channels'], ['customers', 'Customers']],
  finance: [['', 'Overview'], ['funding', 'Funding'], ['books', 'Books']],
  admin: [['', 'Team'], ['licences', 'Licences'], ['office', 'Office']],
  friends: [['', 'Inbox'], ['friends', 'Friends'], ['deals', 'Deals']],
}
const HOME = ['', 'india', 'ranks', 'life', 'place'] // the parts of World are pages of their own
const PART = { price: 'price', rating: 'quality', round: 'funding', exit: 'funding', office: 'office', market: 'customers' } // which part of its page a place is in
const partOf = (spot) => PART[spot] || (spot?.startsWith('paper-') ? 'licences' : '')
const pathTo = (...to) => ['/world', ...to].filter(Boolean).join('/')
export function Back() { // founder, 2026-12-25: "it should have a back to the app button"
  const { status } = useAuth()
  return <Link to={status === 'out' ? '/' : '/home'} data-cta="world_back" className="w-back" aria-label="Back to startsy"><Icon name="left" size={18} /><img src="/startsyLogo.svg" alt="" width={20} height={20} /><span>startsy</span></Link>
}

function Hud({ open }) {
  const { game: s, letters, asked } = useWorld(), r = live(s), net = calm(s).net, low = working(s) && (s.red || net < 0), n = letters.length + asked.length
  return (
    <header className="w-hud">
      <Back />
      <Link to={guest() ? '/world/settings' : outside()} className="hidden items-center gap-2.5 lg:flex" aria-label={`${s.name}: how others see it`}>
        <Tile biz={s.biz} hue={s.hue} />
        <span className="min-w-0"><span className="block max-w-56 truncate font-display leading-tight">{s.name}</span><span className="block text-[0.8125rem] text-muted">{CITY[s.city].name}</span></span>
      </Link>
      <button type="button" onClick={() => open(low ? 'leaks' : 'hour')} className="w-money" aria-label={`${words(s.cash)} in the bank. ${low ? 'You lose money. See where it goes' : 'See what comes in and what goes out'}`}>
        <span className="w-cash block"><Bill /><Cash /></span>
        {/* what comes in and what goes out (founder, 2026-12-25: "also show the expense") */}
        {low ? <span className="tnum flex h-[1.25em] items-center gap-1 whitespace-nowrap text-[0.8125rem] leading-tight text-alert lg:justify-center"><Icon name="alert" size={14} />{s.red ? `Bankrupt at −${num(brinkOf(s))}` : `−${num(-net)} an hour`}<Icon name="open" size={14} /></span>
          : working(s) && <span className="tnum flex h-[1.25em] flex-wrap content-start items-center gap-x-1.5 overflow-hidden whitespace-nowrap text-[0.8125rem] leading-tight lg:justify-center"><span className="text-go">+{num(r.rev)}</span><span className="text-alert">−{num(spends(r))}</span><span className="text-muted">this hour</span><Icon name="open" size={14} className="-ml-0.5 text-muted" /></span>}{/* always one line: on a small phone what doesn't fit goes out of sight, the arrow first */}
      </button>
      <Link to="/world/friends" data-spot="to-friends" className="w-icon" aria-label={n ? `Friends and letters, ${n} waiting` : 'Friends and letters'}><Icon name="people" />{n > 0 && <span className="w-count">{n > 9 ? '9+' : n}</span>}</Link>
      <button type="button" onClick={() => open('menu')} className="w-icon" aria-label="Menu"><Icon name="menu" /></button>
    </header>
  )
}
function Tabs({ page, part }) {
  const home = HOME.includes(page), at = page === 'place' ? 'life' : page, list = PARTS[home ? '' : page]
  if (!list || (page === 'friends' && S.seat >= 0)) return null // letters and deals are for the founder
  return (
    <nav className="w-tabs" aria-label="Parts of this page">
      <div className="w-seg">{list.map(([to, name]) => <Link key={to} to={home ? pathTo(to) : pathTo(page, to)} data-spot={to === 'india' ? 'to-india' : undefined} aria-current={(home ? at : part === 'hire' ? '' : part) === to ? 'page' : undefined} data-cta={to === 'life' ? 'world_life' : undefined} onClick={() => sound('open')}>{name}</Link>)}</div>
    </nav>
  )
}
function Dock({ page }) {
  const s = useWorld().game
  return (
    <nav className="w-dock" aria-label="Pages of the game">
      {DOCK.map(([to, name, icon]) => {
        const label = name || BUSINESSES[s.biz].kind, pic = to === 'product' ? BUSINESSES[s.biz].lines[0].icon : icon
        const at = page === to || (to === '' && HOME.includes(page))
        return <Link key={to} to={pathTo(to)} data-spot={`dock-${to || 'world'}`} aria-current={at ? 'page' : undefined} onClick={() => sound('open')}><i><Icon name={pic} size={22} /></i><span>{label}</span></Link>
      })}
    </nav>
  )
}

// ---- the one line above the pages: what to do next ----------------------------------------------------------------------------------------------
function Next({ at, tip, show, open, party, first, toast }) { // something to claim first, then something to repair, then what Dot has to say, then the goal. at: the address of this page
  const W = useWorld(), s = W.game, g = nextGoal(s), r = calm(s), lasts = runwayOf(s, r), done = !g || g.done, poor = !done && working(s) && (s.red ? `Below zero. At −§${num(brinkOf(s))} ${s.name} is bankrupt` : r.net < 0 && lasts < 24 && `Your money lasts ${small(lasts)} hours`), bad = !done && !poor && s.bad[0], say = !done && !poor && !bad && tip?.say, to = say && tip.to !== undefined ? { page: tip.to, spot: tip.aim } : g, there = to && pathTo(to.page, partOf(to.spot)) === at
  const claim = () => { const r = play('goal', g.i); if (r) { sound('claim'); cheer(); show(null) } }
  const up = () => { const r = play('stage'); if (r) { sound('stage'); cheer(); party(r.stage) } }
  const shut = () => { sound('open'); choose('stage', false); changed(); toast('flag', 'Closed. The menu shows your stage too, and Settings brings the line back.') } // founder, 2026-12-26: "add a button to cancel it"
  const last = s.stage === STAGES.length - 1, boss = !g && !can(last ? 'exit' : 'stage') && firstOf(W.crew[0]) // moving up is for the founder to do
  return (
    <section className={`w-next ${bad || poor ? 'red' : ''}`} aria-label="Your next goal">
      {!first && choices().stage && (
        <div className="w-stage">
          <button type="button" onClick={() => open('road')} aria-label={`Your stage: ${STAGES[s.stage].name}, ${s.stage + 1} of ${STAGES.length}. See the whole way`}><Icon name="flag" size={16} className="text-gold" /><span className="font-medium">{STAGES[s.stage].name}</span><span aria-hidden="true">{STAGES.map((x, k) => <i key={x.id} className={k < s.stage ? 'past' : k === s.stage ? 'now' : ''} />)}</span><span className="tnum text-muted">{s.stage + 1} of {STAGES.length}</span></button>
          <button type="button" onClick={shut} aria-label="Close this line"><Icon name="close" size={16} /></button>
        </div>
      )}
      <button type="button" onClick={() => open(poor ? 'leaks' : bad ? 'fix' : g ? 'hint' : 'road')} className="flex min-w-0 flex-1 items-center gap-3 self-stretch text-left">
        <DotFace pose={bad || poor ? { eyes: 'worried', arms: 'up' } : done ? { eyes: 'star', arms: 'up' } : say ? { eyes: 'happy', arms: 'point' } : { eyes: 'happy' }} />
        <span className="min-w-0 flex-1">
          {say ? <span className="block text-sm leading-snug"><Say>{say}</Say></span> : <span className="line-clamp-2 font-display text-[0.9375rem] leading-snug"><Say>{poor || (bad ? issueText(bad, s.biz).title : g ? g.text : boss ? `Every goal is reached. ${boss} can ${last ? 'ring the bell' : 'move up'} now` : last ? 'Ring the bell' : 'Every goal is reached')}</Say></span>}
          {bad ? <span className="block text-[0.8125rem] text-alert">{change(...ISSUE[bad.k].hits[0])}{s.bad.length > 1 && `, and ${s.bad.length - 1} more`}</span>
            : poor ? <span className={`block text-[0.8125rem] ${r.net < 0 ? 'text-alert' : 'text-soft'}`}>You {r.net < 0 ? 'lose' : 'make'} <Money n={Math.abs(r.net)} /> an hour</span> : !say && g && !g.done && <span className="mt-1.5 flex items-center gap-2.5"><Bar k={g.k} thin className="flex-1" /><span className="tnum shrink-0 text-[0.75rem] leading-none text-muted"><Say>{g.now}</Say></span></span>}
        </span>
      </button>
      {boss ? null : !g ? (last ? <Link to="/world/finance/funding" data-spot="goal" className="w-btn gold small w-pop shrink-0">Go public</Link> : <Btn tone="gold" small snd="" onClick={up} data-spot="goal" className="w-pop shrink-0">Move up</Btn>)
        : g.done ? <Btn tone="gold" small snd="" onClick={claim} data-spot="goal" className="w-pop shrink-0">Claim <Money n={STAGES[s.stage].gives} plus /></Btn>
          : poor ? <Btn tone="red" small onClick={() => open('leaks')} className="shrink-0">Why</Btn> : bad ? <Btn tone="red" small data-spot="trouble" onClick={() => open('fix')} className="shrink-0">Fix</Btn>
            : say && tip.key && (tip.to === undefined || there) ? <Btn tone="quiet" small onClick={() => play('seen', tip.key)} className="shrink-0">Got it</Btn>
              : !there && <Btn tone="quiet" small onClick={() => { if (say && tip.key) play('seen', tip.key); show(to) }} className="shrink-0">Go</Btn>}
    </section>
  )
}
function Hint({ onClose, show, open }) { // the longer explanation behind Dot's line
  const s = useWorld().game, g = nextGoal(s), all = goals(s)
  if (!g) return null
  return (
    <Sheet title={g.text} icon={<Tile icon={g.icon} hue={s.hue} size={48} />} sub={`${STAGES[s.stage].name}, goal ${all.filter((x) => x.claimed).length + 1} of ${all.length}`} onClose={onClose}>
      <div className="flex items-center gap-3.5"><DotFace pose={{ eyes: 'happy', arms: 'L' }} size={3} /><p className="text-soft"><Say>{g.how}</Say>{g.why && <Why {...g.why} />}</p></div>
      <div><Bar k={g.k} /><p className="mt-2 flex justify-between gap-3 text-sm text-soft"><span className="tnum"><Say>{g.now}</Say></span><span>Reward <Money n={STAGES[s.stage].gives} className="text-gold" /></span></p></div>
      <Btn className="w-full" onClick={() => { onClose(); show(g) }}>Show me</Btn>
      <div className="flex justify-center gap-6 text-sm text-muted"><button type="button" className="min-h-10 hover:text-ink" onClick={() => open('road')}>All goals</button>{!s.seen.includes('quiet') && <button type="button" className="min-h-10 hover:text-ink" onClick={() => { play('seen', 'quiet'); onClose() }}>No more tips</button>}</div>
    </Sheet>
  )
}
const STAGE_TERM = { fit: 'fit', angel: 'round', seed: 'round', 'series-a': 'round', 'series-b': 'round', unicorn: 'unicorn', decacorn: 'unicorn', ipo: 'ipo' }
function Road({ onClose, show }) { // the whole way, from day one to the S Exchange
  const s = useWorld().game, c = clock(s.t)
  return (
    <Sheet title="From day one to the IPO" onClose={onClose}>
      <p className="tnum text-sm text-muted">Day {c.day}, {clockOf(c)}<Why term="time" /></p>
      <ol className="space-y-0">
        {STAGES.map((x, k) => {
          const now = k === s.stage, past = k < s.stage
          return (
            <li key={x.id} className="relative flex gap-3 pb-4 last:pb-0">
              {k < STAGES.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[17px] top-9 w-0.5" style={{ background: past ? '#00a84a' : '#2c3131' }} />}
              <span className="w-tile !rounded-full" style={{ width: 36, height: 36, '--tile': past ? '#00de62' : now ? '#f0bf45' : '#8d9392' }}>{past ? <Icon name="tick" size={18} /> : <span className={`tnum font-display ${now ? 'text-gold' : 'text-muted'}`}>{k + 1}</span>}</span>
              <div className="min-w-0 flex-1">
                <p className={`font-display leading-tight ${now || past ? '' : 'text-soft'}`}>{x.name}{STAGE_TERM[x.id] && <Why term={STAGE_TERM[x.id]} />}</p>
                <p className="text-[0.8125rem] text-muted"><Say>{x.say}</Say></p>
                {now ? <ul className="mt-1">{goals(s).map((g) => (
                  <li key={g.i} className="flex items-center gap-1"><button type="button" onClick={() => { onClose(); show(g) }} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left text-sm"><Icon name={g.claimed ? 'tick' : g.icon} size={18} className={g.claimed ? 'text-go' : 'text-muted'} /><span className={`flex-1 ${g.claimed ? 'text-muted' : 'text-ink'}`}><Say>{g.text}</Say></span><span className="tnum shrink-0 text-[0.8125rem] text-muted"><Say>{g.claimed ? '' : g.now}</Say></span></button>{g.why && <Why {...g.why} />}</li>
                ))}</ul> : k === s.stage + 1 ? <><p className="mt-1.5 text-[0.8125rem] text-soft">Next goals</p><ul className="text-[0.8125rem] text-muted">{x.goals.map((g) => goal(s, g).text).map((text) => <li key={text}><Say>{text}</Say></li>)}</ul></> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </Sheet>
  )
}
function Hour({ onClose }) { // behind the money on top: where every S bill of an average hour goes
  const s = useWorld().game
  return (
    <Sheet title="An average hour" onClose={onClose}>
      <p className="text-soft">This hour can be better or worse: the time of day counts, and what is going on in the world.</p>
      <Split b={hourOf(calm(s))} />
      <Link to="/world/finance/books" onClick={onClose} className="w-btn quiet !flex">Open the books</Link>
    </Sheet>
  )
}
function Menu({ onClose, open }) {
  const W = useWorld(), s = W.game
  return (
    <Sheet title={s.name} icon={<Tile biz={s.biz} hue={s.hue} size={48} />} sub={W.seat < 0 ? `${brief(s.biz)}, ${STAGES[s.stage].name}` : `Co-founder, runs ${lower(DUTIES[W.seat][0])}`} onClose={onClose}>
      <ul className="w-box w-list">
        <Item icon="gear" name="Settings" sub={W.seat < 0 ? null : 'Your job, sounds, tips'} to="/world/settings" onOpen={onClose} />
        <Item icon="key" name="Life" sub="What is yours alone" to="/world/life" cta="world_life" onOpen={onClose} />
        <Item icon="bulb" name="Tips" sub="And a tour" onOpen={() => open('tips')} />
        {W.seat < 0 && <Item icon="trophy" name="Badges" sub={`${s.me.badges.length} of ${BADGES.length}`} onOpen={() => open('badges')} />}
        {guest() ? <Item icon="person" name="Make an account" sub="Keeps your startup safe" to="/signup?play=1" cta="world_save" onOpen={onClose} /> : <Item icon="eye" name={W.seat < 0 ? 'How others see you' : 'How others see it'} to={outside()} onOpen={onClose} />}
        {W.seat < 0 && <Item icon="share" name="Tell others" onOpen={() => open({ tell: s.stage > 1 ? 'stage' : 'opened' })} />}
      </ul>
    </Sheet>
  )
}

// ---- what is going on over the picture ----------------------------------------------------------------------------------------------------------
const WHY = { rush: ['bolt', 'Rush hour'], stage: ['flag', 'New stage'], news: ['news', 'In the news'], move: ['bell', 'Your campaign'], gift: ['gift', 'Gift'], late: ['clock', 'Nobody decided'] }
const left = (c) => (c.to < FOREVER ? real((c.to - Date.now()) / 1000) : '')
const leaves = (s, c) => (c.to < FOREVER ? harmOf(s, c.hits, Math.max(0, (c.to - Date.now()) / 1000)) : 0) // what a calamity still costs or brings
const All = ({ n, until = 'until then' }) => Math.abs(n) >= 1 && <span className={`tnum block text-sm ${n < 0 ? 'text-alert' : 'text-go'}`}>{n < 0 ? 'Costs' : 'Brings'} you about <Money n={Math.abs(n)} /> {until}</span> // one sum instead of so much an hour: hours are the game's, minutes are real (founder, 2026-12-28)
function goingOn(s) { // calamities first, then what helps or hurts for a while, then the deals: { key, icon, name, good, hits, all: what it brings until it is over, time, storm }
  const by = {}
  for (const b of s.boosts) if (b[2] > s.t) (by[b[3] || b[0]] ||= []).push(b)
  return [
    ...calamities(s).map((c) => { const C = CALAMITY[c.what]; return { key: c.id, storm: c.id, icon: C.icon, name: c.title || C.name, good: C.good, hits: c.hits, all: leaves(s, c), time: left(c) } }),
    ...Object.entries(by).map(([key, list]) => { const good = helps(list[0]), [icon, name] = WHY[list[0][3]] || [good ? 'shake' : 'alert', list[0][3] || (good ? 'Going well' : 'A rough patch')]; return { key, icon, name, good, hits: list, all: bringsOf(s, list.map((b) => ['boost', b[0], b[1], b[2] - s.t])).later, time: real(Math.max(...list.map((b) => b[2])) - s.t) } }),
    ...dealsOf(s).map((d) => ({ key: d.id, icon: 'shake', name: d.name, good: true, hits: d.does, all: harmOf(s, d.does, d.to - s.t) + (d.fee * (d.to - s.t)) / 60, time: real(d.to - s.t) })),
  ]
}
function Over({ toast, open }) { // on the left the day and what is going on, on the right one thing to take: a surprise, a partner at the door, today's gift, or your own campaign
  const W = useWorld(), { game: s, day, off, crew } = W, c = clock(s.t), list = goingOn(s), [first] = list, [name, text] = BUSINESSES[s.biz].move, e = s.ev && EVENTS[s.ev[0]], [knock] = W.seat < 0 ? knocks(W) : []
  const grab = () => { const r = play('catch'); if (r) { sound('claim'); cheer(); toast('gift', r.boost ? 'Everything counts double for 30 s.' : `+§${num(r.cash)}`) } }
  const present = () => { const r = play('gift', S.day), [now, next] = [GIFTS[r?.streak - 1], GIFTS[r?.streak]]; if (r) { sound('claim'); cheer(); toast('gift', `+§${num(r.cash)}, day ${r.streak} in a row.${next ? ` Tomorrow it is ${Math.round((next / now - 1) * 100)}% more.` : ''}`) } }
  const move = () => { if (play('move')) { sound('stage'); cheer(); toast('horn', `${name}. ${text}`) } }
  const sign = (label, icon, colour, onClick, hop, more) => <button type="button" onClick={onClick} className={`w-icon ${hop ? 'w-hop' : ''}`} style={{ '--edge': colour, '--tone': colour }} aria-label={label}><Icon name={icon} />{more}</button>
  return (
    <div className="w-over">
      <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
        <button type="button" className="w-chip" onClick={() => open('road')} aria-label={`Day ${c.day}. See the whole way`}><Icon name={c.hour < 6 || c.hour >= 19 ? 'moon' : 'sun'} size={16} /><span className="tnum">Day {c.day}</span></button>
        {first && <button type="button" onClick={() => open(list.length === 1 && first.storm ? { storm: first.storm } : 'now')} className={`w-chip ${first.good ? 'text-gold' : 'text-alert'}`}><Icon name={first.icon} size={16} /><span className="tnum">{first.name}{first.time && `, ${first.time}`}</span>{list.length > 1 && <span className="tnum text-muted">+{list.length - 1}</span>}</button>}
        {off && !guest() && <span className="w-chip text-muted"><Icon name={crew ? 'offline' : 'lock'} size={16} />{crew ? 'No connection, trying again' : 'Kept on this device, saving soon'}</span>}
        {crew && !off && <Together />}
      </div>
      <div className="absolute right-2 top-2">
        {e ? sign(`Something has happened: ${e.title}`, e.icon, '#f26d6d', () => open('event'), true, <span className="absolute inset-x-0 bottom-0 h-1 origin-left bg-alert" style={{ transform: `scaleX(${Math.max(0, (s.ev[1] - s.t) / 90)})` }} />)
          : knock ? sign(knock.rate ? `An offer from ${knock.who.name}` : `${signed(knock).name} said yes. Shake hands`, 'shake', '#f0bf45', () => open(knockOn(knock)), true)
          : s.stage >= GIFT_FROM && day > s.me.gift[0] && can('gift') ? sign("Today's gift", 'gift', '#f0bf45', present, true)
            : working(s) && s.t >= s.moveAt && can('move') && sign(`Start your own campaign: ${name}`, 'horn', '#00de62', move)}
      </div>
      {s.drop > 0 && <button type="button" key={s.drop} onClick={grab} className="w-drop" style={{ left: `${18 + ((s.drop * 7) % 56)}%` }} aria-label="A gift is falling. Catch it"><img src={iconUrl('gift')} alt="" width={54} height={54} draggable="false" className="px-art" /></button>}
    </div>
  )
}
function Now({ onClose, open }) { // everything that helps or hurts at the moment
  const list = goingOn(useWorld().game)
  useEffect(() => { if (!list.length) onClose() }, [list.length, onClose])
  return (
    <Sheet title="Going on now" onClose={onClose}>
      <ul className="w-box w-list">{list.map((x) => <Item key={x.key} icon={x.icon} hue={x.good ? 1 : 2} name={x.name} sub={<><span className="mb-1.5 block"><All n={x.all} /></span><Hits list={x.hits} /></>} onOpen={x.storm && (() => open({ storm: x.storm }))} right={<span className="tnum text-sm text-muted">{x.time}</span>} />)}</ul>
    </Sheet>
  )
}
const TONE = { tick: 'text-go', gift: 'text-gold', close: 'text-alert', alert: 'text-alert', lock: 'text-muted' }
export function useToasts(post, down = false) { // [say something for some seconds, what is being said, whether anything is, take it away]: one at a time, so that they never pile up over the page; the others wait for their turn, and news (nobody has asked for it) comes after what the player has just done, and only at the top of the page. post: opens the window that posts it on startsy; what: what there is to post
  const [list, setList] = useState([]), n = useRef(0), fits = (x) => !down || !x.news, now = list.find(fits)
  return [useCallback((icon, text, what, news) => { const id = ++n.current; setList((l) => { const mine = l.filter((y) => !y.news), rest = l.filter((y) => y.news), few = (a) => [...a.slice(0, 1), ...a.slice(1).slice(-1)], x = { id, icon, text, what, news }; return news ? [...mine, ...few(rest), x] : [...few(mine), x, ...rest] }) }, []),
    <div key="toasts" className="w-toasts" role="status">{now && [now].map((x) => <Toast key={x.id} {...x} post={post} onDone={() => setList((l) => l.filter((y) => y.id !== x.id))} />)}</div>, list.length > 0,
    () => now && setList((l) => l.filter((x) => x.id !== now.id))]
}
function Toast({ icon, text, what, post, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, what ? 9000 : 5200); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="w-toast w-pop"><Icon name={icon} className={TONE[icon] || 'text-soft'} /><span className="min-w-0"><Say>{text}</Say></span>{what && post && <button type="button" className="pointer-events-auto -my-2 -mr-2 min-h-11 shrink-0 px-2 font-medium text-go" onClick={() => { sound('open'); onDone(); post(what) }}>Post</button>}</span>
}

// ---- something has happened ----------------------------------------------------------------------------------------------------------------------
function Result({ e, r, s, onClose }) { // what the answer brings in all comes first, then what it is made of (founder, 2026-12-28: "How can it be that went well with me loosing 7L per hours?")
  const rows = [['You got', r.cash], ['You paid', -r.cost], [`Over the next ${real(r.secs)}`, r.later]].filter(([, n]) => n), lifts = (r.does || []).filter((d) => d[0] !== 'secs')
  return (
    <Sheet title={!r.odds ? 'You decided' : r.lucky ? 'It worked' : 'It went wrong'} icon={<Tile icon={!r.odds ? e.icon : r.lucky ? 'tick' : 'angry'} hue={r.lucky ? 0 : 2} size={48} />} onClose={onClose}>
      <p className="text-soft"><Say>{r.say}</Say></p>
      {r.total !== 0 && <p className={`font-display text-xl leading-tight ${r.total < 0 ? 'text-alert' : 'text-go'}`}>{r.total < 0 ? 'This costs you ' : 'You make '}{r.later !== 0 && 'about '}<Money n={Math.abs(r.total)} /> in all</p>}
      {rows.length > 1 && <ul className="space-y-1.5 text-sm">{rows.map(([name, n]) => <li key={name} className="flex justify-between gap-3"><span className="text-soft">{name}</span><Money n={n} plus /></li>)}</ul>}
      {lifts.length > 0 ? <Does list={lifts} s={s} /> : rows.length === 0 && <p className="text-sm text-muted">It changes nothing.</p>}
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
    </Sheet>
  )
}
function Event({ onClose }) { // two ways out, each with what it brings
  const s = useWorld().game, [ev] = useState(s.ev || [0, 0, -1]), [done, setDone] = useState(null), e = EVENTS[ev[0]], r = calm(s), cap = r.lines.reduce((n, l) => n + (l?.cap || 0), 0), gone = !done && s.ev?.[2] !== ev[2]
  useEffect(() => { if (gone) onClose() }, [gone, onClose])
  if (done) return <Result e={e} r={done} s={s} onClose={onClose} />
  return (
    <Sheet title={e.title} icon={<Tile icon={e.icon} hue={s.hue} size={48} />} onClose={onClose}>
      <p className="text-soft"><Say>{e.text}</Say></p>
      <p className="tnum text-sm text-muted"><Say>{`${pct(r.lines.reduce((n, l) => n + (l?.sold || 0), 0) / cap)} full. ${r.net < 0 ? `Your money lasts ${small(Math.max(0, runwayOf(s, r)))} hours` : `You make §${num(r.net)} an hour`}.`}</Say></p>
      <Bar k={(ev[1] - s.t) / 90} colour="#f26d6d" thin />
      {answersTo(s, ev[0]).map((o, k) => {
        const cost = o.costs ? worthOf(s, o.costs) : 0
        return (
          <button key={o.label} type="button" disabled={cost > s.cash} onClick={() => { const r = play('ev', k); if (!r) return sound('no'); sound(r.lucky ? 'claim' : 'no'); setDone({ ...r, odds: o.odds, does: r.lucky ? o.does : o.else }) }} className="w-box block w-full space-y-2 px-3.5 py-3 text-left transition-colors hover:bg-raised disabled:opacity-60">
            <span className="flex items-center justify-between gap-3"><span className="font-display leading-tight">{o.label}</span>{cost > 0 ? <Money n={cost} className="font-display" /> : <span className="text-[0.8125rem] text-muted">Free</span>}</span>
            {o.does?.length ? <Does list={o.does} s={s} /> : <span className="block text-[0.8125rem] text-muted">Changes nothing</span>}
            {o.odds && <span className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-muted">Works {Math.round(o.odds * 100)}% of the time, else {o.else?.length ? <Does list={o.else} s={s} /> : 'nothing'}</span>}
          </button>
        )
      })}
    </Sheet>
  )
}
function Fix({ onClose }) { // pay somebody, or repair it yourself with a hundred taps and more
  const s = useWorld().game, list = s.bad, [, again] = useState(0)
  useEffect(() => { if (!list.length) onClose() }, [list.length, onClose])
  if (!list.length) return null
  const b = list[0], I = ISSUE[b.k], { title, text } = issueText(b, s.biz), cost = repairCost(s, b.k), left = tapsLeft(b), k = 1 - left / I.work // one after the other
  const press = (e) => { if (e.type === 'pointerdown' ? e.button === 0 : e.detail === 0) { sound('tap'); mend(b); again((n) => n + 1) } } // at once, not when the finger is lifted
  return (
    <Sheet title={title} icon={<Tile icon={I.icon} hue={2} size={48} />} sub={`Over by itself in ${real(b.to - s.t)}${list.length > 1 ? `. ${list.length - 1} more after this` : ''}`} onClose={onClose}>
      <p className="text-soft">{text}<Why term="issue" /></p>
      <Hits list={I.hits} />
      <All n={harmOf(s, I.hits, b.to - s.t)} until="if nobody repairs it" />
      {b.took > 0 && <p className="text-sm text-soft">They took <Money n={b.took} className="text-ink" />. With insurance it would have come back.<Why term="insurance" /></p>}
      <Btn className="w-full" snd="" disabled={cost > s.cash} onClick={() => (play('call', b.k) ? say('fixed') : sound('no'))}>{I.fix} <Money n={cost} /></Btn>
      <button type="button" className="w-btn quiet w-mend" onPointerDown={press} onClick={press} aria-label={`Do it yourself, ${left} taps left`}>
        <span className="absolute inset-y-0 left-0 w-full origin-left bg-go/20 transition-transform duration-200" style={{ transform: `scaleX(${k})` }} aria-hidden="true" />
        <span className="relative transition-transform duration-100" style={{ transform: `rotate(${left % 2 ? 14 : -14}deg)` }}><Icon name="wrench" size={26} /></span>
        <span className="relative text-left leading-tight">Do it yourself<small className="tnum block font-sans text-[0.8125rem] text-muted">{left === I.work ? `${left} taps, as fast as you like` : `${left} of ${I.work} left`}</small></span>
      </button>
    </Sheet>
  )
}
function Storm({ id, onClose }) { // a calamity: what it does here, and what can be done about it
  const s = useWorld().game, c = calamities(s).find((x) => x.id === id), over = !c
  useEffect(() => { if (over) onClose() }, [over, onClose])
  if (over) return null
  const C = CALAMITY[c.what], cost = worthOf(s, EASE), hurts = c.hits.some((h) => !helps(h)), time = left(c)
  return (
    <Sheet title={c.title || C.name} icon={<Tile icon={C.icon} hue={C.good ? 1 : 2} size={48} />} sub={`${FORCES[c.force || 2]}, in ${placeName(c.at)}${time && `, ${time}`}`} onClose={onClose}>
      <p className="text-soft">{c.text || C.text}<Why term="calamity" /></p>
      {c.hits.length ? <><Hits list={c.hits} /><All n={leaves(s, c)} until="until it is over" /></> : <p className="font-display text-lg">Your business does not feel it.</p>}
      {c.part < 1 && <p className="text-[0.8125rem] text-muted">{pct(c.part)} of your business is there.</p>}
      {hurts && (c.eased ? <p className="flex items-center gap-2.5 text-sm text-soft"><Icon name="tick" className="text-go" />You have halved the damage.</p>
        : <Btn className="w-full" snd="" disabled={cost > s.cash} onClick={() => { if (play('ease', c.id)) { sound('claim'); cheer() } else sound('no') }}>{C.ease} <Money n={cost} /></Btn>)}
      {hurts && !c.eased && <p className="text-[0.8125rem] text-muted">Halves the damage.{C.helps && C.helps !== s.biz && ` So does a deal with a startup for ${lower(brief(C.helps))}.`}</p>}
    </Sheet>
  )
}

// ---- big moments ----------------------------------------------------------------------------------------------------------------------------------
function Party({ stage, onClose, tell }) { // a new stage
  const { game: s, seat } = useWorld()
  return (
    <Sheet title={STAGES[stage].name} onClose={onClose} picture={<Model s={s} pay />}>
      <p className="text-soft"><Say>{STAGES[stage].say}</Say>. Everything counts double for one hour of the game.</p>
      <div><h3 className="mb-2 font-display">Next goals</h3><ul className="space-y-2">{STAGES[stage].goals.map((g) => goal(s, g)).map(({ icon, text }) => <li key={text} className="flex items-center gap-2.5 text-sm"><Icon name={icon} className="text-muted" /><span className="min-w-0 leading-tight"><Say>{text}</Say></span></li>)}</ul></div>
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
      {stage > 1 && seat < 0 && <Btn tone="quiet" className="w-full" onClick={tell}><Icon name="share" size={18} />Tell others</Btn>}
    </Sheet>
  )
}
function Away({ r, open }) { // what happened meanwhile
  const s = useWorld().game, lost = r.cash < 0, shut = !r.counted, close = () => { sound('claim'); S.report = null; changed() }
  return (
    <Sheet title="While you were away" onClose={close} picture={<Model s={s} pay />}>
      {!shut && <p className={`text-center font-display text-3xl ${lost ? 'text-alert' : 'text-go'}`}>{lost && <span className="block font-sans text-sm text-soft">Lost while you were away</span>}<Money n={lost ? -r.cash : r.cash} plus={!lost} /></p>}
      <p className="text-center text-soft">{lost && s.cash < 1 ? 'The money ran out, so the team closed the doors.' : shut ? 'The doors were closed. Hire an Operations executive, and the shop runs without you.' : r.full ? `Your team worked ${real(r.counted)} of the ${real(r.secs)}. A better office keeps them going for longer.` : `Your team kept going the whole ${real(r.secs)}.`}</p>
      <Btn className="w-full" onClick={() => { close(); if (lost) open('leaks') }}>{lost ? 'Where the money goes' : shut ? 'Open the doors' : 'Thank them'}</Btn>
      {!lost && !shut && r.full && <Link to="/world/admin/office" onClick={close} className="w-btn quiet !flex">See the office</Link>}
    </Sheet>
  )
}
const END = { // how a company was over: [title, what stands under it]
  ipo: (s) => [`${s.name} is on the S Exchange`], broke: (s) => [`${s.name} is bankrupt`, 'It was too far below zero, so S Bank closed the account.'],
  fund: (s) => [`${s.name} belongs to the startsy fund now`], bought: (s) => [S.buyer ? `${S.buyer} has bought ${s.name}` : `${s.name} was sold to another founder`], sold: (s) => [`${s.name} is sold`],
}
function Sold({ toast }) { // the company is over: sold, bankrupt, or on the S Exchange
  const [busy, go] = useSwitch(toast)
  const { game: s, seat, own, user, garage } = useWorld(), o = s.over, navigate = useNavigate(), [tell, setTell] = useState(false), [title, sub] = (END[o.how] || END.sold)(s), broke = o.how === 'broke', theirs = seat >= 0, mine = theirs ? o.pays.reduce((n, [id, sum]) => n + (id === user ? sum : 0), 0) : o.stake
  const figures = <Figures list={broke && !theirs ? [['Sold in a hurry', `§${num(o.value)}`], ['Debts', `§${num(Math.max(0, o.debts))}`], ['Yours', `§${num(mine)}`, '', 'text-go']] : [...(o.tax && !theirs ? [['Your part', `§${num(mine + o.tax)}`], ['Tax', `−§${num(o.tax)}`, 'gainstax']] : [['It brought', `§${num(o.value)}`], ...(o.back ? [['Not earned', `−§${num(o.back)}`]] : [])]), ['Yours', `§${num(mine)}`, '', 'text-go']]} />
  if (tell) return <Tell s={s} what={{ what: 'exit', by: S.buyer }} toast={toast} onClose={() => setTell(false)} />
  const other = !theirs && garage[0], next = () => navigate('/world/new'), save = !user && mine > 0
  return (
    <Sheet firm title={title} sub={sub} picture={!broke && <Model s={s} pay />}>
      {broke && <p className="text-soft">It was worth <Money n={o.worth} className="text-ink" /> after {many(o.day, 'day')}.</p>}
      {figures}
      {broke ? <Lessons s={s} /> : <p className="text-soft">{o.tax && !theirs ? <>The company brought <Money n={o.value} className="text-ink" />{o.back > 0 && <>, of which <Money n={o.back} className="text-ink" /> were not earned</>}. </> : ''}Built in {many(o.day, 'day')}.{o.rep > 0 && !theirs && <> People remember your name: <b className="font-medium text-ink">+{num(o.rep)} reputation</b><Why term="reputation" /></>}</p>}
      {theirs ? <Btn className="w-full" onClick={goHome}>{own ? `Back to ${own}` : 'Open your own'}</Btn>
        : save ? <><p className="text-soft">Your <Money n={mine} className="text-ink" /> are waiting for you.</p><Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make a free account</Link><Btn tone="quiet" className="w-full" onClick={next}>Start again without one</Btn></>
          : <>{other && <Btn className="w-full" disabled={busy} onClick={() => go(other)}>Go on with {other.name}</Btn>}<Btn tone={other ? 'quiet' : ''} className="w-full" onClick={next}>Start another business</Btn><Btn tone="quiet" className="w-full" onClick={() => setTell(true)}><Icon name="share" size={18} />Post on startsy</Btn></>}
    </Sheet>
  )
}
function Wall() { // a guest has built something worth keeping
  const s = useWorld().game
  return (
    <Sheet firm title={`Keep ${s.name}`} picture={<Model s={s} />}>
      <p className="text-soft">You have made <Money n={Math.max(s.cash, s.tot.rev)} className="text-ink" /> so far, and only this browser knows. A free startsy account keeps it safe and puts it on the map of India.</p>
      <Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make a free account</Link>
      <Link to="/login" state={{ from: '/world' }} className="w-btn quiet !flex">I have one</Link>
    </Sheet>
  )
}

// ---- all of it together -----------------------------------------------------------------------------------------------------------------------------
export default function Layout() {
  const W = useWorld(), s = W.game, { pathname, state } = useLocation(), navigate = useNavigate(), [, , page = '', part = ''] = pathname.split('/')
  const [touring, setTouring] = useState(false), [sheet, setSheet] = useState(state?.opened ? { tell: 'opened' } : null), [down, setDown] = useState(false), [toast, toasts, said, hush] = useToasts((what) => setSheet({ tell: what }), down), [hint, setHint] = useState(null) // sheet: the name of a window, or { name: what it is about }; hint: { spot, until }, what the goal wants to show
  const close = useCallback(() => setSheet(null), []), open = useCallback((what) => { sound('open'); setSheet(typeof what === 'string' ? { [what]: true } : what) }, []), party = useCallback((k) => setSheet({ party: k }), [])
  useEffect(() => on((kind, what) => {
    const news = (icon, text, more) => toast(icon, text, more, true)
    if (kind === 'badge') { const b = BADGES.find((x) => x.id === what); sound('claim'); news(b.icon, `Badge: ${b.name}. Everything is 1% better for good.`, { what: 'badge', name: b.name }) }
    if (kind === 'event') sound('event')
    if (kind === 'bad') { sound('event'); news('alert', issueText(what, S.game.biz).title) }
    if (kind === 'calamity') { const C = CALAMITY[what.what]; sound(C.good ? 'claim' : 'event'); news(C.good ? 'gift' : 'alert', `${what.title || C.name} in ${placeName(what.at)}. ${what.hits.length ? what.hits.map((h) => change(...h)).join(', ') : 'Your business does not feel it'}.`) }
    if (kind === 'over') news('tick', `Over: ${lower(what.title || CALAMITY[what.what].name)} in ${placeName(what.at)}.`)
    if (kind === 'goods') news(what > 0 ? 'alert' : 'tick', `Everything you need costs ${pct(Math.abs(what))} ${what > 0 ? 'more' : 'less'} now.`)
    if (kind === 'bank') news(what ? 'tick' : 'lock', what ? 'The S Bank lends money again.' : 'The S Bank lends nothing at the moment.')
    if (kind === 'rival') { const at = CITY[what.city].name; news(what.first ? 'crown' : 'people', what.first === undefined ? `${what.n > 1 ? `${what.n} startups do` : `${what.name} does`} the same as you in ${at}. You share the customers.` : what.first ? `You get the most customers in ${at} now.` : `${what.name} gets more customers in ${at} than you now.`, what.first ? { what: 'top', city: what.city } : null) }
    if (kind === 'theirs') { sound('no'); toast('lock', `${called(whose(...what))} decides that.`) }
    if (kind === 'joined') { sound('stage'); news('people', `${called(what)} is your co-founder now and runs ${lower(DUTIES[what.h][0])}.`, { what: 'cofounder', friend: called(what) }) }
    if (kind === 'gone') news('person', `${called(what)} has left. The job is open again.`)
    if (kind === 'stage') { sound('stage'); party(what) } // somebody else has moved the startup up
    if (kind === 'asked' && what.kind.startsWith('stake')) { sound('letter'); return news('shake', `${what.who?.by || 'Somebody'} has an offer for a part of the company.`) }
    if (kind === 'asked' && what.kind === 'pay') { sound('letter'); return news('bill', `${what.who?.by || 'Somebody'} wants to pay out §${num(what.sum)}. Everybody has to agree.`) }
    if (kind === 'letter' || kind === 'asked') { const p = signed(what), deal = what.kind === 'deal' && what.who?.biz; sound('letter'); news(p || deal ? 'shake' : 'letter', p ? `${p.name} said yes. Your deal runs.` : kind === 'asked' && deal ? `${what.who.name} has an offer for you.` : 'Something has come for you.') }
    if (kind === 'rush') sound('rush')
    if (kind === 'fixed') { sound('claim'); cheer(); toast('tick', 'Solved. Everything runs again.') }
    if (kind === 'toast') toast(...what)
  }), [toast, party])
  const show = useCallback((g) => { // lights up what a goal is about, on whichever page that is
    if (!g) return setHint(null)
    navigate(pathTo(g.page, partOf(g.spot)), { state: g.city ? { city: g.city } : null })
    setHint({ spot: g.spot, until: Date.now() + 7000 })
  }, [navigate])
  const place = W.seat >= 0 && `job-${W.crew[0].id.slice(-8)}`, isNew = place && s && !s.seen.includes(place) && place // the first minute in somebody else's startup
  const rules = s && !s.over && s.old && W.seat < 0 && !s.seen.includes('rules') // it was played before the game got harder
  const novice = s && !s.over && !choices().guided && (W.seat < 0 ? !s.stage && !s.done.length && s.me.badges.length < 3 : !W.own) // plays for the first time, as far as this browser knows
  const must = novice && !rules && !isNew && !['s', 'settings'].includes(page) && (touring || W.seat >= 0 || !!page || s.tot.taps >= 5), tour = must || !!sheet?.guide
  if (must && !touring) setTouring(true) // it goes back to the town, and has to stay there until its end
  const first = novice && !tour && !page && W.seat < 0 // the very first minute: the town and one button
  const active = hint && Date.now() < hint.until ? hint : null, tip = s && !s.over && !W.report && !tour ? coach(s, page, active) : null, spot = sheet ? null : active?.spot || tip?.spot || null
  const last = useRef(null), mid = useRef(null), top = useRef(0)
  const onScroll = () => { const at = mid.current.scrollTop; if (at > top.current + 2) hush(); top.current = at; setDown(at > 40) } // founder, 2026-12-28: messages "only on the top part, when I scroll down it should be disappeared"
  useLayoutEffect(() => { mid.current?.scrollTo(0, 0); mid.current?.querySelector('.w-page')?.scrollTo(0, 0) }, [page, part])
  useEffect(() => { pointAt(spot, last.current !== `${spot}${pathname}`); last.current = `${spot}${pathname}` })
  useEffect(() => { document.title = s ? `${s.name} · startsy world` : 'startsy world' }, [s, s?.name])
  useEffect(() => { if (W.saved) { S.saved = false; toast('tick', 'Saved to your account.') } }, [W.saved, toast])

  if (W.phase === 'old' || W.old) return <Frame><Card icon="gift" title="The game has something new" text="Load the page again to get it. Your startup is safe."><Btn onClick={() => window.location.reload()}>Load it</Btn></Card></Frame>
  if (W.phase === 'none') return <Navigate to="/world/new" replace state={state} />
  if (!s) return <Frame><Card icon="city" title="Opening your town" text="The shutters go up in a moment."><Stuck /></Card></Frame>
  const scene = !page && !s.stage && !s.done.length ? 'new' : { india: 'map', '': 'town', ranks: 'town', life: 'map', place: 'map', friends: 'town', settings: 'list', s: 'town' }[page], over = !['s', 'settings', 'place'].includes(page)
  const { tell, party: stage, storm } = sheet || {}, is = (name) => sheet?.[name]
  return (
    <Explains>{() => (
      <div className="w-app" data-scene={scene} style={hueOf(s.hue)}>
        <Hud open={open} />
        {!first && <Tabs page={page} part={part} />}
        <div className="w-mid" ref={mid} onScroll={onScroll}>
          <Broken key={pathname} inside><Outlet context={{ show, toast, party, open }} /></Broken>
          {over && <Over toast={toast} open={open} />}
        </div>
        {page !== 's' && <Next at={pathname.replace(/\/$/, '')} tip={tip} show={show} open={open} party={party} first={first} toast={toast} />}
        <Dock page={page} />
        {over && !down && !sheet && !tour && !said && !s.drop && s.stage + s.done.length > 0 && !['india', 'ranks', 'life'].includes(page) && <Flash open={open} />}
        {toasts}
        {W.elsewhere ? <Sheet firm title="You are playing somewhere else"><p className="text-soft">Another window or device has your startup open. It can only run in one place at a time.</p><Btn className="w-full" onClick={() => openHere()}>Play here</Btn></Sheet>
          : s.over ? <Sold toast={toast} /> : W.wall ? <Wall /> : rules ? <Rules onClose={() => play('seen', 'rules')} /> : W.report ? <Away r={W.report} open={open} /> : W.firm ? <Bought firm={W.firm} open={open} toast={toast} /> : W.freed ? <Freed onClose={() => { S.freed = false; changed() }} /> : isNew ? <Welcome onClose={() => play('seen', isNew)} />
            : tell ? <Tell s={s} what={tell} last={state?.opened ? 'Serve the first customer' : 'Not now'} toast={toast} onClose={() => { close(); if (state?.opened) navigate('/world', { replace: true, state: null }) }} />
              : tour ? <Guide must={must} onClose={() => { close(); changed() }} />
              : stage ? <Party stage={stage} onClose={close} tell={() => setSheet({ tell: 'stage' })} />
                : is('event') ? <Event onClose={close} /> : is('fix') ? <Fix onClose={close} /> : storm ? <Storm id={storm} onClose={close} />
                  : is('hint') ? <Hint onClose={close} show={show} open={open} /> : is('road') ? <Road onClose={close} show={show} /> : is('hour') ? <Hour onClose={close} /> : is('leaks') ? <Leaks show={show} open={open} onClose={close} />
                    : sheet?.deal ? <Deal key={sheet.deal.a?.id || sheet.deal.who.id} {...sheet.deal} toast={toast} open={open} onClose={close} /> : sheet?.shake ? <Shake key={sheet.shake.id} l={sheet.shake} toast={toast} open={open} onClose={close} />
                    : sheet?.firm ? <BuyFirm c={sheet.firm} toast={toast} onClose={close} /> : is('now') ? <Now onClose={close} open={open} /> : is('menu') ? <Menu onClose={close} open={open} /> : is('badges') ? <Badges onClose={close} />
                    : is('friend') ? <AddFriend toast={toast} onClose={close} /> : sheet?.tips ? <Tips at={sheet.tips} open={open} onClose={close} /> : null}
      </div>
    )}</Explains>
  )
}
export const Frame = ({ children }) => <div className="w-app !block"><div className="p-2"><Back /></div><div className="grid min-h-[70dvh] place-items-center px-4">{children}</div></div>
export const Card = ({ icon, title, text, children }) => <div className="max-w-sm text-center"><span className="grid place-items-center"><Tile icon={icon} size={72} /></span><h1 className="mt-4 font-display text-2xl">{title}</h1><p className="mt-2 text-soft">{text}</p><div className="mt-5 flex flex-col items-center gap-2">{children}</div></div>
