// startsy world: numbers as India writes them, with lakh and crore. Money is in S bills; in texts the sign § stands for the small
// picture of one (ui.jsx draws it), and where no picture can be shown plain() writes the words.
const three = (v) => (v >= 100 ? Math.round(v).toLocaleString('en-IN') : v >= 10 ? String(Math.floor(v * 10) / 10) : String(Math.floor(v * 100) / 100))
export function num(v) {
  const a = Math.abs(v), sign = v < 0 ? '−' : ''
  if (a < 1e5) return sign + Math.floor(a).toLocaleString('en-IN')
  if (a < 1e7) return `${sign}${three(a / 1e5)}\u00a0L` // never a new line between a number and its unit
  if (a < 1e12) return `${sign}${three(a / 1e7)}\u00a0Cr`
  if (a < 1e17) return `${sign}${three(a / 1e12)}\u00a0L\u00a0Cr`
  return `${sign}${(a / 1e12).toExponential(2).replace('e+', 'e')}\u00a0L\u00a0Cr`
}
export const small = (v) => (Math.abs(v) < 10 ? String(Math.round(v * 10) / 10) : num(Math.round(v))) // for numbers that can be 2.4
export const words = (v) => { const a = Math.abs(v); return (a < 1e5 ? num(Math.round(v)) : a < 1e7 ? `${three(a / 1e5)} lakh` : a < 1e12 ? `${three(a / 1e7)} crore` : `${three(a / 1e12)} lakh crore`) + ' S bills' }
export const plain = (text) => text.replace(/§([\d.,]+(?: (?:lakh crore|lakh|crore))?)/g, '$1 S bills')
export const pct = (v, digits = 0) => `${(v * 100).toFixed(digits)}%`
export const clockOf = ({ hour, minute }) => `${String(hour).padStart(2, '0')}:${String(Math.floor(minute)).padStart(2, '0')}`
export function real(secs) { // real time: 40 s, 12 min, 3 h 20 min, 2 days
  if (secs < 60) return `${Math.max(0, Math.round(secs))} s`
  if (secs < 3600) return `${Math.round(secs / 60)} min`
  if (secs < 172_800) { const h = Math.floor(secs / 3600), m = Math.round((secs % 3600) / 60); return m && h < 10 ? `${h} h ${m} min` : `${h} h` }
  return `${Math.floor(secs / 86_400)} days`
}
export const ago = (at) => { const s = (Date.now() - at) / 1000; return s < 60 ? 'just now' : `${real(s).replace(/ \d+ min$/, '')} ago` }
export const lower = (name) => (/^([A-Z][A-Z0-9]|Indian|SpaceTech)/.test(name) ? name : name[0].toLowerCase() + name.slice(1)) // a name in the middle of a sentence: AI, EV and D2C stay as they are
export const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`
