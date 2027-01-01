// /world/place/<id>: one attraction of India (founder, 2027-01-01). On top it lives: the race track with every team's car on it, and the match while there is one. Below, what one can
// own there, and what to do with it: play, train, collect.
import { useEffect, useState } from 'react'
import { Link, Navigate, useOutletContext, useParams } from 'react-router-dom'
import { Spinner } from '../../components/ui'
import { CITY, purseOf } from '../../../../web-backend/src/world/engine.js'
import { BACK, PLANS, STEP, VENUES, isTeam, teamOf } from '../../../../web-backend/src/world/venues.js'
import { Account } from '../Crew'
import Duel from '../Duel'
import Night from '../Night'
import Race from '../Race'
import Sight from '../Sight'
import { num, real } from '../format'
import { sound } from '../sound'
import { S, mine as own, useWorld } from '../store'
import { useVenue, venueArt } from '../venues'
import { Bar, Btn, Figures, Fold, Icon, Money, Seg, Sheet, Why } from '../ui'

const place = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
const Shirt = ({ id, v }) => { const [a, b] = teamOf(v, id)[2]; return <i className="block h-5 w-2 shrink-0 rounded-sm" style={{ background: `linear-gradient(${a} 62%, ${b} 62%)` }} /> }
const Pic = ({ id, small, className = '' }) => <img src={venueArt(`car-${id}${small ? '-s' : ''}`)} alt="" loading="lazy" width="1400" height="700" className={`w-full object-contain ${className}`} />

function Pickings({ v, x, act, toast }) { // no team yet: all of them, the ones one can buy first
  const [open, setOpen] = useState(null), [name, setName] = useState(''), [busy, setBusy] = useState(false), purse = purseOf(own()), V = VENUES[v], list = x.table.map((t) => ({ ...t, price: teamOf(v, t.id)[4] })).sort((a, b) => !!a.owned - !!b.owned || a.price - b.price), t = open && list.find((y) => y.id === open)
  const buy = async () => { setBusy(true); try { await act('buy', t.id, ...(name.trim().length > 1 ? [name.trim()] : [])); sound('stage'); toast(V.icon, `${name.trim() || t.name} is yours.`); setOpen(null); document.querySelector('.w-mid')?.scrollTo({ top: 0 }) } catch (e) { sound('no'); toast('close', e.message) } finally { setBusy(false) } }
  return (
    <>
      <div className="flex items-end justify-between gap-3 px-1"><div><h1 className="font-display text-xl leading-tight">Buy a {V.team}</h1><p className="text-sm text-soft">{V.say}</p></div>{S.user && <p className="shrink-0 text-right text-[0.8125rem] text-muted">You have<Money n={purse} className="block text-sm text-ink" /></p>}</div>
      {!S.user && <Account>Owning something here needs an account. It is free, and your startup comes along.</Account>}
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">{list.map((y) => (
        <li key={y.id} className="min-w-0"><button type="button" disabled={y.owned} onClick={() => { sound('open'); setName(''); setOpen(y.id) }} className="w-box flex h-full w-full flex-col px-3 pb-2.5 pt-1 text-left disabled:opacity-70">
          <Pic id={y.id} small className={V.kind === 'race' ? '' : 'h-28 py-1'} /><span className="block truncate font-display leading-tight">{y.name}</span>
          <span className="mt-0.5 flex items-center justify-between gap-2 text-[0.8125rem]">{y.owned ? <span className="truncate text-muted">{y.username ? `@${y.username}` : 'Taken'}</span> : <Money n={y.price} className={y.price > purse ? 'text-muted' : 'text-go'} />}<span className="tnum flex items-center gap-1 text-muted"><Icon name="bolt" size={14} />{y.power}</span></span>
        </button></li>
      ))}</ul>
      {t && (
        <Sheet title={t.name} sub={`Strength ${t.power} of 100`} onClose={() => setOpen(null)} picture={<div className="bg-night px-3 pt-3"><Pic id={t.id} className="mx-auto max-h-[34svh]" /></div>}>
          {S.user ? <>
            <label className="block text-sm text-soft">Its name<input value={name} maxLength={24} placeholder={t.name} onChange={(e) => setName(e.target.value)} className="field mt-1.5" /></label>
            {purse < t.price ? <><Bar k={purse / t.price} /><p className="text-center text-soft"><Money n={t.price - purse} className="font-medium text-ink" /> more to go</p></> : <Btn className="w-full" snd="" disabled={busy} data-cta="world_team" onClick={buy}><span>Buy for <Money n={t.price} /></span></Btn>}
            <p className="text-sm text-muted">From your own money. Sold again, it brings {BACK * 100}% back.</p>
          </> : <Account>Owning something here needs an account. It is free, and your startup comes along.</Account>}
        </Sheet>
      )}
    </>
  )
}
function Order({ v, x, order, rows, moving }) { // who is where: the first three, and you
  const gap = Object.fromEntries(rows), at = order.indexOf(x.mine.team), show = order.map((id, i) => [id, i]).filter(([, i]) => i < 3 || i === at || (at < 3 && i < 4)), name = Object.fromEntries(x.table.map((t) => [t.id, t.name]))
  return <ol className="w-box divide-y divide-line px-3" aria-label="The order now">{show.map(([id, i]) => <li key={id} className={`flex min-h-10 items-center gap-3 text-sm ${i === at ? 'font-medium text-go' : ''}`}><span className="tnum w-5 text-center font-display">{i + 1}</span><Shirt id={id} v={v} /><span className="min-w-0 flex-1 truncate">{name[id]}</span><span className="tnum text-muted">{!moving && (VENUES[v].kind === 'night' ? `${Math.max(20, Math.round(98 - gap[id] * 2))}% full` : gap[id] ? `+${gap[id].toFixed(1)} s` : 'Leads')}</span></li>)}</ol>
}
function Score({ x, m, race, done, moving }) { // a match of two: how it stands, and in cricket what is still missing
  const was = race.rows[race.part], is = race.rows[race.part + 1], foe = m.play?.foeName || race.foeName, cricket = !is.score, target = race.target, k = moving ? done : 99
  const score = cricket ? [Math.round(was.runs + (is.runs - was.runs) * Math.min(1, k / 6)), was.out + Math.floor((is.out - was.out) * Math.min(1, k / 6))] : is.when.slice(0, k).reduce((s, [, side]) => s.map((n, i) => n + (i === side ? 1 : 0)), was.score), left = target - score[0], balls = Math.max(0, 120 - race.part * 30 - Math.round(Math.min(1, k / 6) * 30))
  const side = (id, name, right) => <span className={`flex min-w-0 flex-1 items-center gap-2 ${right ? 'flex-row-reverse text-right' : ''}`}><Shirt id={id} v={x.id} /><span className="truncate text-sm">{name}</span></span>
  return (
    <section className="w-box px-4 py-3" aria-live="polite" aria-label="The score">
      <div className="flex items-center gap-3">{side(m.team, m.name)}<span className="tnum shrink-0 font-display text-2xl">{cricket ? `${score[0]}/${score[1]}` : `${score[0]} : ${score[1]}`}</span>{side(race.foe, foe, true)}</div>
      {cricket && <p className="mt-1 text-center text-sm text-soft">{left > 0 ? balls ? `${left} runs to win, ${balls} balls left` : `${left} runs short` : 'Target reached'}</p>}
    </section>
  )
}
function Garage({ v, m, act, toast }) { // what makes it stronger, the cheapest first to see
  const [busy, setBusy] = useState(false), purse = purseOf(own()), costs = m.costs.filter(Boolean), best = Math.min(...costs)
  const up = async (i) => { setBusy(true); try { await act('up', i); sound('buy') } catch (e) { sound('no'); toast('close', e.message) } finally { setBusy(false) } }
  return (
    <section className="w-box px-3.5 py-3">
      <h2 className="flex items-center justify-between font-display text-[1.0625rem]"><span>Make it stronger<Why term="strength" /></span><span className="tnum text-go">{m.power}</span></h2>
      <ul className="mt-1 divide-y divide-line">{VENUES[v].parts.map((name, i) => (
        <li key={name} className="flex min-h-14 items-center gap-3"><span className="min-w-0 flex-1"><span className="mb-1.5 flex justify-between text-sm"><span>{name}</span><span className="tnum text-muted">{m.skills[i]}</span></span><Bar k={m.skills[i] / 100} thin /></span>
          {m.costs[i] ? <Btn small snd="" tone={m.costs[i] === best && best <= purse ? '' : 'quiet'} className="w-28 shrink-0" disabled={busy || m.costs[i] > purse} aria-label={`${name}, ${STEP} better: ${num(m.costs[i])} S bills`} onClick={() => up(i)}><Money n={m.costs[i]} /></Btn> : <span className="w-28 text-center text-sm text-gold">The best</span>}</li>
      ))}</ul>
    </section>
  )
}
function Sign({ x, busy, go, toast }) { // one's company's name on it, for a week (src/world/art.js)
  const s = x.sign, purse = purseOf(own()), at = s.ends && `${real((s.ends - Date.now()) / 1000)} left`
  return (
    <Fold name={<>Naming rights<Why term="sign" /></>} right={s.name ? at : 'Free'}>
      {s.name ? <p className="text-sm text-soft">{s.mine ? 'Your company, for everybody to read.' : `${s.name} is up there. It is free again after that.`}</p> : <>
        <p className="text-sm text-soft">{S.game ? `${S.game.name} in large letters, here and on the map of India, for seven days.` : 'You need a company of your own for that.'}</p>
        {S.user && S.game && <Btn tone="quiet" className="mt-3 w-full" snd="" disabled={busy || purse < s.price} onClick={async () => { if (await go('sign')) { sound('stage'); toast('pin', 'Your name is up there.') } }}><span>{purse < s.price ? <><Money n={s.price - purse} /> more to go</> : <>Pay <Money n={s.price} /></>}</span></Btn>}
      </>}
    </Fold>
  )
}
function Season({ v, x }) {
  return (
    <Fold name={<>This season<Why term="season" /></>} right={`${real((x.ends - Date.now()) / 1000)} left`}>
      <ol className="-mt-1 divide-y divide-line">{x.table.map((t, i) => { const line = <><span className={`tnum w-5 text-center font-display ${i ? 'text-muted' : 'text-gold'}`}>{i + 1}</span><Shirt id={t.id} v={v} /><span className="min-w-0 flex-1"><span className={`block truncate ${t.mine ? 'text-go' : ''}`}>{t.name}</span>{t.username && !t.mine && <span className="block truncate text-[0.8125rem] text-muted">@{t.username}</span>}</span><span className="tnum">{t.points}</span></>, c = 'flex min-h-11 items-center gap-3 text-sm'; return <li key={t.id}>{t.username && !t.mine ? <Link to={`/world/s/${t.username}`} className={`${c} hover:text-go`}>{line}</Link> : <span className={c}>{line}</span>}</li> })}</ol>
    </Fold>
  )
}

export default function Place() {
  const { id: v } = useParams()
  return !VENUES[v] ? <Navigate to="/world/life" replace /> : isTeam(v) ? <Team v={v} /> : <Sight v={v} />
}
function Team({ v }) {
  const V = VENUES[v], { toast, open: tell } = useOutletContext(), { x, act, error } = useVenue(v), m = x?.mine
  useWorld()
  const [plan, setPlan] = useState('steady'), [run, setRun] = useState(null), [moving, setMoving] = useState(false), [order, setOrder] = useState(null), [end, setEnd] = useState(null), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), [name, setName] = useState(null), [done, setDone] = useState(0)
  const play = m?.play, race = run || (play && { ...play, started: false }), solo = V.solo, night = V.kind === 'night', Alive = night ? Night : Race
  useEffect(() => { if (x?.last) { const { place: n, prize } = x.last; toast(n === 1 ? 'trophy' : 'flag', n === 1 ? `Champions of the season. §${num(prize)} for you.` : `Last season you came ${place(n)}.`) } }, [x?.last, toast])
  const go = async (...what) => { setBusy(true); try { return await act(...what) } catch (e) { sound('no'); toast('close', e.message) } finally { setBusy(false) } return null }
  const begin = async () => { const r = await go('start', plan); if (r) { sound('open'); setEnd(null); setDone(0); setMoving(true); setRun({ ...r.mine.play, started: true }); document.querySelector('.w-mid')?.scrollTo({ top: 0, behavior: 'smooth' }) } }
  const answer = async (n) => { const r = await go('answer', n); if (r) { const p = r.done || r.mine.play; sound(p.came[1] > 0 ? 'claim' : 'no'); toast(p.came[1] > 0 ? 'up' : 'down', p.came[0]); setDone(0); setMoving(true); setRun({ ...p, started: true, done: r.done }) } }
  const over = () => { setMoving(false); if (run?.done) { setEnd(run.done); sound(run.done.place < (solo ? 3 : 1) ? 'stage' : 'open') } }
  const leave = () => { setEnd(null); setRun(null); setOrder(null) }
  const collect = async () => { const r = await go('collect'); if (r) { sound(r.got > 0 ? 'claim' : 'no'); toast('bill', r.got > 0 ? `§${num(r.got)} on your own account.` : `You paid §${num(-r.got)} for wages and bills.`) } }
  const sell = async () => { const r = await go('sell'); if (r) { setSure(false); sound('claim'); toast('bill', `Sold for §${num(r.got)}.`) } }
  const rename = async () => { if (await go('name', name.trim())) setName(null) }
  const ask = race && !moving && !run?.done && play?.ask, rest = m && m.ready < 1 ? (1 - m.ready) * 4 * 3600 : 0
  const chips = <>
    <p className="w-chip absolute left-2 top-2 text-ink"><Icon name="pin" size={16} />{x?.sign?.name && <span className="max-w-28 truncate text-gold">{x.sign.name}</span>}{V.name}{!x?.sign?.name && `, ${CITY[V.city].name}`}</p>
    {race && moving && <p className="w-chip absolute bottom-2 left-2 text-ink">{run.part ? `Part ${run.part + 1} of 4` : night ? 'Doors open' : V.kind === 'race' ? 'Lights out' : 'It begins'}</p>}
  </>
  return (
    <>
      {solo ? <Alive kind={V.kind} cars={V.teams.map((t) => t[0])} me={m?.team} race={race} onOrder={setOrder} onEnd={over} label={night ? `The six casinos of ${CITY[V.city].name} on the beach in the evening` : `${V.name} in ${CITY[V.city].name}, with all ${V.teams.length} teams`}>{chips}</Alive>
        : <Duel sport={v} me={m?.team} foe={race?.foe || m?.foe?.id} race={race} onScore={setDone} onEnd={over} label={`${V.name} in ${CITY[V.city].name}, with two teams on the grass`}>{chips}</Duel>}
      <main className="w-page">
        {!x && (error ? <p className="px-1 text-soft">{error}</p> : <div className="grid place-items-center py-8"><Spinner aside /></div>)}
        {x && !m && <Pickings v={v} x={x} act={act} toast={toast} />}
        {m && race && <>
          {!solo && <Score x={x} m={m} race={race} done={done} moving={moving} />}
          {ask && <section className="w-box on space-y-3 px-4 py-3.5"><p className="font-display text-lg leading-snug">{ask.what}</p><div className="grid gap-2">{ask.answers.map((text, i) => <Btn key={text} tone="quiet" snd="" className="w-full" disabled={busy} onClick={() => answer(i)}>{text}</Btn>)}</div></section>}
          {solo && !ask && !end && <p className="px-1 text-center text-soft" aria-live="polite">{order ? `You are ${place(order.indexOf(m.team) + 1)}` : night ? 'The first guests are here' : V.kind === 'race' ? 'On the grid' : 'Everybody is ready'}</p>}
          {solo && <Order v={v} x={x} moving={moving} order={(moving && order) || race.rows[Math.min(race.rows.length - 1, race.part + 1)].map((r) => r[0])} rows={race.rows[Math.min(race.rows.length - 1, race.part + 1)]} />}
        </>}
        {m && !race && <>
          <section className="w-box shrink-0 px-4 pb-3.5 pt-1">
            <Pic id={m.team} className="mx-auto max-h-36" />
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h1 className="truncate font-display text-xl leading-tight">{m.name}</h1><p className="text-[0.8125rem] text-muted">{m.played ? `${m.wins} of ${m.played} ${V.matches} won` : `No ${V.match} yet`}{m.titles ? `, ${m.titles} ${m.titles > 1 ? 'titles' : 'title'}` : ''}</p></div><button type="button" className="w-icon shrink-0" aria-label="Another name" onClick={() => setName(m.name)}><Icon name="pen" size={18} /></button></div>
            {m.foe && <p className="mt-3 flex items-center gap-2 text-sm"><span className="text-muted">Next</span><Shirt id={m.foe.id} v={v} /><span className="min-w-0 truncate">{m.foe.name}</span><span className={`tnum ml-auto flex items-center gap-1 ${m.foe.power > m.power ? 'text-alert' : 'text-go'}`}><Icon name="bolt" size={14} />{m.foe.power}</span></p>}
            <div className="mt-3 flex gap-2"><Seg label="How do you play?" value={plan} onChange={setPlan} options={night ? [['attack', 'Loud'], ['steady', 'Calm']] : PLANS} className="w-36 shrink-0" /><Btn className="flex-1" snd="" disabled={busy || rest > 0} data-cta="world_race" onClick={begin}>{rest ? `Ready in ${real(rest)}` : `${V.win}`}</Btn></div>
          </section>
          <Figures list={[['Form', `${Math.round(m.form * 100)}%`, 'form', m.form < 0.3 ? 'text-alert' : ''], ['Points', String(x.table.find((t) => t.mine)?.points ?? 0), 'season'], ['A day', `${m.day < 0 ? '−' : '+'}§${num(Math.abs(m.day))}`, 'teamday', m.day < 0 ? 'text-alert' : 'text-go']]} />
          <section className="w-box flex items-center justify-between gap-3 px-4 py-3"><p className="min-w-0 text-sm text-muted">{m.till < 0 ? 'To pay' : 'Earned so far'}<Money n={Math.abs(m.till)} className={`block font-display text-xl ${m.till < 0 ? 'text-alert' : 'text-ink'}`} /></p><Btn tone="quiet" snd="" disabled={busy || !m.till} onClick={collect}>{m.till < 0 ? 'Pay' : 'Collect'}</Btn></section>
          <Garage v={v} m={m} act={act} toast={toast} />
        </>}
        {x && !race && <Season v={v} x={x} />}
        {x?.sign && !race && <Sign x={x} busy={busy} go={go} toast={toast} />}
        {m && !race && <Btn tone="quiet" disabled={busy} onClick={() => setSure(true)}><span>Sell for <Money n={m.worth * BACK} /></span></Btn>}
      </main>
      {end && <Sheet title={night && end.place < 3 ? ['The fullest house', 'Second fullest', 'Third fullest'][end.place] : !end.place ? 'You have won' : solo ? `${place(end.place + 1)} place` : end.place === 1 ? 'A draw' : 'Lost this time'} sub={solo ? `${m.name}, ${V.name}` : `Against ${end.foeName}${end.target ? `, ${end.rows.at(-1).runs} for ${end.rows.at(-1).out}, target ${end.target}` : `, ${end.rows.at(-1).score.join(' : ')}`}`} onClose={leave} picture={<div className="bg-night px-3 pt-3"><Pic id={m.team} className="mx-auto max-h-[30svh]" /></div>}>
        <Figures list={[['Prize', `§${num(end.prize)}`, 'prize', end.prize ? 'text-go' : ''], ['Points', `+${end.points}`, 'season'], ['Form', `${Math.round(m.form * 100)}%`, 'form']]} />
        <Btn className="w-full" onClick={leave}>{night ? 'Back to the house' : V.kind === 'race' ? 'Back to the garage' : 'Back to the team'}</Btn>
        {S.user && S.game && end.place < (solo ? 3 : 1) && <Btn tone="quiet" className="w-full" onClick={() => { leave(); tell({ tell: { what: 'race', v, team: m.team, name: m.name, place: end.place + 1, prize: end.prize } }) }}><Icon name="share" size={18} />Post on startsy</Btn>}
      </Sheet>}
      {sure && <Sheet title={`Sell ${m.name}?`} onClose={() => setSure(false)}><p className="text-soft">You get {BACK * 100}% of what it is worth. Its points and everything you have put into it go with it.</p><Btn tone="red" className="w-full" snd="" disabled={busy} onClick={sell}><span>Sell for <Money n={m.worth * BACK} /></span></Btn><Btn tone="quiet" className="w-full" onClick={() => setSure(false)}>Keep it</Btn></Sheet>}
      {name !== null && <Sheet title="Another name" onClose={() => setName(null)}><input value={name} maxLength={24} aria-label={`Name of your ${V.team}`} onChange={(e) => setName(e.target.value)} className="field" /><Btn className="w-full" disabled={busy || name.trim().length < 2} onClick={rename}>Save</Btn></Sheet>}
    </>
  )
}
