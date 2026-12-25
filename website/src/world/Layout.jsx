// startsy world: the frame around every page of the game. On top the money, below it the picture, the goal, the page, and at the
// bottom the five pages (founder, 2026-12-25: World, Product or Service, Marketing, Finance, Admin). It also shows what can happen
// at any moment: a surprise, an issue that has to be repaired, a calamity, a falling gift, the way up to the next stage, Dot.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CALAMITY, EASE, FOREVER, FORCES, ISSUE, issueText, placeName } from '../../../web-backend/src/world/economy.js'
import { MOVE, calamities, clock, live, repairCost, working, worthOf } from '../../../web-backend/src/world/engine.js'
import { EVENTS } from '../../../web-backend/src/world/events.js'
import { BADGES, GIFTS, GIFT_FROM, STAGES } from '../../../web-backend/src/world/path.js'
import { useAuth } from '../lib/auth'
import { Stuck } from '../components/ui'
import { DotFace, Model, cheer } from './Pictures'
import { coach } from './coach'
import { clockOf, lower, many, num, pct, real, words } from './format'
import { post } from './share'
import { sound } from './sound'
import { S, changed, guest, on, open, play, useWorld } from './store'
import { goals, nextGoal, opens } from './steps'
import { spends } from './terms'
import { iconUrl } from './art/icons'
import { Bar, Bill, Btn, Cash, Explains, Icon, Money, Say, Sheet, Tile, Why, hueOf, pointAt } from './ui'

const DOCK = [['', 'World', 'city'], ['product', '', 'box'], ['marketing', 'Marketing', 'horn'], ['finance', 'Finance', 'bank'], ['admin', 'Admin', 'case']]
export function Back() { // founder, 2026-12-25: "it should have a back to the app button"
  const { status } = useAuth()
  return <Link to={status === 'out' ? '/' : '/home'} data-cta="world_back" className="w-back" aria-label="Back to startsy"><Icon name="left" size={18} /><img src="/startsyLogo.svg" alt="" width={20} height={20} /><span>startsy</span></Link>
}

function Hud() {
  const { game: s, letters, asked, online } = useWorld(), r = live(s), n = letters.length + asked.length
  return (
    <header className="w-hud">
      <Back />
      <Link to={`/world/${guest() ? 'settings' : 'me'}`} className="hidden items-center gap-2.5 lg:flex" aria-label={`${s.name}: how others see it`}>
        <Tile biz={s.biz} hue={s.hue} />
        <span className="min-w-0"><span className="block max-w-56 truncate font-display leading-tight">{s.name}</span><span className="block text-[0.8125rem] text-muted">{STAGES[s.stage].name}</span></span>
      </Link>
      <div className="min-w-0 flex-1 lg:text-center">
        <p className="w-cash"><Bill /><Cash /><span className="sr-only">{words(s.cash)} in the bank</span></p>
        {working(s) ? ( // what comes in and what goes out (founder, 2026-12-25: "also show the expense")
          <p className="tnum truncate text-[0.8125rem] leading-tight"><span className="text-go">+{num(r.rev)}<span className="hidden sm:inline"> in</span></span>{' '}<span className="ml-1.5 text-alert">−{num(spends(r))}<span className="hidden sm:inline"> out</span></span><span className="ml-1.5 text-muted">an hour</span><Why term="expenses" /></p>
        ) : <p className="truncate text-[0.8125rem] leading-tight text-muted">You serve everybody yourself</p>}
      </div>
      {online > 1 && <span className="hidden text-[0.8125rem] text-muted lg:block">{many(online, 'founder')} here now</span>}
      <Link to="/world/friends" data-spot="to-friends" className="w-icon" aria-label={n ? `Friends and letters, ${n} waiting` : 'Friends and letters'}><Icon name="people" />{n > 0 && <span className="w-count">{n > 9 ? '9+' : n}</span>}</Link>
      <Link to="/world/settings" className="w-icon" aria-label="Settings of the game"><Icon name="gear" /></Link>
    </header>
  )
}
function Dock({ page, toast }) {
  const s = useWorld().game
  return (
    <nav className="w-dock" aria-label="Pages of the game">
      {DOCK.map(([to, name, icon]) => {
        const label = name || BUSINESSES[s.biz].kind, pic = to === 'product' ? BUSINESSES[s.biz].lines[0].icon : icon
        if (!s.stage && (to === 'marketing' || to === 'finance')) return <button key={to} type="button" onClick={() => { sound('no'); toast('lock', `${label} opens with the next stage, First customers.`) }}><i><Icon name="lock" size={22} /></i><span>{label}</span></button>
        const at = page === to || (to === '' && page === 'india')
        return <NavLink key={to} to={`/world${to && `/${to}`}`} end data-spot={`dock-${to || 'world'}`} aria-current={at ? 'page' : undefined} onClick={() => sound('open')}><i><Icon name={pic} size={22} /></i><span>{label}</span></NavLink>
      })}
    </nav>
  )
}

// ---- the goal, always in sight -------------------------------------------------------------------------------------------------------------
function Trouble({ open }) { // something has gone wrong: a red line on every page until it is repaired
  const s = useWorld().game, b = s.bad[0]
  if (!b) return null
  return (
    <button type="button" onClick={open} data-spot="trouble" className="w-trouble">
      <Icon name={ISSUE[b.k].icon} size={18} className="text-alert" /><span className="min-w-0 flex-1 truncate">{issueText(b, s.biz).title}</span>
      <span className="shrink-0 text-[0.8125rem] text-alert">{s.bad.length > 1 ? `and ${s.bad.length - 1} more` : change(...ISSUE[b.k].hits[0])}</span><span className="shrink-0 font-medium">Fix it</span>
    </button>
  )
}
function Goal({ show, road, party, trouble }) {
  const s = useWorld().game, all = goals(s), g = nextGoal(s), last = s.stage === STAGES.length - 1
  const claim = () => { const r = play('goal', g.i); if (r) { sound('claim'); cheer(); show(null) } }
  const up = () => { const r = play('stage'); if (r) { sound('stage'); cheer(); party(r.stage) } }
  return (
    <section className="w-goal" aria-label="Your next goal">
      <Trouble open={trouble} />
      <div className="flex items-center gap-2.5 px-2.5 py-2">
        <button type="button" onClick={road} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-label={`Stage ${s.stage + 1} of ${STAGES.length}: ${STAGES[s.stage].name}. See the whole way`}>
          <Tile icon={g ? g.icon : 'flag'} hue={s.hue} size={40} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[0.75rem] leading-tight text-muted">{STAGES[s.stage].name}<span className="flex gap-1" aria-hidden="true">{all.map((x) => <i key={x.i} className="size-1.5 rounded-full" style={{ background: x.claimed ? '#00de62' : x.done ? '#f0bf45' : '#3a4141' }} />)}</span></span>
            <span className="block truncate font-display text-[0.9375rem] leading-snug">{g ? <Say>{g.text}</Say> : last ? 'Ring the bell' : 'Every goal is reached'}</span>
            {g && !g.done && <span className="mt-1 flex items-center gap-2"><Bar k={g.k} thin className="flex-1" /><span className="tnum shrink-0 text-[0.75rem] leading-none text-soft"><Say>{g.now}</Say></span></span>}
          </span>
        </button>
        {g?.why && <Why {...g.why} />}
        {g ? g.done ? <Btn tone="gold" snd="" onClick={claim} data-spot="goal" className="w-pop shrink-0">Claim <Money n={STAGES[s.stage].gives} plus /></Btn> : <Btn tone="quiet" small onClick={() => show(g)} className="shrink-0">Show me</Btn>
          : last ? <Link to="/world/finance" data-spot="goal" className="w-btn gold w-pop shrink-0">Go public</Link> : <Btn tone="gold" snd="" onClick={up} data-spot="goal" className="w-pop shrink-0">Move up</Btn>}
      </div>
    </section>
  )
}
const STAGE_TERM = { fit: 'fit', angel: 'round', seed: 'round', 'series-a': 'round', 'series-b': 'round', unicorn: 'unicorn', decacorn: 'unicorn', ipo: 'ipo' }
function Road({ onClose, show }) { // the whole way, from day one to the S Exchange
  const s = useWorld().game
  return (
    <Sheet title="From day one to the IPO" onClose={onClose}>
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
                {now ? <ul className="mt-2 space-y-1.5">{goals(s).map((g) => (
                  <li key={g.i} className="flex items-center gap-1"><button type="button" onClick={() => { onClose(); show(g) }} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"><Icon name={g.claimed ? 'tick' : g.icon} size={18} className={g.claimed ? 'text-go' : 'text-muted'} /><span className={`flex-1 ${g.claimed ? 'text-muted' : 'text-ink'}`}><Say>{g.text}</Say></span><span className="tnum shrink-0 text-[0.8125rem] text-muted"><Say>{g.claimed ? '' : g.now}</Say></span></button>{g.why && <Why {...g.why} />}</li>
                ))}</ul> : !past && <p className="mt-1.5 flex flex-wrap gap-2.5 text-muted" aria-label={`Opens ${opens(s.biz, k).map((o) => o[1]).join(', ')}`}>{opens(s.biz, k).map(([icon, name]) => <Icon key={name} name={icon} size={18} alt={name} />)}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </Sheet>
  )
}

// ---- what is going on over the picture ----------------------------------------------------------------------------------------------------------
const WHY = { rush: ['bolt', 'Rush hour'], stage: ['flag', 'New stage'], news: ['news', 'In the news'], move: ['bell', 'Your campaign'], gift: ['gift', 'Gift'] }
const KIND = { all: 'Everything', want: 'Customers', cap: 'Capacity', cogs: 'COGS' }
const change = (k, m) => (k === 'star' ? `${m > 0 ? '+' : '−'}${Math.round(Math.abs(m) * 10) / 10} stars` : `${KIND[k]} ${m >= 2 ? `×${Math.round(m * 10) / 10}` : `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`}`)
const helps = ([k, m]) => (k === 'cogs' ? m < 1 : k === 'star' ? m > 0 : m > 1)
const Hits = ({ list }) => <ul className="flex flex-wrap gap-x-5 font-display text-lg">{list.map((h) => <li key={h[0]} className={helps(h) ? 'text-go' : 'text-alert'}>{change(...h)}</li>)}</ul>
export const effect = (d, s) => { // what a surprise or a letter brings, in a few words
  if (d[0] === 'secs') return `${d[1] < 0 ? '−' : '+'}§${num(worthOf(s, Math.abs(d[1])))}`
  if (d[0] === 'cash') return `+§${num(d[1])}`
  if (d[0] === 'boost') return `${change(d[1], d[2])} for ${real(d[3])}`
  if (d[0] === 'friend') return '5% better at everything, for good'
  if (d[0] === 'fund') return `+§${num(d[1])}`
  return ''
}
const left = (c) => (c.to < FOREVER ? `, ${real((c.to - Date.now()) / 1000)}` : '')
function Over({ toast, explain, openEvent, openCalamity }) {
  const { game: s, day, off } = useWorld(), c = clock(s.t), dark = c.hour < 6 || c.hour >= 19, gift = s.stage >= GIFT_FROM && day > s.me.gift[0], ready = s.stage >= MOVE.from && s.t >= s.moveAt, [name, text] = BUSINESSES[s.biz].move
  const boosts = Object.values(s.boosts.filter((b) => b[2] > s.t).reduce((o, b) => ({ ...o, [b[3] || b[0]]: b }), {}))
  const grab = () => { const r = play('catch'); if (r) { sound('claim'); cheer(); toast('gift', r.boost ? 'Everything counts double for 30 s.' : `+§${num(r.cash)}`) } }
  const present = () => { const r = play('gift', S.day), [now, next] = [GIFTS[r?.streak - 1], GIFTS[r?.streak]]; if (r) { sound('claim'); cheer(); toast('gift', `+§${num(r.cash)}, day ${r.streak} in a row.${next ? ` Tomorrow it is ${Math.round((next / now - 1) * 100)}% more.` : ''}`) } }
  const move = () => { if (play('move')) { sound('stage'); cheer(); toast('horn', `${name}. ${text}`) } }
  return (
    <div className="w-over">
      <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
        <button type="button" className="w-chip" onClick={() => explain('time')}><Icon name={dark ? 'moon' : 'sun'} size={16} /><span className="tnum">Day {c.day}, {clockOf({ ...c, minute: Math.floor(c.minute / 5) * 5 })}</span></button>
        {calamities(s).map((c) => { const C = CALAMITY[c.what]; return <button key={c.id} type="button" onClick={() => openCalamity(c.id)} className={`w-chip ${C.good ? 'text-gold' : 'text-alert'}`}><Icon name={C.icon} size={16} /><span className="tnum">{c.title || C.name}{left(c)}</span><Icon name="info" size={13} className="text-muted" /></button> })}
        {boosts.slice(0, 3).map((b) => { const good = helps(b), [icon, name] = WHY[b[3]] || [good ? 'shake' : 'alert', b[3] || (good ? 'Going well' : 'A rough patch')]; return <span key={b[3] + b[0]} className={`w-chip ${good ? 'text-gold' : 'text-alert'}`}><Icon name={icon} size={16} /><span className="tnum">{name}, {lower(change(b[0], b[1]))}, {real(b[2] - s.t)}</span></span> })}
        {off && !guest() && <span className="w-chip text-muted"><Icon name="lock" size={16} />Kept on this device, saving soon</span>}
      </div>
      <div className="absolute right-2 top-2 flex flex-col gap-2">
        {s.ev && <button type="button" onClick={openEvent} className="w-icon w-hop" style={{ '--edge': '#f26d6d', '--tone': '#f26d6d' }} aria-label={`Something has happened: ${EVENTS[s.ev[0]].title}`}><Icon name={EVENTS[s.ev[0]].icon} /><span className="absolute inset-x-0 bottom-0 h-1 origin-left bg-alert" style={{ transform: `scaleX(${Math.max(0, (s.ev[1] - s.t) / 60)})` }} /></button>}
        {gift && <button type="button" onClick={present} className="w-icon w-hop" style={{ '--edge': '#f0bf45', '--tone': '#f0bf45' }} aria-label="Today's gift"><Icon name="gift" /></button>}
        {ready && <button type="button" onClick={move} className="w-icon" style={{ '--edge': '#00de62', '--tone': '#00de62' }} aria-label={`Start your own campaign: ${name}`}><Icon name="horn" /></button>}
      </div>
      {s.drop > 0 && <button type="button" key={s.drop} onClick={grab} className="w-drop" style={{ left: `${18 + ((s.drop * 7) % 56)}%` }} aria-label="A gift is falling. Catch it"><img src={iconUrl('gift')} alt="" width={54} height={54} draggable="false" className="px-art" /></button>}
    </div>
  )
}
const TONE = { tick: 'text-go', gift: 'text-gold', close: 'text-alert', alert: 'text-alert', lock: 'text-muted' }
const Toasts = ({ list }) => <div className="w-toasts" role="status">{list.map((x) => <span key={x.id} className="w-toast w-pop"><Icon name={x.icon} className={TONE[x.icon] || 'text-soft'} /><span className="min-w-0"><Say>{x.text}</Say></span></span>)}</div>
const Tip = ({ tip }) => ( // Dot, above the buttons at the bottom
  <aside key={tip.say} className="w-says rise" aria-label="Dot says">
    <DotFace pose={{ eyes: 'happy', arms: tip.spot ? 'point' : 'down' }} />
    <div className="min-w-0 flex-1">
      <p className="text-sm leading-snug"><Say>{tip.say}</Say></p>
      <button type="button" className="-mb-1 py-1 text-[0.8125rem] text-muted hover:text-ink" onClick={() => play('seen', 'quiet')}>No more tips</button>
    </div>
    {tip.key && <Btn small onClick={() => play('seen', tip.key)}>Got it</Btn>}
  </aside>
)
function Event({ onClose }) {
  const s = useWorld().game, [ev] = useState(s.ev || [0, 0, -1]), [done, setDone] = useState(null), e = EVENTS[ev[0]], gone = !done && s.ev?.[2] !== ev[2]
  useEffect(() => { if (gone) onClose() }, [gone, onClose])
  if (done) return <Sheet title={done.lucky ? 'That went well' : 'That went wrong'} onClose={onClose}><div className="flex items-center gap-3.5"><Tile icon={done.lucky ? 'heart' : 'angry'} hue={done.lucky ? 0 : 2} size={56} /><p className="text-soft"><Say>{done.say}</Say></p></div><ul className="space-y-1">{done.does.map((t) => <li key={t} className={`font-display text-lg ${done.lucky ? 'text-go' : 'text-alert'}`}><Say>{t}</Say></li>)}</ul><Btn className="w-full" onClick={onClose}>Go on</Btn></Sheet>
  return (
    <Sheet title={e.title} onClose={onClose}>
      <div className="flex items-center gap-3.5"><Tile icon={e.icon} hue={s.hue} size={56} /><p className="text-soft"><Say>{e.text}</Say></p></div>
      <Bar k={(ev[1] - s.t) / 60} colour="#f26d6d" thin />
      {e.options.map((o, k) => {
        const cost = o.costs ? worthOf(s, o.costs) : 0, texts = (list) => (list || []).map((d) => effect(d, s)).filter(Boolean)
        return (
          <button key={o.label} type="button" disabled={cost > s.cash} onClick={() => { const r = play('ev', k); if (!r) return sound('no'); sound(r.lucky ? 'claim' : 'no'); setDone({ ...r, does: texts(r.lucky ? o.does : o.else) }) }} className="w-box flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-raised disabled:opacity-60">
            <span className="min-w-0 flex-1"><span className="block font-display leading-tight">{o.label}</span><span className="mt-1 block text-[0.8125rem] text-go"><Say>{texts(o.does).join(', ')}</Say></span>{o.odds && <span className="block text-[0.8125rem] text-muted">Works {Math.round(o.odds * 100)} times in 100{texts(o.else).length > 0 && <>, else <Say>{texts(o.else).join(', ')}</Say></>}</span>}</span>
            {cost > 0 ? <Money n={cost} className="font-display" /> : <span className="text-[0.8125rem] text-muted">Free</span>}
          </button>
        )
      })}
    </Sheet>
  )
}

const Option = ({ name, more, right, ...rest }) => ( // one way out, as wide as the sheet
  <button type="button" {...rest} className="w-box flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-raised disabled:opacity-60"><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{name}</span><span className="mt-1 block text-[0.8125rem] text-muted">{more}</span></span>{right}</button>
)
function Fix({ onClose, toast }) { // pay somebody, or repair it yourself
  const s = useWorld().game, list = s.bad, solve = (...m) => { const r = play(...m); if (!r) return sound('no'); if (r.left) return sound('tap'); sound('claim'); cheer(); toast('tick', 'Solved. Everything runs again.') }
  useEffect(() => { if (!list.length) onClose() }, [list.length, onClose])
  if (!list.length) return null
  return (
    <Sheet title={list.length > 1 ? `${list.length} things went wrong` : issueText(list[0], s.biz).title} onClose={onClose}>
      {list.map((b) => {
        const I = ISSUE[b.k], { title, text } = issueText(b, s.biz), cost = repairCost(s, b.k)
        return (
          <section key={b.k} className="space-y-3 [&+&]:border-t [&+&]:border-line [&+&]:pt-3.5">
            <div className="flex items-center gap-3.5"><Tile icon={I.icon} hue={2} size={56} /><div className="min-w-0">{list.length > 1 && <h3 className="font-display leading-tight">{title}</h3>}<p className="text-soft">{text}</p></div></div>
            <Hits list={I.hits} />
            {b.took > 0 && <p className="text-sm text-soft">They took <Money n={b.took} className="text-ink" />. With insurance it would have come back.<Why term="insurance" /></p>}
            <Option name={I.fix} more={s.safe ? 'Your insurance pays most of it' : 'Solved at once'} disabled={cost > s.cash} onClick={() => solve('call', b.k)} right={<Money n={cost} className="font-display" />} />
            <Option name="Do it yourself" more={<><span className="tnum">Tap {b.left} more times</span><Bar k={1 - b.left / I.work} thin className="mt-1.5" /></>} onClick={() => solve('mend', b.k, 1)} right={<Icon name="hand" className="text-soft" />} />
            <p className="text-[0.8125rem] text-muted">Left alone it is over in <span className="tnum">{real(b.to - s.t)}</span>.<Why term="issue" /></p>
          </section>
        )
      })}
    </Sheet>
  )
}
function Storm({ id, onClose }) { // a calamity: what it does here, and what can be done about it
  const s = useWorld().game, c = calamities(s).find((x) => x.id === id), over = !c
  useEffect(() => { if (over) onClose() }, [over, onClose])
  if (over) return null
  const C = CALAMITY[c.what], cost = worthOf(s, EASE), hurts = c.hits.some((h) => !helps(h))
  return (
    <Sheet title={c.title || C.name} onClose={onClose}>
      <div className="flex items-center gap-3.5"><Tile icon={C.icon} hue={C.good ? 1 : 2} size={56} /><p className="text-soft">{c.text || C.text}</p></div>
      <p className="text-sm text-muted">{FORCES[c.force || 2]}, in {placeName(c.at)}{left(c)}{c.part < 1 && `. ${pct(c.part)} of your business is there`}<Why term="calamity" /></p>
      {c.hits.length ? <Hits list={c.hits} /> : <p className="font-display text-lg">Your business does not feel it.</p>}
      {hurts && (c.eased ? <p className="flex items-center gap-2.5 text-sm text-soft"><Icon name="tick" className="text-go" />You have taken half of the damage away.</p>
        : <Option name={C.ease} more="Takes half of the damage away" disabled={cost > s.cash} onClick={() => { if (play('ease', c.id)) { sound('claim'); cheer() } else sound('no') }} right={<Money n={cost} className="font-display" />} />)}
      {hurts && !c.eased && C.helps && C.helps !== s.biz && <p className="text-[0.8125rem] text-muted">A deal with a startup for {lower(BUSINESSES[C.helps].name)} does the same.</p>}
      <Btn tone="quiet" className="w-full" onClick={onClose}>Close</Btn>
    </Sheet>
  )
}

// ---- big moments ----------------------------------------------------------------------------------------------------------------------------------
function Party({ stage, onClose, toast }) { // a new stage
  const s = useWorld().game, { user } = useAuth(), list = opens(s.biz, stage), [busy, setBusy] = useState(false)
  const share = async () => { setBusy(true); try { await post(s, 'stage', user.username); toast('tick', 'Posted on startsy.'); onClose() } catch (e) { toast('close', e.message) } setBusy(false) }
  return (
    <Sheet title={STAGES[stage].name} onClose={onClose} picture={<Model s={s} height={210} pay />}>
      <p className="text-soft"><Say>{STAGES[stage].say}</Say>. Everything counts double for one hour of the game.</p>
      {list.length > 0 && <div><h3 className="mb-2 font-display">New for you</h3><ul className="grid grid-cols-2 gap-x-3 gap-y-2">{list.map(([icon, name]) => <li key={name} className="flex items-center gap-2.5 text-sm"><Icon name={icon} className="text-muted" /><span className="min-w-0 leading-tight">{name}</span></li>)}</ul></div>}
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
      {!guest() && stage > 1 && <Btn tone="quiet" className="w-full" disabled={busy} data-cta="world_posted" onClick={share}><Icon name="share" size={18} />{busy ? 'Drawing the picture…' : 'Post it on startsy'}</Btn>}
    </Sheet>
  )
}
function Away({ r }) { // what happened meanwhile
  const s = useWorld().game, close = () => { sound('claim'); S.report = null; changed() }
  return (
    <Sheet title="While you were away" onClose={close} picture={<Model s={s} height={170} pay />}>
      <p className="text-center font-display text-3xl text-go"><Money n={r.cash} plus /></p>
      <p className="text-soft">{r.full ? `Your team worked for ${real(r.counted)} of the ${real(r.secs)} you were gone, then the lights went out. A better office keeps them going for longer.` : `Your team kept going the whole ${real(r.secs)}.`}</p>
      <Btn className="w-full" onClick={close}>Thank them</Btn>
      {r.full && <Link to="/world/admin" onClick={close} className="w-btn quiet !flex">See the office</Link>}
    </Sheet>
  )
}
function Sold() { // the company is sold, or on the S Exchange
  const { game: s } = useWorld(), o = s.over, navigate = useNavigate()
  return (
    <Sheet firm title={o.how === 'ipo' ? `${s.name} is on the S Exchange` : `${s.name} is sold`} picture={<Model s={s} height={200} pay />}>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-muted">The company</dt><dd className="font-display text-xl"><Money n={o.value} /></dd></div>
        <div><dt className="text-muted">Your shares</dt><dd className="font-display text-xl text-go"><Money n={o.stake} /></dd></div>
      </dl>
      <p className="text-soft">It took you {many(o.day, 'day')}. People remember your name: <b className="font-medium text-ink">+{num(o.rep)} reputation</b><Why term="reputation" />, so your next startup is {num(s.me.rep * 2)}% better from its first hour.</p>
      <Btn tone="gold" className="w-full" onClick={() => navigate('/world/new')}>Open the next one</Btn>
    </Sheet>
  )
}
function Wall() { // a guest has built something worth keeping
  const s = useWorld().game
  return (
    <Sheet firm title={`Keep ${s.name}`} picture={<Model s={s} height={180} />}>
      <p className="text-soft">You have built something worth <Money n={Math.max(s.cash, s.tot.rev)} /> in revenue, and so far only this browser knows about it. A free startsy account keeps it safe, puts it on the map of India and lets you go on from any device.</p>
      <Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make a free account</Link>
      <Link to="/login" state={{ from: '/world' }} className="w-btn quiet !flex">I have one</Link>
    </Sheet>
  )
}

// ---- all of it together -----------------------------------------------------------------------------------------------------------------------------
export default function Layout() {
  const W = useWorld(), s = W.game, { pathname, state } = useLocation(), navigate = useNavigate(), page = pathname.split('/')[2] || ''
  const [toasts, setToasts] = useState([]), [sheet, setSheet] = useState(null), [hint, setHint] = useState(null) // hint: { spot, until }, what the goal wants to show
  const n = useRef(0)
  const toast = useCallback((icon, text) => { const id = ++n.current; setToasts((l) => [...l.slice(-1), { id, icon, text }]); setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 5200) }, [])
  useEffect(() => on((kind, what) => {
    if (kind === 'badge') { const b = BADGES.find((x) => x.id === what); sound('claim'); toast(b.icon, `Badge: ${b.name}. Everything is 1% better for good.`) }
    if (kind === 'event') sound('event')
    if (kind === 'bad') { sound('event'); toast('alert', issueText(what, S.game.biz).title) }
    if (kind === 'calamity') { const C = CALAMITY[what.what]; sound(C.good ? 'claim' : 'event'); toast(C.good ? 'gift' : 'alert', `${what.title || C.name} in ${placeName(what.at)}. ${what.hits.length ? what.hits.map((h) => change(...h)).join(', ') : 'Your business does not feel it'}.`) }
    if (kind === 'over') toast('tick', `Over: ${lower(what.title || CALAMITY[what.what].name)} in ${placeName(what.at)}.`)
    if (kind === 'goods') toast(what > 0 ? 'alert' : 'tick', `Everything you need costs ${pct(Math.abs(what))} ${what > 0 ? 'more' : 'less'} now.`)
    if (kind === 'bank') toast(what ? 'tick' : 'lock', what ? 'The banks lend money again.' : 'The banks lend nothing at the moment.')
    if (kind === 'letter') { sound('letter'); toast('letter', 'Something has come for you.') }
    if (kind === 'rush') sound('rush')
    if (kind === 'toast') toast(...what)
  }), [toast])
  const show = useCallback((g) => { // lights up what a goal is about, on whichever page that is
    if (!g) return setHint(null)
    navigate(`/world${g.page && `/${g.page}`}`)
    setHint({ spot: g.spot, until: Date.now() + 7000 })
  }, [navigate])
  const active = hint && Date.now() < hint.until ? hint : null, tip = s && !s.over && !sheet && !W.report ? coach(s, page, active) : null, spot = active?.spot || tip?.spot || null
  const last = useRef(null), mid = useRef(null), close = useCallback(() => setSheet(null), [])
  useLayoutEffect(() => { mid.current?.scrollTo(0, 0); mid.current?.querySelector('.w-page')?.scrollTo(0, 0) }, [page])
  useEffect(() => { pointAt(spot, last.current !== `${spot}${page}`); last.current = `${spot}${page}` })
  useEffect(() => { document.title = s ? `${s.name} · startsy world` : 'startsy world' }, [s, s?.name])
  useEffect(() => { if (W.saved) { S.saved = false; toast('tick', 'Saved to your account.') } }, [W.saved, toast])

  if (W.phase === 'old' || W.old) return <Frame><Card icon="gift" title="The game has something new" text="Load the page again to get it. Your startup is safe."><Btn onClick={() => window.location.reload()}>Load it</Btn></Card></Frame>
  if (W.phase === 'none') return <Navigate to="/world/new" replace state={state} />
  if (!s) return <Frame><Card icon="city" title="Opening your town" text="The shutters go up in a moment."><Stuck /></Card></Frame>
  return (
    <Explains>{(explain) => (
      <div className="w-app" data-scene={{ india: 'map', '': 'town', friends: 'town', settings: 'town' }[page]} style={hueOf(s.hue)}>
        <Hud />
        <div className="w-mid" ref={mid}>
          <Outlet context={{ show, toast, party: (k) => setSheet({ party: k }) }} />
          <Over toast={toast} explain={explain} openEvent={() => { sound('open'); setSheet({ event: true }) }} openCalamity={(id) => { sound('open'); setSheet({ storm: id }) }} />
          <Goal show={show} road={() => { sound('open'); setSheet({ road: true }) }} party={(k) => setSheet({ party: k })} trouble={() => { sound('open'); setSheet({ fix: true }) }} />
        </div>
        {tip && <Tip tip={tip} />}
        <Dock page={page} toast={toast} />
        <Toasts list={toasts} />
        {W.elsewhere ? <Sheet firm title="You are playing somewhere else"><p className="text-soft">Another window or device has your startup open. It can only run in one place at a time.</p><Btn className="w-full" onClick={() => open()}>Play here</Btn></Sheet>
          : s.over ? <Sold /> : W.wall ? <Wall />
            : W.report ? <Away r={W.report} />
              : sheet?.party ? <Party stage={sheet.party} onClose={close} toast={toast} />
                : sheet?.event ? <Event onClose={close} />
                  : sheet?.fix ? <Fix onClose={close} toast={toast} />
                    : sheet?.storm ? <Storm id={sheet.storm} onClose={close} />
                      : sheet?.road ? <Road onClose={close} show={show} /> : null}
      </div>
    )}</Explains>
  )
}
export const Frame = ({ children }) => <div className="w-app !block"><div className="p-2"><Back /></div><div className="grid min-h-[70dvh] place-items-center px-4">{children}</div></div>
export const Card = ({ icon, title, text, children }) => <div className="max-w-sm text-center"><span className="grid place-items-center"><Tile icon={icon} size={72} /></span><h1 className="mt-4 font-display text-2xl">{title}</h1><p className="mt-2 text-soft">{text}</p><div className="mt-5 flex flex-col items-center gap-2">{children}</div></div>
