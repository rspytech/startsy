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
  { id: "power", icon: "plug", name: "Electricity and gas" },
  { id: "fuel", icon: "fuel", name: "Petrol and diesel" },
  { id: "paper", icon: "box", name: "Paper and packaging" },
  { id: "cloth", icon: "skin", name: "Cotton, rubber and leather" },
  { id: "chem", icon: "serum", name: "Chemicals" },
  { id: "metal", icon: "metal", name: "Steel and aluminium" },
  { id: "chips", icon: "chip", name: "Chips and batteries" },
  { id: "net", icon: "wifi", name: "Internet and servers" },
];
export const BASKET = { // of a hundred S bills that making something costs, so many go into each
  chai: { milk: 45, grain: 20, power: 15, paper: 20 }, biryani: { grain: 45, milk: 15, power: 20, paper: 20 }, grocery: { milk: 30, grain: 30, fuel: 25, paper: 15 },
  cabs: { power: 50, chips: 25, metal: 15, net: 10 }, sneakers: { cloth: 60, chem: 15, paper: 15, fuel: 10 }, skincare: { chem: 50, paper: 30, power: 10, net: 10 },
  academy: { paper: 35, net: 35, power: 20, grain: 10 }, voice: { net: 50, chips: 30, power: 20 }, games: { net: 50, chips: 30, power: 20 },
  rocket: { metal: 40, fuel: 30, chips: 30 }, drones: { chips: 50, metal: 20, power: 20, chem: 10 }, events: { power: 35, fuel: 25, grain: 25, net: 15 },
};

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
// but: the businesses for which it is different: not everybody loses. ease: what a founder can do against the worst half of it.
// wild: where it can happen by itself; without it only the owner starts one.
const but = (list) => Object.fromEntries(Object.entries(list).map(([biz, h]) => [biz, Object.entries(h)]));
export const CALAMITIES = [
  { id: "flood", icon: "flood", name: "Flood", text: "The streets are under water. Few people come out, and every delivery is late.", hits: [["want", 0.6], ["cap", 0.75]], ease: "Move to higher ground", wild: ["west", "east", "northeast", "south"],
    but: but({ grocery: { want: 1.4, cap: 0.7 }, games: { want: 1.3 }, voice: { want: 1.3 } }) },
  { id: "cyclone", icon: "cyclone", name: "Cyclone", text: "Schools are closed, roofs are tied down, and everybody waits for the wind to pass.", hits: [["want", 0.5], ["cap", 0.6]], ease: "Tie everything down", wild: ["south", "east"],
    but: but({ grocery: { want: 1.5, cap: 0.5 }, games: { want: 1.2, cap: 0.8 }, voice: { want: 1.4 }, rocket: { cap: 0.3 } }) },
  { id: "heat", icon: "hot", name: "Heatwave", text: "47 degrees at noon. Whoever can stay inside stays inside.", hits: [["want", 0.8]], ease: "Free water for everybody", wild: ["north", "centre", "west"],
    but: but({ chai: { want: 0.6 }, grocery: { want: 1.4 }, cabs: { want: 1.35 }, skincare: { want: 1.5 }, games: { want: 1.2 }, voice: {}, events: { want: 0.5 } }) },
  { id: "fog", icon: "fog", name: "Fog and smog", text: "Nobody sees the other side of the road. Flights are late, and so is everybody else.", hits: [["want", 0.85], ["cap", 0.9]], ease: "Start two hours later", wild: ["north"],
    but: but({ chai: { want: 1.35 }, grocery: { want: 1.2, cap: 0.75 }, cabs: { cap: 0.6 }, rocket: { cap: 0.4 }, drones: { cap: 0.4 }, skincare: { want: 1.2 }, games: { want: 1.1 }, voice: {} }) },
  { id: "quake", icon: "quake", name: "Earthquake", text: "Everybody is safe. Now every wall has to be looked at before people may go back in.", hits: [["cap", 0.5], ["want", 0.8]], ease: "Bring an engineer in",
    but: but({ grocery: { want: 1.4, cap: 0.5 }, voice: { want: 1.3 }, games: { want: 0.9 } }) },
  { id: "power", icon: "blackout", name: "Power crisis", text: "The lights go out for hours every day, and generators are sold out.", hits: [["cap", 0.65], ["cogs", 1.2]], ease: "Share a generator", wild: ["north", "centre", "east", "south"],
    but: but({ chai: { want: 1.2, cap: 0.85 }, cabs: { cap: 0.4 }, games: { want: 0.6, cap: 0.75 }, events: { cap: 0.45 }, biryani: { cap: 0.85, cogs: 1.1 } }) },
  { id: "strike", icon: "truck", name: "Transport strike", text: "No lorry moves. What you need comes late, and it costs more.", hits: [["cogs", 1.35], ["cap", 0.8]], ease: "Send it by train", wild: ["north", "west", "centre", "south", "east"],
    but: but({ cabs: { want: 1.7 }, voice: {}, games: {}, academy: { want: 0.85 }, events: { want: 0.55 } }) },
  { id: "epidemic", icon: "epidemic", name: "Epidemic", text: "Everybody stays at home until the doctors say otherwise.", hits: [["want", 0.5]], ease: "Come to people's doors",
    but: but({ grocery: { want: 1.8 }, games: { want: 1.6 }, voice: { want: 1.5 }, biryani: { want: 1.2 }, academy: { want: 0.85 }, drones: { want: 1.1 }, cabs: { want: 0.35 }, events: { want: 0.15 } }) },
  { id: "offline", icon: "offline", name: "Internet shutdown", text: "No signal since this morning. Nobody can pay or order online.", hits: [["want", 0.7]], ease: "Take cash and phone calls", wild: ["north", "east", "northeast"],
    but: but({ chai: { want: 0.95 }, biryani: { want: 0.45 }, grocery: { want: 0.35 }, cabs: { want: 0.45 }, games: { want: 0.2 }, voice: { want: 0.3 }, events: { want: 1.15 }, rocket: { want: 0.9 } }) },
  { id: "crash", icon: "down", name: "Market crash", text: "Share prices fall, and everybody holds on to their money. Small joys sell better than big ones.", hits: [["want", 0.7]], ease: "Sell a smaller size",
    but: but({ chai: { want: 0.95 }, biryani: { want: 0.85 }, grocery: { want: 0.9 }, cabs: { want: 0.85 }, academy: { want: 0.95 }, games: { want: 0.9 }, sneakers: { want: 0.5 }, rocket: { want: 0.4 }, events: { want: 0.6 } }) },
];
export const CALAMITY = Object.fromEntries(CALAMITIES.map((c) => [c.id, c]));
export const FORCE = [0, 0.5, 1, 1.4], FORCES = ["", "Light", "Strong", "Severe"]; // how much of what is written above comes true
export const EASE = 75; // seconds of your own gross profit for doing something about it; it takes half of the damage away

// ---- issues inside a startup: they stay until they are repaired, or until some minutes are over -----------------------------------------------
// fix: what paying for it is called; pay: what that costs, in seconds of your own gross profit; work: taps to repair it yourself;
// lasts: seconds until it is over by itself; from: the first stage it can happen in; takes: money that is gone at once.
const issue = (id, icon, name, title, text, hits, fix, more) => ({ id, icon, name, title, text, hits, fix, pay: 60, work: 25, lasts: 240, from: 2, takes: 0, ...more });
export const ISSUES = [
  issue("breakdown", "wrench", "Breakdown", "", "", [["cap", 0.5]], "Call a technician"), // every business has its own: BREAKS
  issue("power", "plug", "Power cut", "No power in your street", "The transformer said goodbye with a bang. Half of your place is dark.", [["cap", 0.6]], "Rent a generator"),
  issue("strike", "flag", "Team on strike", "Your team has stopped working", "They want fair shifts. It is written on a very big board.", [["cap", 0.45]], "Agree and pay a bonus", { pay: 75 }),
  issue("supplier", "truck", "Supplier gone", "Your main supplier closed down", "No warning, no goodbye. What you need comes from somebody dearer now.", [["cogs", 1.35]], "Sign a new supplier"),
  issue("payments", "phone", "Payments fail", "Nobody can pay", "The payment app shows a spinning wheel. People put things back and go.", [["want", 0.6]], "Add a second payment provider"),
  issue("rumour", "social", "False rumour", "A false video about you goes around", "It has music and three million views. It isn't even your shop.", [["want", 0.6], ["star", -0.3]], "Hold an open day"),
  issue("recall", "box", "Bad batch", "A whole batch came out wrong", "The first complaint came before noon. The photos came right after.", [["star", -0.7], ["want", 0.8]], "Take everything back"),
  issue("poached", "people", "Team poached", "A rival hired half of your team", "They left on a Monday, all together, with a cake.", [["cap", 0.55]], "Hire and train new people"),
  issue("theft", "lock", "Theft", "Somebody broke in last night", "The cash box is gone, and so is the lock.", [["cap", 0.8]], "Fit new locks", { takes: 60 }),
  issue("fire", "flame", "Fire", "A short circuit in the store room", "Everybody got out in time. The shelves did not.", [["cap", 0.35], ["cogs", 1.2]], "Rebuild the store room", { pay: 110, work: 40, lasts: 360, from: 3 }),
  issue("tax", "stamp", "Tax notice", "The tax office found a mistake", "One number is in the wrong box. They want to talk about all the others.", [["cap", 0.85], ["cogs", 1.25]], "Let an accountant sort it out", { from: 3 }),
  issue("leak", "shield", "Data leak", "Somebody copied your customer list", "Names and phone numbers. People ask what you will do now.", [["want", 0.65], ["star", -0.4]], "Hire a security expert", { pay: 80, from: 3 }),
  issue("app", "phone", "App down", "Your app is down", "The error page is very polite. That is all it can do.", [["want", 0.55]], "Bring in two engineers", { from: 4 }),
  issue("court", "scale", "Court notice", "Somebody says your name is theirs", "Until the court decides, half of your posters have to come down.", [["want", 0.65]], "Let a lawyer answer", { pay: 90, from: 4 }),
];
export const ISSUE = Object.fromEntries(ISSUES.map((x) => [x.id, x]));
export const BREAKS = {
  chai: ["The big kettle has a hole", "It happened in the middle of the morning rush. The floor had a cup too."],
  biryani: ["The gas line leaks", "Every flame is off until it is sealed. The rice waits for nobody."],
  grocery: ["The cold room gave up", "The ice cream noticed first."],
  cabs: ["The charging station is dead", "Forty cabs, eleven percent battery, one working plug."],
  sneakers: ["The stitching machine jammed", "It sewed two left shoes together and stopped."],
  skincare: ["The mixing tank cracked", "The floor has never looked younger."],
  academy: ["The projector and the fans stopped", "Eighty students, one whiteboard, 39 degrees."],
  voice: ["The server room is too hot", "The assistant answers every question with \"please hold\"."],
  games: ["The match server crashed", "In the final, with one player left."],
  rocket: ["A valve froze on the test stand", "The countdown stopped at four."],
  drones: ["A whole batch of motors failed", "Twelve drones landed in the same tree."],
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
//   calamity, issue: what = which one, at = where or whom it hits, a member's id included; stop: what = the id of a wild one.
// member: whose browser asks, because an issue can be meant for a single startup.
const isMember = (at) => /^[0-9a-f]{24}$/.test(at);
export function conditions(log, at, member = null) {
  const day = dayOf(at), env = { n: dayStart(day), goods: market(day), want: {}, bank: { ...BANK }, issues: 1, now: [] }, on = [], stopped = [];
  const edge = (t) => { if (t <= at && t > env.n) env.n = t; }; // n: the moment of the last change. From then on it was as it is now
  let nature = 1;
  for (const x of log) {
    if (x.kind === "issue" && isMember(x.at) && x.at !== String(member)) continue;
    edge(x.from); edge(x.to);
    if (x.from > at || x.to <= at) continue;
    if (x.kind === "goods") env.goods[x.what] = round(env.goods[x.what] * x.x);
    else if (x.kind === "want") env.want[x.what] = x.x;
    else if (x.kind === "bank") env.bank[x.what] = x.x;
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
export const NORMAL = { n: 0, goods: Object.fromEntries(GOODS.map((g) => [g.id, 1])), want: {}, bank: BANK, issues: 1, now: [] }; // before anybody has told a startup how things are
export const goodsFor = (env, biz) => Object.entries(BASKET[biz]).reduce((n, [g, part]) => n + (part * (env.goods[g] ?? 1)) / 100, 0); // how much dearer everything a business needs is
export const willOf = (env, biz, city) => (env.want.all ?? 1) * (env.want[biz] ?? 1) * (env.want[regionOf[city]] ?? 1) * (env.want[city] ?? 1);
export const hitsOf = (c, biz) => { const own = CALAMITY[c.what]; return (own.but[biz] || own.hits).map(([kind, v]) => [kind, 1 + (v - 1) * FORCE[c.force || 2]]); };
