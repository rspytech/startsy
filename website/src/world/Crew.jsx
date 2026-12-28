// startsy world: co-founders, real people in one startup (founder, 2026-12-27: "the invite feature should be for everyone founders and builders for being
// a co-founder with equity, equity negotiations should be purely based of what number they agree on"). The rules are on the server:
// services/world/crew.js (who works where) and together.js (how several people play one startup).
import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { CITY, fairOf, leader, purseOf, sellable, valueOf, vested } from '../../../web-backend/src/world/engine.js'
import { HEADS } from '../../../web-backend/src/world/numbers.js'
import RoleTag from '../components/RoleTag'
import { Avatar, Spinner } from '../components/ui'
import { api } from '../lib/api'
import { Model } from './Pictures'
import { lower, many, num } from './format'
import { sound } from './sound'
import { DUTIES, TEAM, brief, did, nameOf } from './steps'
import { S, answerJob, endJob, hire, useWorld } from './store'
import { Btn, Figures, Icon, Item, Money, Pick, Say, Sheet, Tile, Why } from './ui'

export const called = (p) => p.name || p.username
export const first = (p) => called(p).split(' ')[0]
export const outside = () => (S.seat < 0 ? '/world/me' : `/world/s/${S.crew[0].username}`) // how others see the startup
export const part = (x) => `${Math.round(x * 1000) / 10}%` // of the company
export const Account = ({ children }) => <section className="w-box space-y-3 px-4 py-4"><p className="text-soft">{children}</p><Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make an account</Link></section>
export const Real = ({ p, size = 44 }) => <span className="relative shrink-0"><Avatar user={p} size={size} />{S.here.includes(p.id) && <i className="absolute bottom-0 right-0 size-2.5 rounded-full bg-go" title="Here now" />}</span>

// A number both sides are free to choose: nothing is suggested. text: what stands in the field; own: what the founder has to give
const shareOf = (text) => Math.round(parseFloat(String(text).replace(',', '.')) * 10) / 10
const fine = (text, own = 1) => { const n = shareOf(text); return n >= 0.1 && n <= Math.floor(own * 990) / 10 }
function Share({ label, text, onChange, own = 1, value, mine }) { // value: of the company; mine: it is the founder who asks
  const n = shareOf(text), ok = fine(text, own)
  return (
    <div>
      <label className="flex items-center justify-between gap-3"><span className="text-soft">{label}</span><span className="relative w-28"><input value={text} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} inputMode="decimal" autoComplete="off" aria-label={`${label}, in percent`} className="field tnum !pr-8 text-right font-display text-lg" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted">%</span></span></label>
      {n > 0 && <p className={`tnum mt-2 text-sm ${ok ? 'text-soft' : 'text-alert'}`}>{ok ? <Say>{`${value ? `Worth §${num((value * n) / 100)} today. ` : ''}${mine ? `You keep ${part(own - n / 100)}.` : ''}`}</Say> : own < 1 ? `You own ${part(own)} yourself. Name less than that.` : 'From 0.1 to 99%.'}</p>}
    </div>
  )
}

// ---- finding somebody ---------------------------------------------------------------------------------------------------------------------------------
function Offer({ s, b, jobs, onClose, onSent }) { // who they are, then the department and their part
  const { toast } = useOutletContext(), [h, setH] = useState(jobs[0]), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const send = async () => { setBusy(true); setError(''); try { await hire(b.id, h, shareOf(text)); sound('claim'); toast('send', `Sent. ${first(b)} has three days to answer.`); onSent() } catch (e) { setError(e.message); setBusy(false) } }
  const why = b.asked ? (b.asked === 'no' ? `${first(b)} has just said no. You can ask again in a few days.` : 'Your invitation is with them. They have three days to answer.') : b.works ? `${first(b)} works for ${b.works}. Nobody runs two startups at once.` : !jobs.length ? 'A co-founder runs every department already.' : ''
  return (
    <Sheet title={called(b)} icon={<Avatar user={b} size={48} />} sub={[b.place, b.hours > 0 && `${b.hours} hours a week`].filter(Boolean).join(', ')} onClose={onClose}>
      {b.bio && <p className="whitespace-pre-line text-soft">{b.bio}</p>}
      {b.skills.length > 0 && <ul aria-label="Skills" className="flex flex-wrap gap-1.5">{b.skills.map((x) => <li key={x} className="rounded-full border border-line-strong px-3 py-1 text-sm text-soft">{x}</li>)}</ul>}
      {why ? <p className="text-soft">{why}</p> : (
        <>
          <div className="space-y-1"><p className="text-sm text-muted">Which department</p><Pick className="w-full" label="Which department" value={h} onChange={(v) => setH(Number(v))} options={jobs.map((x) => [x, TEAM[x][0].replace(' executive', '')])} />{s.team[h] > 0 && <p className="text-sm text-muted">{nameOf(s, h)} goes, and their level stays.</p>}</div>
          <Share label="Their part" text={text} onChange={setText} own={s.own} value={valueOf(s)} mine />
          <p className="text-sm text-muted">They earn it over six days of playing together.<Why term="vesting" /></p>
          {error && <p role="alert" className="text-sm text-alert">{error}</p>}
          <Btn className="w-full" snd="" disabled={busy || !fine(text, s.own)} data-cta="world_job" onClick={send}>{fine(text, s.own) ? `Invite for ${shareOf(text)}%` : 'Invite'}</Btn>
        </>
      )}
      <Link to={`/u/${b.username}`} className="w-btn quiet !flex">See the profile</Link>
    </Sheet>
  )
}
export function Hiring({ s }) { // /world/admin/hire: everybody on startsy, first whom the player follows
  const { user } = useWorld(), [q, setQ] = useState(''), [page, setPage] = useState(0), [turn, setTurn] = useState(0), [got, setGot] = useState({}), [one, setOne] = useState(null), words = q.trim()
  const jobs = HEADS.map((_, h) => h).filter((h) => !s.crew[h])
  useEffect(() => {
    if (!user) return
    let here = true
    const t = setTimeout(() => api(`/world/people?${new URLSearchParams({ q: words, page })}`).then((x) => here && setGot((g) => ({ more: x.more, list: page ? [...g.list, ...x.list] : x.list })), (error) => here && setGot((g) => ({ ...g, error: error.message }))), words && !page ? 300 : 0)
    return () => { here = false; clearTimeout(t) }
  }, [user, words, page, turn])
  if (!user) return <Account>Co-founders are real people. Make a free account first, and your startup comes along.</Account>
  const word = (b) => (b.asked ? (b.asked === 'no' ? 'Said no' : 'Asked') : b.works ? `Works for ${b.works}` : b.runs ? `Runs ${b.runs}` : '')
  return (
    <>
      <header className="flex items-center gap-1"><Link to="/world/admin" className="-ml-2 grid size-11 place-items-center rounded-full text-muted hover:text-ink" aria-label="Back to the team"><Icon name="left" /></Link><h1 className="font-display text-lg leading-tight">Find a co-founder<Why term="cofounder" /></h1></header>
      <label className="relative block"><Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input type="search" value={q} maxLength={60} enterKeyHint="search" placeholder="Name, skill, college or city" aria-label="Search people" onChange={(e) => { setQ(e.target.value); setPage(0) }} className="field !rounded-full !pl-11 pr-4" /></label>
      {got.error ? <p role="alert" className="flex items-center justify-between gap-3 px-1 text-sm text-alert">{got.error}<Btn small tone="quiet" onClick={() => { setGot({}); setPage(0); setTurn(turn + 1) }}>Try again</Btn></p>
        : !got.list ? <Spinner aside />
          : !got.list.length ? <p className="px-1 text-soft">{words ? 'Nobody found. Try one word, such as a skill or a city.' : 'Nobody else is here yet.'}</p>
            : <ul className="w-box w-list">{got.list.map((b) => <Item key={b.id} pic={<Avatar user={b} size={44} />} name={called(b)} onOpen={() => setOne(b)} sub={<><span className="block truncate"><RoleTag user={b} /></span>{b.skills.length > 0 && <span className="block truncate text-soft">{b.skills.slice(0, 3).join(', ')}</span>}</>} right={word(b) && !(b.runs && !b.works && !b.asked) ? <span className="max-w-24 truncate text-[0.8125rem] text-muted">{word(b)}</span> : <span className="flex max-w-28 shrink-0 flex-col items-end gap-1"><Btn small tone="quiet" aria-label={`Invite ${called(b)}`} onClick={() => setOne(b)}>Invite</Btn>{b.runs && <span className="max-w-full truncate text-[0.75rem] text-muted">{word(b)}</span>}</span>} />)}</ul>}
      {got.more && <Btn tone="quiet" small onClick={() => setPage(page + 1)}>More</Btn>}
      {one && <Offer s={s} b={one} jobs={jobs} onClose={() => setOne(null)} onSent={() => { setGot((g) => ({ ...g, list: g.list.map((b) => (b.id === one.id ? { ...b, asked: 'open' } : b)) })); setOne(null) }} />}
    </>
  )
}

// ---- an invitation, and the answer -----------------------------------------------------------------------------------------------------------------------------
function Answer({ a, toast, onClose }) { // for whoever is asked to join, or for the founder when they would join for another number (kind: share)
  const { game, seat, crew } = useWorld(), navigate = useNavigate(), [other, setOther] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false)
  const them = a.who, boss = a.kind === 'share', own = !boss && seat < 0 && game && !game.over && game.name, staff = own && crew ? crew.length - 1 : 0, most = boss && game ? game.own : 1, field = lower(DUTIES[a.h][0])
  const say = async (how) => {
    setBusy(true)
    try { await answerJob(a, how, shareOf(text)) } catch (e) { toast('close', e.message); return onClose() }
    if (how === 'yes') sound('stage')
    if (how === 'share') toast('send', `Sent. ${them.by} has three days to answer.`)
    onClose()
    if (how === 'yes' && !boss) navigate('/world')
  }
  if (other) return (
    <Sheet title={boss ? 'What do you offer?' : 'What would you join for?'} onClose={onClose}>
      <Share label={boss ? 'Their part' : 'Your part'} text={text} onChange={setText} own={most} value={boss ? valueOf(game) : them.value} mine={boss} />
      <Btn className="w-full" disabled={busy || !fine(text, most) || shareOf(text) === Math.round(a.share * 1000) / 10} onClick={() => say('share')}>{fine(text, most) ? `${boss ? 'Offer' : 'Ask for'} ${shareOf(text)}%` : boss ? 'Offer' : 'Ask'}</Btn>
      <Btn tone="quiet" className="w-full" onClick={() => setOther(false)}>Back</Btn>
    </Sheet>
  )
  return (
    <Sheet title={boss ? `${them.by} asks for ${part(a.share)}` : `${them.by} wants you as a co-founder of ${them.name}`} icon={boss ? <Avatar user={{ name: them.by }} size={48} /> : <Tile biz={them.biz} hue={them.hue} size={48} />} sub={boss ? `@${them.username}` : `${brief(them.biz)} in ${CITY[them.city].name}`} onClose={onClose}>
      {boss ? <p className="text-soft">You offered {part(a.was)}. They would run {field}.</p> : <p className="text-soft"><Say>{`You run ${field} and own ${part(a.share)} of it, worth §${num(them.value * a.share)} today. No salary.`}</Say><Why term="cofounder" /></p>}
      {staff > 0 ? <p className="text-soft">You have co-founders at {own} yourself. Part ways first, then you can join.</p> : own && <p className="flex items-start gap-2.5 text-sm text-soft"><Icon name="moon" size={18} className="mt-px text-muted" />Your own startup sleeps meanwhile.</p>}
      {staff > 0 ? <Btn className="w-full" onClick={() => { onClose(); navigate('/world/admin') }}>Your team</Btn> : <Btn className="w-full" snd="" disabled={busy} data-cta="world_job" onClick={() => say('yes')}>{busy ? 'One moment' : `${boss ? 'Agree on' : 'Join for'} ${part(a.share)}`}</Btn>}
      <div className="flex gap-2">{!staff && <Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setOther(true)}>Another number</Btn>}<Btn tone="quiet" className={staff ? 'flex-1' : ''} disabled={busy} onClick={() => say('no')}>No</Btn></div>
    </Sheet>
  )
}
export const jobsIn = (asked) => asked.filter((a) => (a.kind === 'job' && a.who?.biz) || (a.kind === 'share' && a.who)) // the questions about co-founders; not of a startup that is gone
export function Jobs({ toast }) { // in the letters, and where a startup is opened
  const list = jobsIn(useWorld().asked), [at, setAt] = useState(null), one = list.find((a) => a.id === at)
  if (!list.length) return null
  return (
    <>
      <ul className="w-box on w-list">{list.map((a, i) => {
        const boss = a.kind === 'share', them = a.who, open = () => setAt(a.id)
        return <Item key={a.id} pic={boss ? <Avatar user={{ name: them.by }} size={44} /> : <Tile biz={them.biz} hue={them.hue} />} name={boss ? `${them.by} asks for ${part(a.share)}` : `Co-founder of ${them.name}?`} sub={boss ? `You offered ${part(a.was)}` : `${them.by} offers you ${part(a.share)} of it`} onOpen={open} right={<Btn small tone={i ? 'quiet' : ''} className="shrink-0" onClick={open}>Answer</Btn>} />
      })}</ul>
      {one && <Answer a={one} toast={toast} onClose={() => setAt(null)} />}
    </>
  )
}

// ---- working together ---------------------------------------------------------------------------------------------------------------------------------------
export function Together() { // on the picture: who else is here, and for some seconds what they have just done
  const { crew, here, last, user, game: s } = useWorld(), others = crew.filter((p) => p.id !== user && here.includes(p.id)), by = last && Date.now() - last.at < 6000 && crew.find((p) => p.h === last.seat), what = by && did(s, last.m)
  if (!what && !others.length) return null
  return (
    <Link to="/world/admin" onClick={() => sound('open')} className="w-chip">
      <span className="flex gap-0.5">{(what ? [by] : others.slice(0, 3)).map((p) => <Avatar key={p.id} user={p} size={20} />)}</span>
      <span className="max-w-56 truncate">{what ? `${first(by)}: ${what}` : others.length > 1 ? `${others.length} are here` : `${first(others[0])} is here`}</span>
    </Link>
  )
}
function Apart({ s, p, onClose }) { // p: the co-founder the founder parts with; without: the player leaves
  const { toast } = useOutletContext(), { seat, crew, own } = useWorld(), [busy, setBusy] = useState(false), good = vested(s, p ? p.h : seat), has = part(good), price = p ? Math.round(fairOf(s) * sellable(s, p.id)) : 0, lacks = p ? price - Math.floor(purseOf(seat < 0 ? s.me : S.me)) : 0, to = seat < 0 ? 'you' : first(crew[0]) // whoever sends somebody away pays for what they have earned
  const go = async () => { setBusy(true); try { await endJob(p?.id, price) } catch (e) { toast('close', e.message) } onClose() } // the frame says who has gone, and leads on
  return (
    <Sheet title={p ? `Part ways with ${first(p)}?` : `Leave ${s.name}?`} onClose={onClose}>
      <p className="text-soft">{p ? price ? `You buy the ${part(sellable(s, p.id))} they have earned, from your own account. The rest goes back to ${to}.` : `Their part goes back to ${to}.` : `${good ? `You keep the ${has} you have earned, the rest` : 'Your part'} goes back to ${first(crew[0])}. ${own ? 'Your own startup wakes up again.' : 'Then you can open a startup of your own.'}`}</p>
      {price > 0 && <Figures list={[['You pay', `§${num(price)}`], ['Your account', `§${num(price - lacks)}`, '', lacks > 0 ? 'text-alert' : '']]} />}
      {price > 0 && fairOf(s) > valueOf(s) * 1.05 && <p className="text-sm text-muted">Counted at the highest worth of the last days.</p>}
      {lacks > 0 && <p className="text-sm text-alert"><Say>{`§${num(lacks)} is missing on your own account. Until then they stay.`}</Say></p>}
      <Btn tone="red" className="w-full" disabled={busy || lacks > 0} data-cta="world_leave" onClick={go}>{p ? 'Part ways' : 'Leave'}</Btn>
      <Btn tone="quiet" className="w-full" onClick={onClose}>Stay together</Btn>
    </Sheet>
  )
}
export function Colleague({ s, h, brings, train, onClose }) { // a co-founder and their department. brings: [what, how much]; train: the button for the next level
  const p = S.crew.find((x) => x.h === h), [sure, setSure] = useState(false), me = p.id === S.user
  if (sure) return <Apart s={s} p={me ? null : p} onClose={onClose} />
  return (
    <Sheet title={called(p)} icon={<Real p={p} size={48} />} sub={`Co-founder, ${TEAM[h][0].replace(' executive', '').toLowerCase()} level ${s.team[h]}`} onClose={onClose}>
      <Figures list={[['Owns', part(s.crew[h][2])], ['For good', part(vested(s, h)), 'vesting'], [brings[0], brings[1], '', 'text-go']]} />
      <p className="text-soft">Decides about {lower(DUTIES[h][0])}.</p>
      {train}
      <div className="flex gap-2"><Link to={`/u/${p.username}`} className="w-btn quiet !flex flex-1">Profile</Link>{(me || leader(s) === S.seat) && <Btn tone="quiet" className="flex-1" onClick={() => setSure(true)}>{me ? 'Leave' : 'Part ways'}</Btn>}</div>
    </Sheet>
  )
}
export function Welcome({ onClose }) { // the first minute in somebody else's startup
  const { game: s, crew, seat } = useWorld(), navigate = useNavigate(), boss = first(crew[0])
  return (
    <Sheet title={`You are a co-founder of ${s.name}`} picture={<Model s={s} pay />} onClose={onClose}>
      <Figures list={[['You own', part(s.crew[seat][2]), 'cofounder', 'text-go'], ['Worth today', `§${num(valueOf(s) * s.crew[seat][2])}`]]} />
      <p className="text-soft">You decide about {lower(DUTIES[seat][0])}, {boss} about everything else. You see each other's moves at once. Serving, repairs and goals are for everybody.</p>
      <p className="text-sm text-muted">You earn your part over six days of playing together.<Why term="vesting" /></p>
      <Btn className="w-full" onClick={() => { onClose(); navigate(`/world/${DUTIES[seat][1]}`) }}>Start</Btn>
    </Sheet>
  )
}
export function Freed({ onClose }) { // it is over, and their own startup goes on
  const { game: s, me } = useWorld(), x = me.jobs?.at(-1)
  return (
    <Sheet title={`Back at ${s.name}`} picture={<Model s={s} />} onClose={onClose}>
      <p className="text-soft">It goes on exactly where it stopped.{x?.part >= 0.0005 && !x.earned && ` ${part(x.part)} of ${x.name} is still yours.`}</p>
      {x && <Figures list={[['Together', many(x.days, 'day')], ...(x.earned ? [['Your part', `§${num(x.earned)}`, '', 'text-go']] : []), ['Reputation', `+${num(x.rep)}`, 'reputation', 'text-gold']]} />}
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
    </Sheet>
  )
}
export function Job() { // a co-founder's own part: on the team's page and in the settings
  const { game: s, crew, seat } = useWorld(), [sure, setSure] = useState(false), c = s.crew[seat]
  if (!c) return null
  return (
    <>
      <ul className="w-box w-list"><Item pic={<Real p={crew[0]} />} name={<>You own {part(c[2])} of {s.name}</>} sub={<>{part(vested(s, seat))} of it is yours for good already<Why term="vesting" /></>} right={<Btn small tone="quiet" className="shrink-0" onClick={() => setSure(true)}>Leave</Btn>} /></ul>
      {sure && <Apart s={s} onClose={() => setSure(false)} />}
    </>
  )
}
