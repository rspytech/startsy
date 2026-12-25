// What the server does after each world day (the engine only knows people, companies and moves): the books, finished work,
// closings, the fund's second part, warnings, milestones, festivals and what was said on the street. From memory; what goes to
// the database (finished work, notices) follows when the day is over. Only a closing asks it in between.
import { WorldJob } from "../../models/WorldJob.js";
import { WorldStartup } from "../../models/WorldStartup.js";
import { emitTo, liveIds } from "../live.js";
import { notify } from "../hq.js";
import { later, record } from "./run.js";
import { closeBooks, daysLeft, keepBooks, money } from "./books.js";
import { forgetSums, personOf } from "./kept.js";
import { forgetJobs } from "./records.js";
import { finish } from "./jobs.js";
import { closeStartup } from "./team.js";
import { aloud, rupees } from "./voice.js";
import { dateOf, festivals, placeName, spoke } from "./view.js";
import { nameOf } from "./names.js";

const MARKS = [100, 500, 1000, 5000, 10000, 50000], WARN = 45, REASON_DAYS = 60;

export const beforeDay = (w) => ({ moves: w.moves.slice(), supply: w.companies.map((c) => [c, Object.values(c.supply || {})]), festivals: festivals(w) });

export async function settle(w, before, street) {
  for (const c of w.companies.slice()) {
    try { await settleOne(w, c, before); } catch (e) { console.error(`World day, ${c.id}:`, e); } // one startup's trouble never stops the world
  }
  const known = new Set(before.festivals);
  for (const name of festivals(w)) if (!known.has(name)) record({ kind: "news", text: `${name} ${/s$|and/.test(name) ? "have" : "has"} begun.` });

  // The street: a few voices about each startup, and a few wishes
  const name = new Map(w.companies.map((c) => [c.id, c.name])), n = {}, loud = [];
  for (const x of street) {
    const key = x.c || "wish", a = personOf(w, x.who);
    if (!a || (x.c && !name.has(x.c)) || (n[key] = (n[key] || 0) + 1) > (x.c ? 5 : 4) || loud.length >= 40) continue;
    loud.push(a.id);
    record({ kind: "street", startupId: x.c || null, personId: a.id, place: a.p, mood: x.why === "love" || x.why === "hired" ? "good" : x.why === "angry" || x.why === "fired" || x.why.startsWith("left_") ? "bad" : "", text: aloud(x, a, name.get(x.c)) });
  }
  spoke(w, loud);
  forgetSums();
}

async function settleOne(w, c, before) {
  const mine = before.moves.filter((m) => m.c === c.id), t = c.today, telling = mine.filter((m) => m.kind === "tell").length;
  keepBooks(c, mine);
  if (Object.keys(t.no).length) {
    c.whys = [...c.whys.filter(([day]) => w.day - day < REASON_DAYS), [w.day, t.no]];
    c.all ||= {};
    for (const [why, n] of Object.entries(t.no)) c.all[why] = (c.all[why] || 0) + n;
  }
  c.away.won += t.won;
  c.away.lost += t.lost;
  for (const m of mine) { m.won += t.won; m.lost += t.lost; if (m.kind === "tell") m.noticed += t.noticed / telling; }
  if (c.closed != null) return closeStartup(w, c, "money", { buyers: before.supply.filter(([x, list]) => x !== c && list.includes(c.id)).map(([x]) => x) });

  for (const m of mine) if (m.left <= 0) await finish(w, c, m);
  if (c.later) {
    if (c.customers >= c.later.customers) { money(w, c, c.later.amount, `From startsy: you reached ${c.later.customers.toLocaleString("en-IN")} customers`); note(c, `The second part from the fund is here: ${rupees(c.later.amount)}.`); c.later = null; }
    else if (w.day > c.later.byDay) { w.fund.left += c.later.amount; note(c, `The second part from the fund won't come: you needed ${c.later.customers.toLocaleString("en-IN")} customers by ${dateOf(w, c.later.byDay)}.`); c.later = null; }
  }
  if (w.day - c.books.day >= 7) closeBooks(w, c);

  if (!c.marks.first && c.customers) {
    const a = w.people.find((x) => x.buys[c.id]);
    c.marks.first = w.day;
    record({ kind: "news", startupId: c.id, text: `${c.name} has its first customer: ${nameOf(a)} from ${placeName(a.p)}.` });
    note(c, `Your first customer: ${nameOf(a)} from ${placeName(a.p)}.`);
  }
  for (const n of MARKS) if (!c.marks[n] && c.customers >= n) { c.marks[n] = w.day; record({ kind: "news", startupId: c.id, text: `${c.name} has more than ${n.toLocaleString("en-IN")} customers.` }); }
  const left = daysLeft(c);
  if (left != null && left <= WARN && !c.marks.low) { c.marks.low = w.day; note(c, `${c.name} runs out of money around ${dateOf(w, w.day + left)}. There is time to change something.`); }
  if (c.marks.low && (left == null || left > WARN + 20)) delete c.marks.low;
}
const note = (c, text) => later(() => notify([c.owner], { type: "world_note", worldId: c.id, text }));

// After a run of days: founders who are away hear about it once a day (three times, then it stays quiet), and open pages refresh.
const today = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); // India's date
export async function afterDays(w) {
  for (const c of w.companies) {
    const { won, lost, day } = c.away, left = daysLeft(c), days = w.day - day;
    if (c.launched == null || days < 7 || (!won && !lost) || Date.now() - (c.seenAt || 0) < 8 * 36e5 || c.noteOn === today() || (c.notes || 0) >= 3) continue;
    c.noteOn = today();
    c.notes = (c.notes || 0) + 1;
    note(c, `While you were away: ${[won ? `${won} new customers` : "", lost ? `${lost} left` : "", left != null ? `money for ${left} days` : ""].filter(Boolean).join(", ")}.`);
  }
  const here = liveIds();
  emitTo(here, "world", { day: w.day, spread: here.length * 200 }); // spread: within how many ms their pages look again, each at a moment of its own
}

// Once, when the world is loaded: records that don't fit it, because a server stopped at a bad moment.
export async function repair(w) {
  const open = await WorldStartup.find({ status: "open" }).select("_id createdAt").lean(), docs = new Set(open.map((d) => String(d._id))), here = new Set(w.companies.map((c) => c.id));
  w.companies = w.companies.filter((c) => docs.has(c.id));
  for (const d of open) if (!here.has(String(d._id))) await WorldStartup.updateOne({ _id: d._id }, { $set: { status: "closed", closedDay: w.day, closedAt: new Date(+d.createdAt - 30 * 864e5), final: { why: "lost", customers: 0, lines: [], past: [] } } }); // they can open again at once
  w.moves = w.moves.filter((m) => docs.has(m.c));
  await WorldJob.updateMany({ status: "working", _id: { $nin: w.moves.map((m) => m.id) } }, { $set: { status: "cancelled" } });
  forgetJobs();
}
