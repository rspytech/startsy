// startsy world: what a goal is called, where it is reached, and what every stage opens. One place, so that the strip under the
// picture, the road of ten stages, Dot and the celebrations always say the same.
import { BUSINESSES, brief } from '../../../web-backend/src/world/businesses.js'
import { CITY, FRESHER, MOVE, TRAINED, goalOf, hash } from '../../../web-backend/src/world/engine.js'
import { BACK, CHANNELS, HEADS, LINES, OFFICE, PARTNER, PRICES, UPGRADES } from '../../../web-backend/src/world/numbers.js'
import { EXIT_FROM, GIFT_FROM, PAPERS, ROUNDS, STAGES } from '../../../web-backend/src/world/path.js'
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
export const TEAM = [ // in the order of HEADS: what they are called, what they are for, what they bring (n: their levels times how good they are, as in rates()), which issues they keep away
  ['Operations manager', 'Serves customers without you', (n) => `+${round(3 * n, 10)}% capacity`, 'power cuts, theft and fire'],
  ['Marketing head', 'Gets more out of every campaign', (n) => `+${round(3 * n, 10)}% customers`, 'false rumours'],
  ['Finance head', 'Keeps salaries, rent and marketing down', (n) => `−${round((1 - 1 / (1 + 0.02 * n)) * 100, 10)}% OPEX`, 'lost suppliers, tax notices and lawsuits'],
  ['Product head', 'Makes people rate you higher', (n) => `+${round(Math.min(0.5, 0.02 * n), 100)} stars`, 'breakdowns, bad batches and leaks'],
  ['People and care head', 'Looks after customers and your team', (n) => `+${round(Math.min(15, 0.6 * n), 10)}% come back`, 'strikes and poaching'],
]
export const DUTIES = [['Products and new cities', 'product'], ['Channels and campaigns', 'marketing'], ['Licences and insurance', 'admin/licences'], ['Quality and price', 'product/quality'], ['The team and the office', 'admin']] // what a real builder with that job decides about (engine.js: DUTY), and where
const round = (v, by) => Math.round(v * by) / by
const NAMES = 'Aarav Aditi Akash Ananya Arjun Bhavna Chetan Deepa Devika Farhan Gauri Harsh Imran Isha Jaya Kabir Kavya Lakshmi Manish Meera Mohit Nandini Naveen Neha Nikhil Pooja Pranav Priya Rahul Rekha Ritu Rohan Sahil Sana Sanjay Shreya Simran Sneha Suresh Tanvi Tara Uday Varun Vidya Vikram Yash Zara Zoya'.split(' ')
const same = (k) => (k === TRAINED ? FRESHER : k) // after the course it is still the same person
export const nameOf = (s, h, k) => NAMES[(Math.floor(hash(s.seed, h + 1, 77) * NAMES.length) + same(k) * 17) % NAMES.length] // who applies for a job
export const faceOf = (h, k) => 101 + h * 13 + same(k) * 5 // how they look (art/iso.js: person)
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
  round: 'Investors give you money for a part of the company. You decide how big that part is.',
  cities: 'Every city brings new customers. Each branch costs more than the one before.',
  value: 'What an investor would pay for the whole company. It grows with your profit.',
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
  if (kind === 'round') return out('shake', `Close the ${ROUNDS[v].name}`, 'finance', 'round', 'Open', { term: 'round' })
  if (kind === 'cities') return out('pin', `Be in ${v} cities`, 'india', 'cities', `${have} of ${v}`, { term: 'cities' })
  return out('chart', `Be worth §${num(v)}`, 'finance', 'value', `§${num(have)}`, { term: 'valuation' })
}
export const goals = (s) => STAGES[s.stage].goals.map((g, i) => ({ i, ...goal(s, g), claimed: s.done.includes(i) }))
// The next thing to do: something to claim first, then the first goal the player can do something about (a real builder: their own department).
const BY = { line: 'line', chan: 'chan', head: 'head', star: 'up', paper: 'paper', round: 'raise', cities: 'city' } // the move that leads to it
export const nextGoal = (s) => { const open = goals(s).filter((g) => !g.claimed); return open.find((g) => g.done) || open.find((g) => !BY[g.kind] || can(BY[g.kind])) || open[0] || null }

// What a stage opens, for the celebrations and the road: [picture, words]
export function opens(biz, stage) {
  const B = BUSINESSES[biz], out = []
  if (stage === 1) out.push(['posters', 'Marketing and Finance'])
  LINES.forEach((l, i) => l.from === stage && out.push([B.lines[i].icon, B.lines[i].name]))
  CHANNELS.forEach((c, j) => c.from === stage && out.push([chan(j)[2], chan(j)[0]]))
  HEADS.forEach((h, i) => h.from === stage && i && out.push(['person', TEAM[i][0]]))
  ROUNDS.forEach((r) => r.from === stage && out.push(['shake', r.name]))
  PAPERS.forEach((p, k) => p.from === stage && out.push(['stamp', paperName(biz, k)]))
  if (stage === MOVE.from) out.push(['bolt', B.move[0]], ['bank', 'Business loans'], ['heart', 'Deals with other startups'])
  if (stage === PAPERS[1].from) out.push(['pin', 'New cities'])
  if (stage === GIFT_FROM) out.push(['gift', 'A gift every day'])
  if (stage === EXIT_FROM) out.push(['bell', 'Selling the company'])
  if (OFFICE.some((o) => o.from === stage)) out.push(['city', 'A better office'])
  return out
}
// One thing that could be bought (engine.js: advice), in words: { icon, name, more, page, spot, choose }. choose: it needs a decision on its page.
export function doing(s, [kind, i, n = 1]) {
  const B = BUSINESSES[s.biz]
  if (kind === 'line') return { icon: B.lines[i].icon, name: B.lines[i].name, more: s.line[i] ? `Level ${s.line[i] + n}` : 'Start selling', page: 'product', spot: `line-${i}` }
  if (kind === 'chan') return { icon: chan(i)[2], name: chan(i)[0], more: s.chan[i] ? `Level ${s.chan[i] + n}` : 'Start', page: 'marketing', spot: `chan-${i}` }
  if (kind === 'head') return { icon: 'person', name: TEAM[i][0], more: s.team[i] ? 'Train' : 'Hire', page: 'admin', spot: `head-${i}`, choose: !s.team[i] }
  if (kind === 'up') return { icon: upIcon(s.biz, i), name: B.ups[i][0], more: upDoes(s.biz, i), page: 'product', spot: 'rating' }
  return { icon: 'pin', name: CITY[i].name, more: n === PARTNER ? 'Your partner opens the door' : n === BACK ? 'Buy the franchise back' : 'Open a branch', page: 'india', spot: 'cities', city: i }
}
// What somebody else in the same startup has just done, in a few words; nothing for what nobody needs to know.
export function did(s, [kind, a, b]) {
  if (kind === 'line') return `${BUSINESSES[s.biz].lines[a].name}, level ${s.line[a]}`
  if (kind === 'chan') return `${chan(a)[0]}, level ${s.chan[a]}`
  if (kind === 'head') return `${TEAM[a][0]}, level ${s.team[a]}`
  if (kind === 'swap') return `A new ${lower(TEAM[a][0])}`
  if (kind === 'pause') return `${chan(a)[0]} ${s.off.includes(a) ? 'paused' : 'goes on'}`
  if (kind === 'up') return BUSINESSES[s.biz].ups[a][0]
  if (kind === 'price') return `Price: ${PRICES[a].name}`
  if (kind === 'city') return b === BACK ? `${CITY[a].name} is all yours again` : `Open in ${CITY[a].name}`
  if (kind === 'paper') return `Applied: ${paperName(s.biz, a)}`
  if (kind === 'office') return OFFICES[s.office]
  if (kind === 'safe') return `Insurance ${s.safe ? 'on' : 'off'}`
  return { move: BUSINESSES[s.biz].move[0], catch: 'Caught a gift', gift: "Today's gift", ev: 'Took care of a surprise', call: 'Repaired it', mend: 'Repairs it', ease: 'Halved the damage', goal: 'Claimed a goal', raise: 'Closed a round', loan: 'Took a loan', repay: 'Paid back the loan', mail: 'Opened a letter' }[kind] || ''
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
