// startsy world: what a goal is called, where it is reached, and what every stage opens. One place, so that the strip under the
// picture, the road of ten stages, Dot and the celebrations always say the same.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CITY, MOVE, goalOf, hash } from '../../../web-backend/src/world/engine.js'
import { CHANNELS, HEADS, LINES, OFFICE, UPGRADES } from '../../../web-backend/src/world/numbers.js'
import { EXIT_FROM, GIFT_FROM, PAPERS, ROUNDS, STAGES } from '../../../web-backend/src/world/path.js'
import { num, real } from './format'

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
export const TEAM = [ // in the order of HEADS: what they are called, what they are for, what each level brings (does: how good they are, engine.js: TRAITS)
  ['Operations manager', 'Serves customers without you', (does) => `+${round(3 * does)}% capacity`],
  ['Marketing head', 'Gets more out of every campaign', (does) => `+${round(3 * does)}% customers`],
  ['Finance head', 'Keeps salaries, rent and marketing down', (does) => `−${round(2 * does)}% OPEX`],
  ['Product head', 'Makes people rate you higher', (does) => `+${round(0.02 * does, 1000)} stars`],
  ['Customer care head', 'Looks after everybody who has bought once', (does) => `+${round(0.6 * does)}% come back`],
]
const round = (v, by = 100) => Math.round(v * by) / by
const NAMES = 'Aarav Aditi Akash Ananya Arjun Bhavna Chetan Deepa Devika Farhan Gauri Harsh Imran Isha Jaya Kabir Kavya Lakshmi Manish Meera Mohit Nandini Naveen Neha Nikhil Pooja Pranav Priya Rahul Rekha Ritu Rohan Sahil Sana Sanjay Shreya Simran Sneha Suresh Tanvi Tara Uday Varun Vidya Vikram Yash Zara Zoya'.split(' ')
export const nameOf = (s, h, k) => NAMES[(Math.floor(hash(s.seed, h + 1, 77) * NAMES.length) + k * 17) % NAMES.length] // who applies for a job
export const faceOf = (h, k) => 101 + h * 13 + k * 5 // how they look (art/iso.js: person)
export const OFFICES = ['A corner at home', 'A garage', 'A co-working desk', 'A floor of your own', 'An office building', 'A campus', 'Headquarters'] // in the order of OFFICE
export const paperName = (biz, k) => PAPERS[k].name || BUSINESSES[biz].paper[0]
export const paperBy = (biz, k) => PAPERS[k].by || BUSINESSES[biz].paper[1]

// One goal: { icon, text, page, spot, now, k } . page: '' is World; spot: what lights up there; now: how far it is; k: 0 to 1
export function goal(s, g) {
  const G = goalOf(s, g), { kind, v, have, need, done } = G, B = BUSINESSES[s.biz], out = (icon, text, page, spot, now) => ({ ...G, icon, text, page, spot, now: done ? 'Done' : now, k: Math.min(1, have / need) })
  if (kind === 'tap') return out('hand', `Serve ${v} people by hand`, '', 'serve', `${num(have)} of ${v}`)
  if (kind === 'line') { const L = B.lines[v[0]]; return out(L.icon, v[1] === 1 ? `Start selling: ${L.name}` : `${L.name} to level ${v[1]}`, 'product', `line-${v[0]}`, v[1] === 1 ? 'Not yet' : `Level ${have}`) }
  if (kind === 'chan') { const C = chan(v[0]); return out(C[2], v[1] === 1 ? `Start: ${C[0]}` : `${C[0]} to level ${v[1]}`, 'marketing', `chan-${v[0]}`, v[1] === 1 ? 'Not yet' : `Level ${have}`) }
  if (kind === 'head') return out('person', `Hire: ${TEAM[v[0]][0]}`, 'admin', `head-${v[0]}`, 'Not yet')
  if (kind === 'net') return out('bills', `Net profit of §${num(v)} an hour`, '', 'moves', `§${num(have)}`)
  if (kind === 'star') return out('star', `A rating of ${v} stars`, 'product', 'rating', `${have.toFixed(1)} stars`)
  if (kind === 'paper') { const p = s.papers.find((x) => x[0] === v); return out('stamp', `Get the ${paperName(s.biz, v)}`, 'admin', `paper-${v}`, p ? `Ready in ${real(Math.max(1, p[1] - s.t))}` : 'Not applied yet') }
  if (kind === 'round') return out('shake', `Close the ${ROUNDS[v].name}`, 'finance', 'round', 'Open')
  if (kind === 'cities') return out('pin', `Be in ${v} cities`, 'india', 'cities', `${have} of ${v}`)
  return out('chart', `Be worth §${num(v)}`, 'finance', 'value', `§${num(have)}`)
}
export const goals = (s) => STAGES[s.stage].goals.map((g, i) => ({ i, ...goal(s, g), claimed: s.done.includes(i) }))
// The next thing to do: something to claim first, then the goal that is furthest along.
export const nextGoal = (s) => { const open = goals(s).filter((g) => !g.claimed); return open.find((g) => g.done) || open[0] || null }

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
  return { icon: 'pin', name: CITY[i].name, more: 'Open a branch', page: 'india', spot: 'cities' }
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
