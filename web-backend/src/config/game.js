// The home-page game: seven startup situations that fit any industry, each with one right answer. Only the server knows
// which one is right (`right`, counted from 0) until a game is finished, so the answers can't be read in the page.
// `then` = what would happen if you picked that option; `how` = how the right answer works; `rule` = the one line to keep.
export const QUESTIONS = [
  {
    topic: "Testing an idea",
    story: "You describe your idea to 20 friends. All 20 say they love it.",
    ask: "What do you do next?",
    right: 1,
    options: [
      { text: "Start building. 20 out of 20 is a clear yes", then: "Friends say yes to you, not to the product. You could spend months on something nobody pays for." },
      { text: "Ask strangers with the problem to pay a deposit", then: "" },
      { text: "Ask 200 more people if they like it", then: "Two hundred opinions are still opinions. Saying \"I like it\" costs nothing, so it tells you nothing about buying." },
      { text: "Keep it secret until it is finished", then: "You would hear the hard truth on launch day, after the time and money are gone." },
    ],
    how: "Praise is free. A deposit, a signed order or an hour of a busy person's time is proof. If no stranger with the problem will commit to anything, you found out in a week instead of a year.",
    rule: "Count commitments, not compliments",
  },
  {
    topic: "First customers",
    story: "Your product works. You have ₹50,000, three months and no customers.",
    ask: "Where do you start?",
    right: 3,
    options: [
      { text: "Spend it all on online ads for everyone", then: "Spread over everyone, ₹50,000 reaches few of the right people, and a click can't tell you why someone didn't buy." },
      { text: "Hire a salesperson", then: "Nobody can sell it for you until you know who buys and why. The money would also be gone on salary before the first lesson." },
      { text: "Launch on every platform on the same day", then: "A launch day brings a spike of visitors. Without a clear customer in mind, most of them are gone by the weekend." },
      { text: "Pick one narrow group and win 10 of them by hand", then: "" },
    ],
    how: "A small, specific group is easy to find and easy to learn from: you hear the same objection twice and fix it. Ten happy customers who know each other bring the next ten, and show you where the ₹50,000 should go.",
    rule: "Start narrow, then widen",
  },
  {
    topic: "Pricing",
    story: "You pitch to 20 buyers at ₹1,000. All 20 say yes at once, and nobody even mentions the price.",
    ask: "What do you do with the price?",
    right: 0,
    options: [
      { text: "Raise it for the next buyers", then: "" },
      { text: "Leave it. 20 out of 20 is perfect", then: "A good price makes a few people hesitate. Nobody did, so you are probably charging less than it is worth to them." },
      { text: "Cut it, so even more people say yes", then: "Everyone already says yes. A lower price only means less money for the same work." },
      { text: "Keep it, and add more features", then: "That raises your costs to fix something no buyer complained about." },
    ],
    how: "Raise it in steps for new buyers and watch what happens. You can lose some and still earn more: 20 buyers at ₹1,000 is ₹20,000, while 15 buyers at ₹1,500 is ₹22,500, with fewer customers to serve.",
    rule: "If nobody flinches, the price is too low",
  },
  {
    topic: "Money per sale",
    story: "You sell at ₹500. Making and delivering it costs ₹350. Ads cost ₹400 per new customer, and most buy only once. Orders are growing fast.",
    ask: "What now?",
    right: 2,
    options: [
      { text: "Double the ads while it is growing", then: "You lose ₹250 on every new customer. Twice the customers means twice the loss." },
      { text: "Raise money to keep growing", then: "The new money would go into the same ₹250 hole, sale after sale, and then you would need more." },
      { text: "Pause the ads and fix the numbers first", then: "" },
      { text: "Cut the price to ₹450 to beat rivals", then: "Now you lose ₹300 on every new customer instead of ₹250." },
    ],
    how: "₹500 minus ₹350 leaves ₹150 from a sale. You paid ₹400 to get it, so each new customer costs you ₹250. Find cheaper ways to reach people, charge more or give them a reason to come back. Grow once a customer earns more than they cost.",
    rule: "Growth multiplies whatever one sale does",
  },
  {
    topic: "Runway",
    story: "You have ₹12 lakh in the bank. Each month you spend ₹2 lakh and earn ₹50,000. Raising money takes about six months.",
    ask: "When do you act?",
    right: 1,
    options: [
      { text: "In a year. The money lasts 24 months", then: "24 comes from dividing ₹12 lakh by the ₹50,000 you earn. What counts is what leaves the bank: ₹1.5 lakh a month." },
      { text: "Now. The money lasts about 8 months", then: "" },
      { text: "When there are 2 months of money left", then: "Raising takes six months, so the bank would be empty four months before the new money arrives." },
      { text: "No rush. We earn money every month", then: "You earn ₹50,000 and spend ₹2 lakh. The bank balance still falls every month, and it has an end date." },
    ],
    how: "₹2 lakh out minus ₹50,000 in is ₹1.5 lakh lost a month. ₹12 lakh divided by ₹1.5 lakh is 8 months. Raising takes 6 of them, which leaves 2 spare. So start raising, or cut costs, today.",
    rule: "Know your months, and act while you have them",
  },
  {
    topic: "Keeping customers",
    story: "Every month 100 people sign up, and a month later 90 of them are gone. A partner offers to send you 1,000 new people.",
    ask: "What do you do first?",
    right: 3,
    options: [
      { text: "Say yes. More people is always good", then: "About 900 of them would leave within a month, and people who gave up on you once rarely try again." },
      { text: "Offer a discount to everyone who leaves", then: "A discount fixes a price problem. You don't know yet that price is the problem." },
      { text: "Add new features before they arrive", then: "You would be guessing. New features don't help people who never got value from the first ones." },
      { text: "Find out why people leave, and fix that", then: "" },
    ],
    how: "Call 10 people who left and 10 who stayed. Find out what the ones who stayed did in their first week, and make that happen for everyone. Then take the 1,000, and far more of them will stay.",
    rule: "Fix the leak before you open the tap",
  },
  {
    topic: "Sharing ownership",
    story: "You start up with a friend and split the company 50-50. Today you are both sure it will last.",
    ask: "What do you put in writing?",
    right: 0,
    options: [
      { text: "We each earn our half over four years", then: "" },
      { text: "Nothing. We trust each other", then: "Trust is why you started together. Arguments start over the things nobody wrote down." },
      { text: "We each own our full half from today", then: "If your friend leaves in month three, they keep half the company while you do all the work." },
      { text: "We decide once it is worth something", then: "That is the hardest day to agree, because by then every percent is worth real money." },
    ],
    how: "This is called vesting. A common deal is four years, with nothing earned until the first year is done. Someone who leaves after two years keeps half of their share, and the rest is there for whoever joins next.",
    rule: "Ownership is earned by staying",
  },
];

// Faster than this, nobody has read seven situations: the game is marked, but can't go on the ranking.
export const MIN_MS = Number(process.env.GAME_MIN_MS ?? 15_000);

// Names on the ranking are public, so a few words are not allowed in them. Matched on letters only, whole words.
const BLOCKED = /^(f+u+c+k\w*|s+h+i+t+(s|ty|head)?|bitch\w*|cunt\w*|nigg\w*|fag\w*|rape|rapist|porn\w*|dick|cock|pussy|slut\w*|whore\w*|hitler|nazi|madarchod|behenchod|bhenchod|bhosdi\w*|chutiy\w*|chut|gandu|lund|randi|harami|startsy|admin|dot)$/i;
export const nameAllowed = (name) => ![name, ...name.split(/[^\p{L}\p{N}]+/u)].some((w) => BLOCKED.test(w.replace(/[^\p{L}]/gu, "")));
