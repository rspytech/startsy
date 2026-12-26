// /world/friends: founders for each other. What has come for you, bringing friends, and deals between two startups (founder,
// 2026-12-25: "a way where startups can interact with other startups").
import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Avatar, useLoad } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { BUSINESS_IDS, dealOf, feeds } from '../../../../web-backend/src/world/businesses.js'
import { CITY, STAR } from '../../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { Account, Jobs, jobsIn } from '../Crew'
import { TownScene, cheer } from '../Pictures'
import { DEALS, Deal, Row, matching } from '../Startups'
import { meOf } from '../art/picture'
import { change, effects } from '../effects'
import { lower, many } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { invite, saying, share } from '../share'
import { sound } from '../sound'
import { TEAM, brief, listed } from '../steps'
import { S, answerDeal, openLetter, useWorld } from '../store'
import { Btn, Does, Fold, Icon, Item, Note, Tag, Tile, Why } from '../ui'

const MOST = 10 // so many friends count
function useSend() { // through the phone's own list of apps; where there is none, the words are copied
  const { toast } = useOutletContext()
  return async (what) => { const r = await share(what); if (r === 'copied') toast('copy', 'Copied. Paste it into any chat.'); if (r === 'sent') toast('tick', 'Sent.') }
}

// ---- what has come for you ----------------------------------------------------------------------------------------------------------------------------
function said(l) { // [icon, title, text]
  const them = l.who?.by || 'Somebody'
  if (l.kind === 'cheer') return ['heart', `${them} cheered for you`]
  if (l.kind === 'thanks') return ['heart', `${them} says thanks`]
  if (l.kind === 'deal') return ['shake', `Signed: your deal with ${l.who?.name || them}`]
  if (l.kind === 'friend') return ['people', l.what === 'host' ? `${them} is here because of you` : `${them} brought you here`]
  if (l.kind === 'present') return ['gift', 'A present from startsy', l.what]
  return ['bank', l.what === 'no' ? 'The startsy fund says no this time' : l.what === 'late' ? 'The startsy fund is late' : 'The startsy fund says yes', l.what === 'no' ? 'Pitch again next week.' : l.what === 'late' ? 'Nobody answered your pitch in three days. This is for the wait.' : `They take ${Math.round((l.does[0]?.[2] || 0) * 100)}% of the company.`]
}
function Letter({ l, s, best }) {
  const { toast } = useOutletContext(), [icon, title, text] = said(l), gains = effects(l.does, s)
  const take = () => { if (!openLetter(l)) return toast('close', 'That did not work. Load the page again.'); sound('claim'); cheer(); if (gains.length) toast('gift', gains.join(', ')) }
  return <Item icon={icon} hue={l.kind === 'present' ? 1 : s.hue} name={title} sub={<>{text && <span className="mb-1.5 block">{text}</span>}<Does list={l.does} s={s} />{l.note && <Note text={l.note} />}</>} right={<Btn small tone={best ? '' : 'quiet'} className="shrink-0" snd="" onClick={take}>{gains.length ? 'Take it' : 'Got it'}</Btn>} />
}
const DEAL = { buy: 'wants to buy from you', sell: 'wants to sell to you', promo: 'wants to advertise with you' }
function Question({ a, s, best }) { // a deal somebody has offered: both must want it
  const { toast } = useOutletContext(), [busy, setBusy] = useState(false), them = a.who, deal = them?.biz && dealOf(a.kind, them.biz, s.biz) // seen from the one who asks: theirs is what comes to me
  const answer = async (yes) => { setBusy(true); try { await answerDeal(a, yes); if (yes) { sound('claim'); cheer(); toast('shake', `Signed. ${change(...deal.theirs)} for you.`) } } catch (e) { toast('close', e.message); setBusy(false) } }
  if (!deal) return null
  return (
    <li className="space-y-3 border-line py-3 [&+&]:border-t">
      <Link to={pathOf(them)} className="flex items-center gap-3"><Tile biz={them.biz} hue={them.hue} /><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{them.name} {DEAL[a.kind]}</span><span className="mt-0.5 block text-[0.8125rem] text-muted">by {them.by}, {lower(brief(them.biz))} in {CITY[them.city].name}</span></span></Link>
      <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted">You get <Tag>{change(...deal.theirs)}</Tag> they get <Tag>{change(...deal.mine)}</Tag> for {deal.days} days{deal.fits && <Why term="synergy" />}</p>
      <div className="flex gap-2"><Btn small tone={best ? '' : 'quiet'} className="flex-1" snd="" disabled={busy} onClick={() => answer(true)}>Sign it</Btn><Btn small tone="quiet" className="flex-1" disabled={busy} onClick={() => answer(false)}>Not now</Btn></div>
    </li>
  )
}
function Inbox({ s }) {
  const { letters, asked } = useWorld(), { toast } = useOutletContext(), jobs = jobsIn(asked).length, deals = asked.filter((a) => DEAL[a.kind])
  if (letters.length || asked.length) return <><Jobs toast={toast} />{(letters.length || deals.length) > 0 && <ul className="w-box w-list">{deals.map((a, i) => <Question key={a.id} a={a} s={s} best={!i && !jobs} />)}{letters.map((l, i) => <Letter key={l.id} l={l} s={s} best={!i && !asked.length} />)}</ul>}</>
  return <section className="px-4 py-6 text-center"><Icon name="letter" size={28} className="mx-auto text-muted" /><h1 className="mt-3 font-display text-lg">Nothing new</h1><p className="mt-1 text-soft">Presents, cheers and offers from other founders land here.</p><Link to="/world/friends/friends" className="w-btn mt-4 !inline-flex">Bring a friend</Link></section>
}

// ---- friends ------------------------------------------------------------------------------------------------------------------------------------
function Bring({ s, username }) {
  const send = useSend(), { toast } = useOutletContext(), { seat, me } = useWorld(), url = invite(username), own = seat < 0, n = Math.min(MOST, (own ? s.me : me).friends || 0)
  const copy = () => navigator.clipboard.writeText(url).then(() => toast('copy', 'Copied. Paste it anywhere.'), () => toast('close', 'Your browser does not allow copying.'))
  if (!username) return <Account>Every friend you bring makes you both 5% better, for good. Your link comes with a free account.</Account>
  return (
    <section className="w-box space-y-3 px-3.5 py-3.5">
      <header className="flex items-baseline justify-between gap-3"><h1 className="font-display text-lg leading-tight">Bring your friends</h1><span className="tnum text-sm text-soft">{n} of {MOST}</span></header>
      <div className="flex gap-1.5" aria-hidden="true">{Array.from({ length: MOST }, (_, i) => <span key={i} className={`grid h-8 flex-1 place-items-center rounded-lg ${i < n ? 'bg-go/15 text-go' : 'bg-white/5 text-muted/60'}`}><Icon name="person" size={16} /></span>)}</div>
      <p className="text-sm text-soft">Each one makes you both 5% better, for good{own ? '' : ', in the startups that are your own'}.</p>
      <div className="flex gap-2"><Btn className="flex-1" data-cta="world_invite" onClick={() => send({ text: `${own ? saying(s) : `I am the ${TEAM[seat][0]} of ${s.name} in startsy world.`} Open yours through this link, and we both get a head start.`, url, s, what: 'opened' })}><Icon name="send" size={18} />Send to friends</Btn><button type="button" className="w-icon" aria-label="Copy link" data-cta="world_invite" onClick={copy}><Icon name="link" size={18} /></button></div>
    </section>
  )
}
function Person({ p }) { // somebody you follow who is not here yet
  const { toast } = useOutletContext(), [asked, setAsked] = useState(p.invited)
  const ask = async () => { setAsked(true); try { await api('/world/invite', { method: 'POST', body: { id: p.id } }) } catch (e) { setAsked(false); toast('close', e.message) } }
  return <Item pic={<Avatar user={p} size={40} />} name={p.name || p.username} sub={`@${p.username}`} right={<Btn small tone="quiet" disabled={asked} data-cta="world_invite" onClick={ask}>{asked ? 'Invited' : 'Invite'}</Btn>} />
}
function Circle({ s, me }) {
  const { id, online } = useWorld(), { data } = useLoad(me ? '/world/ranks?of=friends' : []), { data: more } = useLoad(me ? '/world/invite' : [])
  return (
    <>
      <Bring s={s} username={me} />
      {data?.list?.length > 1 && <ol className="w-box w-list">{data.list.map((c, i) => <Row key={c.id} c={c} place={i + 1} me={id} />)}</ol>}
      {more?.people?.length > 0 && <Fold name="People you follow" right={more.people.length}><ul className="-my-3.5">{more.people.map((p) => <Person key={p.id} p={p} />)}</ul></Fold>}
      {online > 1 && <p className="flex items-center gap-2 px-1 text-[0.8125rem] text-muted"><i className="size-2 rounded-full bg-go" />{many(online, 'founder')} here now</p>}
    </>
  )
}

// ---- deals ------------------------------------------------------------------------------------------------------------------------------------------
function Deals({ s, map, me }) {
  const { user, partners } = useWorld(), { toast } = useOutletContext(), send = useSend(), [all, setAll] = useState(false), [one, setOne] = useState(null), left = (s.who.some((w, h) => w === STAR && s.team[h]) ? 4 : 3) - partners.length
  const fit = BUSINESS_IDS.filter((b) => feeds(b, s.biz) || feeds(s.biz, b)) // who makes what you need, and who needs what you make
  // shortcut: the three biggest startups of every city, which is everybody while there are few of them; a search of its own once there are hundreds
  const list = Object.values(map.cities).flatMap((c) => c.top).filter((c) => !c.game && c.id !== user && c.stage >= DEALS && !partners.includes(c.id)).sort((a, b) => !!matching(s, b) - !!matching(s, a) || (b.city === s.city) - (a.city === s.city) || b.value - a.value)
  if (!me) return <Account>Two startups can supply or advertise each other, and both gain. That needs an account, so that the other founder knows who asks.</Account>
  if (s.stage < DEALS) return <ul className="w-box w-list"><Item icon="lock" dark name="Deals with other founders" sub={`Open with ${STAGES[DEALS].name}`} /></ul>
  return (
    <>
      <header className="flex items-baseline justify-between gap-3 px-1"><h1 className="font-display text-lg leading-tight">Choose a partner<Why term="goodwill" /></h1><span className="tnum text-[0.8125rem] text-muted">{left > 0 ? `${left} left today` : 'Enough for today'}</span></header>
      {list.length > 0 && <ul className="w-box w-list">{list.slice(0, all ? 60 : 5).map((c) => <Item key={c.id} pic={<Tile biz={c.biz} hue={c.hue} />} name={c.name} sub={`${brief(c.biz)}, ${CITY[c.city].name}`} onOpen={() => setOne(c)} right={<>{matching(s, c) && <span className="text-[0.8125rem] text-gold">Match</span>}<Icon name="right" size={18} className="text-muted" /></>} />)}</ul>}
      {list.length > 5 && !all && <Btn tone="quiet" small onClick={() => setAll(true)}>All {list.length}</Btn>}
      {!list.length && <p className="px-1 text-soft">No founder is far enough for a deal at the moment.</p>}
      {fit.length > 0 && !list.some((c) => matching(s, c)) && (
        <section className="w-box space-y-3 px-3.5 py-3.5"><p className="text-soft">Best for you: {listed(fit)}. Nobody has opened one yet.<Why term="synergy" /></p><Btn tone="quiet" small data-cta="world_invite" onClick={() => send({ text: `I run ${s.name} in startsy world and need a partner for ${listed(fit)}. Open one, and we both earn more.`, url: invite(me, fit[0]) })}><Icon name="send" size={16} />Ask a friend</Btn></section>
      )}
      {one && <Deal c={one} s={s} toast={toast} onClose={() => setOne(null)} />}
    </>
  )
}

export default function Friends() {
  const { game: s, id } = useWorld(), me = useAuth().user?.username, map = useMap(), navigate = useNavigate(), { part } = useParams(), others = nearby(map, s.city, id)
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">{S.seat >= 0 || part === 'friends' ? <Circle s={s} me={me} /> : part === 'deals' ? <Deals s={s} map={map} me={me} /> : <Inbox s={s} />}</main>
    </>
  )
}
