// startsy world: real people in one startup (founder, 2026-12-26: "let the startsy founders have a option for hiring real people ... view all
// the builders on the app with their skills, if he clicks on them and agree on monthly salary they can co op in the startup"). The rules are
// on the server: services/world/crew.js (who works where) and together.js (how several people play one startup).
import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { CITY, PART, monthly, repOf } from '../../../web-backend/src/world/engine.js'
import { HEADS } from '../../../web-backend/src/world/numbers.js'
import { STAGES } from '../../../web-backend/src/world/path.js'
import { roleParts } from '../components/RoleTag'
import { Avatar, Spinner } from '../components/ui'
import { api } from '../lib/api'
import { Model } from './Pictures'
import { lower, many, num } from './format'
import { sound } from './sound'
import { DUTIES, TEAM, brief, did, nameOf } from './steps'
import { S, answerJob, endJob, hire, useWorld } from './store'
import { Btn, Figures, Icon, Item, Money, Pick, Sheet, Tile, Why } from './ui'

export const called = (p) => p.name || p.username
export const first = (p) => called(p).split(' ')[0]
export const outside = () => (S.seat < 0 ? '/world/me' : `/world/s/${S.crew[0].username}`) // how others see the startup
export const Account = ({ children }) => <section className="w-box space-y-3 px-4 py-4"><p className="text-soft">{children}</p><Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex">Make an account</Link></section>
export const Real = ({ p, size = 44 }) => <span className="relative shrink-0"><Avatar user={p} size={size} />{S.here.includes(p.id) && <i className="absolute bottom-0 right-0 size-2.5 rounded-full bg-go" title="Here now" />}</span>
const Facts = ({ list }) => <dl className="space-y-2.5">{list.filter(Boolean).map(([name, value, term]) => <div key={name} className="flex items-baseline justify-between gap-4"><dt className="shrink-0 text-sm text-muted">{name}{term && <Why term={term} />}</dt><dd className="min-w-0 text-right">{value}</dd></div>)}</dl>
const Sleeps = ({ name }) => <p className="flex items-start gap-2.5 text-sm text-soft"><Icon name="moon" size={18} className="mt-px text-muted" /><span>{name} sleeps as long as you work there, and goes on exactly where it stopped.</span></p>

function Salary({ h, level, part, onChange }) { // for a month of the game, against what this job usually pays
  const far = Math.round((part - 1) * 100), sum = monthly(h, level, part)
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted">Monthly salary<Why term="salary" /></span><span className="tnum text-soft">{far ? `${far > 0 ? '+' : '−'}${Math.abs(far)}%` : 'The usual'}</span></p>
      <p className="tnum font-display text-3xl leading-tight"><Money n={sum} /></p>
      <input type="range" min={PART[0]} max={PART[1]} step={0.1} value={part} onChange={(e) => onChange(Number(e.target.value))} aria-label="Monthly salary" aria-valuetext={`${num(sum)} S bills`} className="h-11 w-full accent-go" />
    </div>
  )
}

// ---- finding somebody ---------------------------------------------------------------------------------------------------------------------------------
function Offer({ s, b, jobs, onClose, onSent }) { // who they are, then the job and the salary
  const { toast } = useOutletContext(), [ready, setReady] = useState(false), [h, setH] = useState(jobs[0]), [part, setPart] = useState(1), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const pic = <Avatar user={b} size={48} />, level = s.team[h]
  const send = async () => { setBusy(true); setError(''); try { await hire(b.id, h, part); sound('claim'); toast('send', `Sent. ${first(b)} has three days to answer.`); onSent() } catch (e) { setError(e.message); setBusy(false) } }
  if (ready) return (
    <Sheet title={`A job for ${first(b)}`} icon={pic} onClose={onClose}>
      <Facts list={[
        ['Job', jobs.length > 1 ? <Pick label="Job" value={h} onChange={(v) => setH(Number(v))} options={jobs.map((x) => [x, TEAM[x][0]])} /> : TEAM[h][0]], ['Decides', DUTIES[h][0]],
        level > 0 && ['Takes over from', `${nameOf(s, h, s.who[h])}, level ${level}`],
      ]} />
      <Salary h={h} level={level} part={part} onChange={setPart} />
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <Btn className="w-full" snd="" disabled={busy} data-cta="world_job" onClick={send}>Send the offer</Btn>
    </Sheet>
  )
  return (
    <Sheet title={called(b)} icon={pic} sub={[...roleParts(b).map((r) => r.text), b.place].filter(Boolean).join(', ')} onClose={onClose}>
      {b.skills.length > 0 && <ul aria-label="Skills" className="flex flex-wrap gap-1.5">{b.skills.map((x) => <li key={x} className="rounded-full border border-line-strong px-3 py-1 text-sm text-soft">{x}</li>)}</ul>}
      {b.bio && <p className="whitespace-pre-line text-soft">{b.bio}</p>}
      <Facts list={[b.hours > 0 && ['Has time for', `${b.hours} hours a week`], b.runs && ['Own startup', b.runs], b.works && ['Works at', b.works]]} />
      {b.asked ? <p className="text-soft">{b.asked === 'no' ? `${first(b)} has just said no. You can ask again in a few days.` : 'Your offer is with them. They have three days to answer.'}</p> : b.works ? <p className="text-soft">Nobody has two jobs. {first(b)} is free again when this one ends.</p>
        : !jobs.length ? <p className="text-soft">You have no job open at the moment.</p> : <Btn className="w-full" onClick={() => setReady(true)}>Offer a job</Btn>}
      <Link to={`/u/${b.username}`} className="w-btn quiet !flex">See the profile</Link>
    </Sheet>
  )
}
export function Hiring({ s }) { // /world/admin/hire: every builder on startsy, whoever was here last first
  const { user } = useWorld(), [q, setQ] = useState(''), [page, setPage] = useState(0), [turn, setTurn] = useState(0), [got, setGot] = useState({}), [one, setOne] = useState(null), words = q.trim()
  const jobs = HEADS.map((_, h) => h).filter((h) => HEADS[h].from <= s.stage && !s.crew[h]), next = HEADS.findIndex((x) => x.from > s.stage)
  useEffect(() => {
    if (!user) return
    let here = true
    const t = setTimeout(() => api(`/world/builders?${new URLSearchParams({ q: words, page })}`).then((x) => here && setGot((g) => ({ more: x.more, list: page ? [...g.list, ...x.list] : x.list })), (error) => here && setGot((g) => ({ ...g, error: error.message }))), words && !page ? 300 : 0)
    return () => { here = false; clearTimeout(t) }
  }, [user, words, page, turn])
  if (!user) return <Account>Real people work with real people. Make a free account first, and your startup comes along.</Account>
  return (
    <>
      <header className="flex items-center gap-1"><Link to="/world/admin" className="-ml-2 grid size-11 place-items-center rounded-full text-muted hover:text-ink" aria-label="Back to the team"><Icon name="left" /></Link><h1 className="font-display text-lg leading-tight">Builders on startsy</h1></header>
      {jobs.length ? null : <p className="px-1 text-soft">Somebody real has every job you have.{next > 0 && ` The next one opens with ${STAGES[HEADS[next].from].name.replace(/^(.*round)$/, 'the $1')}.`}</p>}
      <label className="relative block"><Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input type="search" value={q} maxLength={60} enterKeyHint="search" placeholder="Skill, name, city or college" aria-label="Search builders" onChange={(e) => { setQ(e.target.value); setPage(0) }} className="field !rounded-full !pl-11 pr-4" /></label>
      {got.error ? <p role="alert" className="flex items-center justify-between gap-3 px-1 text-sm text-alert">{got.error}<Btn small tone="quiet" onClick={() => { setGot({}); setPage(0); setTurn(turn + 1) }}>Try again</Btn></p>
        : !got.list ? <Spinner aside />
          : !got.list.length ? <p className="px-1 text-soft">{words ? 'Nobody found. Try one word, such as a skill or a city.' : 'No builder has joined startsy yet.'}</p>
            : <ul className="w-box w-list">{got.list.map((b) => <Item key={b.id} pic={<Avatar user={b} size={44} />} name={called(b)} onOpen={() => setOne(b)} sub={<>{b.skills.length > 0 && <span className="block truncate text-soft">{b.skills.slice(0, 4).join(', ')}</span>}{b.place && <span className="block truncate">{b.place}</span>}</>} right={<>{b.asked ? <span className={`text-[0.8125rem] ${b.asked === 'no' ? 'text-muted' : 'text-gold'}`}>{b.asked === 'no' ? 'Said no' : 'Asked'}</span> : b.works && <span className="text-[0.8125rem] text-muted">Has a job</span>}<Icon name="right" size={18} className="text-muted" /></>} />)}</ul>}
      {got.more && <Btn tone="quiet" small onClick={() => setPage(page + 1)}>More builders</Btn>}
      {one && <Offer s={s} b={one} jobs={jobs} onClose={() => setOne(null)} onSent={() => { setGot((g) => ({ ...g, list: g.list.map((b) => (b.id === one.id ? { ...b, asked: 'open' } : b)) })); setOne(null) }} />}
    </>
  )
}

// ---- an offer, and the answer -----------------------------------------------------------------------------------------------------------------------------
function Answer({ a, toast, onClose }) { // to a founder who offers a job, or to a builder who would join for another salary (kind: pay)
  const { game, seat, crew } = useWorld(), navigate = useNavigate(), [other, setOther] = useState(false), [part, setPart] = useState(() => Math.min(PART[1], Math.round(a.part * 10 + 3) / 10)), [busy, setBusy] = useState(false)
  const them = a.who, pay = a.kind === 'pay', own = !pay && seat < 0 && game && !game.over && game.name, staff = own && crew ? crew.length - 1 : 0
  const say = async (how) => {
    setBusy(true)
    try { await answerJob(a, how, part) } catch (e) { toast('close', e.message); return onClose() }
    if (how === 'yes') sound('stage')
    if (how === 'pay') toast('send', `Sent. ${them.name} has three days to answer.`)
    onClose()
    if (how === 'yes' && !pay) navigate('/world')
  }
  if (other) return (
    <Sheet title="What would you join for?" onClose={onClose}>
      <Salary h={a.h} level={a.level} part={part} onChange={setPart} />
      <Btn className="w-full" disabled={busy} onClick={() => say('pay')}>Ask for this</Btn>
      <Btn tone="quiet" className="w-full" onClick={() => setOther(false)}>Back</Btn>
    </Sheet>
  )
  return (
    <Sheet title={pay ? `${them.by} would join` : `${them.name} wants you`} icon={pay ? <Avatar user={{ name: them.by }} size={48} /> : <Tile biz={them.biz} hue={them.hue} size={48} />} sub={pay ? `@${them.username}` : `by ${them.by}, ${lower(brief(them.biz))} in ${CITY[them.city].name}`} onClose={onClose}>
      <Facts list={[['Job', TEAM[a.h][0]], ['Decides', DUTIES[a.h][0]], ['Monthly salary', <Money key="m" n={monthly(a.h, a.level, a.part)} />, 'salary']]} />
      {staff > 0 ? <p className="text-soft">{staff > 1 ? `${staff} people work` : `${first(crew[1])} works`} for you at {own}. First let them go, then you can take a job.</p> : own && <Sleeps name={own} />}
      {staff > 0 ? <Btn className="w-full" onClick={() => { onClose(); navigate('/world/admin') }}>Your team</Btn> : <Btn className="w-full" snd="" disabled={busy} data-cta="world_job" onClick={() => say('yes')}>{busy ? 'One moment' : pay ? 'Agree' : 'Take the job'}</Btn>}
      <div className="flex gap-2">{!pay && !staff && <Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => setOther(true)}>Another salary</Btn>}<Btn tone="quiet" className="flex-1" disabled={busy} onClick={() => say('no')}>Not now</Btn></div>
    </Sheet>
  )
}
export const jobsIn = (asked) => asked.filter((a) => (a.kind === 'job' && a.who?.biz) || (a.kind === 'pay' && a.who)) // the questions about jobs; not of a startup that is gone
export function Jobs({ toast }) { // in the letters, and where a startup is opened
  const list = jobsIn(useWorld().asked), [at, setAt] = useState(null), one = list.find((a) => a.id === at)
  if (!list.length) return null
  return (
    <>
      <ul className="w-box on w-list">{list.map((a, i) => {
        const pay = a.kind === 'pay', them = a.who, open = () => setAt(a.id)
        return <Item key={a.id} pic={pay ? <Avatar user={{ name: them.by }} size={44} /> : <Tile biz={them.biz} hue={them.hue} />} name={pay ? `${them.by} would join` : `${them.name} wants you`} sub={<>{TEAM[a.h][0]}, <Money n={monthly(a.h, a.level, a.part)} /> a month</>} onOpen={open} right={<Btn small tone={i ? 'quiet' : ''} className="shrink-0" onClick={open}>Answer</Btn>} />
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
export function Colleague({ s, h, brings, train, onClose }) { // the real person who has a job. brings: [what, how much]; train: the button for the next level
  const p = S.crew.find((x) => x.h === h), [, part, , earned] = s.crew[h], level = s.team[h], { toast } = useOutletContext(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false)
  const go = async () => { setBusy(true); try { await endJob(p.id) } catch (e) { toast('close', e.message) } onClose() } // the frame says who has gone
  if (sure) return (
    <Sheet title={`Let ${first(p)} go?`} icon={<Real p={p} size={48} />} onClose={onClose}>
      <p className="text-soft">Somebody from the town takes over at level {Math.ceil(level * 0.8)}. {first(p)} keeps what they have earned.</p>
      <Btn tone="red" className="w-full" disabled={busy} onClick={go}>Let them go</Btn>
      <Btn tone="quiet" className="w-full" onClick={onClose}>Keep them</Btn>
    </Sheet>
  )
  return (
    <Sheet title={called(p)} icon={<Real p={p} size={48} />} sub={`${TEAM[h][0]}, level ${level}`} onClose={onClose}>
      <Figures list={[[brings[0], brings[1], '', 'text-go'], ['A month', `§${num(monthly(h, level, part))}`, 'salary'], ['Earned', `§${num(earned)}`]]} />
      <Facts list={[['Decides', DUTIES[h][0]], ['Keeps away', TEAM[h][3]]]} />
      {train}
      <div className="flex gap-2"><Link to={`/u/${p.username}`} className="w-btn quiet !flex flex-1">Profile</Link>{S.seat < 0 && <Btn tone="quiet" className="flex-1" onClick={() => setSure(true)}>Let go</Btn>}</div>
    </Sheet>
  )
}
export function Welcome({ onClose }) { // the first minute in somebody else's startup
  const { game: s, crew, seat } = useWorld(), navigate = useNavigate(), boss = first(crew[0])
  return (
    <Sheet title={`You work at ${s.name} now`} picture={<Model s={s} pay />} onClose={onClose}>
      <Facts list={[['Your job', TEAM[seat][0]], ['You decide', DUTIES[seat][0]], [`${boss} decides`, 'Everything else'], ['Monthly salary', <Money key="m" n={monthly(seat, s.team[seat], s.crew[seat][1])} />, 'salary']]} />
      <p className="text-sm text-soft">You {crew.length > 2 ? 'all' : 'both'} play the same startup and see each other's moves at once. Serving, repairs and goals are for everybody.</p>
      <Btn className="w-full" onClick={() => { onClose(); navigate(`/world/${DUTIES[seat][1]}`) }}>Start</Btn>
    </Sheet>
  )
}
const Paid = ({ x }) => <Figures list={[['Worked', many(x.days, 'day')], ['Earned', `§${num(x.earned)}`], ['Reputation', `+${num(x.rep)}`, 'reputation', 'text-gold']]} />
export function Freed({ onClose }) { // the job is over, and their own startup goes on
  const { game: s, me } = useWorld(), x = me.jobs?.at(-1)
  return (
    <Sheet title={`Back at ${s.name}`} picture={<Model s={s} />} onClose={onClose}>
      <p className="text-soft">It goes on exactly where it stopped.{x?.rep > 0 && ` What you have earned at ${x.name} makes your name bigger.`}</p>
      {x && <Paid x={x} />}
      <Btn className="w-full" onClick={onClose}>Go on</Btn>
    </Sheet>
  )
}
export function Job() { // in the settings of whoever works for somebody
  const { game: s, crew, seat, own, me } = useWorld(), { toast } = useOutletContext(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), mine = s.crew[seat]
  if (!mine) return null
  const rep = repOf((me.earned || 0) + mine[3]) - repOf(me.earned || 0), go = async () => { setBusy(true); try { await endJob() } catch (e) { toast('close', e.message); setSure(false); setBusy(false) } } // afterwards the frame leads on
  return (
    <>
      <ul className="w-box w-list"><Item pic={<Real p={crew[0]} />} name={`${TEAM[seat][0]} at ${s.name}`} sub={<><Money n={monthly(seat, s.team[seat], mine[1])} /> a month, <Money n={mine[3]} /> earned</>} right={<Btn small tone="quiet" className="shrink-0" onClick={() => setSure(true)}>Leave</Btn>} /></ul>
      {sure && (
        <Sheet title={`Leave ${s.name}?`} onClose={() => setSure(false)}>
          <p className="text-soft">{own ? `${own} goes on exactly where it stopped.` : 'Then you can open a startup of your own.'}{rep > 0 && <> What you have earned makes your name bigger: +{num(rep)} reputation<Why term="reputation" /></>}</p>
          <Btn tone="red" className="w-full" disabled={busy} data-cta="world_leave" onClick={go}>Leave the job</Btn>
          <Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Stay</Btn>
        </Sheet>
      )}
    </>
  )
}
