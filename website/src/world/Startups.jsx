// startsy world: other people's startups. One line in a list, following whoever built one, and what has just happened to them.
import { VENUES } from '../../../web-backend/src/world/venues.js'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CITY } from '../../../web-backend/src/world/engine.js'
import { STAGES } from '../../../web-backend/src/world/path.js'
import { api } from '../lib/api'
import { num } from './format'
import { pathOf } from './map'
import { sound } from './sound'
import { Btn, Icon, Money, Tile } from './ui'

export const byWhom = (c) => (c.game ? 'Run by the game' : c.by ? `by ${c.by}` : STAGES[c.stage].name)
export const Row = ({ c, place, me, more = byWhom(c) }) => ( // place: its number in a ranking
  <li className={`w-item ${me && c.id.split('-')[0] === me ? '-mx-3 bg-go/10 px-3' : ''}`}>
    <Link to={pathOf(c)} onClick={() => sound('open')} className="flex min-w-0 flex-1 items-center gap-3 self-stretch">
      {place && <span className={`tnum w-5 shrink-0 text-center font-display ${place === 1 ? 'text-gold' : 'text-muted'}`}>{place}</span>}
      <Tile biz={c.biz} hue={c.hue} dark={c.game} />
      <span className="min-w-0 flex-1"><span className="block truncate font-display leading-tight">{c.name}</span><span className="mt-0.5 block truncate text-[0.8125rem] text-muted">{more}</span></span>
      <Money n={c.value} className="shrink-0 text-[0.9375rem] font-medium" />
    </Link>
  </li>
)

// Follow them, and once both follow each other the same button opens startsy's own chat.
export function Follow({ who, social, toast, className = '' }) {
  const navigate = useNavigate(), [now, setNow] = useState(social), [busy, setBusy] = useState(false)
  const press = async () => {
    setBusy(true)
    try {
      if (now.canMessage) return navigate(`/messages/${(await api('/chats/direct', { method: 'POST', body: { username: who.username } })).chat.id}`)
      setNow((await api(`/users/${who.username}/follow`, { method: 'POST' })).social)
    } catch (e) { toast('close', e.message) }
    setBusy(false)
  }
  if (now.viewerFollows && !now.canMessage) return <span className={`flex shrink-0 items-center justify-center gap-1.5 text-[0.8125rem] text-muted ${className}`}><Icon name="tick" size={16} />Following</span>
  return <Btn small tone="quiet" className={`shrink-0 ${className}`} disabled={busy} data-cta="world_follow" onClick={press}>{now.canMessage ? 'Message' : now.followsViewer ? 'Follow back' : 'Follow'}</Btn>
}

export const ending = { ipo: 'went public', broke: 'went bankrupt', fund: 'was sold to the startsy fund', bought: 'was sold to another founder', sold: 'was sold' } // how a company was over, after its name
export function newsText({ kind, name, city, what }) {
  if (kind === 'open') return `${name} has opened in ${CITY[city].name}`
  if (kind === 'stage') return `${name} has reached ${STAGES[what].name}`
  if (kind === 'raise') return `${name} has raised §${num(what)}`
  if (kind === 'city') return `${name} is in ${CITY[what].name} now`
  if (kind === 'deal') return `${name} and ${what} have a deal`
  if (kind === 'exit') return what.how === 'ipo' ? `${name} is on the S Exchange now` : what.how === 'broke' ? `${name} ${ending.broke}` : `${name} ${ending[what.how] || ending.sold} for §${num(what.value)}`
  if (kind === 'team') return `The founder of ${name} owns a ${VENUES[what].team} now`
  if (kind === 'sight') return `The founder of ${name} has ${what[1]} at the ${VENUES[what[0]].name.toLowerCase()} now`
  if (kind === 'title') return `The founder of ${name} has won the season at the ${VENUES[what].name.toLowerCase()}`
  if (kind === 'sign') return `${name} stands in large letters on the ${VENUES[what].name.toLowerCase()} now`
  return `${name} is number one in ${CITY[what].name}`
}
export const newsIcon = { open: 'shop', stage: 'flag', raise: 'bank', city: 'pin', deal: 'shake', exit: 'bell', first: 'crown', team: 'flag', sight: 'eye', title: 'trophy', sign: 'pin' }
export const latest = (...lists) => [...new Map(lists.flat().map((x) => [x.n, x])).values()].sort((a, b) => b.n - a.n) // the same news can come in two answers
