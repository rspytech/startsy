// Work in startsy world: the moves a startup can make, who does them, and the three short moments that decide how good the
// work is. A move starts at once at quality 0.45, and each moment played changes it on the spot, so playing early counts.
// Scores come from the world itself, never from an answer key: somebody who has talked to people does better.
import { CHANNELS, NEEDS, PLACES, TYPES } from "./config.js";
import { alike } from "./control.js";
import { uses } from "./economy.js";
import { barred, sees, weigh } from "./mind.js";
import { clamp } from "./people.js";
import { WorldStartup } from "../../models/WorldStartup.js";
import { authorCard, cardsById } from "../shape.js";
import { workCache } from "../cache.js";
import { later, record, stepMs, touch } from "./run.js";
import { jobById, newJob, saveJob, startupById } from "./records.js";
import { free, money } from "./books.js";
import { daily, forgetSums, livesIn, personOf } from "./kept.js";
import { CHANNEL, JOB, KIND, NEED, because, channelName, inShort, rupees } from "./voice.js";
import { companyOf, dateOf, face, noise, placeName, shuffled, some, step, word } from "./view.js";
import { nameOf } from "./names.js";
import { reasonsOf, say, takeReading, who } from "./startup.js";
import { notify } from "../hq.js";
import { chatLine } from "./team.js";

export const HELPER_PAY = 15000;
const FIX = { // the engine's change, days, money, and the reasons it answers
  trust: ["Earn trust", { trustAsk: -0.15 }, 7, 6000, ["no_trust"]],
  easier: ["Make it easier to use", { effort: -0.12 }, 7, 6000, ["no_trouble"]],
  explain: ["Explain it better", { newness: -0.15, clarity: 0.1 }, 5, 4000, ["no_strange", "no_unclear"]],
  showy: ["Make it worth showing", { show: 0.15 }, 7, 5000, ["no_later", "left_drift"]],
  offline: ["Make it work without a smartphone", { net: 0, upi: 0 }, 10, 12000, ["no_phone", "left_phone"]],
};
export const KINDS = ["build", "tell", "serve", ...Object.keys(FIX), "place", "grow", "change"];
const LINES = { // one line under each move on the page
  build: "Better work helps more than a lower price.", tell: "Pick the place where your people are.", serve: "Fewer people leave, and they talk about you.",
  trust: "Checks, a trial and a guarantee. For people who don't know you yet.", easier: "Fewer steps. For people who say it's too much effort.", explain: "For people who say it's strange, or who don't understand it.",
  showy: "People show it around, and that brings others.", offline: "Works on any phone and with cash.", place: "The same startup in one more place.", grow: "Room for more customers, and higher monthly costs.", change: "Keep the team and the money, and start on another idea.",
};

// ---------- planning a move: what it costs, how long it takes, whom it reaches ----------
// What is added up over many people is added up once a world day (kept.js).
const around = (w, places) => (places.length ? [...new Set(places)].flatMap((p) => livesIn(w, p)) : w.people);
const audience = (w, c) => daily(w, c, "audience", () => around(w, c.offer.online ? [] : c.offer.places).filter((a) => !barred(a, c.offer))); // the people this startup is for
const buyers = (w, c) => daily(w, c, "buyers", () => w.people.filter((a) => a.buys[c.id]));
const mean = (list, f) => (list.length ? list.reduce((s, x) => s + f(x), 0) / list.length : 0);
const wantedBy = (w, c) => { const all = daily(w, c, "wants", () => NEEDS.map((_, i) => mean(audience(w, c), (a) => a.need[i]))); return (need) => all[NEEDS.indexOf(need)]; };
const reaches = (w, c, via) => daily(w, c, `sees|${via}`, () => mean(audience(w, c), (a) => sees(a, via))); // how many of them notice things there
const hears = (via, need) => !CHANNELS[via][3] || CHANNELS[via][3].includes(need);
const amount = (x, least, usual) => { const n = Math.round(x ?? usual); if (n < least) throw say(`This needs at least ${rupees(least)}.`); return n; };
const between = (x, lo, hi, usual) => { const n = Math.round(x ?? usual); if (n < lo || n > hi) throw say(`This takes between ${lo} and ${hi} days.`); return n; };

const gained = (o, kind) => (kind === "offline" ? !o.net && !o.upi : Object.entries(FIX[kind][1]).every(([k, v]) => (v < 0 ? o[k] <= (k === "trustAsk" ? 0.11 : 0.06) : o[k] >= 0.99))); // nothing left to gain
const round500 = (x) => Math.max(1000, Math.round(x / 500) * 500);
const usualWork = (t, days, share = 1) => round500((share * t.week * days) / 7);
// What to spend on telling people unless the founder says otherwise: ₹2,000 a day, at most a tenth of the money, and never more than the people there can hear.
const usualTell = (w, c, days, most = Infinity) => Math.max(1000, Math.floor(Math.min(2000 * days, free(w, c) / 10, most) / 1000) * 1000);

export function plan(w, c, x, userId) {
  const o = c.offer, t = TYPES[o.type], { kind } = x, base = { kind, warn: "", reach: null, params: {} };
  if (FIX[kind]) {
    const [title, patch, days, cost] = FIX[kind];
    if (gained(o, kind)) throw say("There is nothing left to gain here.", 409);
    return { ...base, title, days, money: cost, move: { kind: "fix", patch } };
  }
  if (kind === "build") {
    const days = between(x.days, 3, 21, 7);
    return { ...base, title: "Build it better", days, money: amount(x.money, 1000, usualWork(t, days)), move: { kind }, warn: c.made > 0.85 ? "It's already loved. More work will change little." : "" };
  }
  if (kind === "serve") {
    if (!c.customers) throw say("There are no customers to look after yet.", 409);
    const days = between(x.days, 3, 14, 7);
    return { ...base, title: "Look after customers", days, money: amount(x.money, 1000, usualWork(t, days, 0.5)), move: { kind } };
  }
  if (kind === "tell") {
    if (!CHANNELS[x.via]) throw say("Choose where people should hear about it.");
    const days = between(x.days, 3, 14, 7), lead = o.serves[0].need, places = o.online ? (x.places || []).filter((p) => PLACES[p]).slice(0, 10) : o.places, kinds = o.online ? (x.kinds || []).filter((k) => KIND[k]) : [];
    const aim = x.who || {}, target = { ...(JOB[aim.job] ? { jobs: [aim.job] } : {}), ...(["M", "F"].includes(aim.gender) ? { gender: aim.gender } : {}), ...(aim.likes ? { likes: lead } : {}) };
    const { n, there, right } = daily(w, c, `tell|${x.via}|${places}|${kinds}|${JSON.stringify(target)}`, () => {
      const crowd = around(w, places).filter((a) => (!kinds.length || kinds.includes(PLACES[a.p][2])) && (!target.jobs || target.jobs.includes(a.job)) && (!target.gender || a.g === target.gender) && (!target.likes || a.need[NEEDS.indexOf(lead)] > 0.55));
      return { n: crowd.length, there: crowd.reduce((s, a) => s + sees(a, x.via) * (o.online ? w.dials.crowdOnline * a.w : w.dials.crowdLocal), 0), right: mean(crowd, (a) => (barred(a, o) ? 0 : 1)) };
    });
    if (!n) throw say("Nobody there fits. Choose a wider group.", 409);
    const [each] = CHANNELS[x.via], cost = each * (target.likes ? 1.5 : 1) * w.dials.money;
    const cash = amount(x.money, 1000, usualTell(w, c, days, there * 4 * cost)), reach = Math.round(cash / cost);
    const warn = c.launched == null ? "You aren't open for customers yet, so nobody can buy. They may forget you by then."
      : !hears(x.via, lead) ? `People at ${x.via === "campus" ? "a college" : x.via === "mandi" ? "a wholesale market" : "a place of worship"} won't care much about "${NEED[lead][1]}". Only about 3 in 10 will listen.`
      : there < 60 ? `Hardly anyone there would notice ${channelName(x.via)}.` : right < 0.3 ? "Most of the people there can't use what you make." : reach > there * 4 ? "That is more money than there are people to reach. Spend less, or tell more places." : "";
    return { ...base, title: telling(x.via), days, money: cash, reach, warn, params: { via: x.via, places, kinds, who: target, bold: !!x.bold }, move: { kind, via: x.via, places, kinds, who: target, promise: lead } };
  }
  if (kind === "place") {
    if (o.online) throw say("Your startup already reaches all of India.", 409);
    if (!PLACES[x.place] || o.places.includes(x.place)) throw say("Choose a place where you aren't open yet.");
    if (o.places.length >= 6) throw say("Six places are the most one startup can look after.", 409);
    return { ...base, title: `Open in ${placeName(x.place)}`, days: 7, money: Math.round(0.35 * t.setup), params: { place: x.place }, move: { kind } };
  }
  if (kind === "grow") return { ...base, title: "Grow", days: 7, money: Math.round(0.6 * t.setup), move: { kind }, warn: (c.today?.load || 0) < 0.7 ? "You still have room for more customers. Growing now only raises your monthly costs." : "" };
  const r = takeReading(x.readingId, userId), near = alike(o, r.offer); // "change": another idea, read like the first one
  return { ...base, title: `Change the idea${r.listed ? `: ${r.listed}` : ""}`, days: 5, money: 10000, params: { offer: r.offer, price: r.price, listed: r.listed, line: r.line, industry: r.industry, twist: r.twist, own: r.own, first: r.first }, move: { kind }, warn: near > 0.6 ? "" : "It is quite different, so most of the work you did so far won't count." };
}
const readyAt = (w, days) => (w.paused ? null : new Date(w.nextAt + (days - 1) * stepMs(w))); // in the player's own time
export const planView = (w, { kind, title, days, money: cost, reach, warn }) => ({ kind, title, line: LINES[kind], days, money: cost, reach, warn, readyAt: readyAt(w, days) });
// Every move the page can offer, with its usual cost. `days`: how long this founder's work usually takes (startup.js, usualDays).
export const menu = (w, c, days = 7) => KINDS.map((kind) => { const t = TYPES[c.offer.type]; return { kind, name: FIX[kind]?.[0] || { build: "Build it better", tell: "Tell people", serve: "Look after customers", place: "Open one more place", grow: "Grow", change: "Change the idea" }[kind], line: LINES[kind], days: FIX[kind]?.[2] || { place: 7, grow: 7, change: 5 }[kind] || days, range: { build: [3, 21], tell: [3, 14], serve: [3, 14] }[kind] || null, money: Math.round(FIX[kind]?.[3] || { build: usualWork(t, days), tell: usualTell(w, c, days), serve: usualWork(t, days, 0.5), place: 0.35 * t.setup, grow: 0.6 * t.setup, change: 10000 }[kind]) }; }).filter((m) => (m.kind !== "place" || !c.offer.online) && (!FIX[m.kind] || !gained(c.offer, m.kind)) && (m.kind !== "serve" || c.customers));

// ---------- what goes into the moments ----------
const WORK = { // a piece of work that would serve each need better, for any kind of product
  food: ["Better ingredients, tasted by ten people", "Bigger portions that still taste right"], time: ["Cut the waiting in half", "Let people finish it in two minutes"], thrift: ["Find what can cost less, and pass it on", "A smaller size for smaller purses"],
  earn: ["Help people earn a little extra with it", "Pay people back faster"], job: ["Help people put it on their CV", "Introduce the best ones to employers"], learn: ["Explain every step, not just the answer", "Add short lessons to it"], child: ["Make it safe and fun for children", "Let parents follow along"],
  health: ["Have a doctor look it over", "Make the healthy way the easy way"], elders: ["Bigger letters, and a person to call", "Let children set it up for their parents"], looks: ["Make it look good from every side", "Better colours and a better finish"], status: ["A version people are proud to show", "Put the customer's name on it"],
  move: ["Bring it closer to where people are", "Make it work on the road"], home: ["Make it last for years at home", "Make it fit into a small room"], fun: ["Add something to laugh about", "A small surprise every week"], people: ["Let people use it together", "Let friends invite each other"],
  faith: ["Get it ready for the festival days", "Ask an elder how it should be done"], safe: ["Check everyone who works for you", "Let people see where everything is"], calm: ["Fewer messages and fewer choices", "Say what happens next, before they ask"], money: ["Let people save a little with each use", "Clear numbers and no hidden costs"],
  paper: ["Fill in the forms for people", "Keep every receipt in one place"], shop: ["Make it quick at a busy counter", "Daily accounts without writing"], farm: ["Try it in a real field first", "Make it work in dust and rain"], make: ["Let people make it their own", "Show what others have made"],
  pets: ["Test it with a nervous dog", "Make it gentle for animals"], green: ["Drop the plastic", "Use half the power"],
};
const ANGLES = ["thrift", "time", "safe", "people", "status", "calm"]; // what any product's message could lead with
const TROUBLE = {
  food: ["The cook is ill, and lunch is at one.", "The new recipe turns out different every time."], goods: ["The first hundred boxes came with dents.", "The supplier sent the wrong size."], clothes: ["The colour runs in the first wash.", "Half of the sizes don't fit."],
  app: ["It crashes on cheap phones.", "The login code arrives ten minutes late."], teaching: ["The teacher speaks too fast for half the class.", "The exercises are harder than the lessons."], homeservice: ["Two of your people didn't turn up.", "A customer says the work wasn't finished."],
  market: ["Buyers came, and there was nothing to buy.", "A seller sent the wrong thing."], rental: ["One came back broken.", "Everyone wants it on the same Sunday."], device: ["It gets hot after an hour.", "A part breaks when it falls."], place: ["The fans stopped, and it's forty degrees.", "The neighbours complain about the noise."],
  farm: ["Half of it spoiled on the way.", "The rain came early, and the crop is late."], care: ["The nurse found a mistake in the notes.", "People wait an hour to be seen."], travel: ["The driver got lost with twelve people on board.", "The hotel gave your rooms away."],
  media: ["The first episode puts people to sleep.", "The sound is bad on small phones."], finance: ["The sums are off by three rupees.", "People don't understand the form."], agency: ["The office sent everything back.", "A customer's papers are missing a stamp."], carry: ["Two riders are down with a fever.", "A parcel went to the wrong street."],
};
const WAITING = [ // customers who called, from the angriest to the calmest
  ["I'm this close to stopping.", "I've called twice this week.", "I told my sister not to buy it."], ["It's been a bad month with you.", "It used to be better.", "I still use it. I don't know for how long."],
  ["It's fine. It could be quicker.", "Small thing, but the bill came late.", "I expected a bit more, that's all."], ["All good. I only had a question.", "No problem here. My neighbour asked about you.", "I just wanted to say it works."],
];
const LEAVING = { // why customers leave: [as a thing to stop, as an angry customer says it, the answer that fits]
  price: ["It costs more than they can keep paying", "Every month I look at your bill and think: no.", "Offer a smaller plan they can afford"],
  service: ["Nobody answers when they call", "Late again, and again nobody picked up.", "Say sorry, and give them one person to call"],
  promise: ["It isn't what we promised", "You said it would change my day. It hasn't.", "Tell them honestly what it can and can't do"],
  weak: ["It changes too little for them", "I keep paying, and I still have the problem.", "Sit down with them and get more out of it"],
  drift: ["They forget that they have it", "To be honest, I forgot I still have this.", "Agree on a fixed day, and remind them"],
  rival: ["Somebody else does it better", "My cousin uses another one, and it's better.", "Ask what the other one does better, and write it down"],
};
const mood = (happy) => (happy < 0.3 ? 0 : happy < 0.45 ? 1 : happy < 0.6 ? 2 : 3);

// Why people say no or leave, as shares: this startup's own last 30 days, or a look at the people it is for while there is too little.
const shares = (w, c) => daily(w, c, "shares", () => {
  const own = reasonsOf(w, c), n = own.reduce((s, x) => s + x[1], 0);
  if (n >= 5) return Object.fromEntries(own.map(([why, k]) => [why, k / n]));
  const count = {}, crowd = some(around(w, c.offer.online ? [] : c.offer.places).filter((a) => ["", "phone"].includes(barred(a, c.offer))), `${c.id}|${w.day}`, 400);
  for (const a of crowd) { const why = barred(a, c.offer) ? "no_phone" : `no_${weigh(a, c, w.dials).why}`; if (why !== "no_later") count[why] = (count[why] || 0) + 1; }
  const all = Object.values(count).reduce((s, x) => s + x, 0) || 1;
  return Object.fromEntries(Object.entries(count).map(([why, k]) => [why, k / all]));
});
// What makes a customer unhappy, by the engine's own rule for why people leave.
function grudge(w, c, a) {
  const b = a.buys[c.id], x = weigh(a, c, w.dials);
  return x.pinch > 1.25 || c.price / (b?.paid || c.price) > 1.12 ? "price" : c.service < 0.38 ? "service" : c.offer.claim === "bold" && c.made < 0.6 ? "promise" : x.helps < 0.35 ? "weak" : "drift";
}
const leaving = (w, c) => daily(w, c, "leaving", () => { // shares of the reasons for leaving; with nobody gone yet, what bothers the customers there are
  const own = Object.fromEntries(reasonsOf(w, c, 60).filter(([why]) => LEAVING[why.slice(5)] && why.startsWith("left_")).map(([why, n]) => [why.slice(5), n]));
  if (!Object.keys(own).length) for (const a of buyers(w, c)) { const g = grudge(w, c, a); own[g] = (own[g] || 0) + 1; }
  return own;
});

function moments(w, c, p, key) {
  const kind = FIX[p.kind] ? "fix" : p.kind, o = c.offer, at = (x) => `${w.seed}|${key}|${x}`;
  if (!["build", "tell", "serve", "fix"].includes(kind)) return [];
  const served = o.serves.map((s) => s.need), fill = (from, n) => [...new Set([...served, ...shuffled(from, at("fill"))])].slice(0, n);
  const showIt = () => { // six people: some of them are the ones this startup is for
    const care = (a) => a.need[NEEDS.indexOf(served[0])], all = around(w, o.online ? [] : o.places), right = some(audience(w, c).filter((a) => care(a) >= 0.5), at("right"), 3), taken = new Set(right.map((a) => a.id));
    const others = some(all.filter((a) => !taken.has(a.id) && (barred(a, o) || care(a) < 0.4)), at("others"), 6), six = [...right, ...others, ...some(all.filter((a) => !taken.has(a.id)), at("rest"), 9)];
    return { part: "proof", type: "show", text: "Show it to three people and listen. Who should they be?", pick: 3, choices: shuffled([...new Set(six.map((a) => a.id))].slice(0, 6), at("show")).map((id) => ({ id: String(id) })), right: right.map((a) => String(a.id)), then: [{ id: "fix", text: "Take one more day and put it right" }, { id: "ship", text: "Finish it as it is" }] };
  };
  if (kind === "build") {
    const share = 0.1 + 0.15 * noise(at("cost")), cost = Math.max(200, Math.round((share * p.money) / 100) * 100);
    return [
      { part: "aim", type: "pieces", text: "There is time for two of these. What do people here want most?", pick: 2, choices: shuffled(fill(NEEDS, 6), at("pieces")).map((need) => ({ id: need, text: WORK[need][noise(at(need)) < 0.5 ? 0 : 1] })) },
      { part: "handling", type: "trouble", text: TROUBLE[o.type][noise(at("trouble")) < 0.5 ? 0 : 1], pick: 1, choices: [{ id: "spend", text: `Spend ${rupees(cost)} to put it right`, cost }, { id: "days", text: "Take two more days for it" }, { id: "on", text: "Carry on, it will be fine" }] },
      showIt(),
    ];
  }
  if (kind === "tell") {
    const four = shuffled([p.params.via, ...shuffled(Object.keys(CHANNELS).filter((v) => v !== p.params.via), at("via")).slice(0, 3)], at("four")), top = Object.entries(shares(w, c)).sort((a, b) => b[1] - a[1]).map(([why]) => why);
    const three = [...top, "no_trust", "no_price", "no_unclear", "no_trouble"].filter((x, i, all) => all.indexOf(x) === i).slice(0, 3), people = some(audience(w, c), at("replies"), 3);
    return [
      { part: "aim", type: "lead", text: "What should the message say first?", pick: 1, choices: shuffled(fill(ANGLES, 4), at("lead")).map((need) => ({ id: need, text: `It helps you ${NEED[need][1]}` })) },
      { part: "handling", type: "channels", text: "Try two of these with a little money first. Where do people remember you?", pick: 2, choices: four.map((id) => ({ id, text: CHANNEL[id][0] })) },
      { part: "proof", type: "replies", text: "Three people wrote back. There is time to answer one, for everybody to read.", pick: 1, choices: shuffled(three.map((why, i) => ({ id: why, person: people[i]?.id ?? null, text: people[i] ? because(people[i], why, { day: w.day, it: c.name }) : inShort(why) })), at("order")) },
    ];
  }
  if (kind === "serve") {
    const mine = [...buyers(w, c)].sort((a, b) => a.buys[c.id].happy - b.buys[c.id].happy), five = [...mine.slice(0, 3), ...shuffled(mine.slice(3), at("five")).slice(0, 2)], true4 = Object.entries(leaving(w, c)).sort((a, b) => b[1] - a[1]).map(([why]) => why);
    const four = [...new Set([...true4.slice(0, 2), ...shuffled(Object.keys(LEAVING), at("stop"))])].slice(0, 4), angry = mine[0], g = grudge(w, c, angry);
    return [
      { part: "aim", type: "waiting", text: `${five.length === 1 ? "One customer is" : `${five.length} customers are`} waiting. ${five.length > 2 ? "There is time for two today." : "Talk to them."}`, pick: Math.min(2, five.length), choices: shuffled(five, at("queue")).map((a) => { const lines = WAITING[mood(a.buys[c.id].happy)]; return { id: String(a.id), says: lines[a.id % lines.length] }; }) },
      { part: "handling", type: "stop", text: "What should stop happening first?", pick: 1, choices: shuffled(four, at("why")).map((id) => ({ id, text: LEAVING[id][0] })) },
      { part: "proof", type: "angry", text: LEAVING[g][1], person: angry.id, right: g, pick: 1, choices: shuffled([g, ...shuffled(Object.keys(LEAVING).filter((x) => x !== g), at("answers")).slice(0, 3)], at("angry")).map((id) => ({ id, text: LEAVING[id][2] })) },
    ];
  }
  const s = shares(w, c), answers = FIX[p.kind][4]; // a fix: does it answer what people say?
  return [{ part: "aim", score: clamp(answers.reduce((x, why) => x + (s[why] || 0), 0) / Math.max(0.01, ...Object.values(s))), chosen: [] }, { part: "handling", score: 0.6, chosen: [] }, showIt()];
}

const WEIGHT = { aim: 0.35, handling: 0.2, proof: 0.2 };
const todo = (list) => list.filter((m) => m.score == null).length; // how many moments wait to be played
const telling = (via) => `Tell people: ${channelName(via)}`;
export const qualityOf = (list) => +Object.entries(WEIGHT).reduce((q, [part, weight]) => q + weight * (list.find((m) => m.part === part)?.score ?? 0.27), 0.25).toFixed(3);

// ---------- starting ----------
export const busy = (w, userId) => w.moves.some((m) => m.by === String(userId));
const helperOf = (c) => `helper|${c.id}`;
export const helperBusy = (w, c) => w.moves.some((m) => m.by === helperOf(c));

// hands: "me", "helper", "open" (anyone, for a fee) or the id of somebody in the team.
export async function startMove(w, c, doc, founder, x) {
  const p = plan(w, c, x, founder._id), hands = x.hands || "me", mate = doc.team.find((t) => t.leftDay == null && String(t.userId) === hands), open = hands === "open", fee = open ? Math.round(x.fee || 0) : 0, uid = String(founder._id);
  if (!["me", "helper", "open"].includes(hands) && !mate) throw say("That person isn't in your team.", 404);
  if (hands === "me" && busy(w, uid)) throw say("You are already working on something. One job at a time.", 409);
  if (hands === "helper" && !doc.helper) throw say("You don't have a helper.", 409);
  if (hands === "helper" && helperBusy(w, c)) throw say("Your helper is already working on something.", 409);
  if (mate && busy(w, hands)) throw say("They are already working on something. One job at a time.", 409);
  if (open && fee < 500) throw say(`A job for anyone needs a fee of at least ${rupees(500)}.`);
  if (open && Object.keys(c.posted || {}).length >= 3) throw say("Three open jobs at once are enough.", 409);
  if (w.moves.some((m) => m.c === c.id && m.kind === p.move.kind && ["place", "grow", "change"].includes(m.kind))) throw say("That is already under way.", 409);
  if (p.money + fee > free(w, c)) throw say(`You have ${rupees(free(w, c))} to spend. This needs ${rupees(p.money + fee)}.`, 409);
  const title = x.title || p.title, job = newJob({ startupId: doc._id, kind: p.kind, title, byId: founder._id, toId: hands === "me" ? founder._id : mate ? mate.userId : null, open, fee, money: p.money, days: p.days, params: { ...p.params, move: p.move } });
  if (open) {
    job.status = "offered";
    c.posted = { ...c.posted, [job._id]: [p.money, fee] };
    await saveJob(job);
    record({ kind: "news", startupId: c.id, userId: founder._id, text: `${c.name} is looking for somebody: ${title}. Fee ${rupees(fee)}.` });
    return job;
  }
  const name = mate ? who((await cardsById([mate.userId])).get(hands)) : hands === "helper" ? "Your helper" : "";
  await begin(w, c, job, hands === "helper" ? helperOf(c) : hands === "me" ? uid : hands, name);
  if (mate) {
    later(() => chatLine(doc, `${who(founder)} gave ${name} ${rupees(p.money)} for: ${title}`, { type: "job", id: job._id }));
    later(() => notify([mate.userId], { type: "world_job", worldId: doc._id, itemId: job._id, actorId: founder._id, text: `${who(founder)} gave you a job at ${doc.name}: ${title}` }));
  }
  return job;
}
async function begin(w, c, job, by, name) {
  const { move, ...rest } = job.params;
  if (rest.bold) c.offer.claim = "bold"; else if (job.kind === "tell") c.offer.claim = "honest";
  if (job.kind === "tell") c.via = rest.via; // next time the form starts from here
  Object.assign(job, { status: "working", startDay: w.day, endDay: w.day + job.days, moments: by.startsWith("helper") ? [] : moments(w, c, { kind: job.kind, money: job.money, params: rest }, String(job._id)) });
  job.quality = by.startsWith("helper") ? 0.5 : job.moments.length ? qualityOf(job.moments) : 0.5;
  await saveJob(job); // first the record, then the work: money never goes into work nobody knows of
  w.moves.push({ ...move, id: String(job._id), c: c.id, money: job.money, days: job.days, left: job.days, quality: job.quality, by, name, title: job.title, todo: todo(job.moments), from: { made: c.made, service: c.service, customers: c.customers || 0 }, noticed: 0, won: 0, lost: 0 });
}
export async function takeJob(w, job, user) {
  const c = companyOf(w, job.startupId), uid = String(user._id);
  if (!c || job.status !== "offered" || !c.posted?.[job._id]) throw say("Somebody else took it, or it was withdrawn.", 409);
  if (c.owner === uid || c.crew.includes(uid)) throw say("You are in this team already.", 409);
  if (busy(w, uid)) throw say("Finish the work you have first. One job at a time.", 409);
  job.toId = user._id;
  c.posted = { ...c.posted, [job._id]: [0, job.fee] }; // the money is with the work now; the fee waits until it is done
  await begin(w, c, job, uid, who(user));
  later(() => notify([job.byId], { type: "world_job", worldId: job.startupId, itemId: job._id, actorId: user._id, text: `${who(user)} took your job: ${job.title}` }));
  return job;
}
export function cancelJob(w, c, job) { // what was not spent simply stays in the company
  w.moves = w.moves.filter((m) => m.id !== String(job._id));
  if (c?.posted?.[job._id]) { c.posted = { ...c.posted }; delete c.posted[job._id]; }
  Object.assign(job, { status: "cancelled", endDay: w.day });
  later(() => saveJob(job));
}

// ---------- playing a moment ----------
function stretch(m, days) { // more days for the money that is left
  const rest = (m.money * m.left) / m.days;
  m.left += days;
  m.days += days;
  m.money = (rest * m.days) / m.left;
}
function spendNow(m, sum) { const rest = Math.max(0, (m.money * m.left) / m.days - sum); m.money = (rest * m.days) / m.left; }
const best = (choices, value) => Math.max(0.0001, ...choices.map((x) => value(x.id)));
const landing = (w, c, m) => (via) => { const [each, lands] = CHANNELS[via]; return reaches(w, c, via) * (lands / each) * (hears(via, m.promise) ? 1 : 0.3); };

const PLAY = {
  pieces(w, c, m, x, chosen) {
    const want = wantedBy(w, c), top = x.choices.map((k) => k.id).sort((a, b) => want(b) - want(a)).slice(0, 2), hit = chosen.filter((id) => top.includes(id)).length;
    return { score: (want(chosen[0]) + want(chosen[1])) / (want(top[0]) + want(top[1])), said: ["People here want other things more. A few talks will show you what.", "One of them is what people here want most.", "Both are what people here want most."][hit] };
  },
  trouble(w, c, m, x, [id]) {
    const k = x.choices.find((y) => y.id === id);
    if (id === "spend") {
      if (k.cost > free(w, c)) throw say("There isn't enough money for that.", 409);
      money(w, c, -k.cost, `Put right: ${x.text}`, { what: "work" });
      return { score: 1, said: "Put right. Nobody will notice." };
    }
    if (id === "days") stretch(m, 2);
    return id === "days" ? { score: 0.7, said: "Two days later, and it holds." } : { score: 0.2, said: "It went on. Some people will notice." };
  },
  lead(w, c, m, x, [id]) {
    const want = wantedBy(w, c), score = want(id) / best(x.choices, want);
    m.promise = id;
    return { score, said: score > 0.95 ? "That is what your people care about most." : score > 0.7 ? "Many of them care about that." : "They read the first line and scroll on." };
  },
  channels(w, c, m, x, chosen) {
    if (!x.tried) { // first: two small tries
      const each = Math.min(500, Math.floor((m.money * m.left) / m.days / 4));
      if (each < 50) throw say("There is too little money left to try anything.", 409);
      money(w, c, -2 * each, `Tried ${chosen.map(channelName).join(" and ")}`, { what: "work" });
      spendNow(m, 2 * each);
      return { more: { tried: chosen.map((id) => { const [price, lands] = CHANNELS[id], noticed = Math.max(1, Math.round(each / price)); return { id, name: CHANNEL[id][0], noticed, remember: Math.round(noticed * lands * (hears(id, m.promise) ? 1 : 0.3)), there: ((x) => (x > 0.5 ? 2 : x > 0.25 ? 1 : 0))(reaches(w, c, id)) }; }), text: "Where does the rest of the money go?", pick: 1 } };
    }
    const value = landing(w, c, m), score = value(chosen[0]) / best(x.choices, value);
    if (m.title === telling(m.via)) m.title = telling(chosen[0]);
    m.via = c.via = chosen[0];
    return { score, said: score > 0.95 ? "The best place there is for these people." : score > 0.6 ? "A good place. There is one that works a little better." : "It reaches some of them. Other places reach more." };
  },
  replies(w, c, m, x, [id]) {
    const order = Object.entries(shares(w, c)).sort((a, b) => b[1] - a[1]).map(([why]) => why), at = order.indexOf(id);
    return { score: at === 0 ? 1 : at === 1 ? 0.5 : 0.2, said: at === 0 ? "Most people were thinking the same. Good that you answered it." : at === 1 ? "Quite a few had that question." : "A fair question, and few others have it." };
  },
  waiting(w, c, m, x, chosen) {
    const people = x.choices.map((k) => personOf(w, k.id)).filter((a) => a?.buys[c.id]), sad = (a) => 1 - a.buys[c.id].happy, worst = [...people].sort((a, b) => sad(b) - sad(a)).slice(0, chosen.length), them = people.filter((a) => chosen.includes(String(a.id)));
    if (!worst.length) return { score: 0.6, said: "They had already left." };
    const score = them.reduce((s, a) => s + sad(a), 0) / Math.max(0.01, worst.reduce((s, a) => s + sad(a), 0));
    for (const a of them) { a.buys[c.id].happy = clamp(a.buys[c.id].happy + 0.15); touch(a); }
    forgetSums();
    return { score, said: `${them.map(nameOf).join(" and ")} ${them.length > 1 ? "feel" : "feels"} heard.${them.length === worst.length && them.every((a) => worst.includes(a)) ? "" : " Somebody else needed you more."}` };
  },
  stop(w, c, m, x, [id]) {
    const n = leaving(w, c), score = (n[id] || 0) / Math.max(1, ...Object.values(n));
    return { score: clamp(score, 0.1, 1), said: score > 0.95 ? "That is the reason most people leave." : score > 0.4 ? "Some leave for that. More leave for another reason." : "Hardly anyone leaves for that." };
  },
  angry(w, c, m, x, [id]) { return id === x.right ? { score: 1, said: "They calmed down. They'll stay a while longer." } : { score: 0.3, said: "They listened. It wasn't what bothered them." }; },
  show(w, c, m, x, chosen) {
    if (!x.heard) { // first: three people say what they think
      const heard = chosen.map((id) => personOf(w, id)).filter(Boolean).map((a) => { const block = barred(a, c.offer), why = `no_${block || weigh(a, c, w.dials).why}`; return { ...face(a), says: because(a, why, { day: w.day, it: c.name }), short: inShort(why) }; });
      return { more: { heard, fits: chosen.filter((id) => x.right.includes(id)).length, text: "What now?", pick: 1 } };
    }
    if (chosen[0] === "ship") return { score: 0.3, said: "Finished as it is." };
    stretch(m, 1);
    return x.fits >= 2 ? { score: 1, said: "They were the right people to ask, and it shows." } : { score: 0.5, said: "It got better for people who don't need it much." };
  },
};

export function playMoment(w, job, n, chosen) {
  const c = companyOf(w, job.startupId), m = w.moves.find((x) => x.id === String(job._id)), list = structuredClone(job.moments), x = list[n];
  if (!c || !m || job.status !== "working") throw say("This work is finished.", 409);
  if (!x || x.score != null || list.slice(0, n).some((y) => y.score == null)) throw say("That part is already done.", 409);
  const ids = x.heard ? x.then.map((k) => k.id) : x.choices.map((k) => k.id), picked = [...new Set(chosen.map(String))];
  if (picked.length !== x.pick || picked.some((id) => !ids.includes(id))) throw say(x.pick === 1 ? "Choose one." : `Choose ${x.pick}.`);
  const r = PLAY[x.type](w, c, m, x, picked);
  if (r.more) Object.assign(x, r.more, { first: picked });
  else Object.assign(x, { chosen: picked, score: +clamp(r.score).toFixed(2), said: r.said });
  job.moments = list;
  job.title = m.title;
  m.todo = todo(list);
  job.quality = m.quality = qualityOf(list);
  job.endDay = w.day + m.left;
  later(() => saveJob(job));
  return job;
}

// ---------- the end of a piece of work ----------
const count = (n, one, many) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
function outcome(w, c, m) {
  const buyer = buyers(w, c).findLast((a) => a.buys[c.id]?.since > w.day - m.days), left = m.lost ? `${count(m.lost, "customer", "customers")} left.` : "Nobody left.";
  if (m.kind === "tell") return `${count(Math.round(m.noticed), "person", "people")} noticed. ${m.won ? `${count(m.won, "new customer", "new customers")}${buyer ? `, among them ${nameOf(buyer)} from ${placeName(buyer.p)}` : ""}.` : c.launched == null ? "Nobody can buy before you open." : "Nobody bought yet."}`;
  if (m.kind === "build") { const [a, b] = [m.from.made, c.made]; return step("made", b) > step("made", a) ? `It went from "${word("made", a)}" to "${word("made", b)}".` : b - a > 0.02 ? `It got better. It is still "${word("made", b)}".` : `It hardly changed. It is "${word("made", b)}".`; }
  if (m.kind === "serve") return `Service is "${word("service", c.service)}" now. ${left}`;
  if (m.kind === "fix") return { trust: "People ask for less proof before they try it.", easier: "It takes people less effort.", explain: "People understand it faster.", showy: "People have more to show around.", offline: "It works on any phone now, and with cash." }[Object.keys(FIX).find((k) => Object.keys(FIX[k][1])[0] === Object.keys(m.patch)[0])];
  return { place: `${c.name} is open in ${placeName(m.place)} now.`, grow: "There is room for more customers now.", change: `${c.name} has a new idea now.` }[m.kind];
}
export async function finish(w, c, m) {
  const job = await jobById(m.id);
  if (!job) return;
  if (m.kind === "place" && !c.offer.places.includes(job.params.place)) c.offer.places.push(m.place = job.params.place);
  if (m.kind === "grow") c.size = (c.size || 1) + 1;
  if (m.kind === "change") {
    const p = job.params;
    c.made = clamp(c.made * alike(c.offer, p.offer));
    c.trust *= 0.6;
    Object.assign(c, { offer: structuredClone(p.offer), price: p.price, mark: p.industry, listed: p.listed, idea: p.own ? p.line : "", base: p.offer.places[0] ?? c.base, via: null, trade: 1, supply: Object.fromEntries(Object.entries(c.supply || {}).filter(([k]) => uses(p.offer.type).includes(k))) });
    for (const x of w.companies) for (const [k, seller] of Object.entries(x.supply || {})) if (seller === c.id && c.offer.gives !== k) delete x.supply[k];
    later(() => WorldStartup.updateOne({ _id: c.id }, { $set: { industry: p.industry, listed: p.listed, twist: p.twist, idea: p.own ? p.line : "", first: p.first } }));
  }
  const result = outcome(w, c, m), fee = c.posted?.[m.id]?.[1] || 0;
  if (c.posted?.[m.id]) { c.posted = { ...c.posted }; delete c.posted[m.id]; }
  if (fee) money(w, c, -fee, `Fee for ${m.name}: ${m.title}`, { userId: job.toId, what: "team" });
  Object.assign(job, { status: "done", endDay: w.day, result, quality: m.quality });
  later(async () => {
    await saveJob(job);
    workCache.clear();
    const builder = job.toId && String(job.toId) !== String(job.byId), doc = builder && (await startupById(job.startupId));
    if (doc) await chatLine(doc, `Done${job.open ? ` by ${m.name}` : ""}: ${job.title}. ${result}`, { type: "result", id: job._id });
    await notify([job.byId, ...(builder ? [job.toId] : [])], { type: "world_result", worldId: job.startupId, itemId: job._id, text: `Done: ${job.title}. ${result}` });
  });
}

// ---------- a job as its page shows it ----------
const NAME = { pieces: "What to aim for", trouble: "Something goes wrong", show: "Is it any good?", lead: "What to say first", channels: "Where to say it", replies: "Which question to answer", waiting: "Who needs you", stop: "What to stop", angry: "The angriest one" };
export async function jobView(w, job, viewer) {
  const c = companyOf(w, job.startupId), m = w.moves.find((x) => x.id === String(job._id)), uid = String(viewer._id), cards = await cardsById([job.byId, job.toId]), faces = (id) => { const a = personOf(w, id); return a ? face(a) : null; };
  const doc = c ? null : await startupById(job.startupId), mine = String(job.toId) === uid;
  return {
    id: String(job._id), kind: job.kind, title: job.title, line: LINES[job.kind], status: job.status, open: job.open, fee: job.fee, money: job.money, days: job.days, daysLeft: m?.left ?? null, readyAt: m ? readyAt(w, m.left) : null, result: job.result, quality: ["done", "working"].includes(job.status) && (mine || String(job.byId) === uid) ? Math.round(job.quality * 100) : null,
    startup: { id: String(job.startupId), name: c?.name || doc?.name || "", mark: c?.mark || doc?.industry || "", line: c ? c.offer.serves.map((s) => NEED[s.need][0].toLowerCase()).join(", ") : "", place: c ? (c.offer.online ? "all over India" : placeName(c.offer.places[0])) : "", placeId: c?.base ?? null }, started: job.startDay != null ? dateOf(w, job.startDay) : null,
    by: authorCard(cards.get(String(job.byId))), to: job.toId ? authorCard(cards.get(String(job.toId))) : null, isMine: mine, isBy: String(job.byId) === uid, inTeam: !!c && (c.owner === uid || c.crew.includes(uid)),
    moments: mine ? job.moments.filter((x) => x.type).map((x) => ({ // the answers (x.right, x.fits) stay here
      n: job.moments.indexOf(x), name: NAME[x.type], type: x.type, text: x.text, pick: x.pick, done: x.score != null, said: x.said || "", chosen: x.chosen || [], first: x.first || [],
      person: x.person != null ? faces(x.person) : null, tried: x.tried || null, heard: x.heard || null,
      choices: (x.heard ? x.then : x.choices).map((k) => ({ id: k.id, text: k.text || "", says: k.says || "", cost: k.cost || 0, person: ["show", "waiting"].includes(x.type) && !x.heard ? faces(k.id) : k.person != null ? faces(k.person) : null })),
    })) : [],
  };
}
