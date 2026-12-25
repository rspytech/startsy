// /world/s/<id> (docs/WORLD.md): one startup. Its team sees what to do next, how it goes, why people say no, the money, the
// team and the notebook (?tab=). Everybody else sees what it does, who runs it and what people say. After it closed: its last page.
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { useLive, useNewDay } from '../../../lib/live'
import { forget, inWords, lasts, lookNow, many, nextMove, post, rupees } from '../../../lib/world'
import { Avatar, ErrorState, Field, FormError, PostSkeleton, Spinner, useLoad, useTitle } from '../../../components/ui'
import { MoreMenu, reportContent } from '../../../components/PostCard'
import { Says } from '../../../components/Dot'
import Face from '../../../components/world/Face'
import PersonSheet from '../../../components/world/PersonSheet'
import Sheet from '../../../components/world/Sheet'
import { Mark, RowLink, Section, Small, Steps, Street, Trend } from '../../../components/world/parts'
import Moves from './Moves'
import Money, { PriceSheet } from './StartupMoney'
import Team from './StartupTeam'

const TABS = [['', 'Overview'], ['money', 'Money'], ['team', 'Team'], ['notebook', 'Notebook']]

export default function Startup() {
  const { id } = useParams()
  const { data: s, loading, error, retry, set } = useLoad(`/world/startups/${id}`)
  useTitle(s?.name || 'Startup')
  useNewDay(retry, `/world/startups/${id}`)
  useLive('notification', retry) // somebody said yes to a seat, a deal, money
  const [params, setParams] = useSearchParams()
  const { state: came } = useLocation()
  const [sheet, setSheet] = useState(came?.move ? { what: 'move', kind: came.move } : null)
  useEffect(forget, [])
  if (error && !s) return <ErrorState error={error} onRetry={retry} />
  if (loading && !s) return <PostSkeleton count={3} />
  const tab = params.get('tab') || ''
  const act = async (path, body) => { const d = await post(`/world/startups/${id}/${path}`, body); set({ ...s, ...d }); return d }
  const person = (x) => setSheet({ what: 'person', id: x })
  const shared = { s, act, open: setSheet, reload: retry }
  return (
    <>
      <header className="border-b border-line px-4 pt-4">
        <div className="flex items-center gap-3">
          <Mark mark={s.mark} mine={s.isTeam && s.status === 'open'} size={48} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl leading-tight">{s.name}</h1>
            <p className="truncate text-sm text-muted">{s.status === 'closed' ? `Closed on ${s.closed}` : [s.online ? 'All of India' : s.places.map((p) => p.name).join(', '), s.launched ? `open since ${s.launched}` : 'not open yet'].join(' · ')}</p>
          </div>
          {!s.isFounder && <MoreMenu onReport={() => reportContent('world', s.id)} />}
        </div>
        {s.full && s.status === 'open' ? (
          <nav aria-label={s.name} className="-mx-4 mt-3 flex overflow-x-auto px-1.5 [scrollbar-width:none] sm:px-2">
            {TABS.map(([key, label]) => (
              <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => { setParams(key ? { tab: key } : {}, { replace: true }); window.scrollTo({ top: 0 }) }}
                className={`shrink-0 border-b-2 px-2.5 py-2.5 text-sm sm:px-3 ${tab === key ? 'border-go text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>
            ))}
            {s.chatId && <Link to={`/messages/${s.chatId}`} className="flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-2.5 py-2.5 text-sm text-muted hover:text-ink sm:px-3"><MessageCircle size={15} aria-hidden="true" className="max-sm:hidden" />Chat</Link>}
          </nav>
        ) : <div className="pb-4 pt-3"><p className="text-soft">{s.line}</p>{(s.listed || s.twist) && <p className="mt-0.5 text-sm text-muted">{[s.listed, s.twist].filter(Boolean).join(' · ')}</p>}</div>}
      </header>

      {s.status === 'closed' ? <Closed s={s} />
        : !s.full ? <Visitor s={s} set={set} onPerson={person} />
          : tab === 'money' ? <Money {...shared} />
            : tab === 'team' ? <Team {...shared} />
              : tab === 'notebook' ? <Notebook s={s} onPerson={person} />
                : <Overview {...shared} onPerson={person} />}
      <Small />

      {sheet?.what === 'person' && <PersonSheet id={sheet.id} onClose={() => setSheet(null)} />}
      {sheet?.what === 'price' && <PriceSheet s={s} act={act} onClose={() => setSheet(null)} />}
      {sheet?.what === 'move' && s.full && <Moves s={s} act={act} kind={sheet.kind} hands={sheet.hands} onPrice={() => setSheet({ what: 'price' })} onClose={() => setSheet(null)} />}
    </>
  )
}

// What I would do now: one sentence, one green button.
const LABEL = { price: 'Look at the price', tell: 'Tell people', build: 'Build it better' }
function advice(s) {
  const f = s.full
  const mine = f.jobs.find((j) => j.status === 'working' && j.isMine)
  if (mine) return { pose: { eyes: 'determined', arms: 'hips' }, line: `You are on it: ${mine.title}. ${mine.ends > 0 ? `${many(mine.ends, 'day')} to go.` : 'It ends today.'}`, to: `/world/j/${mine.id}`, label: mine.todo ? 'Go on with it' : 'See how it goes' }
  if (!s.isFounder) return { pose: { eyes: 'n', arms: 'wave' }, line: 'Nothing for you right now. The founder hands out the work, and the chat is a good place to ask.', ...(s.chatId ? { to: `/messages/${s.chatId}`, label: 'Open the team chat' } : {}) }
  const { move, why } = nextMove(s)
  if (move === 'launch') return { pose: { eyes: 'happy', arms: 'wave' }, line: `It is ${f.made.word.toLowerCase()}. Real customers teach you more than another month of building.`, launch: true, label: 'Open to customers' }
  if (!s.launched) return f.made.step < 1
    ? { pose: { eyes: 'determined', arms: 'hips' }, line: 'There is a sign on the door and nothing behind it. Build a first version.', move, label: 'Build a first version' }
    : { pose: { eyes: 'determined', arms: 'hips' }, line: 'It works, and it is rough. People look once and remember what they saw, so build a little more before you open.', move, label: 'Build it better' }
  if (f.daysLeft != null && f.daysLeft < 45) return { pose: { eyes: 'worried', sweat: true }, line: `The money lasts ${many(f.daysLeft, 'more day')}. Sell more, spend less, or ask for money.`, tab: 'money', label: 'Look at the money' }
  if (!why) return { pose: { eyes: 'n', arms: 'point' }, move, label: LABEL[move], line: move === 'build' ? 'They heard of you, and now they think about it. Use the time and make it better.' : f.jobs.some((j) => j.kind === 'tell') ? 'People forget a new name within two weeks. Time to be heard again.' : 'You are open, and hardly anybody knows. Tell people.' }
  const m = f.moves.find((x) => x.kind === move)
  return { pose: { eyes: 'n', arms: 'point' }, line: `${why.left ? 'Most who left say' : 'The most common no'}: ${why.text.toLowerCase()}. ${m?.line || 'It is either too dear for what it does, or it does too little.'}`, move, label: LABEL[move] || m.name }
}

function Overview({ s, act, open, onPerson }) {
  const navigate = useNavigate()
  const [, setParams] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [all, setAll] = useState(false)
  const f = s.full
  const a = advice(s)
  const answer = (move) => open(move === 'price' ? { what: 'price' } : { what: 'move', kind: move })
  const go = async () => {
    if (a.to) return navigate(a.to)
    if (a.tab) return setParams({ tab: a.tab }, { replace: true })
    if (!a.launch) return answer(a.move)
    launch()
  }
  const launch = async () => {
    setBusy(true)
    setFail('')
    try { await act('launch'); navigate(`/world?town=${s.baseId}`, { state: { opened: true } }) } catch (e) { setFail(e.message); setBusy(false) }
  }
  const working = f.jobs.filter((j) => ['working', 'offered'].includes(j.status))
  const lately = f.jobs.filter((j) => j.status === 'done' && j.result).slice(0, 3)
  const most = Math.max(1, ...f.whys.map((w) => w.n))
  const whys = all ? f.whys : f.whys.slice(0, 3)
  return (
    <>
      <section aria-label="What next" className="border-b border-line px-4 pb-5 pt-4">
        <Says pose={a.pose} line={a.line} look={lookNow()} />
        <div className="mt-3 space-y-3">
          <FormError>{fail}</FormError>
          {a.label && <button type="button" className="btn btn-go w-full" disabled={busy} onClick={go} data-cta={a.launch ? 'world_launch' : undefined}>{busy ? <Spinner label="Opening" /> : a.label}</button>}
          {s.isFounder && (
            <div className="flex gap-2">
              {!s.launched && f.made.step === 1 && <button type="button" className="btn btn-quiet flex-1" disabled={busy} onClick={launch} data-cta="world_launch">Open now</button>}
              <button type="button" className="btn btn-quiet flex-1" onClick={() => open({ what: 'move' })}>Do something else</button>
            </div>
          )}
        </div>
      </section>

      {working.length > 0 && (
        <Section title="Under way">
          <ul className="mt-1">{working.map((j) => <li key={j.id}><RowLink to={`/world/j/${j.id}`} title={j.title}>{j.status === 'offered' ? `Waiting for somebody. Fee ${rupees(j.fee)}` : `${j.isMine ? 'You' : j.helper ? 'Your helper' : j.who?.name || 'Somebody'} · ${j.ends > 0 ? `${many(j.ends, 'day')} to go` : 'ends today'}`}</RowLink></li>)}</ul>
        </Section>
      )}

      <Section title="How it goes">
        <dl className="mt-2 px-4 text-sm">
          {[
            ['Customers', <span key="c" className="tnum">{s.customers.toLocaleString('en-IN')}{s.happy ? <span className="text-muted">, {s.happy.toLowerCase()}</span> : ''}</span>],
            ['Money', <span key="m" className="tnum">{inWords(f.cash)}<span className={f.daysLeft != null && f.daysLeft < 45 ? 'text-alert' : 'text-muted'}>{f.daysLeft != null ? `, lasts ${lasts(f.daysLeft)}` : s.launched ? ', and growing' : ''}</span></span>],
            ['What you make', <><Steps n={f.made.step} of={5} />{f.made.word}</>],
            ['Service', <><Steps n={f.service.step} of={4} />{f.service.word}</>],
            ['Trust', <><Steps n={f.trust.step} of={4} />{f.trust.word}</>],
            ...(s.customers ? [['Room', <span key="r" className={f.load > 0.95 ? 'text-alert' : ''}>{f.load > 0.95 ? 'Full. New customers are turned away' : `${Math.round(f.load * 100)}% full`}</span>]] : []),
          ].map(([l, v]) => <div key={l} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0"><dt className="text-muted">{l}</dt><dd className="flex items-center gap-2 text-right text-ink">{v}</dd></div>)}
        </dl>
        {f.past.length > 1 && f.past.some((p) => p.customers) && <Trend rows={f.past} />}
        {s.customers > 0 && <p className="px-4 pt-3 text-sm text-muted">Everybody in the world stands for others like them: one who buys counts as about {f.each} customers.</p>}
      </Section>

      {s.launched && (
        <Section title="Why people say no" right={<span className="text-sm text-muted">last 30 days</span>}>
          {f.whys.length === 0 ? <p className="px-4 pt-2 text-sm text-muted">Nobody has said no yet. That is because nobody has heard of you.</p> : (
            <ul className="mt-2 space-y-5 px-4 pt-1">
              {whys.map((w) => (
                <li key={w.why}>
                  <p className="flex items-baseline justify-between gap-3 text-ink">{w.text}<span className="tnum text-sm text-muted">{w.left ? `${w.n} left` : w.n}</span></p>
                  <span aria-hidden="true" className="mt-1.5 block h-1.5 rounded-full bg-raised"><span className={`block h-full rounded-full ${w.left ? 'bg-alert' : 'bg-[#8a8f8f]'}`} style={{ width: `${Math.max(3, (100 * w.n) / most)}%` }} /></span>
                  {w.quotes[0] && (
                    <button type="button" onClick={() => onPerson(w.quotes[0].id)} className="mt-2 block w-full text-left text-sm text-soft hover:text-ink">“{w.quotes[0].says}” <span className="text-muted">{w.quotes[0].name}, {w.quotes[0].place}</span></button>
                  )}
                  {s.isFounder && (w.move === 'price' || f.moves.some((m) => m.kind === w.move)) && <button type="button" onClick={() => answer(w.move)} className="mt-1 min-h-9 text-sm text-go hover:underline">{w.move === 'price' ? 'Change the price' : f.moves.find((m) => m.kind === w.move)?.name}</button>}
                </li>
              ))}
            </ul>
          )}
          {f.whys.length > 3 && !all && <button type="button" onClick={() => setAll(true)} className="mt-2 min-h-11 px-4 text-sm text-muted hover:text-ink">Show the other {f.whys.length - 3}</button>}
        </Section>
      )}

      {lately.length > 0 && (
        <Section title="Done lately">
          <ul className="mt-2 space-y-3 px-4 text-sm">{lately.map((j) => <li key={j.id}><Link to={`/world/j/${j.id}`} className="text-ink hover:underline">{j.title}</Link><p className="text-muted">{j.result}</p></li>)}</ul>
        </Section>
      )}
      <Voices s={s} onPerson={onPerson} />
    </>
  )
}

const Voices = ({ s, onPerson }) => (
  <Section title="What people say">
    <Street lines={s.voices.map((v, i) => ({ ...v, id: `${i}${v.text}` })).slice(0, 5)} onPerson={onPerson} empty={s.launched ? 'Nobody talks about it yet.' : 'People talk once it is open.'} />
  </Section>
)

const Person = ({ user, children }) => (
  <Link to={`/u/${user.username}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface">
    <Avatar user={user} size={36} />
    <span className="min-w-0"><span className="block truncate text-ink">{user.name}</span><span className="block truncate text-sm text-muted">{children}</span></span>
  </Link>
)

function Visitor({ s, set, onPerson }) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <section className="border-b border-line px-4 py-4">
        <dl className="text-sm">
          {[['Customers', <span key="c" className="tnum">{s.customers.toLocaleString('en-IN')}{s.happy ? <span className="text-muted">, {s.happy.toLowerCase()}</span> : ''}</span>], ['Price', <span key="p" className="tnum">{rupees(s.price)}</span>], ['Helps people to', s.needs.map((n) => n.helps).join(', ')], ...(s.employs ? [['People it gave work', <span key="e" className="tnum">{s.employs}</span>]] : []), ...(s.gives ? [['Sells to startups', s.gives.name.toLowerCase()]] : [])]
            .map(([l, v]) => <div key={l} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><dt className="shrink-0 text-muted">{l}</dt><dd className="text-right text-ink">{v}</dd></div>)}
        </dl>
        {s.asked ? <p className="mt-3 text-sm text-soft">You asked to join. They have three days to answer.</p>
          : s.canJoin && <button type="button" className="btn btn-go mt-3 w-full" onClick={() => setAsking(true)}>Ask to join the team</button>}
      </section>
      <Section title="Who runs it">
        <div className="mt-1">
          <Person user={s.founder}>Founder, since {s.opened}</Person>
          {s.team.map((t) => <Person key={t.user.id} user={t.user}>{t.title}, since {t.since}</Person>)}
        </div>
      </Section>
      {s.staff.length > 0 && <Section title="Who works there"><ul className="mt-3 flex flex-wrap gap-2 px-4">{s.staff.map((x) => <li key={x.id}><button type="button" onClick={() => onPerson(x.id)} className="flex flex-col items-center text-xs text-muted hover:text-ink"><Face who={x} state="met" size={36} />{x.name}</button></li>)}</ul></Section>}
      <Voices s={s} onPerson={onPerson} />
      <RowLink to={`/world?town=${s.baseId}`} title={`Visit ${s.online ? 'the town it started in' : s.places[0].name}`}>See the shop and talk to people there</RowLink>
      {asking && <Join s={s} onClose={() => setAsking(false)} onDone={() => { set({ ...s, asked: true }); setAsking(false) }} />}
    </>
  )
}

function Join({ s, onClose, onDone }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const send = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFail('')
    try { await post(`/world/startups/${s.id}/join`, { text }); onDone() } catch (err) { setFail(err.message); setBusy(false) }
  }
  return (
    <Sheet title={`Join ${s.name}`} onClose={onClose}>
      <form onSubmit={send} className="space-y-4">
        <Field label="What could you do for them?" as="textarea" rows={3} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} hint={`${s.founder.name} answers with a seat: a title, pay in game money and shares.`} />
        <FormError>{fail}</FormError>
        <button className="btn btn-go w-full" disabled={busy}>{busy ? <Spinner label="Sending" /> : 'Ask to join'}</button>
      </form>
    </Sheet>
  )
}

function Notebook({ s, onPerson }) {
  const { data, loading, error, retry } = useLoad(`/world/startups/${s.id}/notebook`)
  if (error && !data) return <ErrorState error={error} onRetry={retry} />
  if (loading && !data) return <PostSkeleton count={2} />
  const ask = <RowLink to={`/world?town=${s.baseId}`} title={s.online ? 'Talk to people' : `Talk to people in ${s.places[0].name}`}>Tap somebody in the town and ask. Six new people a day</RowLink>
  if (!data.talks.length) return <><p className="px-4 pb-2 pt-6 text-soft">Everything people tell you lands here: what they need, what they can spare, where they hear about new things. The notebook is empty.</p>{ask}</>
  return (
    <>
      {data.often.length > 0 && <Section title="Heard more than once"><ul className="mt-2 px-4 text-sm">{data.often.map((o) => <li key={o.text} className="flex justify-between gap-3 border-b border-line py-2 text-soft last:border-0">{o.text}<span className="tnum shrink-0 text-muted">{o.n} of {data.of}</span></li>)}</ul></Section>}
      <Section title="Whom you talked to" right={<span className="tnum text-sm text-muted">{data.talks.length}</span>}>
        <ul className="mt-2">
          {data.talks.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => onPerson(t.who.id)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface">
                <Face who={t.who} state="met" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="flex justify-between gap-3"><span className="truncate text-ink">{t.who.name}, {t.who.age}, {t.who.work}</span><span className="shrink-0 text-muted">{t.date}</span></span>
                  {t.facts.map((f, i) => <span key={i} className="block text-soft">{f.text}</span>)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
      {ask}
    </>
  )
}

function Closed({ s }) {
  const f = s.final
  return (
    <>
      <section className="border-b border-line px-4 py-5">
        <p className="text-soft">{f.why === 'money' ? 'The money ran out.' : f.why === 'founder' ? `${s.isFounder ? 'You' : s.founder.name} closed it.` : 'It has closed.'} It ran from {s.opened} to {s.closed}{f.customers ? `, and had ${many(f.customers, 'customer')} at its best` : ', and never found a customer'}.</p>
        {f.lines.length > 0 && (
          <dl className="mt-4 text-sm">{f.lines.map((l) => <div key={l.label} className="border-b border-line py-2.5 last:border-0"><dt className="text-muted">{l.label}</dt><dd className={`mt-0.5 text-base ${l.label === 'Try next time' ? 'text-go' : 'text-ink'}`}>{l.text}</dd></div>)}</dl>
        )}
        {s.isFounder && <Link to="/world" className="btn btn-go mt-4 w-full">Back to the world</Link>}
      </section>
      {f.past?.length > 1 && <Section title="From start to end"><Trend rows={f.past} /></Section>}
      <Section title="Who built it"><div className="mt-1"><Person user={s.founder}>Founder</Person>{s.team.map((t) => <Person key={t.user.id} user={t.user}>{t.title}</Person>)}</div></Section>
      <Voices s={{ ...s, launched: true }} onPerson={() => {}} />
    </>
  )
}
