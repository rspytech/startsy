// startsy world: everything around the startups that no player decides: what necessary commodities cost, how much people want to
// buy, what the banks offer, calamities, and the issues that turn up inside a startup. The owner of startsy turns all of it in
// Admin -> World, and some of it happens by itself.
// Every change is a line in one list (the log) with a beginning and an end; conditions() says how things are at a given moment.
// The same list and the same moment always give the same answer. That is how the server knows what a browser may have played with.
import { CITIES } from "./cities.js";
import { hash } from "./numbers.js";

// ---- necessary commodities: what the costs of goods sold (COGS) are made of ------------------------------------------------------------
export const GOODS = [
  { id: "milk", icon: "milk", name: "Milk and tea" },
  { id: "grain", icon: "grain", name: "Rice, flour and sugar" },
  { id: "power", icon: "plug", name: "Power and gas" },
  { id: "fuel", icon: "truck", name: "Freight and fuel" },
  { id: "paper", icon: "box", name: "Packaging and paper" },
  { id: "cloth", icon: "skin", name: "Cotton, rubber and leather" },
  { id: "chem", icon: "serum", name: "Chemicals" },
  { id: "metal", icon: "metal", name: "Steel and aluminium" },
  { id: "chips", icon: "chip", name: "Chips and batteries" },
  { id: "net", icon: "wifi", name: "Payments and internet" },
];
export const BASKET = { // of a hundred S bills that making something costs, so many go into each
  solar: { metal: 45, chips: 35, fuel: 20 }, semis: { metal: 40, chem: 35, power: 25 }, ai: { net: 50, chips: 30, power: 20 }, space: { metal: 40, fuel: 30, chips: 30 },
  farms: { chips: 45, power: 20, chem: 20, metal: 15 }, packaging: { paper: 55, power: 20, chem: 15, fuel: 10 },
  freight: { fuel: 65, metal: 20, net: 15 }, charging: { power: 65, chips: 25, metal: 10 }, payments: { net: 50, chips: 30, paper: 20 }, security: { net: 50, chips: 30, power: 20 },
  studio: { net: 40, power: 30, cloth: 30 }, skilling: { paper: 35, net: 35, power: 20, grain: 10 },
  quick: { milk: 30, grain: 30, fuel: 25, paper: 15 }, kitchen: { milk: 30, grain: 30, power: 20, paper: 20 }, home: { chem: 40, fuel: 30, metal: 30 }, cabs: { power: 50, chips: 25, metal: 15, net: 10 },
  snacks: { grain: 45, paper: 25, power: 20, milk: 10 }, pets: { grain: 40, paper: 25, cloth: 20, milk: 15 }, refurb: { chips: 60, metal: 15, paper: 15, fuel: 10 },
  sneakers: { cloth: 60, chem: 15, paper: 15, fuel: 10 }, skincare: { chem: 50, paper: 30, power: 10, net: 10 }, diagnostics: { chem: 45, fuel: 20, net: 20, paper: 15 },
  wellness: { cloth: 40, net: 40, power: 20 }, fitness: { power: 40, metal: 30, cloth: 30 }, events: { power: 35, fuel: 25, grain: 25, net: 15 },
};
// Four of them can be made next door. Where nobody who plays makes one, it comes from far away and costs SCARCE as much. Where MANY
// startups do the same thing, they pay CROWDED as much for every new customer: a smaller city is waiting.
export const LOCAL = { paper: ["packaging"], power: ["solar", "charging"], fuel: ["freight"], net: ["payments"] };
export const SCARCE = 1.15, MANY = 4, CROWDED = 1.12;

// ---- places ---------------------------------------------------------------------------------------------------------------------------------
export const REGIONS = [
  { id: "north", name: "the north", states: ["Delhi", "Punjab", "Chandigarh", "Himachal Pradesh", "Uttarakhand", "Uttar Pradesh", "Rajasthan", "Jammu and Kashmir", "Ladakh"] },
  { id: "west", name: "the west", states: ["Maharashtra", "Gujarat", "Goa"] },
  { id: "centre", name: "the centre", states: ["Madhya Pradesh", "Chhattisgarh"] },
  { id: "south", name: "the south", states: ["Karnataka", "Telangana", "Tamil Nadu", "Andhra Pradesh", "Kerala", "Puducherry"] },
  { id: "east", name: "the east", states: ["West Bengal", "Bihar", "Jharkhand", "Odisha"] },
  { id: "northeast", name: "the north-east", states: ["Assam", "Meghalaya", "Manipur", "Sikkim"] },
];
export const regionOf = Object.fromEntries(CITIES.map((c) => [c.id, REGIONS.find((r) => r.states.includes(c.state)).id]));
export const isIn = (place, city) => place === "all" || place === city || place === regionOf[city];
export const placeName = (place) => (place === "all" ? "all of India" : REGIONS.find((r) => r.id === place)?.name || CITIES.find((c) => c.id === place)?.name || "");

// ---- calamities -----------------------------------------------------------------------------------------------------------------------------
// hits: what changes for a business in the middle of it: want (customers), cap (how many it can serve), cogs (costs), star (rating);
// but: the businesses for which it is different, {} = not at all: not everybody loses. ease: what a founder can do against the worst
// half of it; helps: a deal with a startup of this kind does the same. good: a season to look forward to.
// wild: where it can happen by itself; without it only the owner starts one.
const but = (list) => Object.fromEntries(Object.entries(list).map(([biz, h]) => [biz, Object.entries(h)]));
const EVERYWHERE = ["north", "west", "centre", "south", "east", "northeast"];
export const CALAMITIES = [
  { id: "festival", icon: "lamp", name: "Festival rush", text: "Lights in every window, sweets in every hand, and everybody is out shopping.", good: true, hits: [["want", 1.25]], ease: "Put up lights of your own", wild: EVERYWHERE,
    but: but({ sneakers: { want: 1.9 }, kitchen: { want: 1.8 }, quick: { want: 1.8 }, freight: { want: 1.7 }, packaging: { want: 1.7 }, payments: { want: 1.7 }, events: { want: 1.6 }, skincare: { want: 1.5 }, studio: { want: 1.5 }, cabs: { want: 1.5 }, snacks: { want: 1.4 }, semis: {}, space: {}, farms: { want: 1.1 }, skilling: { want: 0.8 }, diagnostics: { want: 0.85 }, fitness: { want: 0.75 } }) },
  { id: "flood", icon: "flood", name: "Flood", text: "The streets are under water. Few people come out, and every delivery is late.", hits: [["want", 0.6], ["cap", 0.75]], ease: "Move to higher ground", wild: ["west", "east", "northeast", "south"],
    but: but({ quick: { want: 1.4, cap: 0.7 }, home: { want: 1.6, cap: 0.8 }, ai: { want: 1.3 }, security: {}, payments: { want: 0.9 }, studio: { want: 1.1 }, wellness: { want: 1.2 }, diagnostics: { want: 1.2, cap: 0.8 }, freight: { cap: 0.45 }, farms: { cap: 0.4 } }) },
  { id: "cyclone", icon: "cyclone", name: "Cyclone", text: "Schools are closed, roofs are tied down, and everybody waits for the wind to pass.", hits: [["want", 0.5], ["cap", 0.6]], ease: "Tie everything down", wild: ["south", "east"],
    but: but({ quick: { want: 1.5, cap: 0.5 }, home: { want: 1.4, cap: 0.6 }, ai: { want: 1.4 }, security: {}, payments: { want: 0.85 }, studio: { want: 1.1 }, wellness: { want: 1.2 }, solar: { cap: 0.45 }, space: { cap: 0.3 }, freight: { cap: 0.35 } }) },
  { id: "heat", icon: "hot", name: "Heatwave", text: "47 degrees at noon. Whoever can stay inside stays inside.", hits: [["want", 0.8]], ease: "Free water for everybody", wild: ["north", "centre", "west"],
    but: but({ snacks: { want: 1.7 }, home: { want: 1.6 }, quick: { want: 1.45 }, solar: { want: 1.4 }, cabs: { want: 1.35 }, skincare: { want: 1.5 }, diagnostics: { want: 1.2 }, ai: {}, security: {}, payments: {}, semis: {}, packaging: {}, wellness: {}, studio: { want: 1.1 }, kitchen: { want: 0.7 }, charging: { cap: 0.8 }, events: { want: 0.5 }, fitness: { want: 0.5 } }) },
  { id: "fog", icon: "fog", name: "Fog and smog", text: "Nobody sees the other side of the road. Flights are late, and so is everybody else.", hits: [["want", 0.85], ["cap", 0.9]], ease: "Start two hours later", wild: ["north"],
    but: but({ kitchen: { want: 1.3 }, quick: { want: 1.2, cap: 0.75 }, skincare: { want: 1.2 }, diagnostics: { want: 1.25 }, wellness: { want: 1.1 }, ai: {}, security: {}, payments: {}, studio: {}, semis: {}, refurb: {}, cabs: { cap: 0.6 }, freight: { cap: 0.5 }, solar: { cap: 0.5 }, space: { cap: 0.4 }, farms: { cap: 0.4 } }) },
  { id: "quake", icon: "quake", name: "Earthquake", text: "Everybody is safe. Now every wall has to be looked at before people may go back in.", hits: [["cap", 0.5], ["want", 0.8]], ease: "Bring an engineer in",
    but: but({ quick: { want: 1.4, cap: 0.5 }, home: { want: 1.7, cap: 0.7 }, ai: { want: 1.3 }, wellness: { want: 1.3, cap: 0.8 }, solar: { want: 1.3, cap: 0.6 }, security: {}, payments: { want: 0.9 }, studio: { want: 0.9 }, events: { want: 0.4, cap: 0.6 } }) },
  { id: "power", icon: "blackout", name: "Power crisis", text: "The lights go out for hours every day, and generators are sold out.", hits: [["cap", 0.65], ["cogs", 1.2]], ease: "Share a generator", helps: "solar", wild: ["north", "centre", "east", "south"],
    but: but({ solar: { want: 2.4 }, home: { want: 1.3 }, freight: { cap: 0.95 }, pets: { cap: 0.9 }, farms: { cap: 0.85 }, kitchen: { cap: 0.8, cogs: 1.1 }, payments: { want: 0.8, cap: 0.85 }, ai: { cap: 0.4, cogs: 1.2 }, charging: { cap: 0.35 }, events: { cap: 0.45 }, cabs: { cap: 0.45 }, semis: { cap: 0.45 } }) },
  { id: "strike", icon: "truck", name: "Transport strike", text: "No lorry moves. What you need comes late, and it costs more.", hits: [["cogs", 1.35], ["cap", 0.8]], ease: "Send it by train", helps: "freight", wild: ["north", "west", "centre", "south", "east"],
    but: but({ cabs: { want: 1.7 }, ai: {}, security: {}, payments: {}, studio: {}, wellness: {}, fitness: {}, home: { cogs: 1.15 }, charging: { want: 0.7 }, skilling: { want: 0.85 }, events: { want: 0.55 }, freight: { cap: 0.3 } }) },
  { id: "breach", icon: "lock", name: "Data breach and scam wave", text: "Somebody copied millions of numbers, and now every second call is a scam. People trust nobody.", hits: [["want", 0.85]], ease: "Change every password", helps: "security", wild: EVERYWHERE,
    but: but({ security: { want: 2.4 }, payments: { want: 0.45 }, diagnostics: { want: 0.5 }, ai: { want: 0.6 }, wellness: { want: 0.65 }, events: { want: 0.75 }, refurb: { want: 0.75 }, semis: { want: 1.15 }, solar: {}, space: {}, farms: {}, packaging: {}, freight: {}, charging: {}, fitness: {}, pets: {}, snacks: {}, kitchen: { want: 0.95 }, skilling: { want: 0.95 } }) },
  { id: "epidemic", icon: "epidemic", name: "Epidemic", text: "Everybody stays at home until the doctors say otherwise.", hits: [["want", 0.5]], ease: "Come to people's doors",
    but: but({ diagnostics: { want: 2, cap: 0.85 }, quick: { want: 1.8 }, ai: { want: 1.5 }, wellness: { want: 1.5 }, payments: { want: 1.3 }, packaging: { want: 1.3 }, studio: { want: 1.3 }, freight: { want: 1.2 }, security: { want: 1.2 }, pets: { want: 1.2 }, snacks: { want: 1.2 }, refurb: { want: 1.15 }, farms: { want: 1.1 }, kitchen: { want: 0.9 }, semis: { want: 0.9 }, skilling: { want: 0.85 }, solar: { want: 0.75 }, cabs: { want: 0.35 }, fitness: { want: 0.3 }, events: { want: 0.15 } }) },
  { id: "offline", icon: "offline", name: "Internet shutdown", text: "No signal since this morning. Nobody can pay or order online.", hits: [["want", 0.7]], ease: "Take cash and phone calls", wild: ["north", "east", "northeast"],
    but: but({ events: { want: 1.15 }, fitness: { want: 1.15 }, solar: {}, packaging: { want: 0.95 }, farms: { want: 0.95 }, semis: { want: 0.95 }, space: { want: 0.9 }, snacks: { want: 0.9 }, skilling: { want: 0.8 }, cabs: { want: 0.45 }, home: { want: 0.5 }, quick: { want: 0.35 }, studio: { want: 0.35 }, ai: { want: 0.3 }, payments: { want: 0.2 } }) },
  { id: "crash", icon: "down", name: "Market crash", text: "Share prices fall, and everybody holds on to their money. Small joys sell better than big ones.", hits: [["want", 0.75]], ease: "Sell a smaller size",
    but: but({ refurb: { want: 1.35 }, skilling: { want: 1.2 }, wellness: { want: 1.1 }, security: {}, kitchen: { want: 0.95 }, snacks: { want: 0.95 }, pets: { want: 0.95 }, diagnostics: { want: 0.95 }, quick: { want: 0.9 }, farms: { want: 0.9 }, charging: { want: 0.9 }, cabs: { want: 0.85 }, home: { want: 0.85 }, studio: { want: 0.6 }, semis: { want: 0.6 }, events: { want: 0.6 }, sneakers: { want: 0.5 }, space: { want: 0.4 } }) },
];
export const CALAMITY = Object.fromEntries(CALAMITIES.map((c) => [c.id, c]));
export const FORCE = [0, 0.5, 1, 1.4], FORCES = ["", "Light", "Strong", "Severe"]; // how much of what is written above comes true
export const EASE = 75; // seconds of your own gross profit for doing something about it; it takes half of the damage away

// ---- issues inside a startup: they stay until they are repaired, or until some minutes are over -----------------------------------------------
// fix: what paying for it is called; pay: what that costs, in seconds of your own gross profit; work: taps to repair it yourself;
// lasts: seconds until it is over by itself; from: the first stage it can happen in; takes: money that is gone at once. of: the
// department (HEADS) that can keep it from happening; strict: rules and machines, where a veteran has seen it all before.
const issue = (id, icon, name, title, text, hits, fix, more) => ({ id, icon, name, title, text, hits, fix, pay: 60, work: 25, lasts: 240, from: 2, takes: 0, of: 0, ...more });
export const ISSUES = [
  issue("breakdown", "wrench", "Breakdown", "", "", [["cap", 0.5]], "Call a technician", { of: 3, strict: true }), // every business has its own: BREAKS
  issue("power", "plug", "Power cut", "No power in your street", "The transformer said goodbye with a bang. Half of your place is dark.", [["cap", 0.6]], "Rent a generator"),
  issue("strike", "flag", "Team on strike", "Your team has stopped working", "They want fair shifts. It is written on a very big board.", [["cap", 0.45]], "Agree and pay a bonus", { pay: 75, of: 4 }),
  issue("supplier", "truck", "Supplier gone", "Your main supplier closed down", "No warning, no goodbye. What you need comes from somebody dearer now.", [["cogs", 1.35]], "Sign a new supplier", { of: 2 }),
  issue("payments", "phone", "Payments fail", "Nobody can pay", "S Pay shows a spinning wheel. People put things back and go.", [["want", 0.6]], "Add a second way to pay", { of: 3 }),
  issue("rumour", "social", "False rumour", "A false video about you goes around", "It has music and three million views. It isn't even your place.", [["want", 0.6], ["star", -0.3]], "Hold an open day", { of: 1 }),
  issue("recall", "box", "Bad batch", "A whole batch came out wrong", "The first complaint came before noon. The photos came right after.", [["star", -0.7], ["want", 0.8]], "Take everything back", { of: 3 }),
  issue("poached", "people", "Team poached", "A rival hired half of your team", "They left on a Monday, all together, with a cake.", [["cap", 0.55]], "Hire and train new people", { of: 4 }),
  issue("theft", "lock", "Theft", "Somebody broke in last night", "The cash box is gone, and so is the lock.", [["cap", 0.8]], "Fit new locks", { takes: 60 }),
  issue("fire", "flame", "Fire", "A short circuit in the store room", "Everybody got out in time. The shelves did not.", [["cap", 0.35], ["cogs", 1.2]], "Rebuild the store room", { pay: 110, work: 40, lasts: 360, from: 3 }),
  issue("tax", "stamp", "S Tax notice", "The S Tax desk found a mistake", "One number is in the wrong box. They want to talk about all the others.", [["cap", 0.85], ["cogs", 1.25]], "Let an accountant sort it out", { from: 3, of: 2, strict: true }),
  issue("leak", "shield", "Data leak", "Somebody copied your customer list", "Names and phone numbers. People ask what you will do now.", [["want", 0.65], ["star", -0.4]], "Hire a security expert", { pay: 80, from: 3, of: 3, strict: true }),
  issue("app", "phone", "App down", "Your app is down", "The error page is very polite. That is all it can do.", [["want", 0.55]], "Bring in two engineers", { from: 4, of: 3 }),
  issue("court", "scale", "Letter from the court", "Somebody says your name is theirs", "Until the court decides, half of your posters have to come down.", [["want", 0.65]], "Let a lawyer answer", { pay: 90, from: 4, of: 2, strict: true }),
];
export const ISSUE = Object.fromEntries(ISSUES.map((x) => [x.id, x]));
export const BREAKS = {
  solar: ["A cloud of dust sits on every panel", "It came from the desert overnight. The batteries are at four percent."],
  semis: ["Dust in the clean room", "One speck. Somebody had a biscuit in their pocket."],
  ai: ["The server room is too hot", "The assistant answers every question with \"please hold\"."],
  space: ["A valve froze on the test stand", "The countdown stopped at four."],
  farms: ["A whole batch of motors failed", "Twelve drones landed in the same tree."],
  packaging: ["The folding machine has its own ideas", "It makes boxes with three sides. They are beautiful."],
  freight: ["Six lorries, six flat tyres", "One box of nails on one road. Everybody found it."],
  charging: ["The big cable melted", "Forty scooters in a row, all at two percent."],
  payments: ["The server counts everything twice", "Everybody has paid double. Nobody finds it funny."],
  security: ["You locked yourself out", "The new door is very good. That is the problem."],
  studio: ["The hard disk is gone", "Nine days of film. The hero has already cut his hair."],
  skilling: ["The projector and the fans stopped", "Eighty students, one whiteboard, 39 degrees."],
  quick: ["The cold room gave up", "The ice cream noticed first."],
  kitchen: ["The big kettle has a hole", "It happened in the middle of the morning rush. The floor had a cup too."],
  home: ["The van with all the tools won't start", "The people who repair everything can't repair it."],
  cabs: ["The charging station is dead", "Forty cabs, eleven percent battery, one working plug."],
  snacks: ["The roaster burnt a whole tonne", "The street smells wonderful. The makhana is black."],
  pets: ["The bath van flooded", "Eleven wet dogs in one street. They think it is a festival."],
  refurb: ["The testing machine passed everything", "Also the brick that somebody put in as a joke."],
  sneakers: ["The stitching machine jammed", "It sewed two left shoes together and stopped."],
  skincare: ["The mixing tank cracked", "The floor has never looked younger."],
  diagnostics: ["The big lab machine needs a doctor", "It says that everybody is pregnant. Also Mr Sharma."],
  wellness: ["The calm music plays at double speed", "Nobody is asleep. Two people are dancing."],
  fitness: ["The treadmills went on strike", "All of them at once, in the middle of a run."],
  events: ["The sound system blew a fuse", "The band plays on. Nobody hears it."],
};
export const issueText = (b, biz) => { const [title, text] = b.k === "breakdown" ? BREAKS[biz] : [ISSUE[b.k].title, ISSUE[b.k].text]; return { title: b.title || title, text: b.text || text }; };
export const EVERY = [600, 600]; // an issue turns up by itself after 10 to 20 minutes of play, when the owner leaves the dial at 1
export const COVER = { share: 0.02, pays: 0.8, from: 1 }; // business insurance: this part of the gross profit; it pays this part of every repair and brings stolen money back

// ---- the banks and the investors ----------------------------------------------------------------------------------------------------------------
// open: whether they lend at all; hours: how much, in hours of your own net profit; days: how long you pay back; fee: what it costs
// on top; mood: what investors pay for a company, 1 = as usual.
export const BANK = { open: 1, hours: 30, days: 10, fee: 0.08, mood: 1 };

// ---- what the owner may turn, and how far --------------------------------------------------------------------------------------------------------
export const LIMITS = { goods: [0.5, 3], want: [0.3, 2], bank: { open: [0, 1], hours: [5, 120], days: [3, 30], fee: [0, 0.5], mood: [0.2, 2] }, dial: { issues: [0, 4], nature: [0, 1] } };
export const FOREVER = 4102444800000; // "until I change it"
const MOST = 6; // calamities and sent issues at the same time

// ---- how things are at a moment ----------------------------------------------------------------------------------------------------------------
export const dayOf = (at) => Math.floor((at + 5.5 * 36e5) / 864e5), dayStart = (day) => day * 864e5 - 5.5 * 36e5; // India's days
const round = (n) => Math.round(n * 100) / 100;
export function market(day) { // prices go up and down a little by themselves, never more than 12% away from the usual
  const k = Math.floor(day / 4), part = (day - k * 4) / 4;
  return Object.fromEntries(GOODS.map((g, i) => { const a = hash(k, i, 501), b = hash(k + 1, i, 501); return [g.id, round(0.88 + 0.24 * (a + (b - a) * part))]; }));
}
export function wild(day) { // calamities that happen by themselves: none, one or two short ones a day, never everywhere
  const out = [], can = CALAMITIES.filter((c) => c.wild);
  for (const k of [0, 1]) {
    if (hash(day, k, 601) > 0.6) continue;
    const c = can[Math.floor(hash(day, k, 602) * can.length)], from = dayStart(day) + (11 + 6 * k) * 36e5 + Math.floor(hash(day, k, 603) * 300) * 6e4;
    out.push({ id: `wild${day}${k}`, kind: "calamity", what: c.id, at: c.wild[Math.floor(hash(day, k, 604) * c.wild.length)], force: hash(day, k, 605) < 0.6 ? 1 : 2, from, to: from + (40 + Math.floor(hash(day, k, 606) * 50)) * 6e4 });
  }
  return out;
}
// A line of the log: { id, kind, what, x, at, force, title, text, from, to }.
//   goods: what = a commodity, x = how much dearer; want: what = "all", a kind of customer, a region, a city or a business, x = how
//   willing they are; bank: what = one of BANK; dial: "issues" (how often they turn up) or "nature" (calamities by themselves);
//   calamity, issue: what = which one, at = where or whom it hits, a member's id included; stop: what = the id of a wild one;
//   made, many: somebody who plays makes a commodity of LOCAL in the city `at`; too many do the same business there.
// member: whose browser asks, because an issue can be meant for a single startup.
const isMember = (at) => /^[0-9a-f]{24}$/.test(at);
export function conditions(log, at, member = null) {
  const day = dayOf(at), env = { n: dayStart(day), goods: market(day), want: {}, bank: { ...BANK }, issues: 1, made: {}, many: {}, now: [] }, on = [], stopped = [];
  const edge = (t) => { if (t <= at && t > env.n) env.n = t; }; // n: the moment of the last change. From then on it was as it is now
  let nature = 1;
  for (const x of log) {
    if (x.kind === "issue" && isMember(x.at) && x.at !== String(member)) continue;
    edge(x.from); edge(x.to);
    if (x.from > at || x.to <= at) continue;
    if (x.kind === "goods") env.goods[x.what] = round(env.goods[x.what] * x.x);
    else if (x.kind === "want") env.want[x.what] = x.x;
    else if (x.kind === "bank") env.bank[x.what] = x.x;
    else if (x.kind === "made" || x.kind === "many") (env[x.kind][x.at] ||= []).push(x.what);
    else if (x.kind === "stop") stopped.push(x.what);
    else if (x.kind === "dial") { if (x.what === "nature") nature = x.x; else env.issues = x.x; }
    else on.push(x);
  }
  for (const w of [...wild(day - 1), ...wild(day)]) {
    edge(w.from); edge(w.to);
    if (nature && w.from <= at && at < w.to && !stopped.includes(w.id)) on.push(w);
  }
  env.now = on.slice(-MOST).map(({ id, kind, what, at: where, force, title, text, to }) => ({ id, kind, what, at: where, to, ...(force && { force }), ...(title && { title }), ...(text && { text }) }));
  return env;
}
export const NORMAL = { n: 0, goods: Object.fromEntries(GOODS.map((g) => [g.id, 1])), want: {}, bank: BANK, issues: 1, made: {}, many: {}, now: [] }; // before anybody has told a startup how things are
export const isScarce = (env, g, city) => !!LOCAL[g] && !env.made[city]?.includes(g); // nobody who plays makes it there
export const goodsFor = (env, biz, city) => Object.entries(BASKET[biz]).reduce((n, [g, part]) => n + (part * (env.goods[g] ?? 1) * (isScarce(env, g, city) ? SCARCE : 1)) / 100, 0); // how much dearer everything a business needs is
export const willOf = (env, biz, city) => (env.want.all ?? 1) * (env.want[biz] ?? 1) * (env.want[regionOf[city]] ?? 1) * (env.want[city] ?? 1);
export const hitsOf = (c, biz) => { const own = CALAMITY[c.what]; return (own.but[biz] || own.hits).map(([kind, v]) => [kind, 1 + (v - 1) * FORCE[c.force || 2]]); };
