// startsy world: the tips (founder, 2026-12-26: "create a tips section where in game tips are flashed"). Every number in them is one of
// the rules (web-backend/src/world/numbers.js, economy.js, deals.js): when a rule changes, look here too.
export const TOPICS = [ // tips: [the stage it is good to know from, what Dot says, the last stage it makes sense in]
  { id: 'sell', icon: 'hand', name: 'Serving and selling', tips: [
    [0, 'Levels 25, 50 and 100 double what a product makes, then every hundred up to 600.'],
    [1, 'Tap fast for a rush hour: 15 seconds in which everything counts double.'],
    [1, 'Catch the gifts that float down: money, or half a minute of double everything.'],
    [1, 'The first improvement under Quality makes every tap worth three.'],
    [1, 'Penetration brings 28% more customers, Luxury 43% fewer. Your city decides what fits.'],
    [2, 'Your own campaign is ready once a day: 45 seconds with 2.5 times the customers.'],
    [4, 'India shows which cities love what you sell. Go there first.'],
  ] },
  { id: 'people', icon: 'horn', name: 'Customers', tips: [
    [1, 'Every channel speaks to its own kind of people. Marketing shows who buys from you.'],
    [1, 'A channel costs money every hour. Pause a weak one and start it again any time.'],
    [1, 'At 3 stars one customer in five comes back, at 4 stars one in three.'],
    [2, 'Rivals in your city? Price, stars, marketing and service decide who gets more.'],
    [2, 'A rival can take half of a city from you, never more. Win, and you get up to 30% on top.'],
  ] },
  { id: 'money', icon: 'bank', name: 'Money', tips: [
    [0, 'A badge is yours for good. It makes everything 1% better, also in your next startup.'],
    [1, 'While you are away the shop goes on for two hours, with a better office up to 14.'],
    [2, 'The daily gift grows: 3 hours of gross profit on the first day, 15 on the seventh.'],
    [2, 'A loan is good when it buys something that earns more than the loan costs.'],
    [3, 'Know your own numbers: each right answer makes an investor pay about 10% more.'],
    [3, 'Investors keep their part of your company for good. Take only what you need.'],
    [4, 'With the startsy certificate investors value your company 15% higher.'],
    [6, 'You could sell the company now. Your name then makes the next one better.'],
  ] },
  { id: 'team', icon: 'person', name: 'Team', tips: [
    [0, 'Hire an Operations manager first. From then on the shop runs without you.', 0],
    [1, 'Each level of training makes a department 3% better, and its salary higher.'],
    [1, 'A fresher costs half and shines early. From Series A on a veteran is worth the price.'],
    [1, 'A course turns a fresher into somebody who is still good when you are big.'],
    [1, 'A real builder from startsy does 25% more than a steady one from the town.'],
    [2, 'A 10x star knows everybody: you get a fourth place for deals.'],
    [3, 'From level 15 the heads of Operations and Marketing can buy by themselves.'],
  ] },
  { id: 'deals', icon: 'shake', name: 'Friends and deals', tips: [
    [0, 'Every friend you bring makes you both 5% better for good. Up to ten count.'],
    [1, 'Cheer for another startup once a day. It brings both of you a little money.'],
    [2, 'Give a partner exactly what they need, and your side of the deal costs you nothing.'],
    [2, 'Every deal with the same partner makes the next one 5% stronger, up to 25%.'],
    [2, 'A deal with a real founder brings a big order: serve 500 people together for a reward.'],
    [2, 'An offer can go back and forth six times. Change the terms instead of saying no.'],
    [2, 'Founders who play right now answer first. You find them under Friends.'],
  ] },
  { id: 'trouble', icon: 'wrench', name: 'When things go wrong', tips: [
    [0, 'Nothing bad happens to your startup while you are away.'],
    [1, 'No money for a repair? Do it by hand: 100 to 500 taps, the worse the more.'],
    [1, 'Insurance costs 2% of your gross profit and pays 80% of every repair.'],
    [1, 'A good head stops trouble before anybody notices. Every department has its own kind.'],
    [1, 'Do something about a calamity, and it hurts only half as much.'],
    [1, 'A surprise waits for one minute. Often one answer is safe and the other needs luck.'],
    [1, 'Packaging, power, freight and payments cost 15% more where no startup makes them.'],
    [2, 'A deal with the right partner halves what a calamity does to you.'],
  ] },
]
export const ALL = TOPICS.flatMap((t) => t.tips.map(([from, text, to = 9]) => ({ topic: t.id, from, to, text })))
