// startsy world: what Dot says while somebody learns the game. He never blocks anything: he shows the one thing to tap next, says in
// one or two sentences what it means in real business, and goes quiet when he is told to. What he has said is kept with the startup.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { calm, levelCost } from '../../../web-backend/src/world/engine.js'
import { nextGoal } from './steps'
import { num } from './format'

const PAGE = { // the first time on a page
  product: ['p-product', 'This is what you sell. Every level lets you serve more people an hour, and some levels double it. Make the full ones bigger.'],
  marketing: ['p-marketing', 'Here you make people come. Every city has its own mix of customers, so not every channel works everywhere.'],
  finance: ['p-finance', 'Your books. Revenue on top, every cost below it, and what is truly yours at the bottom. Tap the small i for any word.'],
  admin: ['p-admin', 'Your team, your licences, your office. A company is people, and somebody has to do the paperwork.'],
  india: ['p-india', 'All of India. Green dots are startups, white dots are your customers. Tap a city to see who builds there.'],
  friends: ['p-friends', 'Founders do better together. Every friend you bring makes both of you 5% better at everything.'],
}
// s: the startup, page: '' is World. Gives { say, spot, to, key } or null. spot: what lights up; to: the page it is on; key: it waits for "Got it".
export function coach(s, page, at) {
  const seen = (k) => s.seen.includes(k), B = BUSINESSES[s.biz], [name, sells, costs] = [B.lines[0].one, ...B.lines[0].price], go = (to, spot, say) => ({ say, to, spot: page === to ? spot : to === 'india' || to === 'friends' ? `to-${to}` : `dock-${to || 'world'}` })
  if (seen('quiet')) return null
  if (s.stage === 0) {
    if (!s.tot.taps) return go('', 'serve', 'Your first customers are waiting. Tap the big button, or tap your shop.')
    if (s.tot.taps >= 3 && !seen('c-gross') && (!page || page === 'product')) return { key: 'c-gross', say: `One ${name} sells for §${num(sells)} and costs §${num(costs)} to make. The rest is yours: that is your gross profit.` }
    if (nextGoal(s)?.done) return { spot: 'goal', say: 'A goal is done. Claim your money.' }
    if (s.line[0] < 2 && s.cash >= levelCost(s, 'line', 0)) return go('product', 'line-0', 'You have enough to grow. Buy the next level: you serve more people with every tap.')
    if (PAGE[page] && !seen(PAGE[page][0])) return { key: PAGE[page][0], say: PAGE[page][1] }
    if (s.line[0] >= 5 && !s.team[0]) return s.cash >= levelCost(s, 'team', 0) ? go('admin', 'head-0', "You can't serve everybody yourself. Hire an Operations manager, and the shop runs without you.") : page === '' ? { say: `Save §${num(levelCost(s, 'team', 0))} and hire somebody. Then the shop runs without you.`, spot: null } : null
    if (s.line[0] >= 2 && s.line[0] < 5 && page === '' && s.cash >= levelCost(s, 'line', 0)) return go('product', 'line-0', 'Level 5 is your next goal.')
    return null
  }
  if (s.bad.length && !seen('c-bad')) return { key: 'c-bad', spot: 'trouble', say: 'Something broke. That happens in every company. Tap the red line, then pay somebody or repair it yourself.' }
  if (s.team[0] && !seen('c-auto')) return { key: 'c-auto', say: 'Look at the money on top: it comes in by itself now, also for some hours after you close this page.' }
  if (s.stage === 1 && !s.chan[0]) return go('marketing', 'chan-0', 'Your team has time, but nobody knows you yet. Start with posters.')
  if (PAGE[page] && !seen(PAGE[page][0])) return { key: PAGE[page][0], say: PAGE[page][1] }
  if (at) return null // he has shown something a moment ago
  if (s.stage === 1 && s.done.length >= 2 && !seen('p-india')) return go('india', null, 'You are not the only one building. Look at India.')
  if (s.stage === 2 && s.done.length >= 1 && !seen('p-friends')) return go('friends', null, 'Everything is easier with friends. Look here once.')
  if (s.stage >= 2 && calm(s).net < 0 && !seen('c-burn')) return { key: 'c-burn', say: 'You are burning cash: more goes out than comes in. Pause a weak campaign, or sell more.' }
  return null
}
