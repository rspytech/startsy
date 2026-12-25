// /world/j/<id> (docs/WORLD.md): one piece of work. Whoever does it plays up to three short moments, one screen each; every
// choice changes at once how good the work gets. Everybody else sees who does it, what it costs and what came out of it.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { useAuth } from '../../../lib/auth'
import { useNewDay } from '../../../lib/live'
import { track } from '../../../lib/track'
import { lookNow, many, post, rupees, when } from '../../../lib/world'
import { Avatar, ErrorState, FormError, PostSkeleton, Spinner, useLoad, useTitle } from '../../../components/ui'
import { Says } from '../../../components/Dot'
import Face from '../../../components/world/Face'
import { Mark, RowLink, Small } from '../../../components/world/parts'
import { Ask } from './StartupMoney'

const HOW = [[85, 'Outstanding work'], [70, 'Very good work'], [55, 'Good work'], [40, 'Average work'], [0, 'Rough work']]
const how = (q) => HOW.find(([least]) => q >= least)[1]

export default function Job() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: j, loading, error, retry, set } = useLoad(`/world/jobs/${id}`)
  useTitle(j?.title || 'Work')
  useNewDay(retry, `/world/jobs/${id}`)
  const [stopping, setStopping] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  if (error && !j) return <ErrorState error={error} onRetry={retry} />
  if (loading && !j) return <PostSkeleton count={2} />
  const next = j.isMine && j.status === 'working' ? j.moments.find((m) => !m.done) : null
  const take = async () => { setBusy(true); setFail(''); try { set(await post(`/world/jobs/${id}/take`)); track('click', { cta: 'world_take' }) } catch (e) { setFail(e.message) } setBusy(false) }
  const back = j.startup.id && (j.isMine || j.isBy || j.inTeam) ? `/world/s/${j.startup.id}` : '/world/team'
  return (
    <>
      <header className="flex items-center gap-1 border-b border-line py-2 pl-1.5 pr-4">
        <Link to={back} aria-label="Back" className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><ArrowLeft size={20} aria-hidden="true" /></Link>
        <Mark mark={j.startup.mark} mine={j.isBy} size={36} />
        <div className="ml-2 min-w-0"><h1 className="truncate font-display text-lg leading-tight">{j.title}</h1><p className="truncate text-sm text-muted">{j.startup.name}{j.startup.place ? `, ${j.startup.place}` : ''}</p></div>
      </header>

      {next ? <Moment key={next.n} j={j} m={next} set={set} /> : (
        <section className="border-b border-line px-4 py-5">
          {j.status === 'done' ? (
            <>
              <Says pose={{ eyes: j.quality == null || j.quality >= 55 ? 'happy' : 'n', arms: 'thumb' }} line={j.result || 'Done.'} look={lookNow()} />
              {j.quality != null && <Quality q={j.quality} />}
            </>
          ) : j.status === 'cancelled' ? <p className="text-soft">This work was stopped. What wasn't spent stayed in the company.</p>
            : j.status === 'offered' ? <><p className="text-soft">{j.line}</p><p className="mt-2 text-soft">{j.inTeam ? `On the board for builders outside the team. Whoever takes it decides how the ${rupees(j.money)} are spent and gets the fee when it is done.` : `${j.startup.name} looks for somebody who does this. You decide how the ${rupees(j.money)} are spent and play the work. The fee is yours when it is done.`}</p>{j.inTeam && !j.isBy && <p className="mt-2 text-soft">Want to do it yourself? Ask the founder to give it to you. On the team you work without a fee.</p>}</>
              : (
                <>
                  {j.isMine && <Says pose={{ eyes: 'happy', arms: 'thumb' }} line={j.moments.length ? 'You did your part. The rest takes time.' : 'It is under way. Nothing to decide here.'} look={lookNow()} />}
                  <p className={`text-ink ${j.isMine ? 'mt-4' : ''}`}>{j.daysLeft > 0 ? `${many(j.daysLeft, 'day')} to go` : 'It ends today'}{j.readyAt && <span className="text-muted">, ready {when(j.readyAt)}</span>}</p>
                  <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-raised"><span className="block h-full rounded-full bg-go" style={{ width: `${Math.max(4, 100 - (100 * Math.max(0, j.daysLeft ?? 0)) / Math.max(1, j.days))}%` }} /></span>
                  {j.quality != null && j.moments.length > 0 && <Quality q={j.quality} />}
                </>
              )}
          <div className="mt-4 space-y-3">
            <FormError>{fail}</FormError>
            {j.status === 'offered' && !j.inTeam && (user.roles?.includes('builder') ? <button type="button" className="btn btn-go w-full" disabled={busy} onClick={take}>{busy ? <Spinner label="Taking" /> : `Take it for ${rupees(j.fee)}`}</button> : <p className="text-sm text-muted">Jobs are for builders. You can add the role in <Link to="/settings" className="text-go hover:underline">Settings</Link>.</p>)}
            {(j.status !== 'offered' || j.inTeam) && <Link to={j.isMine || j.inTeam ? `/world/s/${j.startup.id}` : '/world/team'} className="btn btn-go w-full">{j.isMine || j.inTeam ? `Back to ${j.startup.name}` : 'See other jobs'}</Link>}
          </div>
        </section>
      )}

      {!next && j.moments.some((m) => m.done) && (
        <section className="border-b border-line px-4 pb-5 pt-6">
          <h2 className="font-display text-lg">What you decided</h2>
          <ol className="mt-3 space-y-4 text-sm">{j.moments.filter((m) => m.done).map((m) => <li key={m.n}><p className="text-muted">{m.name}</p><p className="text-ink">{chosenText(m)}</p><p className="text-soft">{m.said}</p></li>)}</ol>
        </section>
      )}
      {!next && (
        <dl className="px-4 pt-3 text-sm">
          {[[j.status === 'done' ? 'Spent on it' : 'To spend on it', rupees(j.money)], ...(j.fee ? [['Fee', rupees(j.fee)]] : []), ['Time', many(j.days, 'day')], ...(j.started ? [['Started', j.started]] : [])].map(([l, v]) => <div key={l} className="flex justify-between gap-4 border-b border-line py-2.5"><dt className="text-muted">{l}</dt><dd className="tnum text-ink">{v}</dd></div>)}
          {[['Given by', j.by], ['Done by', j.to]].filter(([, u]) => u).map(([l, u]) => <div key={l} className="flex items-center justify-between gap-4 border-b border-line py-2"><dt className="text-muted">{l}</dt><dd><Link to={`/u/${u.username}`} className="flex items-center gap-2 text-ink hover:underline"><Avatar user={u} size={24} />{u.name}</Link></dd></div>)}
        </dl>
      )}
      {j.startup.id && !next && !(j.isMine || j.isBy || j.inTeam) && <RowLink to={`/world/s/${j.startup.id}`} title={`See ${j.startup.name}`}>What they make and what people say</RowLink>}
      {['offered', 'working'].includes(j.status) && (j.isBy || j.isMine) && <div className="pt-4 text-center"><button type="button" className="min-h-11 px-4 text-sm text-muted hover:text-alert" onClick={() => setStopping(true)}>{j.status === 'offered' ? 'Take the job off the board' : j.isBy ? 'Stop this work' : 'Give the job back'}</button></div>}
      <Small />
      {stopping && (
        <Ask title={j.status === 'offered' ? 'Take it off the board?' : j.isBy ? 'Stop this work?' : 'Give the job back?'} onClose={() => setStopping(false)} danger label={j.status === 'offered' ? 'Take it off' : j.isBy ? 'Stop it' : 'Give it back'}
          run={async () => { await post(`/world/jobs/${id}/cancel`); navigate(back, { replace: true }) }}>
          <p className="text-soft">{j.status === 'offered' ? 'Nobody has taken it yet. The money stays in the company.' : "The days so far keep their effect. What isn't spent yet stays in the company."}{j.fee && j.status === 'working' ? ' The fee is not paid.' : ''}</p>
        </Ask>
      )}
    </>
  )
}

const chosenText = (m) => {
  if (m.type === 'show') return (m.heard || []).map((h) => h.name).join(', ') + (m.chosen[0] === 'fix' ? '. Took one more day' : '. Finished as it is')
  return m.chosen.map((c) => { const k = m.choices.find((x) => x.id === c); return k?.person ? k.person.name : k?.text }).filter(Boolean).join(', ')
}

function Quality({ q, was }) {
  return (
    <div className="mt-4">
      <p className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted">How good it gets</span><span className="tnum text-ink">{how(q)}{was != null && q !== was && <span className={q > was ? 'text-go' : 'text-alert'}> {q > was ? '+' : '−'}{Math.abs(q - was)}</span>}</span></p>
      <span aria-hidden="true" className="mt-1.5 block h-2 overflow-hidden rounded-full bg-raised"><span className="block h-full origin-left rounded-full bg-go transition-transform duration-500 ease-out" style={{ transform: `scaleX(${q / 100})` }} /></span>
    </div>
  )
}

// One moment: read, choose, press. Then what came of it, and on to the next.
function Moment({ j, m, set }) {
  const [chosen, setChosen] = useState([])
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [after, setAfter] = useState(null) // the job as it is after this moment, shown before it moves on
  const top = useRef(null)
  const step = `${m.n}${m.heard ? 'h' : ''}${m.tried ? 't' : ''}`
  useEffect(() => { setChosen([]); top.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) }, [step, after])
  const all = j.moments.length
  const at = j.moments.indexOf(m) + 1
  const toggle = (id) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : m.pick === 1 ? [id] : c.length < m.pick ? [...c, id] : [...c.slice(1), id]))
  const go = async () => {
    setBusy(true)
    setFail('')
    try {
      const d = await post(`/world/jobs/${j.id}/moment`, { n: m.n, chosen })
      const now = d.moments.find((x) => x.n === m.n)
      if (now?.done) setAfter(d)
      else set(d)
    } catch (e) { setFail(e.message) }
    setBusy(false)
  }
  if (after) {
    const now = after.moments.find((x) => x.n === m.n)
    const up = after.quality - j.quality
    const more = after.moments.find((x) => !x.done)
    return (
      <section className="px-4 py-5" aria-live="polite">
        <div ref={top} tabIndex={-1} className="outline-none"><Says pose={up >= 8 ? { eyes: 'happy', mouth: 'grin', arms: 'thumb' } : up > 0 ? { eyes: 'n' } : { eyes: 'worried' }} line={now.said} look={lookNow()} /></div>
        <Quality q={after.quality} was={j.quality} />
        <button type="button" className="btn btn-go mt-5 w-full" onClick={() => set(after)} autoFocus>{more ? 'Next' : 'Done'}</button>
      </section>
    )
  }
  return (
    <section className="px-4 py-5">
      <div className="flex items-center justify-between gap-3 text-sm text-muted"><p>{m.name}</p>{all > 1 && <p className="tnum">{at} of {all}</p>}</div>
      <h2 ref={top} tabIndex={-1} className="mt-2 font-display text-xl leading-snug outline-none">{m.type === 'angry' ? `“${m.text}”` : m.text}</h2>
      {m.person && <div className="mt-3 flex items-center gap-3"><Face who={m.person} state="left" mood="sad" size={54} /><p className="text-sm text-muted">{m.person.name}, {m.person.age}, {m.person.work}. What do you do?</p></div>}
      {m.tried && (
        <ul className="mt-4 space-y-2 text-sm">{m.tried.map((t) => <li key={t.id} className="rounded-xl border border-line-strong bg-surface px-3 py-2.5"><p className="text-ink">{t.name}</p><p className="tnum text-soft">{many(t.noticed, 'person', 'people')} noticed, <span className="text-ink">{t.remember} remember you</span></p><p className="text-muted">It reaches {['few', 'some', 'most'][t.there]} of your people.</p><span aria-hidden="true" className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full"><span className="bg-ink" style={{ width: `${(100 * t.remember) / Math.max(1, t.noticed)}%` }} /><span className="flex-1 bg-raised" /></span></li>)}</ul>
      )}
      {m.heard && <ul className="mt-4 space-y-3">{m.heard.map((h) => <li key={h.id} className="flex items-start gap-3"><Face who={h} state="met" size={44} /><span className="min-w-0"><span className="block text-ink">“{h.says}”</span><span className="block text-sm text-muted">{h.name}, {h.age}, {h.work}</span></span></li>)}</ul>}

      <div role="group" aria-label={m.pick > 1 ? `Choose ${m.pick}` : 'Choose one'} className={`mt-4 grid gap-2 ${m.type === 'show' && !m.heard ? 'grid-cols-2' : ''}`}>
        {m.choices.map((c) => {
          const on = chosen.includes(c.id)
          const cls = `relative rounded-xl border px-3 text-left transition-colors ${on ? 'border-go bg-surface' : 'border-line-strong hover:border-white/30 hover:bg-surface'}`
          const tick = on && <Check size={18} className="shrink-0 text-go" aria-hidden="true" />
          return c.person && m.type === 'show'
            ? <button key={c.id} type="button" aria-pressed={on} onClick={() => toggle(c.id)} className={`${cls} flex flex-col items-center py-3 text-center`}><Face who={c.person} state="met" size={44} /><span className="mt-1 block text-ink">{c.person.name}, {c.person.age}</span><span className="block text-sm text-muted">{c.person.work}</span>{on && <Check size={18} className="absolute right-2.5 top-2.5 text-go" aria-hidden="true" />}</button>
            : (
              <button key={c.id} type="button" aria-pressed={on} onClick={() => toggle(c.id)} className={`${cls} flex min-h-13 items-center gap-3 py-2.5`}>
                {c.person && <Face who={c.person} state={m.type === 'waiting' ? 'mine' : 'met'} size={36} />}
                <span className="min-w-0 flex-1"><span className="block text-ink">{c.person ? `“${c.says || c.text}”` : c.text}</span>{c.person && <span className="block text-sm text-muted">{c.person.name}, {c.person.age}, {c.person.work}</span>}</span>
                {tick}
              </button>
            )
        })}
      </div>
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -mx-4 mt-4 space-y-3 border-t border-line bg-night px-4 py-3 lg:bottom-0">
        <FormError>{fail}</FormError>
        {chosen.length === m.pick
          ? <button type="button" className="btn btn-go w-full" disabled={busy} onClick={go}>{busy ? <Spinner label="One moment" /> : 'Do it'}</button>
          : <p className="flex min-h-11 items-center justify-center text-sm text-muted">{m.pick === 1 ? 'Choose one' : `Choose ${m.pick - chosen.length}${chosen.length ? ' more' : ''}`}</p>}
      </div>
    </section>
  )
}
