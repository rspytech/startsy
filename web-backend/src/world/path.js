// startsy world: the way from day one to the S Exchange. Ten stages, each with a few goals that show the next step on every
// page; the papers a company needs; the rounds in which the startsy fund comes in. What is written here is the same for every business.

// goals: tap: customers served by hand; line, chan, head: [which one, level]; net: net profit an hour; run: revenue in a year at
// today's pace (the run-rate); star: the rating; want: customers an hour; paper, round: their number below; cities; value: what
// the company is worth. gives: game money for each goal; the end of a stage brings an hour in which everything counts double.
export const STAGES = [
  { id: "day-one", name: "Day one", say: "Open the doors", gives: 20, goals: [{ tap: 10 }, { line: [0, 5] }, { head: [0, 1] }] },
  { id: "customers", name: "First customers", say: "Get people talking", gives: 100, goals: [{ chan: [0, 5] }, { line: [0, 10] }, { line: [1, 1] }, { net: 3e3 }] },
  { id: "fit", name: "Product-market fit", say: "Make something people come back for", gives: 800, goals: [{ star: 3.3 }, { line: [0, 25] }, { paper: 0 }, { net: 12e3 }] },
  { id: "angel", name: "Angel round", say: "Find the first person who believes in you", gives: 5e3, goals: [{ head: [1, 1] }, { line: [2, 1] }, { round: 0 }, { net: 6e4 }] },
  { id: "seed", name: "Seed round", say: "Prove it works in a second city", gives: 3e4, goals: [{ paper: 1 }, { cities: 2 }, { star: 3.7 }, { round: 1 }] },
  { id: "series-a", name: "Series A", say: "Build the machine", gives: 4e5, goals: [{ line: [3, 1] }, { paper: 3 }, { cities: 5 }, { round: 2 }] },
  { id: "series-b", name: "Series B", say: "Win the country", gives: 5e6, goals: [{ line: [4, 1] }, { cities: 9 }, { star: 4.1 }, { round: 3 }] },
  { id: "unicorn", name: "Unicorn", say: "Be worth §8,500 crore", gives: 4e7, goals: [{ chan: [7, 1] }, { cities: 13 }, { round: 4 }, { value: 8500e7 }] },
  { id: "decacorn", name: "Decacorn", say: "Ten times a unicorn", gives: 3e8, goals: [{ line: [5, 1] }, { paper: 5 }, { cities: 17 }, { value: 85000e7 }] },
  { id: "ipo", name: "IPO", say: "Ring the bell at the S Exchange", gives: 2e9, goals: [{ line: [5, 65] }, { star: 4.7 }, { paper: 6 }, { value: 500000e7 }] },
];

// Papers: an office somewhere has to say yes, which takes some hours of the game. own: the business has its own (businesses.js
// names it). does: what it changes; needs: what can't be done without it; what: the plain words behind the small i.
export const PAPERS = [
  { id: "company", name: "Private limited company", by: "S Office, company desk", cost: 3e3, secs: 20, does: null, needs: "The startsy fund can only buy shares of a registered company.", what: "It makes your startup a person of its own on paper. If it ever owes money, your home is safe. And it has shares, which is what investors buy." },
  { id: "tax", name: "S Tax number", by: "S Office, tax desk", cost: 1e5, secs: 30, does: null, needs: "You need it to sell in a second city.", what: "S Tax is a small part of every price that you collect and pass on. With the number you may sell in every state. From then on a quarter of your net profit is company tax." },
  { id: "startup", name: "startsy certificate", by: "S Office, startup desk", cost: 6e5, secs: 40, does: ["value", 1.15], needs: "", what: "It says that yours is a real startup and not a shop with an app. Investors look for it, so your company is worth more. And it pays no company tax for its first six months." },
  { id: "own", own: true, cost: 8e6, secs: 45, does: ["all", 1.1], needs: "" },
  { id: "trademark", name: "Registered trademark", by: "S Office, name desk", cost: 8e7, secs: 60, does: ["want", 1.1], needs: "", what: "Your name and your logo belong to you now. Nobody may open next door and call it the same." },
  { id: "quality", name: "S 9001 certificate", by: "An independent auditor", cost: 8e8, secs: 60, does: ["star", 0.1], needs: "", what: "Somebody from outside checks how you work, step by step, and comes back every year. An auditor is a person who does that for a living." },
  { id: "listing", name: "S Exchange approval", by: "S Exchange, listing desk", cost: 1e10, secs: 90, does: null, needs: "Nobody may sell shares to the public without it.", what: "The S Exchange is where shares are bought and sold. Before everybody can buy yours, it reads all your books." },
];

// Rounds. All of the money comes from the startsy fund, and the owner of startsy decides about every request (founder, 2026-12-27: "don't keep
// investors at all ... it should be routed to me"). fund.js says what a request shows, services/world/letters.js takes it there and back.
export const ROUNDS = ["Angel round", "Seed round", "Series A", "Series B", "Series C"];
export const FREE = 0.1; // so much of the money lands in the bank for the founder to decide; the rest goes into what was agreed on (USES)
// Use of funds: what the money goes into. It lifts that for good, the more the bigger the sum is against the value of the company.
export const USES = [{ id: "product", cap: 1, want: 0 }, { id: "marketing", cap: 0, want: 1 }, { id: "both", cap: 0.55, want: 0.55 }];
export const liftOf = (sum, value) => Math.min(0.45, 0.05 + (2.5 * sum) / value);

// Badges: kept for good, also when you start over; each makes everything you ever build 1% better.
export const BADGE = 0.01;
export const BADGES = [
  { id: "sale", icon: "bill", name: "First sale", say: "Serve somebody by hand", tap: 1 },
  { id: "hands", icon: "hand", name: "Both hands", say: "Serve 200 people by hand", tap: 200 },
  { id: "boss", icon: "person", name: "Boss", say: "Hire somebody", heads: 1 },
  { id: "lakh", icon: "bills", name: "First lakh", say: "Have §1 lakh in the bank", cash: 1e5 },
  { id: "crore", icon: "bag", name: "Crorepati", say: "Have §1 crore in the bank", cash: 1e7 },
  { id: "vault", icon: "bank", name: "Bigger vault", say: "Have §100 crore in the bank", cash: 1e9 },
  { id: "loved", icon: "star", name: "Loved", say: "Reach 4.5 stars", star: 4.5 },
  { id: "loud", icon: "horn", name: "Heard everywhere", say: "Use all eight marketing channels", chans: 8 },
  { id: "menu", icon: "box", name: "Full shelf", say: "Sell all six products", lines: 6 },
  { id: "fifty", icon: "up", name: "Hundred", say: "Bring one product to level 100", level: 100 },
  { id: "hundred", icon: "up", name: "Two hundred", say: "Bring one product to level 200", level: 200 },
  { id: "map", icon: "pin", name: "On the map", say: "Be in 3 cities", cities: 3 },
  { id: "half", icon: "map", name: "Half of India", say: "Be in 25 cities", cities: 25 },
  { id: "india", icon: "flag", name: "All of India", say: "Be in every city", cities: 52 },
  { id: "calm", icon: "shield", name: "Cool head", say: "Handle 10 surprises", events: 10 },
  { id: "storm", icon: "bolt", name: "Storm-proof", say: "Handle 60 surprises", events: 60 },
  { id: "mender", icon: "wrench", name: "Handy", say: "Solve 10 issues", fixed: 10 },
  { id: "catch", icon: "gift", name: "Good catch", say: "Catch 25 gifts", drops: 25 },
  { id: "rush", icon: "bolt", name: "Rush hour", say: "Start 20 rush hours", rushes: 20 },
  { id: "paper", icon: "stamp", name: "Paperwork", say: "Hold all seven papers", papers: 7 },
  { id: "streak", icon: "flame", name: "Seven days", say: "Pick up the daily gift seven days in a row", streak: 7 },
  { id: "round", icon: "eye", name: "Good neighbour", say: "Visit 10 other startups", visits: 10 },
  { id: "cheer", icon: "heart", name: "Cheerleader", say: "Cheer 10 founders", cheers: 10 },
  { id: "deal", icon: "shake", name: "Handshake", say: "Sign a deal with another startup", deals: 1 },
  { id: "synergy", icon: "link", name: "Synergy", say: "Sign a deal for something one of you can't do without", fits: 1 },
  { id: "deals", icon: "shake", name: "Dealmaker", say: "Sign 10 deals", deals: 10 },
  { id: "friend", icon: "people", name: "Not alone", say: "Bring a friend into the world", friends: 1 },
  { id: "gang", icon: "people", name: "The whole gang", say: "Bring five friends", friends: 5 },
  { id: "unicorn", icon: "horn", name: "Unicorn", say: "Be worth §8,500 crore", value: 8500e7 },
  { id: "again", icon: "up", name: "Back on your feet", say: "Reach the Angel round after a bankruptcy", again: 1 },
  { id: "exit", icon: "bell", name: "Exit", say: "Sell a company for §1 crore or more", exits: 1 },
  { id: "wheels", icon: "scooter", name: "First wheels", say: "Buy something on wheels", thing: ["wheels", 1] },
  { id: "home", icon: "house", name: "A roof of your own", say: "Buy a home", thing: ["homes", 1] },
  { id: "pilot", icon: "plane", name: "Up in the air", say: "Buy something that flies", thing: ["air", 1] },
  { id: "sailor", icon: "flood", name: "Out at sea", say: "Buy a boat", thing: ["sea", 1] },
  { id: "island", icon: "flag", name: "Off the map", say: "Buy an island", thing: ["isles", 1] },
  { id: "patron", icon: "heart", name: "Patron", say: "Give something to a city", thing: ["gifts", 1] },
  { id: "owner", icon: "shop", name: "Side business", say: "Buy a place, from a tea stall up", thing: ["places", 1] },
  { id: "mark", icon: "flag", name: "Seen from afar", say: "Buy a landmark for a city", thing: ["marks", 1] },
  { id: "ten", icon: "box", name: "Running out of room", say: "Own ten things", things: 10 },
  { id: "thirty", icon: "bag", name: "The good life", say: "Own thirty things", things: 30 },
  { id: "garage", icon: "scooter", name: "Every key", say: "Own one of everything on wheels", set: ["wheels", 15] },
  { id: "estate", icon: "house", name: "Home everywhere", say: "Own one of every home", set: ["homes", 11] },
  { id: "street", icon: "shop", name: "The whole street", say: "Own one of every place", set: ["places", 6] },
  { id: "hangar", icon: "plane", name: "Your own airport", say: "Own one of everything that flies", set: ["air", 10] },
  { id: "fleet", icon: "flood", name: "Admiral", say: "Own one of every boat", set: ["sea", 9] },
  { id: "isles", icon: "map", name: "Archipelago", say: "Own all five islands", set: ["isles", 5] },
  { id: "giver", icon: "heart", name: "City of thanks", say: "Give one of every gift to a city", set: ["gifts", 10] },
  { id: "skyline", icon: "city", name: "Skyline", say: "Own one of every landmark", set: ["marks", 7] },
  { id: "present", icon: "gift", name: "Generous", say: "Give something of yours to another player", given: 1 },
  { id: "taxed", icon: "stamp", name: "Honest books", say: "Pay §1 crore of tax", taxes: 1e7 },
  { id: "pillar", icon: "bank", name: "Pillar of the nation", say: "Pay §1,000 crore of tax", taxes: 1e10 },
  { id: "rich", icon: "bills", name: "Hundred crore club", say: "Have a net worth of §100 crore", worth: 1e9 },
  { id: "richer", icon: "crown", name: "Ten thousand crore club", say: "Have a net worth of §10,000 crore", worth: 1e11 },
  { id: "serial", icon: "crown", name: "Serial founder", say: "Do it three times", exits: 3 },
];

// The daily gift: so many hours of your own gross profit on day 1, 2 ... 7 in a row; from the seventh day on it stays at the top.
export const GIFTS = [3, 4, 5, 6, 8, 10, 15], GIFT_FROM = 2; // it starts with this stage
