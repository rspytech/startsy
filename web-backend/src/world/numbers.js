// startsy world: every number of the game in one place. A day in the game lasts 24 real minutes (founder, 2026-12-25), so an hour
// of the game is one real minute and a second is a minute. "An hour" below always means an hour of the game. Money is game money:
// S bills, never rupees (founder, 2026-12-25); in texts the sign § stands for the picture of one. All 25 businesses share these numbers: a business only changes what is sold, for how much and through which
// channels, and its layer how it grows (businesses.js), so none of them is the easy one.
// Tuned with scripts/world-pace.mjs, which plays the game with simulated players: run it again after changing anything here.

export const HOUR = 60, DAY = 24 * HOUR, OPENS = 8 * HOUR; // in seconds of play; a new startup opens its doors at 8 in the morning
export const MONTH = 30, YEAR = 360; // in days: a month is twelve real hours
export const VERSION = 5; // raise it when a number or a rule changes: a page with older rules is asked to load again
export const HARDER = 2; // the version that let every team go once (since.js): only a startup from before it is changed
export const hash = (a, b = 0, c = 0) => { // 0 to 1, always the same for the same three numbers
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// What the six products of every business have in common. cap: customers one level can serve in an hour; gain: gross profit per
// customer; cost: the first level; grow: each level costs this much more than the one before. Nothing here waits for a stage: only the money decides
// (founder, 2026-12-27: "keep all options open").
export const LINES = [
  { cap: 16, gain: 13, cost: 40, grow: 1.09 },
  { cap: 20, gain: 10, cost: 800, grow: 1.09 },
  { cap: 40, gain: 9, cost: 15e3, grow: 1.09 },
  { cap: 150, gain: 10, cost: 2e6, grow: 1.09 },
  { cap: 350, gain: 13, cost: 5e7, grow: 1.095 },
  { cap: 1200, gain: 17, cost: 8e8, grow: 1.095 },
];
// Staff and rent, as parts of the gross profit of a product. SERVING: for everybody who is served; STANDS: for everybody who could be, whether they
// come or not; WASTE: how much dearer that gets when less than FILLED of it is used. So whoever is full earns by growing, and whoever builds twice as
// much as people want loses money every hour (founder, 2026-12-27: "so the game becomes hard to survive").
export const SERVING = [0.3, 0.4, 0.5, 0.56, 0.6, 0.62], STANDS = 0.1, WASTE = 5, FILLED = 0.7;
export const SPREAD = 0.015; // every city more makes all of that so much dearer: somebody has to keep it together
export const STAFF = 0.6; // so much of the upkeep is salaries, the rest is rent and power
export const RESALE = 0.3; // what comes back when a part of a product is sold again
export const BRINK = 0.1; // so far below zero S Bank lets a company go, as a part of what it is worth; then it is sold for SALE of that
export const SPENDS = 0.5; // the part of the profit that executives who buy by themselves may spend
export const SALE = 0.4, HURRY = 0.7; // HURRY: what is paid for a company whose account is below zero, when its founder sells it before the bank does
export const CAPITAL = [0, 1e4, 1e5, 1e6]; // so much of their own money founders can put into a new startup

// Ways to reach people. brings: new customers an hour per level in the home city; cac: what each of them costs (customer
// acquisition cost); cost, grow: setting it up; mind: the kind of customers it speaks to, null = all.
export const CHANNELS = [
  { id: "posters", brings: 5, cac: 5, cost: 90, grow: 1.12, mind: 0 },
  { id: "social", brings: 7, cac: 7, cost: 700, grow: 1.12, mind: 2 },
  { id: "seminars", brings: 12, cac: 10, cost: 5e3, grow: 1.12, mind: 3 },
  { id: "search", brings: 24, cac: 14, cost: 3e4, grow: 1.12, mind: 1 },
  { id: "creators", brings: 60, cac: 22, cost: 25e4, grow: 1.12, mind: 2 },
  { id: "press", brings: 160, cac: 32, cost: 3e6, grow: 1.12, mind: 3 },
  { id: "hoardings", brings: 420, cac: 45, cost: 3e7, grow: 1.12, mind: 0 },
  { id: "cricket", brings: 1100, cac: 60, cost: 25e7, grow: 1.12, mind: null },
];
export const WALKIN = 60; // people who come by themselves every hour in the home city
export const AIMED = 0.6; // so much of a channel goes to the kind of customers it speaks to, the rest to everybody

// How the four kinds of customers (MINDS in cities.js) differ: how much a price moves them, how much the rating moves them, and how
// much more or less often they come back.
export const FEELS = { price: [1.6, 0.9, 0.6, 0.8], star: [0.08, 0.45, 0.12, 0.2], back: [-0.02, 0.02, -0.08, 0.1] };

// The team: one person per department. cost: hiring, then training; pay: the salary of level 1 for an hour.
export const HEADS = [ // name, field: also for the notices and the profiles, which don't load the game
  { id: "ops", name: "Operations executive", field: "operations", cost: 250, grow: 1.25, pay: 40 },
  { id: "growth", name: "Marketing executive", field: "marketing", cost: 5e3, grow: 1.25, pay: 250 },
  { id: "finance", name: "Finance executive", field: "finance", cost: 5e4, grow: 1.25, pay: 1250 },
  { id: "product", name: "Product executive", field: "product", cost: 8e5, grow: 1.25, pay: 1e4 },
  { id: "care", name: "Customer care executive", field: "customer care", cost: 2e7, grow: 1.25, pay: 75e3 },
];
export const PAY_GROW = 1.15; // what each level of training adds to the salary
export const HEAD_STEP = 0.03; // each level makes the department this much better
// Hiring is luck (founder, 2026-12-27: "a random person with a random skill set should appear"). Everybody has three skills from 1 to 5: the craft of
// the department, a cool head (issues that never happen) and how fast they learn (what training costs). LOTS: of ten people so many have a 1, a 2 ...
// SKILL: what 1 to 5 mean for the first two, LEARNS: for the third. Whoever is let go gets NOTICE hours of salary, and the next search costs again: as much
// as SEARCH goals of the stage bring.
export const LOTS = [1, 2, 2, 2, 3, 3, 3, 4, 4, 5], SKILL = [0.4, 0.7, 1, 1.3, 1.6], LEARNS = [1.3, 1.15, 1, 0.88, 0.78], NOTICE = 24, SEARCH = 2;
// A real person joins as a co-founder, for a part of the company that both of them agree on (founder, 2026-12-27: "purely based of what number they
// agree on"). They earn it over VESTING months of the game: whoever leaves before keeps what they have earned until then.
export const VESTING = 12;

export const DOUBLE = [25, 50, 100, 200, 300, 400, 500, 600]; // the output doubles at each of these levels

// One-time improvements, the same ladder for every business; the names are in businesses.js.
export const UPGRADES = [
  { cost: 600, does: ["tap", 3] },
  { cost: 3e3, does: ["star", 0.3] },
  { cost: 15e3, does: ["line", 0, 2] },
  { cost: 5e4, does: ["cogs", 0.93] },
  { cost: 13e4, does: ["line", 1, 2] },
  { cost: 4e5, does: ["star", 0.4] },
  { cost: 3e6, does: ["want", 1.2] },
  { cost: 2e7, does: ["line", 2, 2] },
  { cost: 8e7, does: ["cogs", 0.93] },
  { cost: 3e8, does: ["star", 0.4] },
  { cost: 9e8, does: ["line", 3, 2] },
  { cost: 2e9, does: ["want", 1.25] },
  { cost: 5e9, does: ["line", 4, 2] },
  { cost: 1e10, does: ["star", 0.4] },
  { cost: 25e9, does: ["line", 5, 2] },
  { cost: 6e10, does: ["all", 1.25] },
];

// Prices. is: how much dearer than the market a product with a usual margin gets (MARGIN; others move by as many S bills, so no
// business gains more from it than another), want: how many customers that costs or brings, star: how it is felt in the rating.
export const PRICES = [
  { name: "Penetration", is: -0.2, want: 1.28, star: 0.1 }, { name: "Discount", is: -0.1, want: 1.14, star: 0.05 }, { name: "Market", is: 0, want: 1, star: 0 },
  { name: "Plus", is: 0.1, want: 0.87, star: -0.05 }, { name: "Premium", is: 0.2, want: 0.74, star: -0.15 }, { name: "Luxury", is: 0.35, want: 0.57, star: -0.3 },
];
export const MARGIN = 0.65;

// More cities: the second one costs BRANCH, each next one BRANCH_GROW times more, times the city's size. Your home city counts as
// one, whichever it is, so nobody starts behind; every other city adds BRANCH_ADDS of its size: customers, and a team that serves them.
export const BRANCH = 6e5, BRANCH_GROW = 2, BRANCH_ADDS = 0.1;
// Growing in a city one is in (founder, 2026-12-28: "I must be able to do something for increasing the customers/revenue"): more customers and a team that
// serves them, up to MOST steps in each city. A step makes the home city HOME bigger or a branch AWAY, and costs so many HOURS of the gross profit it adds
// (the best of the last days counts, so that a pause in marketing makes nothing cheaper), each further step in the same city STEP times more.
export const GROWS = { HOME: 0.1, AWAY: 0.5, MOST: 5, STEP: 4, HOURS: 300 };
// Three ways into a city (founder, 2026-12-27: "how do we enter the market"), and taking a franchise over later. cost: the part of the
// full price, brings: the part of the customers. The third one needs a deal that runs with a startup which is at home there.
export const ENTRY = [{ cost: 1, brings: 1 }, { cost: 0.5, brings: 0.5 }, { cost: 0.5, brings: 1 }, { cost: 0.6, brings: 1 }], FRANCHISE = 1, PARTNER = 2, BACK = 3;

// The office: for how many real hours the team keeps going while you are away, at which part of the full speed, and its rent for an hour.
export const OFFICE = [
  { hours: 2, pace: 0.2, rent: 0 }, { hours: 3, pace: 0.22, cost: 3e3, rent: 15 }, { hours: 5, pace: 0.24, cost: 1e5, rent: 400 }, { hours: 7, pace: 0.26, cost: 2e6, rent: 7e3 },
  { hours: 9, pace: 0.28, cost: 3e7, rent: 1e5 }, { hours: 11, pace: 0.3, cost: 4e8, rent: 13e5 }, { hours: 14, pace: 0.33, cost: 5e9, rent: 15e6 },
];

// What investors pay for a company: [gross profit an hour, so many years of it]. A stall is worth weeks, a machine that keeps
// growing is worth years; in between it goes up step by step.
export const YEARS = [[0, 0.05], [2e4, 0.06], [11e4, 0.08], [55e4, 0.24], [27e5, 0.64], [1e7, 1.2], [4e7, 2.6], [14e7, 3.5], [1e9, 5]];

