// The people side of startsy world: the team and its chat, what players offer each other (a seat, joining, a supply deal,
// money from the fund), and what happens when a startup closes. Offers wait three real days for an answer.
import { Chat } from "../../models/Chat.js";
import { WebUser } from "../../models/WebUser.js";
import { WorldJob } from "../../models/WorldJob.js";
import { WorldLine } from "../../models/WorldLine.js";
import { WorldOffer } from "../../models/WorldOffer.js";
import { WorldPlayer } from "../../models/WorldPlayer.js";
import { WorldStartup } from "../../models/WorldStartup.js";
import { WorldTalk } from "../../models/WorldTalk.js";
import { ADMIN_EMAILS } from "../../config/admins.js";
import { pushChat } from "../../routes/chats.js";
import { memo, workCache } from "../cache.js";
import { matchChat, notify, systemMessage } from "../hq.js";
import { authorCard, cardsById } from "../shape.js";
import { blockedIds } from "../social.js";
import { BASICS } from "./economy.js";
import { buyFrom } from "./control.js";
import { valueOf } from "./mind.js";
import { clamp } from "./people.js";
import { later, record, saveEverythingNext } from "./run.js";
import { closeBooks, money } from "./books.js";
import { forgetSums } from "./kept.js";
import { flushLines, forgetLines } from "./lines.js";
import { jobsBy, lateOffers, openOffers, startupById } from "./records.js";
import { forgetTalks } from "./talks.js";
import { HELPER_PAY, busy, cancelJob } from "./jobs.js";
import { earned, employed, lineOf, say, who } from "./startup.js";
import { inShort, rupees } from "./voice.js";
import { companyOf, dateOf, openOnes, word } from "./view.js";

export const TEAM = 6, SEATS = 2; // people in a team; teams a builder can be in
const WAIT = 3 * 864e5;
const ends = () => new Date(Date.now() + WAIT);
const active = (doc) => doc.team.filter((t) => t.leftDay == null);
const seatOf = (doc, userId) => active(doc).find((t) => String(t.userId) === String(userId));
const notice = (ids, note) => later(async () => notify(await ids, note)); // it goes out when the next one is at work already
const tell = (offer, ids, doc, text, more = {}) => notice(ids, { type: "world_offer", worldId: doc._id || doc.id, itemId: offer._id, text, ...more }); // with itemId: it waits for an answer
export const chatLine = (doc, text, card) => systemMessage(doc, text, card && { type: card.type, id: String(card.id) });
export const ownerIds = async () => (await WebUser.find({ email: { $in: ADMIN_EMAILS } }).select("_id").lean()).map((u) => u._id);

// The team chat opens with the first builder and always has the same people as the team.
async function syncChat(doc) {
  const ids = [String(doc.founderId), ...active(doc).map((t) => String(t.userId))];
  if (doc.chatId) return matchChat(doc.chatId, ids, doc.founderId);
  if (ids.length < 2) return;
  const chat = await Chat.create({ type: "group", name: doc.name, ownerId: doc.founderId, worldId: doc._id, members: ids.map((userId) => ({ userId })) });
  doc.chatId = chat._id;
  await WorldStartup.updateOne({ _id: doc._id }, { $set: { chatId: chat._id } });
  await pushChat(chat);
}
function setTeam(c, doc) {
  c.crew = active(doc).map((t) => String(t.userId));
  c.pay = active(doc).reduce((s, t) => s + t.pay, 0) + (doc.helper ? HELPER_PAY : 0);
}
// New shares, so that they are p % of the company afterwards.
const fresh = (doc, p) => Math.round((doc.shares.total * p) / (100 - p));

// ---------- seats ----------
export async function offerSeat(c, doc, founder, { username, title, pay, shares }) {
  const person = await WebUser.findOne({ username: username.toLowerCase(), status: "active" }).lean();
  if (!person || String(person._id) === String(founder._id) || (await blockedIds(founder._id)).includes(String(person._id))) throw say("No one with that username.", 404);
  const asked = await WorldOffer.findOne({ kind: "join", startupId: doc._id, fromId: person._id, status: "open" });
  if (!person.roles?.includes("builder") || !(person.builder?.openToJoin || asked)) throw say(`${who(person)} isn't looking for a team at the moment.`, 409);
  if (seatOf(doc, person._id)) throw say("They are in your team already.", 409);
  const open = await WorldOffer.find({ kind: "seat", startupId: doc._id, status: "open" }).lean();
  if (open.some((o) => String(o.toId) === String(person._id))) throw say("They haven't answered your last offer yet.", 409);
  if (active(doc).length + open.length >= TEAM) throw say(`A team has ${TEAM} people at most, open offers included.`, 409);
  const offer = await WorldOffer.create({ kind: "seat", startupId: doc._id, fromId: founder._id, toId: person._id, title, pay, shares, expiresAt: ends() });
  if (asked) await asked.set({ status: "accepted" }).save();
  tell(offer, [person._id], doc, `${who(founder)} offers you a seat at ${doc.name}: ${title}`, { actorId: founder._id });
  return offer;
}
export async function askToJoin(w, c, doc, user, text) {
  const uid = String(user._id);
  if (!user.roles?.includes("builder")) throw say("Joining a team is for builders. Add the role in Settings.", 403);
  if (c.owner === uid || c.crew.includes(uid)) throw say("You are in this team already.", 409);
  if ((await blockedIds(user._id)).includes(c.owner)) throw say("This startup isn't here any more.", 404);
  if (await WorldOffer.exists({ kind: "join", startupId: doc._id, fromId: user._id, status: "open" })) throw say("They have your request. They have three days to answer.", 409);
  if ((await WorldOffer.countDocuments({ kind: "join", fromId: user._id, status: "open" })) >= 5) throw say("Five open requests at once are enough. Wait for an answer first.", 409);
  const offer = await WorldOffer.create({ kind: "join", startupId: doc._id, fromId: user._id, toId: doc.founderId, text, expiresAt: ends() });
  tell(offer, [doc.founderId], doc, `${who(user)} wants to join ${doc.name}${text ? `: "${text}"` : ""}`, { actorId: user._id });
  return offer;
}
async function takeSeat(w, c, doc, user, offer) {
  const uid = String(user._id);
  if (seatOf(doc, uid) || c.owner === uid) throw say("You are in this team already.", 409);
  if (openOnes(w).filter((x) => x.crew?.includes(uid)).length >= SEATS) throw say(`You can be in ${SEATS} teams at most. Leave one first.`, 409);
  if (active(doc).length >= TEAM) throw say("The team is full by now.", 409);
  const granted = offer.shares ? fresh(doc, offer.shares) : 0;
  doc.shares.total += granted;
  doc.team.push({ userId: user._id, title: offer.title, pay: offer.pay, granted, sinceDay: w.day });
  setTeam(c, doc);
  await doc.save();
  later(async () => { await syncChat(doc); await chatLine(doc, `${who(user)} joined as ${offer.title}`); });
  record({ kind: "news", startupId: doc._id, userId: user._id, text: `${who(user)} joined ${doc.name} as ${offer.title}.` });
}
// Somebody leaves, or the founder ends the seat. They keep the shares they earned; the rest disappears.
export async function endSeat(w, c, doc, userId, by) {
  const seat = seatOf(doc, userId), uid = String(userId), self = String(by._id) === uid, person = (await cardsById([uid])).get(uid);
  if (!seat) throw say("They aren't in this team.", 404);
  seat.leftDay = w.day;
  doc.shares.total -= seat.granted - earned(seat, w.day);
  await cancelAll(w, c, w.moves.filter((x) => x.by === uid && x.c === c.id).map((m) => m.id));
  setTeam(c, doc);
  await doc.save();
  later(async () => { await chatLine(doc, self ? `${who(person)} left the team` : `${who(by)} ended ${who(person)}'s seat`); await syncChat(doc); });
  notice([self ? doc.founderId : userId], { type: "world_note", worldId: doc._id, actorId: by._id, text: self ? `${who(person)} left ${doc.name}.` : `Your seat at ${doc.name} has ended. You keep the shares you earned.` });
}
async function cancelAll(w, c, ids) { for (const job of await jobsBy(ids)) cancelJob(w, c, job); }
export async function setHelper(w, c, doc, on) {
  if (on && active(doc).length) throw say("The helper is for founders who work alone. Your team can do it now.", 409);
  if (on && c.cash < HELPER_PAY) throw say(`A helper costs ${rupees(HELPER_PAY)} a month. There isn't enough money.`, 409);
  if (!on) await cancelAll(w, c, w.moves.filter((x) => x.by === `helper|${c.id}`).map((m) => m.id));
  doc.helper = on;
  setTeam(c, doc);
  await doc.save();
}

// ---------- startups that supply startups ----------
export async function offerSupply(w, user, { buyerId, sellerId, basic }) {
  const uid = String(user._id), buyer = companyOf(w, buyerId), seller = companyOf(w, sellerId);
  if (!buyer || !seller || ![buyer.owner, seller.owner].includes(uid)) throw say("One of the two has to be your startup.", 403);
  if (buyer.owner === seller.owner) throw say("A deal needs two founders.", 409);
  const test = { ...w, companies: w.companies.map((x) => (x === buyer ? { ...x, supply: { ...x.supply } } : x)) }, copy = test.companies.find((x) => x.id === buyer.id);
  if (!buyFrom(test, copy, basic, seller)) throw say("These two can't work together: they are in different towns, or the supplier is full or not open yet.", 409);
  if (buyer.supply?.[basic] === seller.id) throw say("You have this deal already.", 409);
  if (await WorldOffer.exists({ kind: "supply", startupId: buyer.id, sellerId: seller.id, basic, status: "open" })) throw say("They haven't answered your last offer yet.", 409);
  const to = buyer.owner === uid ? seller : buyer, offer = await WorldOffer.create({ kind: "supply", startupId: buyer.id, sellerId: seller.id, basic, fromId: user._id, toId: to.owner, expiresAt: ends() });
  tell(offer, [to.owner], to, buyer.owner === uid ? `${buyer.name} wants to buy ${BASICS[basic][0].toLowerCase()} from you` : `${seller.name} offers ${buyer.name} ${BASICS[basic][0].toLowerCase()} at ${Math.round((seller.trade || 1) * 100)}% of the usual price`, { actorId: user._id });
  return offer;
}
export async function endSupply(w, user, { buyerId, basic }) {
  const buyer = companyOf(w, buyerId), seller = buyer && companyOf(w, buyer.supply?.[basic]), uid = String(user._id);
  if (!seller || ![buyer.owner, seller.owner].includes(uid)) throw say("There is no such deal.", 404);
  buyFrom(w, buyer, basic, null);
  const other = buyer.owner === uid ? seller : buyer;
  notice([other.owner], { type: "world_note", worldId: other.id, actorId: user._id, text: other === buyer ? `${seller.name} doesn't supply you any more. You buy ${BASICS[basic][0].toLowerCase()} from the game again.` : `${buyer.name} doesn't buy from you any more.` });
}

// ---------- the fund ----------
const part = (later) => (later?.amount && later.customers && later.byDay ? later : null);
export async function offerMoney(w, owner, c, doc, { amount, shares, later }) {
  if (amount + (later?.amount || 0) > w.fund.left) throw say(`The fund has ${rupees(w.fund.left)} left.`, 409);
  if (await WorldOffer.exists({ kind: "money", startupId: doc._id, status: "open" })) throw say("They haven't answered your last offer yet.", 409);
  await WorldOffer.updateMany({ kind: "ask", startupId: doc._id, status: "open" }, { $set: { status: "countered" } }); // an offer answers a request
  const offer = await WorldOffer.create({ kind: "money", startupId: doc._id, fromId: owner._id, toId: doc.founderId, amount, shares, later: part(later), day: w.day, expiresAt: ends() });
  tell(offer, [doc.founderId], doc, `The startsy fund offers ${rupees(amount)} for ${shares}% of ${doc.name}`);
  return offer;
}
export async function askFund(w, c, doc, founder, { amount, shares, text }) {
  const last = await WorldOffer.findOne({ kind: "ask", startupId: doc._id, counterOf: null }).sort({ createdAt: -1 }).lean();
  if (last?.status === "open") throw say("The fund has your request. It has three days to answer.", 409);
  if (last && last.day + 14 > w.day) throw say(`You can ask again on ${dateOf(w, last.day + 14)}.`, 409);
  const offer = await WorldOffer.create({ kind: "ask", startupId: doc._id, fromId: founder._id, amount, shares, text, day: w.day, expiresAt: ends() });
  notice(ownerIds(), { type: "world_fund", worldId: doc._id, actorId: founder._id, text: `${doc.name} asks the fund for ${rupees(amount)} for ${shares}%` });
  return offer;
}
async function takeMoney(w, c, doc, offer) {
  const total = offer.amount + (offer.later?.amount || 0);
  if (total > w.fund.left) throw say("The fund doesn't have that much any more.", 409);
  const shares = fresh(doc, offer.shares);
  doc.shares.total += shares;
  doc.shares.fund += shares;
  await doc.save();
  w.fund.left -= total;
  money(w, c, offer.amount, `From startsy, for ${offer.shares}% of the company`);
  if (offer.later) c.later = { amount: offer.later.amount, customers: offer.later.customers, byDay: offer.later.byDay };
  record({ kind: "news", startupId: doc._id, text: `The startsy fund put ${rupees(offer.amount)} into ${doc.name}.` });
}

// ---------- answering an offer ----------
// Only one answer can win, also when two arrive at the same moment (everything here runs inside change()).
const settleOffer = (offer, status) => WorldOffer.updateOne({ _id: offer._id, status: "open" }, { $set: { status } });
const mayAnswer = (offer, user) => (offer.toId ? String(offer.toId) === String(user._id) : user.isOwner); // no receiver = the fund
async function openOffer(id, user) {
  const offer = await WorldOffer.findById(id).lean();
  if (!offer || !mayAnswer(offer, user)) throw say("This offer isn't here any more.", 404);
  if (offer.status !== "open" || offer.expiresAt < new Date()) throw say("This offer is closed.", 409);
  return offer;
}
export async function accept(w, user, id) {
  const offer = await openOffer(id, user), c = companyOf(w, offer.startupId), doc = c && (await WorldStartup.findById(c.id));
  if (!doc) throw say("This startup has closed.", 409);
  if (offer.kind === "join") throw say("Offer them a seat instead.", 409);
  if (offer.kind === "seat") await takeSeat(w, c, doc, user, offer);
  if (["money", "ask"].includes(offer.kind)) await takeMoney(w, c, doc, offer);
  if (offer.kind === "supply") {
    const seller = companyOf(w, offer.sellerId);
    if (!seller || !buyFrom(w, c, offer.basic, seller)) throw say("That doesn't work any more: the supplier has closed, moved or is full.", 409);
  }
  await settleOffer(offer, "accepted");
  const text = { seat: `${who(user)} joined ${doc.name}`, money: `The fund's ${rupees(offer.amount || 0)} are in ${doc.name}'s bank`, ask: `The fund said yes: ${rupees(offer.amount || 0)} for ${offer.shares}% of ${doc.name}`, supply: `${who(user)} said yes to your supply deal` }[offer.kind];
  notice([offer.fromId], { type: "world_offer", worldId: offer.kind === "supply" && String(offer.fromId) !== c.owner ? offer.sellerId : doc._id, actorId: offer.kind === "ask" || offer.kind === "money" ? null : user._id, text });
  return offer;
}
export async function decline(w, user, id) {
  const offer = await openOffer(id, user), doc = await startupById(offer.startupId);
  await settleOffer(offer, "declined");
  notice([offer.fromId], { type: "world_offer", worldId: offer.startupId, actorId: offer.toId ? user._id : null, text: offer.kind === "ask" ? "The fund is passing this time." : offer.kind === "join" ? `${doc?.name || "The startup"} has no seat for you at the moment` : `${who(user)} said no to your offer` });
}
export async function withdraw(user, id) {
  const r = await WorldOffer.updateOne({ _id: id, fromId: user._id, status: "open" }, { $set: { status: "withdrawn" } });
  if (!r.modifiedCount) throw say("This offer is closed.", 409);
}
// A founder may answer the fund's offer once with other numbers.
export async function counter(w, user, id, { amount, shares }) {
  const offer = await openOffer(id, user);
  if (offer.kind !== "money") throw say("Only the fund's offers can be countered.", 409);
  await settleOffer(offer, "countered");
  const doc = await startupById(offer.startupId);
  const next = await WorldOffer.create({ kind: "ask", startupId: offer.startupId, fromId: user._id, amount, shares, later: offer.later, counterOf: offer._id, day: w.day, expiresAt: ends() });
  notice(ownerIds(), { type: "world_fund", worldId: offer.startupId, actorId: user._id, text: `${doc.name} says: ${rupees(amount)} for ${shares}%` });
  return next;
}
export async function expireOffers() {
  for (const o of await lateOffers()) {
    const r = await settleOffer(o, "expired");
    if (r.modifiedCount) await notify([o.fromId], { type: "world_offer", worldId: o.startupId, text: { ask: "The fund is passing this time.", join: "Your request to join ran out without an answer.", seat: "Your seat offer ran out without an answer.", supply: "Your supply offer ran out without an answer.", money: "The founder didn't answer the fund's offer." }[o.kind] });
  }
}
export async function offersFor(w, user) {
  const uid = String(user._id), rows = (await openOffers()).filter((o) => (o.toId ? String(o.toId) === uid : user.isOwner) || String(o.fromId) === uid).slice(0, 60);
  const [cards, docs] = await Promise.all([cardsById(rows.flatMap((o) => [o.fromId, o.toId])), Promise.all(rows.flatMap((o) => [o.startupId, o.sellerId]).filter(Boolean).map(startupById))]), names = new Map(docs.filter(Boolean).map((d) => [String(d._id), { id: String(d._id), name: d.name, mark: d.industry }]));
  return rows.map((o) => {
    const c = companyOf(w, o.startupId), seller = o.sellerId && companyOf(w, o.sellerId);
    return {
      id: String(o._id), kind: o.kind, isMine: String(o.fromId) === uid, from: o.kind === "money" ? null : authorCard(cards.get(String(o.fromId))), to: o.toId ? authorCard(cards.get(String(o.toId))) : null, startup: names.get(String(o.startupId)) || null, seller: o.sellerId ? names.get(String(o.sellerId)) || null : null,
      title: o.title || "", text: o.text, pay: o.pay ?? null, shares: o.shares ?? null, amount: o.amount ?? null, later: o.later ? { ...o.later, by: dateOf(w, o.later.byDay) } : null, basic: o.basic ? { id: o.basic, name: BASICS[o.basic][0] } : null, trade: seller ? Math.round((seller.trade || 1) * 100) : null, isCounter: !!o.counterOf, open: !!c, expiresAt: o.expiresAt,
    };
  });
}

// ---------- closing ----------
const TRY = { // one thing to try next time, by what stood in the way most
  no_need: "Talk to ten people before you pick the idea.", no_rough: "Build it a little longer before you open.", no_fine: "Find people who are badly served today. The rest won't change.", no_weak: "Make it do one thing really well.", no_rival: "Pick a place or a group nobody looks after yet.",
  no_price: "Make it better before you make it cheaper.", no_trust: "Earn trust before you pay to be seen.", no_trouble: "Make it easier before you tell more people.", no_strange: "Start with people who like new things.", no_unclear: "Say it in one line, and test that line on ten people.", no_phone: "Make it work with cash and on any phone.",
  no_nothere: "Tell people in the places where you are open.", no_notme: "Tell the people it is made for, and nobody else.", left_price: "Start with a price people can keep paying.", left_service: "Look after the customers you have before you look for more.", left_promise: "Promise a little less than you can do.", left_weak: "Ask customers after the first month what has changed for them.", left_drift: "Give people a reason to come back every week.", left_rival: "Watch what the others do better.",
};
const WENT = { making: "making what you sold", fixed: "rent, tools and pay", work: "building and telling people", loan: "paying back the bank", opening: "opening", team: "the people who worked for you" };
export function closingLines(w, c) {
  const p = c.past || [], best = p.reduce((b, x, i) => { const sum = p.slice(Math.max(0, i - 29), i + 1).reduce((s, y) => s + y[2], 0); return sum > b[0] ? [sum, x[0]] : b; }, [0, null]);
  const top = (start) => Object.entries(c.all || {}).filter(([why]) => why.startsWith(start) && why !== "no_later").sort((a, b) => b[1] - a[1])[0]?.[0], [no, gone] = [top("no_"), top("left_")], spent = Object.entries(c.spent || {}).sort((a, b) => b[1] - a[1])[0];
  return [
    { label: "Best month", text: best[0] ? `${rupees(best[0])} in sales, up to ${dateOf(w, best[1])}` : "It never sold anything" },
    { label: "Why most people said no", text: no ? inShort(no) : "Nobody had the chance to" }, { label: "Why most customers left", text: gone ? inShort(gone) : "Nobody left" },
    { label: "Where most of the money went", text: spent ? `${WENT[spent[0]][0].toUpperCase()}${WENT[spent[0]].slice(1)}: ${rupees(spent[1])}` : "Nowhere" },
    { label: "Try next time", text: c.launched == null ? "Open earlier. Nobody can buy before you do." : gone && (c.all[gone] || 0) > (c.all[no] || 0) ? TRY[gone] : TRY[no] || "Tell more people, in the places where they are." },
  ];
}
// why: "money" (the engine closed it), "founder" (on purpose) or "account" (the member's account was deleted)
export async function closeStartup(w, c, why, { lastPay = false, buyers = openOnes(w).filter((x) => x !== c && Object.values(x.supply || {}).includes(c.id)) } = {}) {
  const doc = await WorldStartup.findById(c.id);
  if (!doc) { w.companies = w.companies.filter((x) => x !== c); return null; }
  const team = active(doc);
  if (lastPay) for (const t of team) { const pay = Math.min(t.pay, Math.max(0, Math.floor(c.cash))); if (pay) { t.bonus = (t.bonus || 0) + pay; money(w, c, -pay, `Last pay for ${who((await cardsById([t.userId])).get(String(t.userId)))}`, { userId: t.userId, what: "team" }); } }
  await cancelAll(w, c, [...new Set([...w.moves.filter((m) => m.c === c.id).map((m) => m.id), ...Object.keys(c.posted || {})])]);
  closeBooks(w, c);
  if (c.closed == null) { // what the engine does when the money runs out: customers go, and the people who worked there lose the job
    c.closed = w.day;
    for (const a of w.people) {
      delete a.buys[c.id];
      if (a.works === c.id) { a.works = null; a.job = "jobseeker"; a.purse = Math.round(a.purse / 1.6); a.need[4] = clamp(a.need[4] + 0.5); a.mem.push([w.day, c.id, "fired"]); }
    }
    for (const x of buyers) for (const k of Object.keys(x.supply)) if (x.supply[k] === c.id) delete x.supply[k];
    saveEverythingNext();
    forgetSums();
  }
  const most = (c.past || []).reduce((m, x) => Math.max(m, x[1]), 0), every = Math.max(1, Math.ceil((c.past || []).length / 90));
  doc.set({ status: "closed", closedDay: w.day, closedAt: new Date(), helper: false, final: { why, line: lineOf(c, w), customers: most, lines: closingLines(w, c), past: (c.past || []).filter((_, i) => i % every === 0).map(([day, customers, income]) => ({ day, date: dateOf(w, day), customers, income })), made: word("made", c.made) } });
  for (const t of team) t.leftDay = w.day;
  await doc.save();
  w.companies = w.companies.filter((x) => x !== c);
  boardCache.clear();
  later(() => WorldOffer.updateMany({ $or: [{ startupId: doc._id }, { sellerId: doc._id }], status: "open" }, { $set: { status: "withdrawn" } }));
  const age = w.day - doc.openedDay;
  record({ kind: "news", startupId: doc._id, text: `${doc.name} closed after ${age} days. ${most ? `It had ${most.toLocaleString("en-IN")} customers at its best.` : "It never found a customer."}` });
  if (doc.chatId) later(() => chatLine(doc, `${doc.name} has closed. Everyone keeps their record.`));
  notice([...team.map((t) => t.userId), ...(why === "founder" || why === "account" ? [] : [doc.founderId])], { type: "world_note", worldId: doc._id, text: `${doc.name} has closed. See what happened, in five lines.` });
  for (const x of buyers) notice([x.owner], { type: "world_note", worldId: x.id, text: `${doc.name} has closed. You buy from the game again.` });
  return doc;
}

// ---------- builders, records and boards ----------
// What someone did in the world: jobs for others with their average quality, and game money earned. Kept until a job is done or a
// team changes (workCache).
async function workOf(ids) {
  const [jobs, docs] = await Promise.all([
    WorldJob.aggregate([{ $match: { toId: { $in: ids }, status: "done", $expr: { $ne: ["$byId", "$toId"] } } }, { $group: { _id: "$toId", n: { $sum: 1 }, quality: { $avg: "$quality" }, fees: { $sum: "$fee" } } }]),
    WorldStartup.find({ "team.userId": { $in: ids } }).select("team").lean(),
  ]), by = new Map(ids.map((id) => [String(id), { jobs: 0, quality: null, fees: 0, seats: [] }]));
  for (const j of jobs) Object.assign(by.get(String(j._id)), { jobs: j.n, quality: Math.round(j.quality * 100), fees: j.fees });
  for (const d of docs) for (const t of d.team) by.get(String(t.userId))?.seats.push(t);
  return by;
}
export async function recordsOf(w, ids) {
  const missing = ids.filter((id) => !workCache.has(String(id)));
  if (missing.length) { const all = workOf(missing); for (const id of missing) workCache.put(String(id), all.then((by) => by.get(String(id)))); }
  const list = await Promise.all(ids.map((id) => workCache.get(String(id), async () => (await workOf([id])).get(String(id)))));
  return new Map(ids.map((id, i) => { const { jobs, quality, fees, seats } = list[i]; return [String(id), { jobs, quality, earned: seats.reduce((s, t) => s + Math.round((t.pay * ((t.leftDay ?? w.day) - t.sinceDay)) / 30) + (t.bonus || 0), fees), teams: seats.filter((t) => t.leftDay == null).length }]; }));
}
const lookingCache = memo(30_000, 1); // who is looking for a team, the same list for everybody who doesn't search
async function looking(find = {}, n = 100) {
  const people = await WebUser.find({ status: "active", username: { $gt: "" }, roles: "builder", "builder.openToJoin": true, ...find }).select("username name avatarUrl roles levels city builder").sort({ lastActiveAt: -1 }).limit(n).lean();
  return { people, plays: new Map((await WorldPlayer.find({ _id: { $in: people.map((u) => u._id) } }).select("path").lean()).map((p) => [String(p._id), p.path])) };
}
export async function builders(w, viewer, q = "") {
  const hidden = [...(await blockedIds(viewer._id)), String(viewer._id)], x = q && new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const { people: all, plays } = await (q ? looking({ $or: [{ name: x }, { username: x }, { "builder.skills": x }, { city: x }] }) : lookingCache.get("all", looking)), people = all.filter((u) => !hidden.includes(String(u._id))).slice(0, 60);
  const records = await recordsOf(w, people.map((u) => u._id));
  return people.map((u) => { const x = records.get(String(u._id)); return { user: authorCard(u), city: u.city || "", skills: u.builder?.skills || [], hours: u.builder?.hoursPerWeek || null, plays: plays.has(String(u._id)), busy: busy(w, u._id), free: x.teams < SEATS, jobs: x.jobs, quality: x.quality, wants: plays.get(String(u._id)) === "join" }; }).sort((a, b) => b.wants - a.wants || b.plays - a.plays || (b.quality || 0) - (a.quality || 0));
}
const boardCache = memo(60_000, 1); // the same boards for everybody, dropped at once when a startup closes or a name or a member goes
export const boards = (w) => boardCache.get("all", () => makeBoards(w));
async function makeBoards(w) {
  const open = openOnes(w), docs = new Map((await WorldStartup.find({ _id: { $in: open.map((c) => c.id) } }).select("founderId shares").lean()).map((d) => [String(d._id), d]));
  const [best, firsts] = await Promise.all([
    WorldJob.aggregate([{ $match: { status: "done", toId: { $ne: null }, $expr: { $ne: ["$byId", "$toId"] } } }, { $group: { _id: "$toId", n: { $sum: 1 }, quality: { $avg: "$quality" } } }, { $match: { n: { $gte: 5 } } }, { $sort: { quality: -1, n: -1 } }, { $limit: 10 }]),
    WorldStartup.find({ first: true }).sort({ createdAt: 1 }).limit(20).select("name founderId openedDay status").lean(),
  ]), cards = await cardsById([...open.map((c) => c.owner), ...best.map((b) => b._id), ...firsts.map((f) => f.founderId)]);
  const row = (c, value) => ({ id: c.id, name: c.name, mark: c.mark, founder: authorCard(cards.get(c.owner)), value }), top = (list, f, fits = () => true) => list.filter(fits).map((c) => row(c, f(c))).filter((x) => x.value > 0).sort((a, b) => b.value - a.value).slice(0, 10);
  return {
    valuable: top(open, (c) => { const s = docs.get(c.id)?.shares; return s ? Math.round((valueOf(c) * s.founder) / s.total) : 0; }, (c) => c.customers > 0), loved: top(open, (c) => Math.round((c.today?.happy || 0) * 100), (c) => c.customers >= 100).map((x) => ({ ...x, customers: companyOf(w, x.id).customers })), work: top(open, (c) => employed(w, c).length),
    builders: best.map((b) => ({ user: authorCard(cards.get(String(b._id))), jobs: b.n, value: Math.round(b.quality * 100) })).filter((x) => x.user), firsts: firsts.map((f) => ({ id: String(f._id), name: f.name, founder: authorCard(cards.get(String(f.founderId))), date: dateOf(w, f.openedDay), open: f.status === "open" })),
  };
}

// ---------- "Make it real": after 60 world days and 3 jobs together, both can say yes to a real HQ on startsy ----------
export async function canBeReal(w, doc) {
  const old = active(doc).filter((t) => w.day - t.sinceDay >= 60);
  if (!old.length) return new Set();
  const rows = await workCache.get(`startup|${doc._id}`, () => WorldJob.aggregate([{ $match: { startupId: doc._id, status: "done", toId: { $ne: null } } }, { $group: { _id: "$toId", n: { $sum: 1 } } }]));
  return new Set(old.map((t) => String(t.userId)).filter((id) => rows.some((r) => String(r._id) === id && r.n >= 3)));
}
export async function makeReal(w, doc, user, userId) {
  const isFounder = String(doc.founderId) === String(user._id), seat = seatOf(doc, isFounder ? userId : user._id);
  if (!seat || !(await canBeReal(w, doc)).has(String(seat.userId))) throw say("You need 60 days and 3 jobs together first.", 409);
  const first = !seat.real.founder && !seat.real.builder;
  seat.real[isFounder ? "founder" : "builder"] = true;
  await doc.save();
  const both = seat.real.founder && seat.real.builder;
  if (first || both) notice([isFounder ? seat.userId : doc.founderId], { type: "world_note", worldId: doc._id, actorId: user._id, text: both ? (isFounder ? `You both said yes. ${who(user)} can open a real HQ for ${doc.name} and invite you.` : `You both said yes. Open a real HQ for ${doc.name} and invite ${who(user)}.`) : `${who(user)} would like to make ${doc.name} real with you` });
  return both;
}

// ---------- a name an admin removed, and a member's account that is deleted ----------
export async function dropName(w, id, name = `Startup ${String(id).slice(-4)}`) {
  const doc = await WorldStartup.findById(id), c = companyOf(w, id), old = doc?.name;
  if (!doc) return;
  await flushLines(); // what isn't written yet gets the new name too
  doc.set({ name, idea: "", ...(doc.final ? { final: { ...doc.final, line: "" } } : {}) });
  await doc.save();
  if (c) Object.assign(c, { name, idea: "" });
  await Promise.all([
    WorldLine.updateMany({ startupId: doc._id, text: { $exists: true } }, [{ $set: { text: { $replaceAll: { input: "$text", find: old, replacement: name } } } }]),
    doc.chatId && Chat.updateOne({ _id: doc.chatId }, { $set: { name } }),
  ]);
  forgetLines();
  boardCache.clear();
}
export async function forgetPlayer(w, user) {
  const id = user._id, uid = String(id);
  if (w) {
    for (const c of openOnes(w).filter((x) => x.owner === uid)) await closeStartup(w, c, "account");
    for (const doc of await WorldStartup.find({ founderId: id }).select("_id").lean()) await dropName(w, doc._id, "A startup of a deleted member");
    for (const c of openOnes(w).filter((x) => x.crew?.includes(uid))) { const doc = await WorldStartup.findById(c.id); if (doc) await endSeat(w, c, doc, uid, user); }
    for (const m of w.moves.filter((x) => x.by === uid)) await cancelAll(w, companyOf(w, m.c), [m.id]);
  }
  await flushLines();
  await Promise.all([
    WorldPlayer.deleteOne({ _id: id }), WorldTalk.deleteMany({ userId: id }), WorldOffer.deleteMany({ $or: [{ fromId: id }, { toId: id }] }), WorldLine.deleteMany({ userId: id, kind: "news" }), WorldLine.updateMany({ userId: id, kind: "money" }, { $set: { userId: null, text: "Work by somebody who has left startsy" } }),
  ]);
  forgetLines();
  forgetTalks(uid);
  for (const list of [boardCache, lookingCache]) list.clear();
}
