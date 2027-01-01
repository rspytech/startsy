// /world/friends: founders for each other. What has come for you, bringing friends and who is playing right now, and deals between two
// startups (founder, 2026-12-25: "a way where startups can interact with other startups"; the deals are in ../Deals.jsx).
import { useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { PayAsked } from '../Payout'
import { useLoad } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { Jobs, jobsIn } from '../Crew'
import { Offered } from '../Deck'
import { Dealing, Knock, knocks } from '../Deals'
import { FirmAsks, Market } from '../Firms'
import { Bring, Person } from '../Invite'
import { TownScene, cheer } from '../Pictures'
import { StakeAsks } from '../Stake'
import { Row } from '../Startups'
import { meOf } from '../art/picture'
import { effects } from '../effects'
import { num, pct } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { sound } from '../sound'
import { S, openLetter, useWorld } from '../store'
import { Btn, Does, Fold, Icon, Item, Note, Say, Seg } from '../ui'

// ---- what has come for you ----------------------------------------------------------------------------------------------------------------------------
function said(l) { // [icon, title, text]
  const them = l.who?.by || 'Somebody'
  if (l.kind === 'cheer') return ['heart', `${them} cheered for you`]
  if (l.kind === 'thanks') return ['heart', `${them} says thanks`]
  if (l.kind === 'deal') return ['shake', `Signed: your deal with ${l.who?.name || them}`]
  if (l.kind === 'order') return ['trophy', `Your big order with ${l.who?.name || them} is done`]
  if (l.kind === 'guide') return ['pin', `${l.who?.name || them} is in your city now`, 'You opened the door for them.']
  if (l.kind === 'friend') return ['people', l.what === 'host' ? `${them} is here because of you` : `${them} brought you here`]
  if (l.kind === 'present') return ['gift', 'A present from startsy', l.what]
  if (l.kind === 'thing') return ['gift', `${them} gave you a present`]
  if (l.kind === 'return') return ['gift', `${l.what} is back`, 'Your present could not be delivered.']
  if (l.kind === 'venue') return ['trophy', l.what]
  if (l.kind === 'part') return ['safe', `${l.what} paid you`]
  if (l.kind === 'firm') return ['shop', `${l.does[0]?.[2] || l.what} is yours now`]
  if (l.kind === 'back') return ['bank', 'Back from a company you sold', 'Not earned, so it stays in the company.']
  if (l.kind === 'stake') return ['shake', `${them} sells you a part of ${S.game.name}`]
  if (l.what === 'back') return ['bank', 'The startsy fund sells you a part']
  if (l.kind === 'buy') return ['shake', `${S.game.name} was sold to ${l.what}`]
  if (l.what === 'no') return ['bank', 'Not this time, says the startsy fund']
  if (l.does[0]?.[0] === 'sold') return ['bank', `The startsy fund has bought ${S.game.name}`, `§${num(l.does[0][1])}`]
  return l.what === 'late' ? ['bank', 'Nobody answered in time', 'A small present instead.'] : ['bank', 'The startsy fund is in', l.does[0]?.[0] === 'round' && `§${num(l.does[0][1])} for ${pct(l.does[0][2])}`]
}
function Letter({ l, s, best }) {
  const { toast, open } = useOutletContext(), navigate = useNavigate(), [icon, title, text] = said(l), gains = effects(l.does, s)
  const take = () => { if (!openLetter(l)) return toast('close', l.does[0]?.[0] === 'stake' ? 'There is not enough on your own account.' : 'That did not work. Load the page again.'); sound('claim'); cheer(); if (l.does[0]?.[0] === 'thing') navigate('/world/life', { state: { see: `${l.does[0][1][1]}:${l.does[0][1][0]}` } }); else if (l.does[0]?.[0] === 'round') open({ tell: 'raise' }); else if (gains.length) toast('gift', gains.join(', ')) }
  return <Item icon={icon} hue={l.kind === 'present' ? 1 : s.hue} name={title} sub={<>{text && <span className="mb-1.5 block"><Say>{text}</Say></span>}<Does list={l.does} s={s} />{l.note && <Note text={l.note} />}</>} right={<Btn small tone={best ? '' : 'quiet'} className="shrink-0" snd="" onClick={take}>{gains.length ? 'Take it' : 'Got it'}</Btn>} />
}
function Inbox({ s }) { // questions about a job, hands to shake, offers, then everything that brings something
  const W = useWorld(), { toast } = useOutletContext(), jobs = jobsIn(W.asked).length, news = knocks(W), rest = W.letters.filter((l) => !news.includes(l))
  if (W.letters.length || W.asked.length) return <>{W.asked.some((a) => a.kind === 'pay') && <PayAsked green />}<FirmAsks list={W.asked} /><StakeAsks />{W.asked.filter((a) => a.kind === 'fund').map((a) => <Offered key={a.id} a={a} />)}<Jobs toast={toast} />{news.length + rest.length > 0 && <ul className="w-box w-list">{news.map((x, i) => <Knock key={x.id} x={x} best={!i && !jobs} />)}{rest.map((l, i) => <Letter key={l.id} l={l} s={s} best={!i && !jobs && !news.length} />)}</ul>}</>
  return <section className="px-4 py-6 text-center"><Icon name="letter" size={28} className="mx-auto text-muted" /><h1 className="mt-3 font-display text-lg">Nothing new</h1><p className="mt-1 text-soft">Presents, cheers and offers from other founders land here.</p><Link to="/world/friends/friends" className="w-btn mt-4 !inline-flex">Bring a friend</Link></section>
}

// ---- friends ------------------------------------------------------------------------------------------------------------------------------------
function Circle({ s, me }) {
  const { id } = useWorld(), { toast } = useOutletContext(), { data } = useLoad(me ? '/world/ranks?of=friends' : []), { data: more } = useLoad(me ? '/world/invite' : []), { data: now } = useLoad(me ? '/world/ranks?of=now' : [])
  return (
    <>
      <Bring s={s} username={me} toast={toast} />
      {now?.list?.length > 0 && <section><h2 className="mb-2 flex items-center gap-2 px-1 font-display text-lg leading-tight"><i className="size-2 rounded-full bg-go" />Playing now</h2><ul className="w-box w-list">{now.list.slice(0, 5).map((c) => <Row key={c.id} c={c} />)}</ul></section>}
      {data?.list?.length > 1 && <ol className="w-box w-list" aria-label="Your friends">{data.list.map((c, i) => <Row key={c.id} c={c} place={i + 1} me={id} />)}</ol>}
      {more?.people?.length > 0 && <Fold name="People you follow" right={more.people.length}><ul className="-my-3.5">{more.people.map((p) => <Person key={p.id} p={p} toast={toast} />)}</ul></Fold>}
    </>
  )
}

export default function Friends() {
  const { game: s, id } = useWorld(), me = useAuth().user?.username, map = useMap(), navigate = useNavigate(), { part } = useParams(), others = nearby(map, s.city, id), [buys, setBuys] = useState(!!useLocation().state?.buy)
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">{S.seat >= 0 && <><PayAsked green /><FirmAsks list={S.asked} /><StakeAsks /></>}{S.seat >= 0 || part === 'friends' ? <Circle s={s} me={me} /> : part === 'deals' ? <><Seg label="What kind of deal" value={buys} onChange={setBuys} options={[[false, 'Partners'], [true, 'Buy a company']]} />{buys ? <Market key={s.name} /> : <Dealing s={s} me={me} />}</> : <Inbox s={s} />}</main>
    </>
  )
}
