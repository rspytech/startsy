// startsy world: what Dot says while somebody learns the game, on the one line above the pages. He never blocks anything: he shows the
// one thing to tap next, says in one short sentence what it means, and goes quiet when he is told to. What he has said is kept with the startup.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CITY, advice, calm, levelCost, scales, shares } from '../../../web-backend/src/world/engine.js'
import { doing, nextGoal } from './steps'
import { num } from './format'
import { can } from './store'

const PAGE = { // the first time on a page
  product: ['p-product', 'What you sell. Every level serves more people.'],
  marketing: ['p-marketing', 'Here you make people come. Every city listens to something else.'],
  finance: ['p-finance', 'Your books: what comes in, what goes out, what is yours.'],
  admin: ['p-admin', 'Your team, your licences, your office.'],
  india: ['p-india', 'Green dots are startups, white dots are customers. Tap a city.'],
  life: ['p-life', 'What is yours alone. Whatever you buy stands in the city, for everybody to see.'],
  friends: ['p-friends', 'Every friend you bring makes you both 5% better.'],
}
// s: the startup, page: '' is World. Gives { say, spot, to, aim, key } or null. spot: what lights up now; to and aim: the page and the place it is about;
// say: missing where the goal says it already; key: it waits for "Got it".
export function coach(s, page, at) {
  const seen = (k) => s.seen.includes(k), B = BUSINESSES[s.biz], [name, sells, costs] = [B.lines[0].one, ...B.lines[0].price], go = (to, aim, say) => ({ say, to, aim, spot: page === to ? aim : to === 'india' || to === 'friends' ? `to-${to}` : `dock-${to || 'world'}` })
  const first = PAGE[page] && !seen(PAGE[page][0]) ? { key: PAGE[page][0], say: PAGE[page][1] } : null
  if (seen('quiet')) return null
  if (s.stage === 0) {
    if (!s.tot.taps) return go('', 'serve', page && 'Your first customers are waiting.')
    if (nextGoal(s)?.done) return { spot: 'goal' }
    if (s.tot.taps >= 3 && !seen('c-gross') && (!page || page === 'product')) return { key: 'c-gross', say: `One ${name} sells for §${num(sells)} and costs §${num(costs)}. The rest is your gross profit.` }
    if (s.line[0] < 2 && s.cash >= levelCost(s, 'line', 0)) return go('product', 'line-0', 'You can grow now. Buy the next level.')
    if (first) return first
    if (s.line[0] >= 5 && !s.team[0]) return s.cash >= levelCost(s, 'team', 0) ? go('admin', 'head-0', 'Hire an Operations executive, and the shop runs without you.') : page === '' ? { say: `Save §${num(levelCost(s, 'team', 0))} to hire somebody. Then the shop runs without you.` } : null
    if (s.line[0] >= 2 && s.line[0] < 5 && page === '' && s.cash >= levelCost(s, 'line', 0)) return go('product', 'line-0')
    return null
  }
  if (s.team[0] && !seen('c-auto')) return { key: 'c-auto', say: 'Money comes in by itself now, also when you close this page.' }
  if (s.stage === 1 && !s.chan[0] && can('chan')) return go('marketing', 'chan-0', 'Nobody knows you yet. Start with posters.')
  if (first) return first
  if (at) return null // he has shown something a moment ago
  const gap = scales(calm(s)).kind // the one lesson of the whole game: full, make more; empty, bring people
  if (gap && can(gap === 'capacity' ? 'line' : 'chan') && !seen(`c-${gap}`)) return { ...(gap === 'capacity' ? go('product', null, 'Full: people leave without buying. Make more.') : go('marketing', null, 'Too many empty places, and each one costs money. Bring people.')), key: `c-${gap}` }
  if (s.stage === 1 && s.done.length >= 2 && !seen('p-india')) return go('india', null, 'You are not the only one building. Look at India.')
  if (s.stage === 2 && s.done.length >= 1 && !seen('p-friends')) return go('friends', null, 'Everything is easier with friends. Have a look.')
  if (page === '' && s.stage <= 2) { // nothing can be bought for a while: what the money is for
    const g = nextGoal(s), kind = { line: 'line', chan: 'chan', head: 'head' }[g?.kind], r = calm(s), a = g?.done ? null : kind ? { do: [kind, g.v[0], 1], cost: levelCost(s, kind === 'head' ? 'team' : kind, g.v[0]) } : g?.kind === 'net' ? advice(s, Math.max(s.cash, 40) + Math.max(0, r.net) * 6)[0] : null
    if (a && a.cost - s.cash > Math.max(0, r.net) * 0.7) return { say: `Save §${num(a.cost)} for ${doing(s, a.do).name}. Serving by hand helps.` }
  }
  const rival = s.stage >= 2 && !seen('c-rival') && shares(s)[0]
  if (rival) return { ...go('marketing', 'market', `${rival.name} does the same in ${CITY[rival.city].name}. The better one gets more customers.`), key: 'c-rival' }
  if (calm(s).net < 0 && !seen('c-burn')) return { key: 'c-burn', say: 'More goes out than comes in. Tap the red line, and it shows you why.' }
  return null
}
