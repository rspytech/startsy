// /world/friends: founders for each other. What has come for you, bringing friends and who is playing right now, and deals between two
// startups (founder, 2026-12-25: "a way where startups can interact with other startups"; the deals are in ../Deals.jsx).
import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Avatar, useLoad } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { Account, Jobs, jobsIn } from '../Crew'
import { Dealing, Knock, knocks } from '../Deals'
import { TownScene, cheer } from '../Pictures'
import { Row } from '../Startups'
import { meOf } from '../art/picture'
import { effects } from '../effects'
import { nearby, pathOf, useMap } from '../map'
import { invite, saying, share } from '../share'
import { sound } from '../sound'
import { TEAM } from '../steps'
import { S, openLetter, useWorld } from '../store'
import { Btn, Does, Fold, Icon, Item, Note } from '../ui'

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
  if (l.kind === 'order') return ['trophy', `Your big order with ${l.who?.name || them} is done`]
  if (l.kind === 'friend') return ['people', l.what === 'host' ? `${them} is here because of you` : `${them} brought you here`]
  if (l.kind === 'present') return ['gift', 'A present from startsy', l.what]
  return ['bank', l.what === 'no' ? 'The startsy fund says no this time' : l.what === 'late' ? 'The startsy fund is late' : 'The startsy fund says yes', l.what === 'no' ? 'Pitch again next week.' : l.what === 'late' ? 'Nobody answered your pitch in three days. This is for the wait.' : `They take ${Math.round((l.does[0]?.[2] || 0) * 100)}% of the company.`]
}
function Letter({ l, s, best }) {
  const { toast } = useOutletContext(), [icon, title, text] = said(l), gains = effects(l.does, s)
  const take = () => { if (!openLetter(l)) return toast('close', 'That did not work. Load the page again.'); sound('claim'); cheer(); if (gains.length) toast('gift', gains.join(', ')) }
  return <Item icon={icon} hue={l.kind === 'present' ? 1 : s.hue} name={title} sub={<>{text && <span className="mb-1.5 block">{text}</span>}<Does list={l.does} s={s} />{l.note && <Note text={l.note} />}</>} right={<Btn small tone={best ? '' : 'quiet'} className="shrink-0" snd="" onClick={take}>{gains.length ? 'Take it' : 'Got it'}</Btn>} />
}
function Inbox({ s }) { // questions about a job, hands to shake, offers, then everything that brings something
  const W = useWorld(), { toast } = useOutletContext(), jobs = jobsIn(W.asked).length, news = knocks(W), rest = W.letters.filter((l) => !news.includes(l))
  if (W.letters.length || W.asked.length) return <><Jobs toast={toast} />{news.length + rest.length > 0 && <ul className="w-box w-list">{news.map((x, i) => <Knock key={x.id} x={x} best={!i && !jobs} />)}{rest.map((l, i) => <Letter key={l.id} l={l} s={s} best={!i && !jobs && !news.length} />)}</ul>}</>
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
  const { id } = useWorld(), { data } = useLoad(me ? '/world/ranks?of=friends' : []), { data: more } = useLoad(me ? '/world/invite' : []), { data: now } = useLoad(me ? '/world/ranks?of=now' : [])
  return (
    <>
      <Bring s={s} username={me} />
      {now?.list?.length > 0 && <section><h2 className="mb-2 flex items-center gap-2 px-1 font-display text-lg leading-tight"><i className="size-2 rounded-full bg-go" />Playing now</h2><ul className="w-box w-list">{now.list.slice(0, 5).map((c) => <Row key={c.id} c={c} />)}</ul></section>}
      {data?.list?.length > 1 && <ol className="w-box w-list" aria-label="Your friends">{data.list.map((c, i) => <Row key={c.id} c={c} place={i + 1} me={id} />)}</ol>}
      {more?.people?.length > 0 && <Fold name="People you follow" right={more.people.length}><ul className="-my-3.5">{more.people.map((p) => <Person key={p.id} p={p} />)}</ul></Fold>}
    </>
  )
}

export default function Friends() {
  const { game: s, id } = useWorld(), me = useAuth().user?.username, map = useMap(), navigate = useNavigate(), { part } = useParams(), others = nearby(map, s.city, id)
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">{S.seat >= 0 || part === 'friends' ? <Circle s={s} me={me} /> : part === 'deals' ? <Dealing s={s} me={me} /> : <Inbox s={s} />}</main>
    </>
  )
}
