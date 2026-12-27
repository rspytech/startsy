// What a founder shows the startsy fund when they ask for a round. Founder of startsy, 2026-12-27: "keep a drop down of the things that they want to show,
// rather than just typing a box, because the users don't actually know what to show and how to show it ... along with the note if they want. And it should be
// routed to me". The page works this out while somebody chooses; the server does it again from its own copy of the game, and both sides see the same.
import { BOOK, calm, netOf } from "./engine.js";

const { rev, cogs } = BOOK, people = (s) => s.team.filter((n) => n > 0).length + 1;
export const SHOW = [ // unit: how the number is written; day: the same from a day in the books, where there is one. Without it only today's number can be shown
  { id: "rev", name: "Revenue a day", unit: "bills", now: (s) => calm(s).rev * 24, day: (b) => b[rev] },
  { id: "net", name: "Net profit a day", unit: "bills", now: (s) => calm(s).net * 24, day: netOf },
  { id: "margin", name: "Gross margin", unit: "%", now: (s) => (100 * calm(s).gross) / calm(s).rev, day: (b) => (b[rev] ? (100 * (b[rev] - b[cogs])) / b[rev] : 0) },
  { id: "served", name: "Customers an hour", unit: "", now: (s) => calm(s).served },
  { id: "star", name: "Rating", unit: "star", now: (s) => calm(s).star },
  { id: "cac", name: "Cost of a new customer", unit: "bills", now: (s) => { const r = calm(s); return r.paid ? r.ads / r.paid : 0; } },
  { id: "cash", name: "Money in the bank", unit: "bills", now: (s) => s.cash },
  { id: "cities", name: "Cities", unit: "", now: (s) => s.at.length },
  { id: "team", name: "People in charge", unit: "", now: people },
  { id: "deals", name: "Deals with other startups", unit: "", now: (s) => s.tot.deals },
];
export const HOW = [{ id: "number", name: "Number" }, { id: "chart", name: "Chart" }, { id: "growth", name: "Growth" }];
export const PARTS = [0.05, 0.1, 0.15, 0.2, 0.25]; // of the company
export const PRICES = [[0.8, "20% below its worth"], [1, "What it is worth"], [1.2, "20% above its worth"], [1.5, "50% above its worth"]]; // against what that part is worth
export const MOST = 3; // things to show

const of = (id) => SHOW.find((x) => x.id === id);
export const hows = (s, what) => HOW.map((x) => x.id).filter((how) => how === "number" || (of(what)?.day && s.days.length > 1)); // from the third day on there is something to compare
export function slide(s, what, how) { // { what, how, now, list or was }
  const x = of(what), one = { what, how, now: Math.round(x.now(s) * 100) / 100 };
  if (how === "chart") one.list = s.days.map(([day, ...b]) => [day, Math.round(x.day(b) * 100) / 100]);
  if (how === "growth") { const [day, ...b] = s.days[0]; one.was = Math.round(x.day(b) * 100) / 100; one.day = day; }
  return one;
}
export const priceOfPart = (value, part, price) => Math.round(value * part * price);
