// startsy world: what something brings or costs you, in a few words, always said the same way: surprises, issues, calamities, deals, letters.
import { CITY, worthOf } from '../../../web-backend/src/world/engine.js'
import { thing } from '../../../web-backend/src/world/life.js'
import { num, real } from './format'

const KIND = { all: 'Everything', want: 'Customers', cap: 'Capacity', cogs: 'COGS', bills: 'Bills' }
export const change = (k, m) => (k === 'star' ? `${m > 0 ? '+' : '−'}${Math.round(Math.abs(m) * 10) / 10} stars` : `${KIND[k]} ${m >= 2 ? `×${Math.round(m * 10) / 10}` : `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`}`)
export const helps = ([k, m]) => (k === 'cogs' || k === 'bills' ? m < 1 : k === 'star' ? m > 0 : m > 1)
export const good = (d) => (d[0] === 'boost' ? helps([d[1], d[2]]) : d[0] !== 'secs' || d[1] > 0)
export function effect(d, s) {
  if (d[0] === 'secs') return `${d[1] < 0 ? '−' : '+'}§${num(worthOf(s, Math.abs(d[1])))}`
  if (d[0] === 'cash' || d[0] === 'fund' || d[0] === 'round') return `+§${num(d[1])}`
  if (d[0] === 'back') return `+§${num(d[1])}`
  if (d[0] === 'purse') return d[1] < 0 ? `−§${num(-d[1])} from your own account` : `+§${num(d[1])} to your own account`
  if (d[0] === 'paid') return `+§${num(d[1])} to your own account, less income tax`
  if (d[0] === 'thing') return `${thing(d[1][0]).name} in ${CITY[d[1][1]].name}`
  if (d[0] === 'stake') return `${Math.round(d[2] * 1000) / 10}% of the company for §${num(d[3])}`
  if (d[0] === 'sold') return `+§${num(d[1])}, shared by everybody who owns a part`
  if (d[0] === 'firm') return !d[5] ? 'A company of your own to run' : `+§${num(d[5] * 0.35)} an hour, after its own people are paid`
  if (d[0] === 'boost') return `${change(d[1], d[2])} for ${real(d[3])}`
  if (d[0] === 'friend') return '5% better at everything, for good'
  return ''
}
export const effects = (list, s) => (list || []).map((d) => effect(d, s)).filter(Boolean)
