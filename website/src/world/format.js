// startsy world: numbers as India writes them, with lakh and crore. Money is in S bills; in texts the sign § stands for the small
// picture of one (ui.jsx draws it), and where no picture can be shown plain() writes the words.
import { num, three } from '../../../web-backend/src/world/money.js'
export { num }
export const small = (v) => (Math.abs(v) < 10 ? String(Math.round(v * 10) / 10) : num(Math.round(v))) // for numbers that can be 2.4
export const words = (v) => { const a = Math.abs(v); return (a < 1e5 ? num(Math.round(v)) : a < 1e7 ? `${three(a / 1e5)} lakh` : a < 1e12 ? `${three(a / 1e7)} crore` : `${three(a / 1e12)} lakh crore`) + ' S bills' }
export const plain = (text) => text.replace(/§([\d.,]+(?: (?:lakh crore|lakh|crore))?)/g, '$1 S bills')
export const pct = (v, digits = 0) => `${(v * 100).toFixed(digits)}%`
export const clockOf = ({ hour, minute }) => `${String(hour).padStart(2, '0')}:${String(Math.floor(minute)).padStart(2, '0')}`
export function real(secs) { // real time: 40 s, 12 min, 3 h 20 min, 2 days
  if (secs < 59.5) return `${Math.max(0, Math.round(secs))} s`
  const min = Math.round(secs / 60), h = Math.floor(min / 60), m = min % 60
  return min < 60 ? `${min} min` : h < 48 ? (m && h < 10 ? `${h} h ${m} min` : `${h} h`) : `${Math.floor(h / 24)} days`
}
export const ago = (at) => { const s = (Date.now() - at) / 1000; return s < 60 ? 'just now' : `${real(s).replace(/ \d+ min$/, '')} ago` }
export const lower = (name) => (/^([A-Z][A-Z0-9]|Indian|SpaceTech)/.test(name) ? name : name[0].toLowerCase() + name.slice(1)) // a name in the middle of a sentence: AI, EV and D2C stay as they are
export const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`
