// Admin -> World -> Startups: everybody's startups with their true numbers, and one of them with its books. Everything on the first page of
// the control room leads here; what is shown stands in the address, so the back button works.
import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { fullDate } from '../../lib/format'
import { Avatar, ErrorState, PostSkeleton, Select, useLoad } from '../../components/ui'
import { BUSINESSES, LAYERS } from '../../../../web-backend/src/world/businesses.js'
import { CALAMITY, ISSUE, isIn, issueText, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, TRAITS, calamities, calm, clock, live, valueOf } from '../../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { ago, clockOf, many, num, pct, real } from '../../world/format'
import { Books, Days } from '../../world/pages/Finance'
import { OFFICES, TEAM, brief, chan, paperName } from '../../world/steps'
import { Card, Icon, Money, Stat, Tile } from '../../world/ui'
import { Present, SendIssue } from './WorldControl'
import { PLACES, STATES } from './worldLists'

const SORTS = { value: ['Worth the most', (x) => x.value], net: ['Earning the most', (x) => x.rev - x.spend], least: ['Earning the least', (x) => x.spend - x.rev], seen: ['Here last', (x) => Date.parse(x.seenAt)], play: ['Played the longest', (x) => x.play] }
const PAGE = 50
const all = (name) => [{ value: '', label: name }]

export default function Startups() {
  const { open } = useOutletContext(), [q, setQ] = useSearchParams(), [most, setMost] = useState(PAGE), get = (k) => q.get(k) || ''
  const put = (k, v) => { const next = new URLSearchParams(q); if (v) next.set(k, v); else next.delete(k); if (k === 'biz') next.delete('layer'); setQ(next, { replace: true }); setMost(PAGE) }
  const [state, sort] = [STATES[get('state')] || STATES[''], SORTS[get('sort')] || SORTS.value], stage = get('stage'), place = get('place') || 'all', biz = get('biz'), layer = get('layer')
  const list = open.filter((x) => state[1](x) && (!stage || x.stage === Number(stage)) && isIn(place, x.city) && (!biz || x.biz === biz) && (!layer || BUSINESSES[x.biz].layer === Number(layer))).sort((a, b) => sort[1](b) - sort[1](a))
  const kinds = [...all('Every business'), ...Object.entries(LAYERS).map(([l, L]) => ({ value: l, label: L.name })), ...Object.keys(BUSINESSES).map((b) => ({ value: b, label: brief(b) }))]
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Select small label="Which" value={get('state')} onChange={(v) => put('state', v)} options={Object.entries(STATES).map(([value, [label]]) => ({ value, label }))} />
        <Select small label="Where" value={place} onChange={(v) => put('place', v === 'all' ? '' : v)} options={PLACES} />
        <Select small label="Business" value={biz || layer} onChange={(v) => { const next = new URLSearchParams(q); next.delete('biz'); next.delete('layer'); if (v) next.set(LAYERS[v] ? 'layer' : 'biz', v); setQ(next, { replace: true }); setMost(PAGE) }} options={kinds} />
        <Select small label="Stage" value={stage} onChange={(v) => put('stage', v)} options={[...all('Every stage'), ...STAGES.map((s, i) => ({ value: String(i), label: s.name }))]} />
        <Select small label="Order" value={get('sort') || 'value'} onChange={(v) => put('sort', v === 'value' ? '' : v)} options={Object.entries(SORTS).map(([value, [label]]) => ({ value, label }))} />
        {[...q.keys()].length > 0 && <button type="button" className="btn btn-quiet !min-h-9 text-sm" onClick={() => setQ({}, { replace: true })}>Show all again</button>}
      </div>
      <p className="text-sm text-muted">{list.length === 0 ? 'No startup is like that.' : <>{many(list.length, 'startup')}, together worth <Money n={list.reduce((n, x) => n + x.value, 0)} className="text-soft" />, with <Money n={list.reduce((n, x) => n + x.rev - x.spend, 0)} className="text-soft" /> of net profit an hour.</>}</p>
      <ul className="w-box divide-y divide-line overflow-hidden empty:hidden">
        {list.slice(0, most).map((x) => {
          const net = x.rev - x.spend
          return (
            <li key={x.who.id}>
              <Link to={`/admin/world/startups/${x.who.id}`} className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-raised">
                <Tile biz={x.biz} hue={x.hue} size={40} />
                <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5"><span className="truncate">{x.name}</span>{x.bad.map((k) => <Icon key={k} name={ISSUE[k].icon} size={15} className="text-alert" alt={ISSUE[k].name} />)}</span><span className="block truncate text-[0.8125rem] text-muted">{x.who.name || x.who.username}, {CITY[x.city].name}<span className="max-sm:hidden">, {brief(x.biz)}</span></span></span>
                <span className="hidden w-32 shrink-0 text-sm text-muted sm:block"><span className="block truncate text-soft">{STAGES[x.stage].name}</span><span className="block truncate text-[0.8125rem]">{ago(Date.parse(x.seenAt))}</span></span>
                <span className="w-24 shrink-0 text-right"><Money n={x.value} className="block" /><span className={`tnum block text-[0.8125rem] ${net < 0 ? 'text-alert' : 'text-muted'}`}>{net < 0 ? '−' : '+'}{num(Math.abs(net))} an hour</span></span>
              </Link>
            </li>
          )
        })}
      </ul>
      {list.length > most && <button type="button" className="btn btn-quiet w-full" onClick={() => setMost(most + PAGE)}>Show more</button>}
    </>
  )
}

const Levels = ({ rows }) => <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-1">{rows.map(([icon, name, more]) => <li key={name} className="flex items-center gap-2.5"><Icon name={icon} size={17} className="text-muted" /><span className="shrink-0 text-soft">{name}</span><span className="tnum min-w-0 flex-1 truncate text-right text-muted">{more}</span></li>)}</ul>
export function Startup() {
  const { id } = useParams(), { data, error, loading, retry } = useLoad(`/admin/world/startup/${id}`), navigate = useNavigate(), [said, setSaid] = useState('')
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const { who, game: s, fund } = data, B = BUSINESSES[s.biz], r = calm(s), now = live(s), hit = calamities(s), c = clock(s.t)
  const rename = async () => {
    if (!window.confirm(`Take the name "${s.name}" away? The startup is called "Unnamed startup" until its founder picks a new name, and they get a notice.`)) return
    try { await api(`/admin/worlds/${id}/status`, { method: 'POST', body: { status: 'removed' } }); setSaid('The name is gone. Its founder has a notice.'); retry() } catch (e) { setSaid(e.message) }
  }
  return (
    <div className="space-y-4 px-4 py-4">
      <button type="button" className="chip" onClick={() => (window.history.state?.idx ? navigate(-1) : navigate('/admin/world/startups'))}><Icon name="left" size={16} />Back</button>
      <header className="flex flex-wrap items-center gap-3">
        <Tile biz={s.biz} hue={s.hue} size={52} />
        <div className="min-w-0 flex-1 basis-52"><h1 className="truncate font-display text-2xl leading-tight">{s.name}</h1><p className="text-sm text-muted">{brief(s.biz)} in {CITY[s.city].name}, {s.over ? (s.over.how === 'ipo' ? 'on the S Exchange' : 'sold') : STAGES[s.stage].name}. It is day {c.day}, {clockOf(c)} there.</p></div>
        <div className="flex gap-2">{who?.username && <Link to={`/world/s/${who.username}`} className="btn btn-quiet">As players see it</Link>}</div>
      </header>
      {who && <Link to={`/admin/users/${who.id}`} className="w-box flex items-center gap-3 px-4 py-3 transition-colors hover:bg-raised"><Avatar user={who} size={40} /><span className="min-w-0 flex-1"><span className="block truncate">{who.name || who.username}</span><span className="block text-[0.8125rem] text-muted">Played on {many(data.came.length, 'day')} for {real(s.tot.play)} in all, last {ago(Date.parse(data.seenAt))}</span></span><Icon name="right" size={18} className="text-muted" /></Link>}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat name="Worth" term="valuation" value={`§${num(valueOf(s))}`} />
        <Stat name="Cash" value={`§${num(s.cash)}`} />
        <Stat name="Net profit an hour" term="net" value={`${r.net < 0 ? '−' : ''}§${num(Math.abs(r.net))}`} tone={r.net < 0 ? 'text-alert' : ''} />
        <Stat name="This very hour" value={`${now.net < 0 ? '−' : ''}§${num(Math.abs(now.net))}`} tone={now.net < 0 ? 'text-alert' : ''} />
        <Stat name="Rating" term="rating" value={r.star.toFixed(1)} />
        <Stat name="Customers an hour" value={num(r.served)} />
        <Stat name="Still the founder's" term="dilution" value={pct(s.own)} />
        <Stat name="Owed to the S Bank" term="loan" value={`§${num(s.loan?.owe || 0)}`} />
      </div>
      {(s.bad.length > 0 || hit.length > 0) && (
        <Card title="Going on there">
          <ul className="space-y-2 text-sm">
            {s.bad.map((b) => <li key={b.k} className="flex items-start gap-2.5"><Icon name={ISSUE[b.k].icon} size={18} className="mt-0.5 text-alert" /><span className="text-soft">{issueText(b, s.biz).title}. {b.to > s.t ? `Over by itself in ${real(b.to - s.t)}, or once it is repaired.` : ''}</span></li>)}
            {hit.map((x) => <li key={x.id} className="flex items-start gap-2.5"><Icon name={CALAMITY[x.what].icon} size={18} className={`mt-0.5 ${CALAMITY[x.what].good ? 'text-gold' : 'text-alert'}`} /><span className="text-soft">{x.title || CALAMITY[x.what].name} in {placeName(x.at)}, {pct(x.part)} of the startup is in it.{x.eased && ' They have done something about it.'}</span></li>)}
          </ul>
        </Card>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4"><Books s={s} /><Days s={s} /></div>
        <div className="min-w-0 space-y-4">
          <Card title="What they sell"><Levels rows={B.lines.map((l, i) => [l.icon, l.name, s.line[i] ? `Level ${s.line[i]}` : 'Not yet'])} /></Card>
          <Card title="Marketing"><Levels rows={s.chan.map((n, j) => [chan(j)[2], chan(j)[0], n ? `Level ${n}${s.off.includes(j) ? ', paused' : ''}` : 'Not yet'])} /></Card>
          <Card title="Team"><Levels rows={TEAM.map(([name], h) => ['person', name, s.team[h] ? `${TRAITS[s.who[h]].name}, level ${s.team[h]}` : 'Nobody yet'])} /></Card>
          <Card title="Everything else"><Levels rows={[['pin', 'Cities', s.at.map((x) => CITY[x].name).slice(0, 3).join(', ') + (s.at.length > 3 ? ` and ${s.at.length - 3} more` : '')], ['city', 'Office', OFFICES[s.office]], ['stamp', 'Licences', s.papers.length ? s.papers.map(([k]) => paperName(s.biz, k)).slice(-1)[0] + (s.papers.length > 1 ? ` and ${s.papers.length - 1} more` : '') : 'None'], ['bolt', 'Improvements', `${s.ups.length} of 16`], ['shake', 'Funding rounds', s.rounds.length], ['umbrella', 'Insurance', s.safe ? 'Yes' : 'No'], ['heart', 'Friends in the game', data.friends], ['letter', 'Unopened letters', data.letters], ['bell', 'Earlier startups', s.me.exits.length], ['trophy', 'Badges', s.me.badges.length]]} /></Card>
        </div>
      </div>
      {fund && <Card title="Their pitch to the fund"><p className="whitespace-pre-line text-sm text-soft">“{fund.text}”</p><p className="mt-2 text-sm text-muted">{fullDate(fund.at)}. {fund.status === 'open' ? <Link to="/admin/fund" className="text-go hover:underline">It waits for your answer</Link> : fund.cash ? <>You gave <Money n={fund.cash} />.</> : fund.status === 'late' ? 'Nobody answered in time.' : 'You said no.'}{fund.note && ` You wrote: “${fund.note}”`}</p></Card>}
      {!s.over && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card title="Send them an issue"><SendIssue at={id} biz={s.biz} /></Card>
          <Card title="Send them a present"><Present id={id} name={s.name} /></Card>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn btn-danger" onClick={rename}>Take the name away</button><p role="status" className="text-sm text-muted">{said}</p></div>
    </div>
  )
}
