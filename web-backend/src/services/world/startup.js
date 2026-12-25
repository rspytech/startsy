// Ideas and startups: the list to pick from, the reading of an idea (what ten real people make of it), opening, and what a
// founder decides without needing hands: launching, the price, a loan, the price for other startups. Work is in jobs.js.
import { CHANNELS, NEEDS, PLACES, TYPES } from "./config.js";
import { BASICS, INDUSTRIES, TWISTS, allIdeas, borrow, prices, twist, uses } from "./economy.js";
import { alike, buyFrom, oneSale, safeOffer } from "./control.js";
import { barred, income30, valueOf, weigh } from "./mind.js";
import { WorldJob } from "../../models/WorldJob.js";
import { WorldLine } from "../../models/WorldLine.js";
import { WorldPlayer } from "../../models/WorldPlayer.js";
import { WorldStartup } from "../../models/WorldStartup.js";
import { authorCard, cardsById } from "../shape.js";
import { record } from "./run.js";
import { closeBooks, daysLeft, free, money, openBooks, promised } from "./books.js";
import { daily, livesIn, personOf } from "./kept.js";
import { CHANNEL, NEED, answerTo, because, inShort, rupees } from "./voice.js";
import { companyOf, dateOf, face, foundedBy, openOnes, placeName, shuffled, some, step, word } from "./view.js";
import { nameOf } from "./names.js";

export const SEED = 500000, REOPEN_DAYS = 7;
export const say = (error, status = 400) => Object.assign(new Error(error), { say: error, status }); // an answer for the player, not a fault
export const who = (u) => u?.name || u?.username || "Someone";

const TWIST = {
  cheaper: "A fifth cheaper. More people can pay, and you keep less of every sale.", finer: "Dearer and a little better. People show it around, and they want proof first.",
  safer: "Checks and a guarantee. People trust it sooner, and it costs a tenth more.", simpler: "Less to learn and less that feels new, for a slightly higher price.",
  anyphone: "Everybody can use it, also with cash. It takes customers a bit more effort.", women: "Women trust it sooner and feel safe with it. Men can't buy it.",
  talked: "People talk about it. It also feels newer, and new things need time.", green: "Cleaner than the others, and a little dearer.",
};
// Kinds of business, for an own idea: [name, does it need a smartphone, how much trust it asks for]
const KINDS = {
  food: ["Food or drink", 0, 0.35], goods: ["A product you can post", 0, 0.35], clothes: ["Clothes", 0, 0.35], app: ["An app", 1, 0.3], teaching: ["Teaching", 0, 0.4], homeservice: ["Somebody who comes home", 0, 0.55], market: ["A marketplace", 0, 0.45], rental: ["Something on rent", 0, 0.45],
  device: ["A machine or a device", 0, 0.45], place: ["A place to go to", 0, 0.3], farm: ["Fresh from the farm", 0, 0.35], care: ["Health and care", 0, 0.65], travel: ["Trips and events", 0, 0.45], media: ["Stories, news or music", 1, 0.25], finance: ["Money and loans", 0, 0.7], agency: ["Paperwork and services", 0, 0.5], carry: ["Delivery or rides", 0, 0.4],
};
const REPLACES = { nothing: 0, some: 0.4, most: 0.8 }, KNOWN = { everyone: 0.08, some: 0.4, nobody: 0.85 };
const PART = { mandi: "Wholesale market", road: "Deliveries", power: "Electricity and gas", fuel: "Petrol", phone: "Mobile network", office: "Government office", rent: "Rent", work: "Your workers", fees: "Payment fees", left: "You keep" };

export const setupCost = (w, type) => Math.round(TYPES[type].setup + 8000 * (w.basics.office.price - 1)); // 8,000 of it is the registration
const LISTED = allIdeas(), LINES = new Map(LISTED.map((i) => [i.name, i.line]));
export const everyIdea = (w) => (w.ideas.added?.length ? [...LISTED, ...w.ideas.added] : LISTED);
const visible = (w) => { const hidden = new Set(w.ideas.hidden); return everyIdea(w).filter((i) => !hidden.has(i.name)); };
const lineOf = (c, w) => LINES.get(c.listed) || w.ideas.added?.find((i) => i.name === c.listed)?.line || c.idea || "";

export function ideaList(w) {
  const all = visible(w), n = {};
  for (const c of openOnes(w)) { n[c.mark] = (n[c.mark] || 0) + 1; n[`|${c.listed}`] = (n[`|${c.listed}`] || 0) + 1; }
  return {
    own: !!w.ideas.own, start: SEED,
    industries: Object.entries(INDUSTRIES).map(([id, [name]]) => ({
      id, name, open: n[id] || 0,
      ideas: all.filter((i) => i.industry === id).map((i) => ({ name: i.name, line: i.line, price: i.price, uses: i.uses, online: !!i.online, best: i.best ? PLACES.findIndex((p) => p[0] === i.best) : null, setup: setupCost(w, i.type), gives: i.gives ? BASICS[i.gives][0] : "", open: n[`|${i.name}`] || 0 })),
    })),
    twists: Object.entries(TWISTS).map(([id, [name]]) => ({ id, name, line: TWIST[id] })),
    ...(w.ideas.own ? questions(w) : {}),
  };
}
export const questions = (w) => ({ kinds: Object.entries(KINDS).map(([id, [name]]) => ({ id, name, setup: setupCost(w, id) })), needs: NEEDS.map((id) => ({ id, name: NEED[id][0] })) }); // the choices for an own idea

// Where the rupees of one sale go, biggest first, what is left last.
export const saleOf = (w, c) => { const { left, ...parts } = oneSale(w, c); return [...Object.entries(parts).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]), ["left", left]].map(([id, amount]) => ({ id, name: PART[id], amount: Math.round(amount) })); };

// ---------- reading an idea ----------
const readings = new Map(); // id -> the reading, kept for an hour
let count = 0;
export function takeReading(id, userId) {
  const x = readings.get(id);
  if (!x || x.userId !== String(userId) || Date.now() - x.at > 36e5) throw say("That reading has expired. Ask the ten people again.", 410);
  return x;
}

// An idea in a founder's own answers, as an entry of the list. The numbers it can't know are cautious guesses.
export function ideaFrom(own, name = "") {
  const [, net, trustAsk] = KINDS[own.kind];
  return { name, line: own.what, industry: own.industry, type: own.kind, serves: own.needs.map((need, i) => ({ need, how: [0.85, 0.5, 0.4, 0.3][i] })), price: own.price, uses: own.uses, replaces: REPLACES[own.replaces], online: own.online, net, effort: 0.3, trustAsk, newness: KNOWN[own.known], clarity: 0.8, show: 0.4 };
}
function offerFrom(w, { name, twist: t, place, price, own }) {
  let idea, offer;
  if (own) {
    if (!w.ideas.own) throw say("Own ideas are closed at the moment. Pick one from the list.", 403);
    idea = ideaFrom(own);
    offer = safeOffer({ ...idea, places: own.online ? [] : [place] });
  } else {
    idea = visible(w).find((i) => i.name === name);
    if (!idea) throw say("That idea isn't on the list any more. Pick another one.", 404);
    offer = safeOffer({ ...(t ? twist(idea, t) : idea), places: idea.online ? [] : [place] });
  }
  if (!idea.online && !PLACES[place]) throw say("Pick a place to start in.");
  const low = Math.ceil(offer.usual * 0.7), high = Math.max(low, Math.floor(offer.usual * 1.3)), asked = price ?? offer.usual;
  if (asked < low || asked > high) throw say(`The price can be between ${rupees(low)} and ${rupees(high)}.`);
  return { idea, offer, price: asked, low, high };
}

// Ten people and what they make of it, and one sale: the same all day long for everybody who asks about the same thing.
const tenOf = (w, idea, offer, price) => daily(w, null, `ten|${idea.name || idea.line}|${price}|${JSON.stringify(offer)}`, () => {
  const c = { id: "reading", offer, price, made: 0.7, trust: 0.2 }; // as if it were already good, but nobody knew it
  const near = offer.online ? w.people : [...new Set(offer.places)].flatMap((p) => livesIn(w, p)), all = near.map((a) => ({ a, block: barred(a, offer) })).filter((x) => !x.block || x.block === "phone").map((x) => ({ ...x, ...weigh(x.a, c, w.dials) }));
  const best = all.filter((x) => !x.block).sort((x, y) => y.value - x.value || x.a.id - y.a.id).slice(0, 6), chosen = new Set(best.map((x) => x.a.id));
  const key = `${idea.name || idea.line}|${w.day}`, rest = some(all.filter((x) => !chosen.has(x.a.id)), key, 4);
  const ten = shuffled([...best, ...rest], `${key}|order`).map(({ a, block, value, why }) => { const reason = block ? "no_phone" : `no_${why}`; return { ...face(a), helps: block ? 0 : value >= 0.5 ? 2 : value >= 0.3 ? 1 : 0, reason, short: inShort(reason), says: because(a, reason, { day: w.day }) }; });
  return { ten, sale: saleOf(w, c) };
});
export function readIdea(w, userId, asked) {
  const { idea, offer, price, low, high } = offerFrom(w, asked), id = `r${Date.now().toString(36)}${(count++).toString(36)}`, { ten, sale } = tenOf(w, idea, offer, price);
  const reasons = {};
  for (const x of ten) reasons[x.reason] = (reasons[x.reason] || 0) + 1;
  const others = openOnes(w).map((x) => ({ x, near: alike(x.offer, offer) })), left = sale.at(-1).amount;
  readings.set(id, { userId: String(userId), at: Date.now(), offer, price, listed: idea.name, line: idea.line, industry: idea.industry, twist: asked.own ? "" : asked.twist || "", own: !!asked.own, first: !!asked.own && others.every((o) => o.near < 0.5) });
  if (readings.size > 500) readings.delete(readings.keys().next().value);
  return {
    readingId: id, name: idea.name, line: idea.line, price, low, high, usual: offer.usual, uses: offer.uses, places: offer.places.map((p) => ({ id: p, name: placeName(p) })), online: offer.online, setup: setupCost(w, offer.type),
    ten, helps: ten.filter((x) => x.helps === 2).length, reasons: Object.entries(reasons).sort((x, y) => y[1] - x[1]).map(([why, n]) => ({ why, text: inShort(why), n })),
    sale, warning: left < 0 ? `At this price you lose ${rupees(-left)} on every sale.` : "",
    close: others.filter((o) => o.near >= 0.8).sort((a, b) => b.near - a.near).slice(0, 3).map(({ x }) => ({ id: x.id, name: x.name, place: x.offer.online ? "all over India" : placeName(x.offer.places[0]) })),
  };
}

// ---------- opening ----------
export const foundedAgain = (doc) => new Date(+doc.closedAt + REOPEN_DAYS * 864e5); // after closing one, the next can open from here
export async function openStartup(w, user, { readingId, name }) {
  const r = takeReading(readingId, user._id), player = await WorldPlayer.findById(user._id).lean();
  if (!player) throw say("Make your player card first.", 428);
  if (foundedBy(w, user._id)) throw say("You already run a startup. One at a time.", 409);
  const last = await WorldStartup.findOne({ founderId: user._id, status: "closed" }).sort({ closedAt: -1 }).lean(), again = last && foundedAgain(last);
  if (again > new Date()) { const n = Math.ceil((again - Date.now()) / 864e5); throw say(`Take a breath first. You can open again in ${n} real day${n === 1 ? "" : "s"}.`, 409); } // not a date: the world has its own
  if (w.basics.office.works < 0.3) throw say("The government office is closed at the moment, so nobody can register a startup. Try again later.", 409);
  if (openOnes(w).some((c) => c.name.toLowerCase() === name.toLowerCase())) throw say("There is already a startup with that name. Pick another one.", 409);
  const doc = await WorldStartup.create({ founderId: user._id, name, industry: r.industry, listed: r.listed, twist: r.twist, idea: r.own ? r.line : "", first: r.first, shares: { total: 100000, founder: 90000, fund: 10000 }, openedDay: w.day });
  const c = {
    id: String(doc._id), name, owner: String(user._id), crew: [], mark: r.industry, listed: r.listed, idea: r.own ? r.line : "", base: r.offer.places[0] ?? player.home, offer: structuredClone(r.offer), price: r.price,
    made: 0.25, service: 0.5, trust: 0.2, cash: 0, size: 1, pay: 0, launched: null, closed: null, supply: {}, trade: 1, loan: null, posted: {}, customers: 0, past: [], whys: [], marks: {}, openedDay: w.day, priceDay: null, raisedDay: null, seenAt: Date.now(),
  };
  c.away = { day: w.day, won: 0, lost: 0 };
  openBooks(w, c);
  w.companies.push(c);
  money(w, c, SEED, "From startsy, for 10% of the company");
  money(w, c, -setupCost(w, c.offer.type), "Opening: the place, the tools and the registration", { what: "opening" });
  record({ kind: "news", startupId: c.id, userId: user._id, text: `${who(user)} opened ${name}${c.offer.online ? " for all of India" : ` in ${placeName(c.offer.places[0])}`}.` });
  return c;
}

// ---------- decisions that need no hands ----------
export function launch(w, c) {
  if (c.launched != null) throw say("It is already open for customers.", 409);
  if (c.made < 0.3) throw say("It isn't ready yet. Build it a little more first.", 409);
  c.launched = w.day;
  record({ kind: "news", startupId: c.id, text: `${c.name} is open for customers${c.offer.online ? "" : ` in ${placeName(c.offer.places[0])}`}.` });
}
export const priceRange = (c) => [Math.max(1, Math.ceil(c.price * 0.7)), Math.max(1, Math.floor(c.price * 1.3))];
export function setPrice(w, c, price) {
  const [low, high] = priceRange(c), wait = c.priceDay != null ? c.priceDay + 7 - w.day : 0;
  if (wait > 0) throw say(`You changed the price a few days ago. You can change it again on ${dateOf(w, c.priceDay + 7)}.`, 409);
  if (price < low || price > high) throw say(`You can go between ${rupees(low)} and ${rupees(high)} at once.`);
  if (price === c.price) throw say("That is the price it has now.");
  if (price > c.price) c.raisedDay = w.day;
  c.price = price;
  c.priceDay = w.day;
}
export const canBorrow = (w, c) => (w.basics.bank.works < 0.5 ? 0 : Math.max(0, Math.floor(Math.max(100000, 2 * income30(c)) - (c.loan?.left || 0))));
export function loan(w, c, { take, payBack }) {
  if (take) {
    if (w.basics.bank.works < 0.5) throw say("The bank is closed at the moment.", 409);
    closeBooks(w, c);
    const before = c.cash, got = borrow(w, c, take, income30(c));
    if (!got) throw say("The bank won't lend you more at the moment.", 409);
    c.cash = before; // borrow() added it already; money() adds it again, with its line
    money(w, c, got, "Loan from the bank");
    return got;
  }
  if (!c.loan) throw say("You don't owe the bank anything.", 409);
  const pay = Math.min(payBack, c.loan.left);
  if (pay > free(w, c)) throw say("You don't have that much to spare.", 409);
  c.loan.left -= pay;
  if (c.loan.left < 1) c.loan = null;
  money(w, c, -pay, "Paid back to the bank early", { what: "loan" });
  return pay;
}
export function setTrade(c, percent) {
  if (!c.offer.gives) throw say("Your startup has nothing other startups could buy.", 409);
  c.trade = percent / 100;
}
// Back to the game's own supplier. (Buying from another startup needs its yes: team.js.)
export function buyFromGame(w, c, basic) { if (!buyFrom(w, c, basic, null)) throw say("Your startup doesn't need that."); }

// ---------- what a page about a startup shows ----------
const lastDays = (c, w, n) => (c.whys || []).filter(([day]) => w.day - day < n);
export function reasonsOf(w, c, days = 30) { // why people said no or left, most common first
  const n = {};
  for (const [, no] of lastDays(c, w, days)) for (const [why, k] of Object.entries(no)) n[why] = (n[why] || 0) + k;
  return Object.entries(n).filter(([why]) => why !== "no_later").sort((a, b) => b[1] - a[1]);
}
const raised = (w, c) => c.raisedDay != null && w.day - c.raisedDay < 60;
const whySection = (w, c) => daily(w, c, "whys", () => {
  const top = reasonsOf(w, c).slice(0, 6), said = new Map(top.map(([why]) => [why, []]));
  for (const a of w.people) for (const why of new Set(a.mem.filter((m) => m[1] === c.id && w.day - m[0] < 30).map((m) => m[2]))) said.get(why)?.push(a);
  return top.map(([why, n]) => ({ why, n, text: inShort(why, raised(w, c)), left: why.startsWith("left_"), move: answerTo(why), quotes: said.get(why).slice(-2).map((a) => ({ id: a.id, name: nameOf(a), place: placeName(a.p), says: because(a, why, { day: w.day, it: c.name, raised: raised(w, c) }) })) }));
});
const sellers = (w, c, k) => openOnes(w).filter((x) => x !== c && x.offer.gives === k && x.launched != null && (x.offer.online || c.offer.online || x.offer.places.some((p) => c.offer.places.includes(p))) && openOnes(w).filter((y) => y !== c && y.supply?.[k] === x.id).length < 4 * (x.size || 1));
const supplies = (w, c) => {
  const now = prices(w.basics);
  return uses(c.offer.type).map((k) => { const from = companyOf(w, c.supply?.[k]); return { id: k, name: BASICS[k][0], price: Math.round(now[k] * 100), from: from && { id: from.id, name: from.name, trade: Math.round((from.trade || 1) * 100) }, sellers: sellers(w, c, k).map((x) => ({ id: x.id, name: x.name, trade: Math.round((x.trade || 1) * 100), service: word("service", x.service) })) }; });
};
export const employed = (w, c) => daily(w, c, "staff", () => w.people.filter((a) => a.works === c.id));
const gives = (w, c) => c.offer.gives && { basic: c.offer.gives, name: BASICS[c.offer.gives][0], trade: Math.round((c.trade || 1) * 100), buyers: openOnes(w).filter((x) => x.supply?.[c.offer.gives] === c.id).map((x) => ({ id: x.id, name: x.name })), room: 4 * (c.size || 1) };

// Shares: earned in 12 monthly parts, nothing in the first two months.
export const earned = (seat, day) => { const months = Math.floor(((seat.leftDay ?? day) - seat.sinceDay) / 30); return months < 2 ? 0 : Math.round((seat.granted * Math.min(12, months)) / 12); };

export const short = (w, c) => ({ id: c.id, name: c.name, mark: c.mark, line: lineOf(c, w), place: c.offer.online ? "All of India" : placeName(c.offer.places[0]), placeId: c.base, online: c.offer.online, launched: c.launched != null, customers: c.customers || 0, price: c.price });

// c: the company in the world, or null once it has closed (then doc.final has the last numbers, and everybody who ever had a
// seat still counts as its team).
export async function startupPage(w, doc, c, viewer) {
  const uid = String(viewer._id), seats = doc.status === "closed" ? [...new Map(doc.team.map((t) => [String(t.userId), t])).values()] : doc.team.filter((t) => t.leftDay == null), isFounder = String(doc.founderId) === uid, isTeam = isFounder || seats.some((t) => String(t.userId) === uid);
  const [cards, voices] = await Promise.all([cardsById([doc.founderId, ...doc.team.map((t) => t.userId)]), WorldLine.find({ startupId: doc._id, kind: "street" }).sort({ _id: -1 }).limit(8).lean()]);
  const base = {
    id: String(doc._id), name: doc.name, mark: doc.industry, industry: INDUSTRIES[doc.industry]?.[0] || "", listed: doc.listed, line: c ? lineOf(c, w) : doc.final?.line || doc.idea, twist: TWISTS[doc.twist]?.[0] || "", first: doc.first,
    status: doc.status, opened: dateOf(w, doc.openedDay), closed: doc.closedDay != null ? dateOf(w, doc.closedDay) : null, founder: authorCard(cards.get(String(doc.founderId))), isFounder, isTeam,
    team: seats.map((t) => ({ user: authorCard(cards.get(String(t.userId))), title: t.title, since: dateOf(w, t.sinceDay), isMe: String(t.userId) === uid })).filter((t) => t.user),
    voices: voices.map((v) => ({ text: v.text, mood: v.mood, date: dateOf(w, v.day), who: v.personId })),
  };
  base.voices = base.voices.map((v) => ({ ...v, who: personOf(w, v.who) })).filter((v) => v.who).map((v) => ({ ...v, who: face(v.who) }));
  if (!c) return { ...base, final: doc.final && (isTeam || viewer.isOwner) ? doc.final : { customers: doc.final?.customers || 0, lines: doc.final?.lines || [] } };

  const staff = employed(w, c), happy = c.customers ? c.today?.happy : null;
  Object.assign(base, {
    places: c.offer.places.map((p) => ({ id: p, name: placeName(p) })), online: c.offer.online, baseId: c.base, price: c.price, uses: c.offer.uses, launched: c.launched != null ? dateOf(w, c.launched) : null, customers: c.customers || 0, happy: happy != null ? word("happy", happy) : null,
    needs: c.offer.serves.map((s) => ({ id: s.need, name: NEED[s.need][0], helps: NEED[s.need][1].replace(/\bmy\b/g, "their") })), employs: staff.length, staff: staff.slice(0, 8).map(face), gives: gives(w, c) || null,
  });
  if (!isTeam && !viewer.isOwner) return base;

  const [lines, jobs] = await Promise.all([WorldLine.find({ startupId: doc._id, kind: "money" }).sort({ _id: -1 }).limit(20).lean(), WorldJob.find({ startupId: doc._id }).sort({ createdAt: -1 }).limit(12).lean()]);
  const people = await cardsById(jobs.flatMap((j) => [j.toId, j.byId])), t = TYPES[c.offer.type], last = jobs.find((j) => j.status === "done" && String(j.toId) === uid);
  // Work that lasts until the next visit, with room for the day or two a moment can add: half a real day, or a whole one for
  // somebody who found the last work long done (6 and 12 world days at pace 14).
  const [half, whole] = [0.43, 0.85].map((x) => Math.min(14, Math.max(3, Math.round(x * w.pace)))), usualDays = last && (w.day - last.endDay >= whole - half - 1 || last.days >= whole - 2) ? whole : half;
  return {
    ...base, chatId: doc.chatId ? String(doc.chatId) : null, helper: doc.helper,
    full: {
      cash: Math.round(c.cash), free: free(w, c), promised: Math.round(promised(w, c)), daysLeft: daysLeft(c), usual: c.offer.usual, priceRange: priceRange(c), priceWait: c.priceDay != null && c.priceDay + 7 > w.day ? dateOf(w, c.priceDay + 7) : null,
      made: { step: step("made", c.made), word: word("made", c.made) }, service: { step: step("service", c.service), word: word("service", c.service) }, trust: { step: step("trust", c.trust), word: word("trust", c.trust) }, size: c.size || 1, load: c.today?.load || 0, claim: c.offer.claim, net: c.offer.net, upi: c.offer.upi,
      past: (c.past || []).slice(-60).map(([day, customers, income, cash]) => ({ day, date: dateOf(w, day), customers, income, cash })), sales30: Math.round(income30(c)), estimate: valueOf(c), whys: whySection(w, c), sale: saleOf(w, c), supplies: supplies(w, c),
      week: t.week, setup: t.setup, usualDays, via: c.via || null, each: Math.round(c.offer.online ? w.dials.crowdOnline : w.dials.crowdLocal), bank: { left: Math.round(c.loan?.left || 0), daily: Math.round(c.loan?.daily || 0), most: canBorrow(w, c), rate: Math.round(BASICS.bank[2] * w.basics.bank.price * 10) / 10, open: w.basics.bank.works >= 0.5 },
      shares: { total: doc.shares.total, founder: doc.shares.founder, fund: doc.shares.fund }, later: c.later ? { amount: c.later.amount, customers: c.later.customers, by: dateOf(w, c.later.byDay) } : null,
      team: seats.map((s) => ({ userId: String(s.userId), pay: s.pay, granted: s.granted, earned: earned(s, w.day), days: w.day - s.sinceDay, real: s.real, isMe: String(s.userId) === uid })),
      money: lines.map((l) => ({ id: String(l._id), date: dateOf(w, l.day), text: l.text, amount: l.amount, balance: l.balance, parts: l.parts || null })),
      jobs: jobs.map((j) => ({ id: String(j._id), kind: j.kind, title: j.title, status: j.status, open: j.open, who: j.toId ? authorCard(people.get(String(j.toId))) : null, helper: !j.toId && !j.open, isMine: String(j.toId) === uid, money: j.money, fee: j.fee, result: j.result, ...((m) => ({ ends: m?.left ?? null, todo: m?.todo || 0 }))(w.moves.find((m) => m.id === String(j._id))) })),
      channels: Object.entries(CHANNELS).map(([id, [each, , , suits]]) => ({ id, name: CHANNEL[id][0], each: each * w.dials.money, suits: suits || null })),
    },
  };
}
export { lineOf };
