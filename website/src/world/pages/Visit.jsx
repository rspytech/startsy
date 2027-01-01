// /world/s/<username>: a startup as everybody may see it. For players it is one more page of their game. Posts and friends link here
// too, so Outside, the frame for everybody without a startup, also speaks to people who have never heard of the game.
import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, Outlet, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { Avatar, Spinner, useLoad } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { OPEN } from '../../../../web-backend/src/world/deals.js'
import { trades } from '../../../../web-backend/src/world/supply.js'
import { CITY, clock, shares, tradesOf } from '../../../../web-backend/src/world/engine.js'
import { BADGES, STAGES } from '../../../../web-backend/src/world/path.js'
import { rivalsAt } from '../../../../web-backend/src/world/rivals.js'
import { VENUES } from '../../../../web-backend/src/world/venues.js'
import { venueArt } from '../venues'
import { called } from '../Crew'
import { knockOn, knocks, signed } from '../Deals'
import { useSwitch } from '../Firms'
import { Back, useToasts } from '../Layout'
import { Street } from '../Pictures'
import { Rival } from '../Rivals'
import { Follow, ending } from '../Startups'
import Tell from '../Tell'
import { Owns } from '../Things'
import { HUES } from '../art/iso'
import { meOf } from '../art/picture'
import { many, num } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { sound } from '../sound'
import { brief } from '../steps'
import { S, by, cheer, useWorld } from '../store'
import { Btn, Explains, Figures, Fold, Icon, Item, Money, Tile, Why } from '../ui'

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

function Cheer({ c, tone }) { // once a day; both get something for it
  const { toast } = useOutletContext(), [done, setDone] = useState(c.cheered)
  const go = async () => { setDone(true); try { await cheer(c.id); sound('claim'); toast('heart', `A present is on its way to ${c.name}. Their thanks ${S.seat < 0 ? 'is yours already' : 'waits for your own startup'}.`) } catch (e) { setDone(false); toast('close', e.message) } }
  return <Btn tone={tone} snd="" className="flex-1" disabled={done} onClick={go}><Icon name="heart" size={18} />{done ? 'Cheered' : 'Cheer'}</Btn>
}

function Rich({ rich }) { // what the founder has of their own. Visitors without an account see the things, not what it all is worth
  const [all, setAll] = useState(false), n = rich?.things.length, teams = rich?.venues || []
  return (rich?.worth > 0 || n > 0 || teams.length > 0) && (
    <div className="w-box space-y-2 px-3.5 py-3">
      {rich.worth > 0 && <p className="flex items-center justify-between"><span>Net worth<Why term="networth" /></span><Money n={rich.worth} className="font-medium" /></p>}
      {teams.map(([v, team, name, titles]) => <Link key={v} to={`/world/place/${v}`} className="flex items-center gap-3 hover:text-go"><img src={venueArt(`${VENUES[v].teams ? 'car' : 'it'}-${team}-s`)} alt="" className="h-12 w-24 shrink-0 object-contain" /><span className="min-w-0"><span className="block truncate">{name}</span><span className="block text-[0.8125rem] text-muted">{VENUES[v].name}{titles > 0 ? `, ${VENUES[v].teams ? many(titles, 'title') : `${titles} ${titles > 1 ? VENUES[v].many : VENUES[v].one}`}` : ''}</span></span></Link>)}
      {n > 0 && <><h2 className="text-sm text-muted">Owns</h2><Owns things={all ? rich.things : rich.things.slice(0, 6)} /></>}
      {n > 6 && !all && <Btn tone="quiet" small className="w-full" onClick={() => setAll(true)}>Show all {n}</Btn>}
    </div>
  )
}
function Startup({ c, s }) { // s: my own, if I have one
  const W = useWorld(), navigate = useNavigate(), { toast, open } = useOutletContext(), { user } = useAuth(), [tell, setTell] = useState(false), B = BUSINESSES[c.biz], sells = c.game ? Math.min(B.lines.length, c.stage + 1) : c.lines
  const where = c.at?.map((x) => CITY[x].name) || [CITY[c.city].name], more = where.length - 4, trade = user && s && W.seat < 0 && !c.isMine, ready = trade && Math.min(s.stage, c.stage) >= OPEN && trades(s.biz, c.biz), deal = trade && tradesOf(s).find((d) => d.id === c.id), knock = trade && knocks(W).find((x) => (signed(x)?.id || x.who.id) === c.id), asked = trade && W.sent.some((x) => x.to === c.id && !x.no), duel = s && !c.isMine && c.biz === s.biz && shares(s).find((x) => (c.at || [c.city]).includes(x.city))
  const offer = ready && (knock || !deal), facts = [ // one deal is enough for this page; the others are in Friends
    ['pin', more > 0 ? `${where.slice(0, 4).join(', ')} and ${many(more, 'more city', 'more cities')}` : where.join(', ').replace(/, ([^,]*)$/, ' and $1')],
    !c.game && ['clock', `Open for ${many(c.day, 'day')}`],
    c.rounds > 0 && ['shake', `${many(c.rounds, 'funding round')} closed, ${c.own}% still belongs to the founder`, 'dilution'],
    c.rep > 0 && ['trophy', `${num(c.rep)} reputation from earlier startups`, 'reputation'],
    c.first && ['crown', `Number one in ${CITY[c.city].name}`],
    deal ? ['shake', deal.buys ? 'They supply you' : 'They are your customer', 'goodwill'] : trade && Math.min(s.stage, c.stage) < OPEN && ['shake', `A deal is possible once somebody works for ${s.stage < OPEN ? 'you' : c.name}`, 'goodwill'],
  ].filter(Boolean)
  return (
    <>
      <main className="w-page">
        <header className="flex items-center gap-3 px-1">
          <Tile biz={c.biz} hue={c.hue} size={48} />
          <div className="min-w-0 flex-1"><h1 className="truncate font-display text-xl leading-tight">{c.name}</h1><p className="truncate text-[0.8125rem] text-muted">{brief(c.biz)} in {CITY[c.city].name}{c.game && ', run by the game'}</p></div>
        </header>
        {!s && <p className="px-1 text-soft">startsy world is a free game. Pick a business and a city, serve your first customer by hand, and build it up to a tower.{!c.game && ` With ${c.name} next door you both get a head start.`}</p>}
        <Figures list={c.game ? [['Worth', `§${num(c.value)}`, 'valuation'], ['Stage', `${c.stage + 1} of ${STAGES.length}`]] : [['Worth', `§${num(c.value)}`, 'valuation'], ['An hour', `§${num(c.net)}`, 'net', c.net < 0 ? 'text-alert' : ''], ['Rating', c.star.toFixed(1), 'rating']]} />
        {c.isMine ? S.seat < 0 && <Btn onClick={() => setTell(true)}><Icon name="share" size={18} />Tell others</Btn> : user && (offer || !c.game) && <div className="flex gap-2">{offer && <Btn className="flex-1 max-[359px]:!px-3" disabled={!knock && asked} data-cta="world_deal" onClick={() => open(knock ? knockOn(knock) : { deal: { who: c } })}><Icon name="shake" size={18} />{!knock ? (asked ? 'Offered' : 'Offer a deal') : knock.rate ? 'See their offer' : 'Shake hands'}</Btn>}{!c.game && <Cheer c={c} tone={offer ? 'quiet' : ''} />}</div>}
        {trade && c.value > 0 && <Btn tone="quiet" onClick={() => open({ firm: c })}>Buy this company</Btn>}
        {duel && <ul className="w-box w-list"><Rival s={s} x={duel} name={`Rivals in ${CITY[duel.city].name}`} sub="Your part of the customers" icon="people" /></ul>}
        {c.who && (!c.isMine || c.crew?.length > 0) && <ul className="w-box w-list">{!c.isMine && <Item pic={<Avatar user={c.who} size={44} />} name={called(c.who)} sub={`Founder, @${c.who.username}${c.social.followsViewer ? ', follows you' : ''}`} to={`/u/${c.who.username}`} right={<Follow who={c.who} social={c.social} toast={toast} />} />}{c.crew?.map((p) => <Item key={p.id} pic={<Avatar user={p} size={44} />} name={called(p)} sub={p.job} to={`/u/${p.username}`} right={<Icon name="right" size={18} className="text-muted" />} />)}</ul>}
        <Rich rich={c.rich} />
        {user && s && !c.isMine && c.who && <Btn tone="quiet" onClick={() => navigate('/world/life', { state: { to: { id: c.who.id, name: c.who.name, username: c.who.username } } })}><Icon name="gift" size={18} />Give a present</Btn>}
        <div className="w-box [&>:first-child]:border-t-0">
          <Fold bare name={STAGES[c.stage].name} right={c.game ? '' : `Stage ${c.stage + 1} of ${STAGES.length}`}>
            <div className="flex gap-1" aria-hidden="true">{STAGES.map((x, i) => <i key={x.name} className="h-2 flex-1 rounded-full bg-white/10" style={i <= c.stage ? { background: HUES[c.hue][0] } : undefined} />)}</div>
            <ul className="mt-3 space-y-2">{facts.map(([icon, text, term]) => <li key={icon} className="flex items-start gap-2.5 text-sm text-soft"><Icon name={icon} size={18} className="mt-0.5 text-muted" /><span>{text}{term && <Why term={term} />}</span></li>)}</ul>
          </Fold>
          <Fold bare name="What they sell" right={`${sells} of ${B.lines.length}`}>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5">{B.lines.map((l, i) => <li key={l.name} className={`flex items-center gap-2.5 text-sm ${i < sells ? '' : 'text-muted'}`}><Tile icon={i < sells ? l.icon : 'lock'} hue={c.hue} size={36} dark={i >= sells} /><span className="min-w-0 leading-tight">{l.name}</span></li>)}</ul>
          </Fold>
          {c.badges?.length > 0 && <Fold bare name="Badges" right={`${c.badges.length} of ${BADGES.length}`}><ul className="flex flex-wrap gap-2">{BADGES.filter((b) => c.badges.includes(b.id)).map((b) => <li key={b.id} title={b.name} className="grid size-10 place-items-center rounded-xl border border-gold/50 bg-gold/10"><Icon name={b.icon} size={20} className="text-gold" /><span className="sr-only">{b.name}</span></li>)}</ul></Fold>}
          {c.exits?.length > 0 && <Fold bare name="Built before" right={c.exits.length}><ul className="space-y-1.5 text-sm">{c.exits.map((x, i) => <li key={i} className="flex items-center justify-between gap-3"><span className="truncate text-soft">{x.name} {ending[x.how] || ending.sold} after {many(x.day, 'day')}</span><Money n={x.value} className="shrink-0" /></li>)}</ul></Fold>}
        </div>
      </main>
      {tell && <Tell s={s} what={c.first ? { what: 'top', city: c.city } : s.stage ? 'stage' : 'opened'} toast={toast} onClose={() => setTell(false)} />}
    </>
  )
}
function Nobody({ c, error, retry, plays }) { // no startup here
  const { user } = useAuth(), { toast } = useOutletContext(), who = c?.who, me = who && who.id === user?.id, [asked, setAsked] = useState(false), name = who && called(who), lost = error && error.status !== 404
  const ask = async () => { setAsked(true); try { await api('/world/invite', { method: 'POST', body: { id: who.id } }); toast('tick', `${name} finds your invitation on startsy.`) } catch (e) { setAsked(false); toast('close', e.message) } }
  if (c?.works) return ( // they build somebody else's startup
    <main className="w-page">
      <section className="w-box px-4 py-5 text-center">
        <Avatar user={who} size={56} />
        <h1 className="mt-2 font-display text-xl">{name} works at {c.works.name}</h1>
        <p className="mt-1.5 text-soft">{c.works.job}. One startup at a time.</p>
        <Link to={`/world/s/${c.works.at}`} className="w-btn mt-4 !flex">Visit {c.works.name}</Link>
      </section>
      <Rich rich={c.rich} />
    </main>
  )
  return (
    <main className="w-page">
      <section className="w-box px-4 py-5 text-center">
        <h1 className="font-display text-xl">{lost ? 'This street does not open' : who && !me ? `${name} has no startup here yet` : 'This corner is empty'}</h1>
        <p className="mt-1.5 text-soft">{lost ? error.message : who && !me ? 'An invitation costs nothing, and with a friend next door you both get a head start.' : 'Whoever was here has moved on. It could be yours.'}</p>
        {lost && <Btn className="mt-4 w-full" onClick={retry}>Try again</Btn>}
        {who && !me && <Btn className="mt-4 w-full" disabled={asked} data-cta="world_invite" onClick={ask}>{asked ? 'Invited' : `Invite ${name}`}</Btn>}
        {plays && <Link to="/world/india" className="w-btn quiet mt-2 !flex">See who builds in India</Link>}
      </section>
      <Rich rich={c?.rich} />
    </main>
  )
}
function Waits({ c }) { // a company whose founder plays another one of theirs at the moment
  const { toast } = useOutletContext(), { garage } = useWorld(), [busy, go] = useSwitch(toast), it = c.isMine && S.seat < 0 && garage.find((x) => x.id === c.of)
  return (
    <main className="w-page">
      <header className="flex items-center gap-3 px-1">
        <Tile biz={c.biz} hue={c.hue} size={48} />
        <div className="min-w-0 flex-1"><h1 className="truncate font-display text-xl leading-tight">{c.name}</h1><p className="truncate text-[0.8125rem] text-muted">{brief(c.biz)} in {CITY[c.city].name}</p></div>
      </header>
      <Figures list={[['Worth', `§${num(c.value)}`, 'valuation'], ['Stage', `${c.stage + 1} of ${STAGES.length}`], ['Cities', c.cities]]} />
      {it && <Btn disabled={busy} data-cta="world_switch" onClick={() => go(it)}>Switch to it</Btn>}
      <p className="px-1 text-soft">{c.isMine ? 'One of your companies. Its team goes on while you play another one.' : `Its team goes on while its founder ${typeof c.waits === 'string' ? `plays ${c.waits}` : 'is away'}.`}</p>
      {c.who && !c.isMine && <ul className="w-box w-list"><Item pic={<Avatar user={c.who} size={44} />} name={called(c.who)} sub={`Founder, @${c.who.username}`} to={`/u/${c.who.username}`} right={<Follow who={c.who} social={c.social} toast={toast} />} /></ul>}
    </main>
  )
}
export default function Visit() {
  const { username } = useParams(), [params] = useSearchParams(), of = params.get('c'), { day, game } = useWorld(), map = useMap(), navigate = useNavigate(), rival = username.startsWith('game-') && !map.gone.includes(username) && rivalsAt(day).find((r) => r.id === username)
  const { data, error, retry } = useLoad(rival ? [] : `/world/s/${username}${of ? `?c=${of}` : ''}`), c = rival || data, here = c?.biz ? c : null, s = game && !game.over ? game : null, others = here ? nearby(map, c.city, c.id) : []
  useLayoutEffect(() => document.querySelector('.w-mid')?.scrollTo(0, 0), []) // from one neighbour to the next
  return (
    <>
      {(c || error) && <Street s={here} hour={s ? clock(s.t).hour : 17} others={others.map((x) => ({ ...meOf(x), id: x.id }))} onOther={(id) => navigate(pathOf(others.find((x) => x.id === id)))} />}
      {here?.waits ? <Waits c={c} /> : here ? <Startup c={c} s={s} /> : c || error ? <Nobody c={c} error={error} retry={retry} plays={!!s} /> : <main className="w-page"><Spinner /></main>}
    </>
  )
}
