// Admin -> World: the choices its pages share. Where something happens, and which startups are meant.
import { BUSINESS_IDS } from '../../../../web-backend/src/world/businesses.js'
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { REGIONS } from '../../../../web-backend/src/world/economy.js'
import { brief } from '../../world/steps'

export const up = (t) => t[0].toUpperCase() + t.slice(1)
export const PLACES = [['all', 'All of India'], ['Regions', REGIONS.map((r) => [r.id, up(r.name)])], ['Cities', [...CITIES].sort((a, b) => a.name.localeCompare(b.name)).map((c) => [c.id, c.name])]]
export const TRADES = BUSINESS_IDS.map((b) => [b, brief(b)])
export const when = (t) => new Date(t).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const quiet = (x) => Date.now() - Date.parse(x.seenAt)
export const STATES = { // what the choice is called, and who is meant
  '': ['Everybody', () => true], now: ['Playing now', (x) => quiet(x) < 3 * 60_000], back: ['Came back', (x) => x.days > 1], friend: ['Through a friend', (x) => x.friend],
  red: ['Losing money', (x) => x.spend > x.rev], issue: ['Open issue', (x) => x.bad.length > 0], loan: ['With a loan', (x) => x.loan > 0], quiet: ['Gone 3 days', (x) => quiet(x) > 3 * 864e5],
}
