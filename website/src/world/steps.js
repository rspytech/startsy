// startsy world: what a goal is called and where it is reached, who works for a startup, what can be bought. One place, so that the strip
// under the picture, the road of ten stages, Dot and the celebrations always say the same.
import { BUSINESSES, brief } from '../../../web-backend/src/world/businesses.js'
import { CITY, advice, goalOf } from '../../../web-backend/src/world/engine.js'
import { BACK, CHANNELS, HEADS, PARTNER, PRICES, UPGRADES } from '../../../web-backend/src/world/numbers.js'
import { PAPERS, ROUNDS, STAGES } from '../../../web-backend/src/world/path.js'
import { lower, num, real } from './format'
import { can } from './store'

export const CHANS = { // in the order of CHANNELS
  posters: ['Posters and flyers', 'On every wall and lamp post on the way to you', 'posters'],
  social: ['Social media', 'Reels, stories and a page people follow', 'social'],
  seminars: ['Seminars', 'You explain it live, in colleges and halls', 'seminars'],
  search: ['Search ads', 'The first answer when somebody looks for it', 'search'],
  creators: ['Creators', 'People with followers try it on camera', 'creators'],
  press: ['Press and TV', 'Page three first, then the evening news', 'press'],
  hoardings: ['Hoardings', 'Twelve metres wide, over the busiest crossing', 'hoardings'],
  cricket: ['Cricket sponsorship', 'Your name on the boundary rope and the shirt', 'cricket'],
}
export const chan = (j) => CHANS[CHANNELS[j].id]
export { brief }
export const listed = (ids) => ids.map((b) => lower(brief(b))).join(', ').replace(/, ([^,]*)$/, ' and $1')
const round = (v, by) => Math.round(v * by) / by
export const TEAM = [ // in the order of HEADS: what they are called, what they are for, what they bring (n: headDoes in engine.js), which issues they keep away, and what their craft is
  ['Serves customers without you', (n) => `+${round(3 * n, 10)}% capacity`, 'power cuts, theft and fire', 'Speed'],
  ['Gets more out of every campaign', (n) => `+${round(3 * n, 10)}% customers`, 'false rumours', 'Ideas'],
  ['Keeps salaries, rent and marketing down', (n) => `−${round(Math.min(25, n), 10)}% bills`, 'lost suppliers, tax notices and lawsuits', 'Numbers'],
  ['Makes people rate you higher', (n) => `+${round(Math.min(0.5, 0.02 * n), 100)} stars`, 'breakdowns, bad batches and leaks', 'Taste'],
  ['Looks after customers and your team', (n) => `+${round(Math.min(15, 0.6 * n), 10)}% come back`, 'strikes and poaching', 'Kindness'],
].map((x, h) => [HEADS[h].name, ...x])
export const DUTIES = [['Products and new cities', 'product'], ['Channels and campaigns', 'marketing'], ['Licences and insurance', 'admin/licences'], ['Quality and price', 'product/quality'], ['The team and the office', 'admin']] // what a co-founder in that department decides about (engine.js: DUTY), and where
const NAMES = 'Aarav Aditi Akash Ananya Arjun Bhavna Chetan Deepa Devika Farhan Gauri Harsh Imran Isha Jaya Kabir Kavya Lakshmi Manish Meera Mohit Nandini Naveen Neha Nikhil Pooja Pranav Priya Rahul Rekha Ritu Rohan Sahil Sana Sanjay Shreya Simran Sneha Suresh Tanvi Tara Uday Varun Vidya Vikram Yash Zara Zoya'.split(' ')
export const nameOf = (s, h) => NAMES[s.staff[h][4] % NAMES.length] // who has the job
export const faceOf = (s, h) => 101 + (s.staff[h]?.[4] ?? h * 13) // how they look (art/iso.js: person)
export const workerOf = (s, h) => (s.crew[h] ? 'Your co-founder' : s.staff[h] ? nameOf(s, h) : TEAM[h][0])
// What went wrong in a company that is bankrupt (engine.js: leaks), and what to do better: [what, next time].
export function lessonOf(s, { id, hour, i }) {
  const sum = `§${num(hour || 0)} an hour`
  return {
    empty: () => [`Places nobody needed cost ${sum}.`, 'build when people leave the line, not before.'],
    ads: () => [`${chan(i)[0]} cost ${sum} more than it brought.`, 'look at what one customer costs.'],
    team: () => [`${workerOf(s, i)} cost ${sum} more than they brought.`, 'let a bad hire go early.'],
    price: () => [`The price was wrong by ${sum}.`, 'try another one and watch the profit.'],
    loan: () => [`The loan cost ${sum}.`, 'borrow for something that pays it back.'],
    trouble: () => [`Issues took ${sum}.`, 'fix them while they are small.'],
    spent: () => [`New things for ${sum} in two days.`, 'keep eight hours of bills in the bank.'],
  }[id]?.() || ['The bills were higher than the sales.', '']
}
export const OFFICES = ['A corner at home', 'A garage', 'A co-working desk', 'A floor of your own', 'An office building', 'A campus', 'Headquarters'] // in the order of OFFICE
export const paperName = (biz, k) => PAPERS[k].name || BUSINESSES[biz].paper[0]
export const paperBy = (biz, k) => PAPERS[k].by || BUSINESSES[biz].paper[1]
export const paperWhat = (biz, k) => PAPERS[k].what || BUSINESSES[biz].paper[2]

const HOW = { // why somebody wants to reach a goal, said by Dot
  tap: 'Everybody starts behind their own counter. Every tap serves one customer.',
  line: 'A higher level serves more people an hour, and some levels double everything.',
  chan: 'People can only buy what they have heard of. Every level brings more of them, and costs more every hour.',
  net: 'What stays after every cost. Sell more, or stop paying for what brings little.',
  star: 'Happy people come back and tell others. Improvements under Quality lift your rating.',
  round: 'The startsy fund gives you money for a part of the company. You say how big that part is, and what the money is for.',
  cities: 'Every city brings new customers. Each branch costs more than the one before.',
  value: 'What somebody would pay for the whole company. It grows with your profit.',
}
// One goal: { icon, text, page, spot, now, k, how, why } . page: '' is World; spot: what lights up there; now: how far it is; k: 0 to 1; how: what Dot says about it; why: for its small i
export function goal(s, g) {
  const G = goalOf(s, g), { kind, v, have, need, done } = G, B = BUSINESSES[s.biz], out = (icon, text, page, spot, now, why, how = HOW[kind]) => ({ ...G, icon, text, page, spot, now: done ? 'Done' : now, k: Math.min(1, have / need), why, how })
  if (kind === 'tap') return out('hand', `Serve ${v} people by hand`, '', 'serve', `${num(have)} of ${v}`)
  if (kind === 'line') { const L = B.lines[v[0]]; return out(L.icon, v[1] === 1 ? `Start selling: ${L.name}` : `${L.name} to level ${v[1]}`, 'product', `line-${v[0]}`, v[1] === 1 ? 'Not yet' : `Level ${have}`) }
  if (kind === 'chan') { const C = chan(v[0]); return out(C[2], v[1] === 1 ? `Start: ${C[0]}` : `${C[0]} to level ${v[1]}`, 'marketing', `chan-${v[0]}`, v[1] === 1 ? 'Not yet' : `Level ${have}`) }
  if (kind === 'head') return out('person', `Hire: ${TEAM[v[0]][0]}`, 'admin', `head-${v[0]}`, 'Not yet', null, `${TEAM[v[0]][1]}. The salary is due every hour, also in a quiet one.`)
  if (kind === 'net') return out('bills', `Net profit §${num(v)} an hour`, '', 'moves', `§${num(have)}`, { term: 'net' })
  if (kind === 'star') return out('star', `A rating of ${v} stars`, 'product', 'rating', `${have.toFixed(1)} stars`, { term: 'rating' })
  if (kind === 'paper') { const p = s.papers.find((x) => x[0] === v); return out('stamp', `Get the ${paperName(s.biz, v)}`, 'admin', `paper-${v}`, p ? `Ready in ${real(Math.max(1, p[1] - s.t))}` : 'Not applied yet', null, paperWhat(s.biz, v)) }
  if (kind === 'round') return out('shake', `Ask for the ${ROUNDS[v]}`, 'finance', 'round', 'Not asked yet', { term: 'round' })
  if (kind === 'cities') return out('pin', `Be in ${v} cities`, 'india', 'cities', `${have} of ${v}`, { term: 'cities' })
  return out('chart', `Be worth §${num(v)}`, 'finance', 'value', `§${num(have)}`, { term: 'valuation' })
}
export const goals = (s) => STAGES[s.stage].goals.map((g, i) => ({ i, ...goal(s, g), claimed: s.done.includes(i) }))
// The next thing to do: something to claim first, then the first goal the player can do something about (a co-founder: their own department).
const BY = { line: 'line', chan: 'chan', head: 'head', star: 'up', paper: 'paper', round: 'ask', cities: 'city' } // the move that leads to it
export const nextGoal = (s) => { const open = goals(s).filter((g) => !g.claimed); return open.find((g) => g.done) || open.find((g) => !BY[g.kind] || can(BY[g.kind])) || open[0] || null }
// The one green button of a list in the first two stages: what the goal asks for, else what helps the most. kind: line or chan
export function greenOf(s, kind) {
  const g = nextGoal(s), at = !g?.done && g?.spot?.startsWith(`${kind}-`) ? Number(g.spot.slice(5)) : null
  return s.stage > 1 ? undefined : at ?? advice(s, s.cash).find((a) => a.do[0] === kind)?.do[1]
}

// One thing that could be bought (engine.js: advice), in words: { icon, name, more, page, spot, choose }. choose: it needs a decision on its page.
export function doing(s, [kind, i, n = 1]) {
  const B = BUSINESSES[s.biz]
  if (kind === 'line') return { icon: B.lines[i].icon, name: B.lines[i].name, more: s.line[i] ? `Level ${s.line[i] + n}` : 'Start selling', page: 'product', spot: `line-${i}` }
  if (kind === 'chan') return { icon: chan(i)[2], name: chan(i)[0], more: s.chan[i] ? `Level ${s.chan[i] + n}` : 'Start', page: 'marketing', spot: `chan-${i}` }
  if (kind === 'head') return { icon: 'person', name: TEAM[i][0], more: s.team[i] ? 'Train' : 'Hire', page: 'admin', spot: `head-${i}`, choose: !s.team[i] }
  if (kind === 'up') return { icon: upIcon(s.biz, i), name: B.ups[i][0], more: upDoes(s.biz, i), page: 'product', spot: 'rating' }
  if (kind === 'grow') return { icon: 'pin', name: CITY[i].name, more: 'Grow there', page: 'india', spot: 'cities', city: i }
  return { icon: 'pin', name: CITY[i].name, more: n === PARTNER ? 'Your partner opens the door' : n === BACK ? 'Buy the franchise back' : 'Open a branch', page: 'india', spot: 'cities', city: i }
}
// What somebody else in the same startup has just done, in a few words; nothing for what nobody needs to know.
export function did(s, [kind, a, b]) {
  if (kind === 'line') return `${BUSINESSES[s.biz].lines[a].name}, level ${s.line[a]}`
  if (kind === 'chan') return `${chan(a)[0]}, level ${s.chan[a]}`
  if (kind === 'head') return `${TEAM[a][0]}, level ${s.team[a]}`
  if (kind === 'fire') return `${TEAM[a][0]} let go`
  if (kind === 'less') return `Less ${lower(BUSINESSES[s.biz].lines[a].name)}, level ${s.line[a]}`
  if (kind === 'pause') return `${chan(a)[0]} ${s.off.includes(a) ? 'paused' : 'goes on'}`
  if (kind === 'up') return BUSINESSES[s.biz].ups[a][0]
  if (kind === 'price') return `Price: ${PRICES[a].name}`
  if (kind === 'city') return b === BACK ? `${CITY[a].name} is all yours again` : `Open in ${CITY[a].name}`
  if (kind === 'grow') return `Grown in ${CITY[a].name}`
  if (kind === 'paper') return `Applied: ${paperName(s.biz, a)}`
  if (kind === 'office') return OFFICES[s.office]
  if (kind === 'safe') return `Insurance ${s.safe ? 'on' : 'off'}`
  return { move: BUSINESSES[s.biz].move[0], catch: 'Caught a gift', gift: "Today's gift", ev: 'Took care of a surprise', call: 'Repaired it', mend: 'Repairs it', ease: 'Halved the damage', goal: 'Claimed a goal', ask: 'Asked the startsy fund', loan: 'Took a loan', repay: 'Paid back the loan', mail: 'Opened a letter' }[kind] || ''
}
export const upIcon = (biz, k) => UP_ICON[UPGRADES[k].does[0]] || BUSINESSES[biz].lines[UPGRADES[k].does[1]].icon
const UP_ICON = { tap: 'hand', star: 'star', cogs: 'tag', want: 'people', all: 'bolt' }
export function upDoes(biz, k) { // what an improvement or a licence brings
  const d = typeof k === 'number' ? UPGRADES[k].does : k
  if (!d) return ''
  if (d[0] === 'line') return `${BUSINESSES[biz].lines[d[1]].name} ×${d[2]}`
  if (d[0] === 'tap') return `Serving by hand ×${d[1]}`
  if (d[0] === 'star') return `+${d[1]} stars`
  if (d[0] === 'cogs') return `COGS −${Math.round((1 - d[1]) * 100)}%`
  return `${{ want: 'Customers', all: 'Everything', value: 'Valuation' }[d[0]]} +${Math.round((d[1] - 1) * 100)}%`
}
