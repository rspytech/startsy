// /world/friends: founders for each other. Letters and presents, bringing friends, deals between two startups (founder, 2026-12-25: "a
// way where startups can interact with other startups"), and the rankings.
import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { Avatar, Spinner, useLoad } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { BUSINESSES, BUSINESS_IDS, canPromote, dealOf, feeds } from '../../../../web-backend/src/world/businesses.js'
import { CITY, STAR, valueOf } from '../../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { Cities } from '../City'
import { Model, TownScene, cheer } from '../Pictures'
import { Row, byWhom } from '../Startups'
import { meOf } from '../art/picture'
import { change, effects } from '../effects'
import { lower } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { invite, saying, share } from '../share'
import { sound } from '../sound'
import { answerDeal, guest, openLetter, useWorld } from '../store'
import { Btn, Card, Icon, Note, Say, Seg, Tile, Why } from '../ui'

const DEALS = 2, MOST = 10 // the stage deals open with; so many friends count
function useSend() { // through the phone's own list of apps; where there is none, the words are copied
  const { toast } = useOutletContext()
  return async (what) => { const r = await share(what); if (r === 'copied') toast('copy', 'Copied. Paste it into any chat.'); if (r === 'sent') toast('tick', 'Sent.') }
}

// ---- letters ------------------------------------------------------------------------------------------------------------------------------------
function said(l) { // [icon, title, text]
  const them = l.who?.by || 'Somebody'
  if (l.kind === 'cheer') return ['heart', `${them} cheered for you`, 'They like what you are building.']
  if (l.kind === 'thanks') return ['heart', `${them} says thanks`, 'Your cheer has arrived.']
  if (l.kind === 'deal') return ['shake', `Signed: your deal with ${l.who?.name || them}`, l.does[0]?.[1] ? 'One of you makes what the other needs.' : 'You both gain from it.']
  if (l.kind === 'friend') return ['people', l.what === 'host' ? `${them} is here because of you` : `${them} brought you here`, 'You both have a head start now.']
  if (l.kind === 'present') return ['gift', 'A present from startsy', l.what]
  return ['bank', l.what === 'no' ? 'The startsy fund says no this time' : l.what === 'late' ? 'The startsy fund is late' : 'The startsy fund says yes', l.what === 'no' ? 'Pitch again next week.' : l.what === 'late' ? 'Nobody has answered your pitch in three days. This is for the wait.' : `They take ${Math.round((l.does[0]?.[2] || 0) * 100)}% of the company.`]
}
function Letter({ l, s }) {
  const { toast } = useOutletContext(), [icon, title, text] = said(l), gains = effects(l.does, s)
  const take = () => { if (!openLetter(l)) return toast('close', 'That did not work. Load the page again.'); sound('claim'); cheer(); if (gains.length) toast('gift', gains.join(', ')) }
  return (
    <li className="flex items-start gap-3 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
      <Tile icon={icon} hue={l.kind === 'present' ? 1 : s.hue} />
      <div className="min-w-0 flex-1"><p className="font-display leading-tight">{title}</p><p className="mt-0.5 text-[0.8125rem] text-muted">{text}</p>{gains.map((g) => <p key={g} className="text-[0.8125rem] text-go"><Say>{g}</Say></p>)}{l.note && <Note text={l.note} />}</div>
      <Btn small className="shrink-0" snd="" onClick={take}>{gains.length ? 'Take it' : 'Got it'}</Btn>
    </li>
  )
}
const ASK = { buy: 'wants to buy from you', sell: 'wants to sell to you', promo: 'wants you to show each other to your customers' }
function Question({ a, s }) { // a deal somebody has offered: both must want it
  const { toast } = useOutletContext(), [busy, setBusy] = useState(false), them = a.who, deal = them?.biz && dealOf(a.kind, them.biz, s.biz) // seen from the one who asks: theirs is what comes to me
  const answer = async (yes) => { setBusy(true); try { await answerDeal(a, yes); if (yes) { sound('claim'); cheer(); toast('shake', `Signed. ${change(...deal.theirs)} for you.`) } } catch (e) { toast('close', e.message); setBusy(false) } }
  if (!deal) return null
  return (
    <li className="border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3"><Tile biz={them.biz} hue={them.hue} /><div className="min-w-0 flex-1"><p className="font-display leading-tight">{them.name} {ASK[a.kind]}</p><p className="mt-0.5 text-[0.8125rem] text-muted">by {them.by}, {lower(BUSINESSES[them.biz].name)} in {CITY[them.city].name}{deal.fits && <span className="text-gold">, a perfect match<Why term="synergy" /></span>}</p><p className="mt-1 text-[0.8125rem] text-go">You: {lower(change(...deal.theirs))}, for {deal.days} days</p><p className="text-[0.8125rem] text-soft">They: {lower(change(...deal.mine))}</p></div></div>
      <div className="mt-2.5 flex gap-2"><Btn small className="flex-1" snd="" disabled={busy} onClick={() => answer(true)}>Sign it</Btn><Btn small tone="quiet" className="flex-1" disabled={busy} onClick={() => answer(false)}>Not now</Btn></div>
    </li>
  )
}
function Letters() {
  const { game: s, letters, asked } = useWorld()
  if (!letters.length && !asked.length) return null
  return <Card title="For you" tone="on"><ul>{asked.map((a) => <Question key={a.id} a={a} s={s} />)}{letters.map((l) => <Letter key={l.id} l={l} s={s} />)}</ul></Card>
}

// ---- friends ------------------------------------------------------------------------------------------------------------------------------------
function Bring({ s, username }) {
  const send = useSend(), { toast } = useOutletContext(), url = invite(username), n = Math.min(MOST, s.me.friends)
  const copy = () => navigator.clipboard.writeText(url).then(() => toast('copy', 'Copied. Paste it anywhere.'), () => toast('close', 'Your browser does not allow copying.'))
  return (
    <Card title="Bring your friends" right={<span className="tnum text-sm text-soft">{n} of {MOST}</span>}>
      <p className="text-sm text-soft">Every friend who opens a startup through your link makes you both 5% better at everything, for good. Everything runs at double speed for a while too.</p>
      <div className="my-3 flex gap-1.5" aria-hidden="true">{Array.from({ length: MOST }, (_, i) => <span key={i} className={`grid h-8 flex-1 place-items-center rounded-lg ${i < n ? 'bg-go/15 text-go' : 'bg-white/5 text-muted/60'}`}><Icon name="person" size={16} /></span>)}</div>
      {username ? <div className="flex gap-2"><Btn className="flex-1" data-cta="world_invite" onClick={() => send({ text: `${saying(s)} Open yours through this link, and we both get a head start.`, url, s, what: 'opened' })}><Icon name="send" size={18} />Send to friends</Btn><Btn tone="quiet" data-cta="world_invite" onClick={copy}><Icon name="link" size={18} />Copy link</Btn></div>
        : <Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make an account to get your link</Link>}
    </Card>
  )
}
function Person({ p }) { // somebody you follow who is not here yet
  const { toast } = useOutletContext(), [asked, setAsked] = useState(p.invited)
  const ask = async () => { setAsked(true); try { await api('/world/invite', { method: 'POST', body: { id: p.id } }) } catch (e) { setAsked(false); toast('close', e.message) } }
  return <li className="flex items-center gap-3 py-2"><Avatar user={p} size={40} /><span className="min-w-0 flex-1"><span className="block truncate">{p.name || p.username}</span><span className="block truncate text-[0.8125rem] text-muted">@{p.username}</span></span><Btn small tone={asked ? 'quiet' : ''} disabled={asked} data-cta="world_invite" onClick={ask}>{asked ? 'Invited' : 'Invite'}</Btn></li>
}
function Circle({ s, me }) {
  const { user } = useWorld(), { data } = useLoad('/world/ranks?of=friends'), { data: more } = useLoad('/world/invite')
  return (
    <>
      {data?.list.length > 1 && <Card title="Your friends' startups">{data.list.map((c, i) => <Row key={c.id} c={c} place={i + 1} me={user} />)}</Card>}
      <Bring s={s} username={me} />
      {more?.people.length > 0 && <Card title="You follow them, and they are not here yet"><ul>{more.people.map((p) => <Person key={p.id} p={p} />)}</ul></Card>}
    </>
  )
}

// ---- deals ------------------------------------------------------------------------------------------------------------------------------------------
const WAYS = [['buy', 'Buy'], ['sell', 'Sell'], ['promo', 'Advertise']]
const SAY = { buy: 'They supply you. What goes into your product costs less, and they win customers.', sell: 'You supply them. They pay less for what they need, and you win customers.', promo: 'You show them to your customers, and they show you to theirs.' }
function Offer({ c, s, way }) {
  const { toast } = useOutletContext(), [state, setState] = useState(''), deal = dealOf(way, s.biz, c.biz)
  const ask = async () => { setState('Asked'); sound('open'); try { await api('/world/deal', { method: 'POST', body: { id: c.id, kind: way } }) } catch (e) { toast('close', e.message); setState('') } }
  return (
    <li className="flex items-center gap-2.5 py-2">
      <Link to={pathOf(c)} className="flex min-w-0 flex-1 items-center gap-2.5"><Tile biz={c.biz} hue={c.hue} /><span className="min-w-0 flex-1"><span className="block truncate font-display leading-tight">{c.name}{deal.fits && <span className="ml-1.5 text-[0.8125rem] text-gold">Match</span>}</span><span className="block truncate text-[0.8125rem] text-muted">{BUSINESSES[c.biz].name}, {CITY[c.city].name}</span><span className="block text-[0.8125rem] text-go">{change(...deal.mine)}, {deal.days} days</span></span></Link>
      <Btn small className="shrink-0" snd="" disabled={!!state} data-cta="world_deal" onClick={ask}>{state || 'Ask'}</Btn>
    </li>
  )
}
const names = (list) => list.map((b) => lower(BUSINESSES[b].name)).join(', ').replace(/, ([^,]*)$/, ' or $1')
function Deals({ s, map, me }) {
  const { user, partners } = useWorld(), send = useSend(), [way, setWay] = useState('buy'), [all, setAll] = useState(false), left = (s.who.some((w, h) => w === STAR && s.team[h]) ? 4 : 3) - partners.length
  const fit = BUSINESS_IDS.filter((b) => (way === 'buy' ? feeds(b, s.biz) : way === 'sell' ? feeds(s.biz, b) : canPromote(s.biz, b) && (b === 'studio' || s.biz === 'studio'))) // who brings the most
  // shortcut: the three biggest startups of every city, which is everybody while there are few of them; a search of its own once there are hundreds
  const list = Object.values(map.cities).flatMap((c) => c.top).filter((c) => !c.game && c.id !== user && c.stage >= DEALS && !partners.includes(c.id) && (way !== 'promo' || canPromote(s.biz, c.biz))).sort((a, b) => fit.includes(b.biz) - fit.includes(a.biz) || (b.city === s.city) - (a.city === s.city) || b.value - a.value)
  if (!me) return <Card title="Deals"><p className="mb-3 text-soft">Two startups can sell to each other or advertise each other, and both gain. That needs an account, so that the other founder knows who asks.</p><Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make an account</Link></Card>
  if (s.stage < DEALS) return <Card title="Deals"><div className="flex items-center gap-3"><Tile icon="lock" dark /><p className="text-soft">Deals with other founders open with {STAGES[DEALS].name}.</p></div></Card>
  return (
    <Card title="Make a deal" term="goodwill" right={<span className="text-[0.8125rem] text-muted">{left > 0 ? `${left} left today` : 'Enough for today'}</span>}>
      <Seg label="What kind of deal" value={way} onChange={(v) => { setWay(v); setAll(false) }} options={WAYS} />
      <p className="mt-3 text-sm text-soft">{SAY[way]}</p>
      {!list.some((c) => fit.includes(c.biz)) && fit.length > 0 && (
        <div className="mt-3 rounded-2xl bg-white/5 px-3 py-3 text-sm text-soft">
          <p>Best for you: {names(fit)}. Nobody has opened one yet.<Why term="synergy" /></p>
          <Btn small className="mt-2.5" data-cta="world_invite" onClick={() => send({ text: `I run ${s.name} in startsy world and need a partner for ${names(fit)}. Open one, and we both earn more.`, url: `${invite(me).replace('/world?', `/world/new/${fit[0]}?`)}` })}><Icon name="send" size={16} />Ask a friend to open one</Btn>
        </div>
      )}
      <ul className="mt-2">{list.slice(0, all ? 60 : 6).map((c) => <Offer key={c.id + way} c={c} s={s} way={way} />)}</ul>
      {list.length > 6 && !all && <Btn tone="quiet" small className="mt-2 w-full" onClick={() => setAll(true)}>Show {list.length - 6} more</Btn>}
      {!list.length && <p className="mt-3 text-sm text-muted">No founder is far enough for a deal at the moment.</p>}
    </Card>
  )
}

// ---- rankings -----------------------------------------------------------------------------------------------------------------------------------------
function Podium({ list }) { // number one in the middle, as pixel models of what they have built
  return (
    <div className="w-scene podium">
      {[1, 0, 2].map((i) => { const c = list[i]; return c ? (
        <Link key={c.id} to={pathOf(c)} aria-label={`Number ${i + 1}: ${c.name}`}>
          <Model s={c} height="var(--mh)" />
          <span className="block w-full truncate pb-1 font-display text-[0.8125rem] leading-tight">{!i && <Icon name="crown" size={14} className="mr-1 inline align-[-2px] text-gold" />}{c.name}</span>
          <span className={`tnum grid w-full place-items-center rounded-t-lg font-display ${i ? 'bg-white/10 text-soft' : 'bg-gold text-night'}`} style={{ height: [46, 30, 20][i] }}>{i + 1}</span>
        </Link>
      ) : <span key={i} /> })}
    </div>
  )
}
const LISTS = [['india', 'India'], ['week', 'New'], ['city', 'City'], ['friends', 'Friends']]
function Ranks({ s, me, tabs, of, city, set }) {
  const { user } = useWorld(), { data, error, retry } = useLoad(`/world/ranks?of=${of}${of === 'city' ? `&city=${city}` : ''}`), mine = data?.place && !data.list.some((c) => c.id === user)
  return (
    <>
      <Podium list={data?.list || []} />
      <main className="w-page">
        {tabs}
        <Seg label="Which ranking" value={of} onChange={(v) => set({ ranks: v })} options={LISTS.filter(([v]) => me || v !== 'friends')} />
        {of === 'city' && <Cities value={city} onChange={(v) => set({ ranks: 'city', city: v })} />}
        <Card title={{ india: 'The biggest startups of India', week: 'Opened in the last seven days', city: `Number one of ${CITY[city].name}`, friends: 'You and your friends' }[of]} term="valuation">
          {data ? data.list.map((c, i) => <Row key={c.id} c={c} place={i + 1} me={user} more={of === 'city' ? byWhom(c) : `${byWhom(c)}, ${CITY[c.city].name}`} />) : error ? <div className="text-sm text-soft">{error.message} <button type="button" className="text-go" onClick={retry}>Try again</button></div> : <div className="grid place-items-center py-8"><Spinner aside /></div>}
          {data && !data.list.length && <p className="text-sm text-soft">Nobody yet. The first one gets the whole podium.</p>}
          {mine && <div className="mt-1 border-t border-line pt-1"><Row c={{ ...s, id: user, username: me, value: valueOf(s), cities: s.at.length }} place={data.place} me={user} more={`You, of ${data.of}`} /></div>}
        </Card>
      </main>
    </>
  )
}

export default function Friends() {
  const { game: s, letters, asked, user: id } = useWorld(), { user } = useAuth(), map = useMap(), navigate = useNavigate(), [params, setParams] = useSearchParams(), me = user?.username
  const tab = params.has('ranks') ? 'ranks' : params.has('deals') ? 'deals' : '', others = nearby(map, s.city, id), n = letters.length + asked.length
  const tabs = <Seg label="Friends" value={tab} onChange={(v) => setParams(v ? { [v]: v === 'ranks' ? 'india' : '' } : {}, { replace: true })} options={[['', n ? `Friends (${n})` : 'Friends'], ['deals', 'Deals'], ['ranks', 'Ranks']]} />
  if (tab === 'ranks') return <Ranks s={s} me={me} tabs={tabs} of={LISTS.some(([v]) => v === params.get('ranks')) ? params.get('ranks') : 'india'} city={CITY[params.get('city')] ? params.get('city') : s.city} set={(x) => setParams(x, { replace: true })} />
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">
        {tabs}
        <Letters />
        {tab === 'deals' ? <Deals s={s} map={map} me={me} /> : guest() ? <Bring s={s} /> : <Circle s={s} me={me} />}
      </main>
    </>
  )
}
