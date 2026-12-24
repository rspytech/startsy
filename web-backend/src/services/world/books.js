// A company's money. Every rupee in or out is on a line with the balance after it, and the lines always add up to what is in
// the bank. Daily trading is bundled into one line a week, or earlier when something else happens to the money; each piece of
// work has its own line, with who did it.
import { record } from "./run.js";

const DAILY = ["income", "trade", "making", "fixed", "loan"];
export function openBooks(w, c) {
  c.books = { day: w.day, cash: 0, jobs: {} };
  c.spent = {};
  c.flow = 0;
}
// After each world day: adds the day's numbers. c.flow = what a usual day changes, to say how long the money lasts.
export function keepBooks(c, worked) { // worked = the moves this company paid for today
  const t = c.today, b = c.books;
  for (const k of DAILY) b[k] = (b[k] || 0) + (t[k] || 0);
  for (const m of worked) { const j = (b.jobs[m.id] ||= [0, m.by || "", m.name ? `${m.name}: ${m.title}` : m.title]); j[0] += m.money / m.days; }
  for (const k of ["making", "fixed", "work", "loan"]) c.spent[k] = (c.spent[k] || 0) + (t[k] || 0);
  c.flow += (t.income - t.making - t.fixed - t.loan - t.work + (c.sells ? c.sells.income - c.sells.cost : 0) - c.flow) / 14;
}
export function closeBooks(w, c) {
  const { day, cash, jobs, ...parts } = c.books, now = Math.round(c.cash), work = Object.values(jobs).map(([sum, by, text]) => ({ sum: Math.round(sum), by, text })).filter((j) => j.sum);
  let balance = now + work.reduce((s, j) => s + j.sum, 0);
  if (balance !== cash) record({ kind: "money", startupId: c.id, text: parts.income || parts.trade ? "Buying and selling" : "Rent, tools and bills", amount: balance - cash, balance, parts: { from: day, ...parts } });
  for (const j of work) record({ kind: "money", startupId: c.id, userId: /^[a-f0-9]{24}$/.test(j.by) ? j.by : null, text: j.text, amount: -j.sum, balance: (balance -= j.sum) });
  c.books = { day: w.day, cash: now, jobs: {} };
}
// Money in (+) or out (−) for one thing. what = the group for the closing summary.
export function money(w, c, amount, text, { userId = null, what = "" } = {}) {
  closeBooks(w, c);
  c.cash += amount;
  const now = Math.round(c.cash);
  record({ kind: "money", startupId: c.id, userId, text, amount: now - c.books.cash, balance: now });
  c.books.cash = now;
  if (what && amount < 0) c.spent[what] = (c.spent[what] || 0) - amount;
}

// What is already promised: to work under way, and to jobs posted for anyone to take (c.posted: job id -> [money, fee]).
export const promised = (w, c) => Object.values(c.posted || {}).reduce((s, [m, fee]) => s + m + fee, 0) + w.moves.filter((m) => m.c === c.id).reduce((s, m) => s + (m.money * m.left) / m.days, 0);
export const free = (w, c) => Math.max(0, Math.floor(c.cash - promised(w, c)));
export const daysLeft = (c) => (c.flow < -1 ? Math.max(0, Math.floor(c.cash / -c.flow)) : null); // null = the money isn't running out
