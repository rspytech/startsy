// Admin -> World: the choices its pages share. Where something happens, and which startups are meant.
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { REGIONS } from '../../../../web-backend/src/world/economy.js'

export const PLACES = [{ value: 'all', label: 'All of India' }, ...REGIONS.map((r) => ({ value: r.id, label: r.name[0].toUpperCase() + r.name.slice(1) })), ...[...CITIES].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.id, label: c.name }))]
export const when = (t) => new Date(t).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const quiet = (x) => Date.now() - Date.parse(x.seenAt)
export const STATES = { // what the choice is called, and who is meant
  '': ['Everybody', () => true], now: ['Playing now', (x) => quiet(x) < 3 * 60_000], back: ['Came back another day', (x) => x.days > 1], friend: ['Through a friend', (x) => x.friend],
  red: ['Losing money', (x) => x.spend > x.rev], issue: ['With an open issue', (x) => x.bad.length > 0], loan: ['With a loan', (x) => x.loan > 0], quiet: ['Gone for 3 days', (x) => quiet(x) > 3 * 864e5],
}
