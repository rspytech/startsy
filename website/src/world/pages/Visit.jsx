// /world/s/<username>: a startup as everybody may see it. For players it is one more page of their game. Posts and friends link here
// too, so Outside, the frame for everybody without a startup, also speaks to people who have never heard of the game.
import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, Outlet, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Avatar, Spinner, useLoad } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { BUSINESSES, canPromote, dealOf } from '../../../../web-backend/src/world/businesses.js'
import { CITY, clock } from '../../../../web-backend/src/world/engine.js'
import { LINES } from '../../../../web-backend/src/world/numbers.js'
import { BADGES, STAGES } from '../../../../web-backend/src/world/path.js'
import { rivalsAt } from '../../../../web-backend/src/world/rivals.js'
import { Back, useToasts } from '../Layout'
import { Street } from '../Pictures'
import { Ask, DEALS } from '../Startups'
import Tell from '../Tell'
import { HUES } from '../art/iso'
import { meOf } from '../art/picture'
import { change } from '../effects'
import { lower, many, num } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { sound } from '../sound'
import { brief } from '../steps'
import { by, cheer, useWorld } from '../store'
import { Btn, Card, Explains, Icon, Money, Stars, Stat, Tile, Why } from '../ui'

export function Outside() {
  const W = useWorld(), { username } = useParams(), navigate = useNavigate(), [toast, toasts] = useToasts()
  useEffect(() => { document.title = 'startsy world' }, [])
  const go = () => { if (!username.startsWith('game-')) by(username); navigate('/world/new') }
  return (
    <Explains>{() => (
      <div className="w-app" data-scene="town">
        <header className="w-hud"><Back /><p className="min-w-0 flex-1 truncate text-center font-display text-lg">startsy world</p><span className="w-14 lg:w-28" /></header>
        <div className="w-mid"><Outlet context={{ toast }} /></div>
        {(W.phase === 'none' || W.game?.over) && <div className="w-dock"><div className="flex w-full max-w-md px-3 py-2.5"><Btn className="flex-1" data-cta="world_play" onClick={go}>Open your own startup</Btn></div></div>}
        {toasts}
      </div>
    )}</Explains>
  )
}

function Founder({ who, social }) {
  const { toast } = useOutletContext(), [now, setNow] = useState(social), [busy, setBusy] = useState(false)
  const follow = async () => { setBusy(true); try { setNow((await api(`/users/${who.username}/follow`, { method: 'POST' })).social) } catch (e) { toast('close', e.message) } setBusy(false) }
  return (
    <section className="w-box flex items-center gap-3 px-3 py-2.5">
      <Link to={`/u/${who.username}`} className="flex min-w-0 flex-1 items-center gap-3"><Avatar user={who} size={44} /><span className="min-w-0"><span className="block truncate font-display leading-tight">{who.name || who.username}</span><span className="block truncate text-[0.8125rem] text-muted">@{who.username}{now.followsViewer && ', follows you'}</span></span></Link>
      {now.viewerFollows ? <span className="flex shrink-0 items-center gap-1.5 text-[0.8125rem] text-muted"><Icon name="tick" size={16} />Following</span> : <Btn small tone="quiet" className="shrink-0" disabled={busy} onClick={follow}>{now.followsViewer ? 'Follow back' : 'Follow'}</Btn>}
    </section>
  )
}
function Cheer({ c }) { // once a day; both get something for it
  const { toast } = useOutletContext(), [done, setDone] = useState(c.cheered)
  const go = async () => { setDone(true); try { await cheer(c.id); sound('claim'); toast('heart', `A present is on its way to ${c.name}. Their thanks is yours already.`) } catch (e) { setDone(false); toast('close', e.message) } }
  return <Btn small snd="" className="shrink-0" disabled={done} onClick={go}><Icon name="heart" size={16} />{done ? 'Cheered' : 'Cheer'}</Btn>
}
const WAYS = { buy: ['Buy from them', 'box'], sell: ['Sell to them', 'bills'], promo: ['Advertise each other', 'horn'] }
function Business({ c, s }) { // a deal with them
  const { toast } = useOutletContext(), early = s.stage < DEALS ? 'you are there' : `${c.name} is there`
  if (c.partner) return <Card title="You have a deal"><p className="flex items-center gap-3 text-soft"><Icon name="shake" className="text-go" />The next one with {c.name} is possible tomorrow.</p></Card>
  if (Math.min(s.stage, c.stage) < DEALS) return <Card title="Deals" term="goodwill"><p className="flex items-center gap-3 text-sm text-soft"><Icon name="lock" size={18} className="text-muted" /><span>They open with the stage {STAGES[DEALS].name}, once {early}.</span></p></Card>
  return (
    <Card title="Offer them a deal" term="goodwill">
      <ul className="divide-y divide-line">
        {Object.keys(WAYS).filter((w) => w !== 'promo' || canPromote(s.biz, c.biz)).map((w) => {
          const d = dealOf(w, s.biz, c.biz)
          return <li key={w} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"><Tile icon={WAYS[w][1]} hue={s.hue} /><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{WAYS[w][0]}{d.fits && <span className="ml-1.5 text-[0.8125rem] text-gold">Match<Why term="synergy" /></span>}</span><span className="block text-[0.8125rem] text-go">You: {lower(change(...d.mine))}, {d.days} days</span><span className="block text-[0.8125rem] text-muted">They: {lower(change(...d.theirs))}</span></span><Ask id={c.id} way={w} toast={toast} /></li>
        })}
      </ul>
    </Card>
  )
}

function Startup({ c, s }) { // s: my own, if I have one
  const { toast } = useOutletContext(), { user } = useAuth(), [tell, setTell] = useState(false), B = BUSINESSES[c.biz], sells = c.game ? LINES.filter((l) => l.from <= c.stage).length : c.lines
  const where = c.at?.map((x) => CITY[x].name) || [CITY[c.city].name], more = where.length - 4
  const facts = [
    ['pin', more > 0 ? `${where.slice(0, 4).join(', ')} and ${many(more, 'more city', 'more cities')}` : where.join(', ').replace(/, ([^,]*)$/, ' and $1')],
    !c.game && ['clock', `Open for ${many(c.day, 'day')}`],
    c.rounds > 0 && ['shake', `${many(c.rounds, 'funding round')} closed, ${c.own}% still belongs to the founder`, 'dilution'],
    c.rep > 0 && ['trophy', `${num(c.rep)} reputation from earlier startups`, 'reputation'],
    c.first && ['crown', `Number one in ${CITY[c.city].name}`],
  ].filter(Boolean)
  return (
    <>
      <div className="w-goal flex items-center gap-3 px-3 py-3">
        <Tile biz={c.biz} hue={c.hue} size={48} />
        <div className="min-w-0 flex-1"><h1 className="truncate font-display text-xl leading-tight">{c.name}</h1><p className="truncate text-[0.8125rem] text-muted">{brief(c.biz)} in {CITY[c.city].name}</p></div>
        {c.isMine ? <Btn small className="shrink-0" onClick={() => setTell(true)}><Icon name="share" size={16} />Tell others</Btn> : user && !c.game && <Cheer c={c} />}
      </div>
      <main className="w-page">
        {!s && <section className="w-box on px-4 py-3.5"><p className="text-soft">startsy world is a free game. Pick a business and a city, serve your first customer by hand, and build it up to a tower like the ones around here{c.game ? '' : `. With ${c.name} next door you both get a head start`}.</p></section>}
        {c.isMine && <p className="px-1 text-sm text-muted">This is how everybody else sees your startup.</p>}
        {c.who && !c.isMine && <Founder who={c.who} social={c.social} />}
        <div className="grid grid-cols-2 gap-2">
          <Stat name="Worth" term="valuation" value={`§${num(c.value)}`} />
          {c.game ? <Stat name="Founder" value="The game itself" /> : <Stat name="Net profit an hour" term="net" value={`§${num(c.net)}`} tone={c.net < 0 ? 'text-alert' : ''} />}
          {!c.game && <Stat name="Rating" term="rating" value={c.star.toFixed(1)}><Stars n={c.star} size={14} /></Stat>}
          {!c.game && <Stat name="Cities" term="cities" value={`${where.length} of 52`} />}
        </div>
        <Card title={STAGES[c.stage].name} right={<span className="text-[0.8125rem] text-muted">Stage {c.stage + 1} of {STAGES.length}</span>}>
          <div className="flex gap-1" aria-hidden="true">{STAGES.map((x, i) => <i key={x.name} className="h-2 flex-1 rounded-full bg-white/10" style={i <= c.stage ? { background: HUES[c.hue][0] } : undefined} />)}</div>
          <ul className="mt-3 space-y-2">{facts.map(([icon, text, term]) => <li key={icon} className="flex items-start gap-2.5 text-sm text-soft"><Icon name={icon} size={18} className="mt-0.5 text-muted" /><span>{text}{term && <Why term={term} />}</span></li>)}</ul>
        </Card>
        {s && !c.isMine && !c.game && user && <Business c={c} s={s} />}
        <Card title="What they sell" right={<span className="tnum text-[0.8125rem] text-muted">{sells} of {B.lines.length}</span>}>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5">{B.lines.map((l, i) => <li key={l.name} className={`flex items-center gap-2.5 text-sm ${i < sells ? '' : 'text-muted'}`}><Tile icon={i < sells ? l.icon : 'lock'} hue={c.hue} size={36} dark={i >= sells} /><span className="min-w-0 leading-tight">{l.name}</span></li>)}</ul>
        </Card>
        {c.badges?.length > 0 && <Card title="Badges" right={<span className="tnum text-[0.8125rem] text-muted">{c.badges.length} of {BADGES.length}</span>}><ul className="flex flex-wrap gap-2">{BADGES.filter((b) => c.badges.includes(b.id)).map((b) => <li key={b.id} title={b.name} className="grid size-10 place-items-center rounded-xl border border-gold/50 bg-gold/10"><Icon name={b.icon} size={20} className="text-gold" /><span className="sr-only">{b.name}</span></li>)}</ul></Card>}
        {c.exits?.length > 0 && <Card title="Built before"><ul className="space-y-1.5 text-sm">{c.exits.map((x, i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{x.name}, {x.how === 'ipo' ? 'went public' : 'sold'} after {many(x.day, 'day')}</span><Money n={x.value} className="shrink-0" /></li>)}</ul></Card>}
        {c.game && <p className="px-1 text-sm text-muted">One startup in every city is run by the game, so that there is always somebody to overtake.</p>}
      </main>
      {tell && <Tell s={s} what={s.stage ? 'stage' : 'opened'} toast={toast} onClose={() => setTell(false)} />}
    </>
  )
}
function Nobody({ c, error, retry, plays }) { // no startup here
  const { user } = useAuth(), { toast } = useOutletContext(), who = c?.who, me = who && who.id === user?.id, [asked, setAsked] = useState(false), name = who?.name || who?.username, lost = error && error.status !== 404
  const ask = async () => { setAsked(true); try { await api('/world/invite', { method: 'POST', body: { id: who.id } }); toast('tick', `${name} finds your invitation on startsy.`) } catch (e) { setAsked(false); toast('close', e.message) } }
  return (
    <main className="w-page">
      <section className="w-box px-4 py-5 text-center">
        <h1 className="font-display text-xl">{lost ? 'This street does not open' : who && !me ? `${name} has no startup here yet` : 'This corner is empty'}</h1>
        <p className="mt-1.5 text-soft">{lost ? error.message : who && !me ? 'An invitation costs nothing, and with a friend next door you both get a head start.' : 'Whoever was here has moved on. It could be yours.'}</p>
        {lost && <Btn className="mt-4 w-full" onClick={retry}>Try again</Btn>}
        {who && !me && <Btn className="mt-4 w-full" disabled={asked} data-cta="world_invite" onClick={ask}>{asked ? 'Invited' : `Invite ${name}`}</Btn>}
        {plays && <Link to="/world/india" className="w-btn quiet mt-2 !flex">See who builds in India</Link>}
      </section>
    </main>
  )
}
export default function Visit() {
  const { username } = useParams(), { day, game } = useWorld(), map = useMap(), navigate = useNavigate(), rival = username.startsWith('game-') && rivalsAt(day).find((r) => r.id === username)
  const { data, error, retry } = useLoad(rival ? [] : `/world/s/${username}`), c = rival || data, here = c?.biz ? c : null, s = game && !game.over ? game : null, others = here ? nearby(map, c.city, c.id) : []
  useLayoutEffect(() => document.querySelector('.w-mid')?.scrollTo(0, 0), []) // from one neighbour to the next
  return (
    <>
      {(c || error) && <Street s={here} hour={s ? clock(s.t).hour : 17} others={others.map((x) => ({ ...meOf(x), id: x.id }))} onOther={(id) => navigate(pathOf(others.find((x) => x.id === id)))} />}
      {here ? <Startup c={c} s={s} /> : c || error ? <Nobody c={c} error={error} retry={retry} plays={!!s} /> : <main className="w-page"><Spinner /></main>}
    </>
  )
}
