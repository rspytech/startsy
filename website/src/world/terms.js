// startsy world: the words of real business, each explained behind its small i. name; what: what it means, in one or two
// sentences; now(s, r): your own number (r: an average hour of your startup); how: what moves it. § stands for the picture of an S bill.
// Offices, banks and apps have startsy names here, never real ones (founder, 2026-12-25): S Bank, S Tax, S Office, S Exchange, S Pay ...
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { COVER } from '../../../web-backend/src/world/economy.js'
import { around, calm, clock, crowd, live, netOf, runRate, valueOf } from '../../../web-backend/src/world/engine.js'
import { OFFICE } from '../../../web-backend/src/world/numbers.js'
import { PAPERS } from '../../../web-backend/src/world/path.js'
import { lower, num, pct, small } from './format'

const day = (s) => s.days.at(-1)?.slice(1) || s.today
export const cacOf = (r) => (r.paid ? r.ads / r.paid : 0)
export const ltvOf = (r) => r.basket / (1 - r.back) // what a customer leaves over all their visits
export const opexOf = (r) => r.pay + r.rent + r.ads
export const spends = (r) => r.cogs + opexOf(r) + r.fee // everything that goes out in an hour
export const runwayOf = (s, r) => (r.net < 0 ? s.cash / -r.net : Infinity) // in hours of the game
export const TERMS = {
  revenue: ['Revenue', 'Everything customers pay you, before any cost comes off. Also called sales or the top line.', (s, r) => `§${num(r.rev)} an hour`, 'Serve more people, or sell them something dearer.'],
  cogs: ['COGS', 'Cost of goods sold: what goes into each thing you sell. For a cup of chai that is the milk, the tea and the cup. No sale, no COGS.', (s, r) => `§${num(r.cogs)} an hour, ${pct(r.cogs / Math.max(1, r.rev))} of revenue`, 'Improvements that make each piece cheaper, a supply deal with another startup, or a neighbour who makes what you need.'],
  gross: ['Gross profit', 'Revenue minus COGS. What is left of every sale to pay for everything else.', (s, r) => `§${num(r.gross)} an hour`, 'Sell more, or lower the cost of each piece.'],
  margin: ['Gross margin', 'Gross profit as a part of revenue. At 60%, sixty of every hundred S bills stay after making the product.', (s, r) => pct(r.gross / Math.max(1, r.rev)), 'A higher price or a lower COGS lifts it.'],
  opex: ['OPEX', 'Operating expenses: what it costs to keep the doors open whether you sell or not. Salaries, rent and marketing.', (s, r) => `§${num(opexOf(r))} an hour`, 'Hire a Finance head, choose people who cost less, or pause a campaign that brings nobody.'],
  capex: ['CAPEX', 'Capital expenditure: money you spend once on something that keeps working for you, such as a machine, a new branch or an office.', (s) => `§${num(s.today[6])} today`, 'It takes cash now and comes back a little every hour. Buy first what pays back soonest.'],
  ebitda: ['EBITDA', 'Profit from running the business, before interest and tax: gross profit minus OPEX.', (s, r) => `§${num(r.gross - opexOf(r))} an hour`, 'Grow the gross profit faster than salaries, rent and marketing.'],
  expenses: ['Expenses', 'Everything that goes out: COGS, salaries, rent, marketing and the loan. Revenue minus expenses is your net profit.', (s, r) => `§${num(spends(r))} an hour, of every 100 S bills you take in ${Math.round((spends(r) / Math.max(1, r.rev)) * 100)}`, 'Look at the biggest one first. Finance shows each of them.'],
  net: ['Net profit', 'What is truly yours at the end, after every cost and the interest. The bottom line.', (s, r) => `§${num(r.net)} an hour`, 'It is the number that fills your bank.'],
  burn: ['Burn rate', 'How much more goes out than comes in. A startup burns cash when it grows faster than it earns.', (s, r) => (r.net < 0 ? `§${num(-r.net)} an hour` : 'None: you earn more than you spend'), 'Pause weak campaigns or sell more.'],
  runway: ['Runway', 'How long your cash lasts at the present burn. Zero runway means the company stops.', (s, r) => (r.net < 0 ? `${small(runwayOf(s, r))} hours of the game` : 'Endless, because you make a profit'), 'Raise money while it is still long.'],
  cac: ['CAC', 'Customer acquisition cost: what your marketing pays to win one new customer.', (s, r) => (r.paid ? `§${small(cacOf(r))} for each` : 'No marketing yet'), 'Use the channels that fit your customers and your city.'],
  ltv: ['LTV', 'Lifetime value: the gross profit one customer leaves over all their visits.', (s, r) => `§${small(ltvOf(r))}`, 'A better rating brings people back, and every visit counts again.'],
  ratio: ['LTV to CAC', 'What a customer brings compared with what they cost. Investors like to see 3 or more.', (s, r) => (r.paid ? `${small(ltvOf(r) / cacOf(r))} to 1` : 'No marketing yet'), 'Win customers for less, or keep them longer.'],
  repeat: ['Repeat rate', 'How many of a hundred customers come back. The surest sign that the product is good.', (s, r) => pct(r.back), 'The rating, a Customer care head, and customers who decide by trust.'],
  basket: ['Average order', 'What one customer leaves with you each time, as gross profit.', (s, r) => `§${small(r.basket)}`, 'More products mean fuller baskets.'],
  rating: ['Rating', 'What people say about you, from 1 to 5 stars. Customers who compare or trust look at it first.', (s, r) => `${r.star.toFixed(1)} stars`, 'Improvements with a star, a Product head, a fair price.'],
  capacity: ['Capacity', 'How many people you can serve in an hour. Every product has its own capacity, and at the one that is full people leave without it.', (s, r) => `${num(slowest(r).cap)} people an hour with ${lower(BUSINESSES[s.biz].lines[slowest(r).i].name)}, your slowest product`, 'Raise the level of the product that is full, or train Operations.'],
  demand: ['Demand', 'How many people want to buy from you in an hour. The other half of capacity: both must grow.', (s, r) => `${num(r.want)} people an hour`, 'Marketing, the price, the rating and more cities.'],
  bottleneck: ['Bottleneck', 'The one thing that holds the whole business back at the moment. Fixing anything else changes little.', (s, r) => (bottleneck(r) === 'capacity' ? 'Capacity: people leave the line' : bottleneck(r) === 'demand' ? 'Demand: you could serve more' : 'None: both are in balance'), 'People leaving the line: more capacity. Empty counters: more marketing.'],
  pricing: ['Pricing strategy', 'Penetration: very cheap, to win a market. Premium: fewer people, more on each. The market price is what others ask.', null, 'Cities that look at the price first punish a high one. Where people compare or trust, a good rating carries it.'],
  funnel: ['Marketing funnel', 'The way from hearing of you to coming back. At every step some people drop out.', (s, r) => `${num(r.want)} people an hour reach your door`, 'Look for the narrowest step and work on that one.'],
  segments: ['Customer segments', 'Groups of people who decide in the same way. Here: price first, compare first, trend first and trust first. Every city has its own mix.', null, 'Choose channels that speak to the biggest group where you are.'],
  footfall: ['Footfall', 'People who simply pass by and come in, without any marketing.', (s, r) => `${num(r.come - r.paid)} an hour`, 'More cities, a better rating.'],
  valuation: ['Valuation', 'What an investor would say the whole company is worth. They look at your profit and how fast you can grow.', (s) => `§${num(valueOf(s))}`, 'Grow the gross profit. The bigger the machine, the more years of profit they pay for.'],
  runrate: ['Run-rate', 'The revenue of a whole year if every day went like today. Investors ask for it first.', (s) => `§${num(runRate(s))} a year`, 'Revenue. A year here has 360 days.'],
  round: ['Funding round', 'Investors give money and get a part of the company for it: Angel, Seed, Series A, B, C. You pay nothing back, and you own a little less.', (s) => (s.rounds.length ? `${s.rounds.length} closed` : 'None yet'), 'Know your numbers when they ask, and take the offer you can live with.'],
  dilution: ['Dilution', 'Your part gets smaller when new shares are sold. A small part of something big can be worth far more than all of something small.', (s) => `You own ${pct(s.own)}`, 'Sell as little as you need.'],
  loan: ['Business loan', 'Money you pay back with a fee on top. Unlike with investors, the company stays yours.', (s) => (s.loan ? `§${num(s.loan.owe)} still to pay` : 'None'), 'Good for something that pays back quickly.'],
  emi: ['EMI', 'Equated monthly instalment: the same sum every time until a loan is paid. Here it is taken every day.', (s) => (s.loan ? `§${num(s.loan.edi)} a day` : 'None'), 'Repay early and it is gone.'],
  licence: ['Licences', 'The S Office has a desk for everything, and one of them has to say yes before you may sell shares, open in a second city or go public.', (s) => `${s.papers.length} of ${PAPERS.length} applied for`, 'Apply early. It takes a while.'],
  autopilot: ['Delegation', 'From level 15 a department head spends a small part of the cash on the best next step without asking you.', null, 'Switch it on with the button on their card.'],
  office: ['Office', 'Where the team works. A better one keeps them going longer while you are away.', (s) => `${OFFICE[s.office].hours} real hours at ${pct(OFFICE[s.office].pace)} of the speed`, 'Upgrade it before the night.'],
  reputation: ['Reputation', 'What people remember when you sell a company or start over. It stays with you, and everything you build is 2% better for each point.', (s) => `${s.me.rep} points`, 'Sell the company or take it public.'],
  exit: ['Exit', 'The moment founders turn their shares into money: somebody buys the company, or it goes to the S Exchange.', null, 'You start again with a name that opens doors.'],
  ipo: ['IPO', 'Initial public offering: for the first time everybody can buy shares of your company. The S Exchange is the place where shares are bought and sold.', null, 'The last of the ten stages.'],
  unicorn: ['Unicorn', 'A young company worth a billion dollars or more. Here that is §8,500 crore.', (s) => `You are at §${num(valueOf(s))}`, 'Many cities, all channels, four rounds.'],
  goodwill: ['Partnership', 'Two startups help each other. In a supply deal one makes what the other needs: cheaper COGS here, more customers there. In a promotion both show each other to their customers. Both must want it, and both gain.', (s) => `${s.tot.deals} made`, 'Look for startups that make what you need, or need what you make.'],
  synergy: ['Synergy', 'Two businesses that are worth more together than alone, because one makes exactly what the other needs. Such a deal brings both of you more and lasts twice as long.', (s) => `${s.tot.fits} of your deals`, 'Friends shows the startups that fit yours first.'],
  commodities: ['Commodities', 'The raw things every business needs: milk, power, steel, paper. Their prices go up and down for everybody, and your COGS go with them.', (s) => { const k = Math.round((crowd(s).goods - 1) * 100); return k ? `Everything you need costs ${Math.abs(k)}% ${k > 0 ? 'more' : 'less'} than usual` : 'Everything you need costs what it usually does' }, 'What a neighbour in your city makes does not have to travel, so it is cheaper.'],
  insurance: ['Insurance', `You pay a little every hour, and when something breaks the insurance pays ${COVER.pays * 100}% of the repair. It also brings stolen money back.`, (s, r) => (s.safe ? `Yes, for §${num(r.cover)} an hour` : `No. It would cost §${num(r.gross * COVER.share)} an hour`), 'Worth it when a repair would hurt more than the small bill every hour.'],
  issue: ['Issues', 'Something goes wrong in every company: a machine breaks, a supplier is gone, a video lies about you. It stays until somebody repairs it.', (s) => `${s.tot.fixed} solved so far`, 'Every department head keeps some of them away before you even notice.'],
  calamity: ['Calamities', 'A flood, a strike, a power crisis: it hits everybody in a place at the same time, and nobody is to blame. For some businesses it even brings customers.', null, 'You can ease the worst half of it, and a branch in another part of the country keeps earning.'],
  mood: ['Market sentiment', 'How investors feel. In good times they pay more for the same company, in bad times less, and no single founder can change that.', (s) => { const k = Math.round((around(s).bank.mood - 1) * 100); return k ? `They pay ${Math.abs(k)}% ${k > 0 ? 'more' : 'less'} than usual` : 'As usual' }, 'Raise money when they are in a good mood, if you can wait.'],
  bills: ['Rent and bills', 'The rent of every place, power and water, and the insurance if you have one. Together with salaries and marketing it makes up your OPEX.', (s, r) => `§${num(r.rent)} an hour`, 'A Finance head keeps it down. Bigger products need more room.'],
  payroll: ['Salaries', 'What everybody who works for you earns. Good people cost more and bring more, and each training makes them a little dearer.', (s, r) => `§${num(r.pay)} an hour`, 'Look at what somebody brings, not only at what they cost.'],
  time: ['Time', 'A day here lasts 24 real minutes, so an hour is one minute. A month has 30 days.', (s) => `Day ${clock(s.t).day}`, 'Busy hours come and go, as in a real street.'],
  busy: ['Rush hours', 'No business is equally busy all day. Yours has its own busy hours.', (s) => `${num(live(s).want)} people want to buy in this hour`, 'Be there when it is full.'],
  fit: ['Product-market fit', 'When people come back by themselves and tell others. Before that, more marketing only fills a leaking bucket.', (s, r) => `${r.star.toFixed(1)} stars, ${pct(r.back)} come back`, 'Listen, improve, repeat.'],
  cities: ['Expansion', 'A branch in a second city: more people, new habits. Every branch costs more than the one before.', (s) => `${s.at.length} of 52 cities, ${num(crowd(s).W * 60)} passers-by an hour`, 'Choose cities whose people like what you sell.'],
}
export const slowest = (r) => r.lines.map((l, i) => l && { ...l, i }).filter(Boolean).reduce((a, b) => (b.cap < a.cap ? b : a)) // the product that fewest people can get in an hour
export const bottleneck = (r) => (r.lost > r.want * 0.16 ? 'capacity' : r.lines.filter(Boolean).every((l) => l.full < 0.72) ? 'demand' : '')
export const nowOf = (key, s) => TERMS[key]?.[2]?.(s, calm(s))
export const dayNet = (s) => netOf(day(s))
