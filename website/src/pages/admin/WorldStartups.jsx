// Admin -> World -> Startups: everybody's startups with their true numbers, and one of them with its books. Everything on the Live page
// leads here; what is shown stands in the address, so the back button works.
import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { fullDate } from '../../lib/format'
import { Avatar, ErrorState, PostSkeleton, useLoad } from '../../components/ui'
import { BUSINESSES, LAYERS } from '../../../../web-backend/src/world/businesses.js'
import { CALAMITY, ISSUE, isIn, issueText, placeName } from '../../../../web-backend/src/world/economy.js'
import { CITY, calamities, calm, clock, fortune, live, personOf, purseOf, shares, valueOf, vested } from '../../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../../web-backend/src/world/path.js'
import { ago, clockOf, lower, many, num, pct, real } from '../../world/format'
import { Slide } from '../../world/Deck'
import { Books, Days } from '../../world/pages/Finance'
import { ending } from '../../world/Startups'
import { DUTIES, OFFICES, TEAM, brief, chan, paperName } from '../../world/steps'
import { Btn, Figures, Fold, Icon, Item, Money, Pick, Say, Seg, Sheet, Tile } from '../../world/ui'
import { answered } from './Fund'
import { Issue, Present } from './WorldControl'
import { PLACES, STATES, TRADES, up } from './worldLists'

const SORTS = { value: ['Worth the most', (x) => x.value], net: ['Earning the most', (x) => x.rev - x.spend], least: ['Earning the least', (x) => x.spend - x.rev], seen: ['Here last', (x) => Date.parse(x.seenAt)], play: ['Played the longest', (x) => x.play] }
const PAGE = 50
const signed = (v) => `${v < 0 ? '−' : '+'}§${num(Math.abs(v))}`

export default function Startups() {
  const { open } = useOutletContext(), [q, setQ] = useSearchParams(), [most, setMost] = useState(PAGE), [filter, setFilter] = useState(false), get = (k) => q.get(k) || ''
  const put = (k, v) => { const next = new URLSearchParams(q); if (k === 'biz') next.delete('layer'); if (v) next.set(LAYERS[v] && k === 'biz' ? 'layer' : k, v); else next.delete(k); if (k === 'biz' && LAYERS[v]) next.delete('biz'); setQ(next, { replace: true }); setMost(PAGE) }
  const state = STATES[get('state')] || STATES[''], sort = SORTS[get('sort')] || SORTS.value, stage = get('stage'), place = get('place'), biz = get('biz'), layer = get('layer')
  const list = open.filter((x) => state[1](x) && (!stage || x.stage === Number(stage)) && isIn(place || 'all', x.city) && (!biz || x.biz === biz) && (!layer || BUSINESSES[x.biz].layer === Number(layer))).sort((a, b) => sort[1](b) - sort[1](a))
  const on = [['state', get('state') && state[0]], ['place', place && up(placeName(place))], ['biz', biz && brief(biz)], ['layer', layer && LAYERS[layer]?.name], ['stage', stage && STAGES[stage]?.name]].filter(([, name]) => name)
  const row = (label, k, value, options) => <div className="flex min-h-11 items-center justify-between gap-3"><span className="text-sm text-soft">{label}</span><Pick label={label} value={value} onChange={(v) => put(k, v)} options={options} className="max-w-52" /></div>
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0"><span className="block font-display text-lg leading-tight">{many(list.length, 'startup')}</span><span className="text-[0.8125rem] text-muted">Worth <Money n={list.reduce((n, x) => n + x.value, 0)} /></span></p>
        <Btn small tone="quiet" onClick={() => setFilter(true)}><Icon name="filter" size={16} />Filter{on.length > 0 && <span className="tnum text-go">{on.length}</span>}</Btn>
      </div>
      {on.length > 0 && <div className="flex flex-wrap gap-1.5">{on.map(([k, name]) => <button key={k} type="button" className="chip" onClick={() => put(k, '')}>{name}<Icon name="close" size={14} alt="Take this filter away" /></button>)}</div>}
      {list.length > 0 && <ul className="w-box w-list">{list.slice(0, most).map((x) => <Item key={x.who.id} pic={<Tile biz={x.biz} hue={x.hue} />} name={<span className="flex items-center gap-1.5"><span className="truncate">{x.name}</span>{x.bad.map((k) => <Icon key={k} name={ISSUE[k].icon} size={15} className="text-alert" alt={ISSUE[k].name} />)}</span>} sub={<span className="block truncate">{x.who.name || x.who.username}{x.works ? ` works at ${x.works}, this one sleeps` : `, ${CITY[x.city].name}`}</span>} to={`/admin/world/startups/${x.who.id}`} right={<span className="shrink-0 text-right"><Money n={x.value} className="block" /><span className="block text-[0.8125rem] text-muted">{STAGES[x.stage].name}</span></span>} />)}</ul>}
      {list.length > most && <Btn tone="quiet" className="w-full" onClick={() => setMost(most + PAGE)}>Show more</Btn>}
      {filter && (
        <Sheet title="Filter" onClose={() => setFilter(false)}>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Which">{Object.entries(STATES).map(([k, [name]]) => <button key={k} type="button" className="chip" aria-pressed={k === get('state')} onClick={() => put('state', k)}>{name}</button>)}</div>
          <div className="space-y-1">
            {row('Where', 'place', place || 'all', PLACES)}
            {row('Business', 'biz', biz || layer, [['', 'Every business'], ['Groups', Object.entries(LAYERS).map(([l, L]) => [l, L.name])], ['Businesses', TRADES]])}
            {row('Stage', 'stage', stage, [['', 'Every stage'], ...STAGES.map((s, i) => [String(i), s.name])])}
            {row('Order', 'sort', get('sort') || 'value', Object.entries(SORTS).map(([k, [name]]) => [k, name]))}
          </div>
          <Btn className="w-full" onClick={() => setFilter(false)}>Show {many(list.length, 'startup')}</Btn>
          {[...q.keys()].length > 0 && <Btn tone="quiet" className="w-full" onClick={() => setQ({}, { replace: true })}>Clear all</Btn>}
        </Sheet>
      )}
    </>
  )
}

const Levels = ({ rows }) => <ul className="space-y-2.5 text-sm">{rows.map(([icon, name, more]) => <li key={name} className="flex items-center gap-2.5"><Icon name={icon} size={17} className="text-muted" /><span className="shrink-0 text-soft">{name}</span><span className="tnum line-clamp-2 min-w-0 flex-1 text-right text-muted">{more}</span></li>)}</ul>
export function Startup() {
  const { id } = useParams(), { data, error, loading, retry } = useLoad(`/admin/world/startup/${id}`), navigate = useNavigate(), [q, setQ] = useSearchParams(), [open, setOpen] = useState(''), [said, setSaid] = useState('')
  if (loading) return <PostSkeleton count={3} />
  if (error) return <ErrorState error={error} onRetry={retry} />
  const { who, crew, game: s, fund } = data, B = BUSINESSES[s.biz], r = calm(s), now = live(s), hit = calamities(s), c = clock(s.t), part = q.get('part') || '', close = () => setOpen(''), done = (text) => { setSaid(text); close() }, more = <Icon name="right" size={18} className="text-muted" />
  const nameless = async () => { try { await api(`/admin/worlds/${id}/status`, { method: 'POST', body: { status: 'removed' } }); done('The name is gone. Its founder has a notice.'); retry() } catch (e) { done(e.message) } }
  return (
    <div className="space-y-4 px-4 pb-8 pt-2">
      <button type="button" className="chip" onClick={() => (window.history.state?.idx ? navigate(-1) : navigate('/admin/world/startups'))}><Icon name="left" size={16} />Back</button>
      <header className="flex items-center gap-3">
        <Tile biz={s.biz} hue={s.hue} size={52} />
        <div className="min-w-0 flex-1"><h2 className="truncate font-display text-2xl leading-tight">{s.name}</h2><p className="text-sm text-muted">{brief(s.biz)}, {CITY[s.city].name}, {s.over ? (ending[s.over.how] || ending.sold) : STAGES[s.stage].name}</p></div>
        <Btn small onClick={() => setOpen('act')}>Actions</Btn>
      </header>
      <p role="status" className="flex items-center gap-2 text-sm text-go empty:hidden">{said && <><Icon name="tick" size={18} />{said}</>}</p>
      <Seg label="What to look at" className="max-w-lg" value={part} onChange={(v) => setQ(v ? { part: v } : {}, { replace: true })} options={[['', 'Overview'], ['books', 'Books'], ['company', 'Company']]} />
      {part === '' && (
        <>
          <Figures list={[['Worth', `§${num(valueOf(s))}`, 'valuation'], ['Cash', `§${num(s.cash)}`], ['Hourly profit', signed(r.net), 'net', r.net < 0 ? 'text-alert' : 'text-go']]} />
          {(s.bad.length > 0 || hit.length > 0) && (
            <ul className="w-box w-list">
              {s.bad.map((b) => <Item key={b.k} pic={<Icon name={ISSUE[b.k].icon} className="text-alert" />} name={issueText(b, s.biz).title} sub={b.to > s.t ? `Over by itself in ${real(b.to - s.t)}` : 'Being repaired'} />)}
              {hit.map((x) => <Item key={x.id} pic={<Icon name={CALAMITY[x.what].icon} className={CALAMITY[x.what].good ? 'text-gold' : 'text-alert'} />} name={`${x.title || CALAMITY[x.what].name} in ${placeName(x.at)}`} sub={`${pct(x.part)} of the startup is in it${x.eased ? ', they have eased it' : ''}`} />)}
            </ul>
          )}
          {who && <ul className="w-box w-list"><Item pic={<Avatar user={who} size={44} />} name={who.name || who.username} sub={`Played ${real(s.tot.play)} on ${many(data.came.length, 'day')}, last ${ago(Date.parse(data.seenAt))}`} to={`/admin/users/${who.id}`} right={more} />{crew.map((p) => <Item key={p.id} pic={<Avatar user={p} size={44} />} name={p.name || p.username} sub={`Co-founder, runs ${lower(DUTIES[p.h][0])}, owns ${pct(s.crew[p.h][2], 1)}, ${pct(vested(s, p.h), 1)} for good`} to={`/admin/users/${p.id}`} right={more} />)}</ul>}
          {fund && <ul className="w-box w-list"><Item icon="bank" dark name="Asked the startsy fund" sub={answered(fund)} onOpen={() => setOpen('fund')} right={more} /></ul>}
          <Fold name="More numbers"><Levels rows={[['clock', 'It is there', `Day ${c.day}, ${clockOf(c)}`], ['up', 'Profit this very hour', signed(now.net).replace('§', '')], ['star', 'Rating', r.star.toFixed(1)], ['people', 'Customers an hour', num(r.served)], ['chart', "Still the founder's", pct(s.own)], ['bank', 'Owed to the S Bank', num(s.loan?.owe || 0)], ['safe', 'On their own account', num(purseOf(s.me))], ['crown', 'Net worth', num(fortune(s))], ['car', 'Things they own', (s.me.things || []).length]]} /></Fold>
        </>
      )}
      {part === 'books' && <div className="grid items-start gap-4 lg:grid-cols-2"><div className="min-w-0 space-y-3"><Books s={s} /></div><Days s={s} /></div>}
      {part === 'company' && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <Fold name="Products" right={`${s.line.filter(Boolean).length} of 6`} open><Levels rows={B.lines.map((l, i) => [l.icon, l.name, s.line[i] ? `Level ${s.line[i]}` : 'Not yet'])} /></Fold>
          <Fold name="Marketing" right={`${s.chan.filter(Boolean).length} of 8`}><Levels rows={s.chan.map((n, j) => [chan(j)[2], chan(j)[0], n ? `Level ${n}${s.off.includes(j) ? ', paused' : ''}` : 'Not yet'])} /></Fold>
          <Fold name="Team" right={`${s.team.filter(Boolean).length} of 5`}><Levels rows={TEAM.map(([name], h) => ['person', name, s.team[h] ? s.crew[h] ? `Co-founder, level ${s.team[h]}` : `Level ${s.team[h]}, ${personOf(s, h).skills[0]} of 5` : 'Nobody yet'])} /></Fold>
          <Fold name="Everything else"><Levels rows={[['pin', 'Cities', s.at.map((x) => CITY[x].name).slice(0, 3).join(', ') + (s.at.length > 3 ? ` and ${s.at.length - 3} more` : '')], ['people', 'Market share', shares(s).slice(0, 2).map((x) => `${pct(x.share)} in ${CITY[x.city].name}`).join(', ') || 'No rivals'], ['city', 'Office', OFFICES[s.office]], ['stamp', 'Licences', s.papers.length ? s.papers.map(([k]) => paperName(s.biz, k)).slice(-1)[0] + (s.papers.length > 1 ? ` and ${s.papers.length - 1} more` : '') : 'None'], ['bolt', 'Improvements', `${s.ups.length} of 16`], ['shake', 'Funding rounds', s.rounds.length], ['umbrella', 'Insurance', s.safe ? 'Yes' : 'No'], ['heart', 'Friends in the game', data.friends], ['letter', 'Unopened letters', data.letters], ['bell', 'Earlier startups', s.me.exits.length], ['trophy', 'Badges', s.me.badges.length]]} /></Fold>
        </div>
      )}
      {open === 'act' && (
        <Sheet title={s.name} sub="What do you want to do?" onClose={close}>
          <ul className="-my-2">
            {who?.username && <Item icon="eye" dark name="See it as players do" to={`/world/s/${who.username}`} right={more} />}
            {!s.over && <Item icon="wrench" dark name="Send an issue" onOpen={() => setOpen('issue')} right={more} />}
            {!s.over && <Item icon="gift" dark name="Send a present" onOpen={() => setOpen('present')} right={more} />}
            <Item icon="pen" dark name="Take the name away" onOpen={() => setOpen('name')} right={more} />
          </ul>
        </Sheet>
      )}
      {open === 'issue' && <Issue only={id} biz={s.biz} onClose={close} onDone={done} />}
      {open === 'present' && <Present id={id} name={s.name} onClose={close} onDone={done} />}
      {open === 'name' && <Sheet title={`Take "${s.name}" away?`} onClose={close}><p className="text-soft">It is called "Unnamed startup" until its founder picks a new name. They get a notice.</p><Btn tone="red" className="w-full" onClick={nameless}>Take the name away</Btn><Btn tone="quiet" className="w-full" onClick={close}>Keep it</Btn></Sheet>}
      {open === 'fund' && <Sheet title="Asked the startsy fund" sub={fullDate(fund.at)} onClose={close}><p className="text-soft"><Say>{answered(fund)}</Say></p>{fund.show?.map((d, k) => <Slide key={k} data={d} hue={s.hue} />)}{(fund.show ? fund.note : fund.text) && <p className="whitespace-pre-line text-soft">“{fund.show ? fund.note : fund.text}”</p>}{(fund.words || (!fund.show && fund.note)) && <p className="whitespace-pre-line border-t border-line pt-3 text-soft">You wrote: “{fund.words || fund.note}”</p>}{fund.status === 'open' && <Link to="/admin/world/fund" className="w-btn !flex w-full">Answer</Link>}</Sheet>}
    </div>
  )
}
