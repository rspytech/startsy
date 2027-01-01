// startsy world in the activity summary email (founder, 2026-12-26: "Those who havent created it use it like an announcement. And those
// who have used it give the updates."). Whoever has no startup yet gets the game as an announcement on top, once; after that only a line.
// Whoever runs one, or works in one, reads what has happened to it since their last email and what is new in the game.
import { Notification } from "../../models/Notification.js";
import { WorldGame } from "../../models/WorldGame.js";
import { board, inWords, ranking, workers } from "../world/board.js";
import { isOpen } from "../world/letters.js";

// What is new in the game, for those who play. Everybody reads each of them once: `at` is the day it was released.
const NEWS = [
  { at: "2027-01-01T12:00+05:30", title: "A race track in Shillong", text: "Buy one of eleven racing teams, make its car faster and win the season. Prize money goes to your own account.", path: "/world/place/track/" },
  { at: "2026-12-31T12:00+05:30", title: "Thirty-three new cars", text: "From a small hatchback to a car with sixteen cylinders. They park in your city for everybody to see.", path: "/world/life/" },
  { at: "2026-12-31T00:00+05:30", title: "Seventy-three things to buy, and to give", text: "Homes, trains, islands and landmarks stand in your city. Give one to a friend, or buy a company with your own money.", path: "/world/life/" },
  { at: "2026-12-30T00:00+05:30", title: "Deals that pay with every sale", text: "Another startup uses what you make and pays you a share of everything it sells.", path: "/world/friends/deals/" },
  { at: "2026-12-28T00:00+05:30", title: "Find a co-founder", text: "Invite a real person from startsy, agree on their part of the company and run it together.", path: "/world/admin/hire/" },
  { at: "2026-12-28T00:00+05:30", title: "The startsy fund", text: "Show your numbers, ask for money for a part of your company, and a real person answers.", path: "/world/finance/" },
  { at: "2026-12-28T00:00+05:30", title: "Money of your own", text: "Pay out what your company earns and buy homes, cars and boats that stand in the cities.", path: "/world/life/" },
  { at: "2026-12-28T00:00+05:30", title: "Buy another company", text: "Offer for another founder's startup. Part of its profit joins yours.", path: "/world/friends/deals/" },
  { at: "2026-12-26", title: "Competition in every city", text: "Startups in the same business share a city's customers. The better price, quality and marketing get more of them.", path: "/world/marketing/customers/" },
];

const mineOf = async (c, id, job) => { const { place, of } = await ranking("india", { _id: id }); return { kind: "mine", ...inWords(c), place, of, job }; };

// { kind: "new" | "mine", fresh: is it worth an email by itself, ... }. hide: whoever is blocked.
export async function worldFor(user, since, hide = []) {
  const id = String(user._id), last = user.worldMail || {}, all = await board(), job = all.has(id) ? null : workers().get(id), c = job?.c || all.get(id);
  const d = await WorldGame.findById(id).select("letters asked openedAt").lean();
  if (!c) return { kind: "new", first: !last.at, fresh: !last.at, back: !!d?.openedAt, players: all.size };
  const seen = last.at && last.at > since ? last.at : since;
  const told = await Notification.find({ userId: id, type: /^world_/, actorId: { $nin: hide }, createdAt: { $gt: seen } }).sort({ createdAt: -1 }).limit(20).select("text").lean();
  const w = await mineOf(c, job?.at || id, job ? "co-founder" : null);
  const happened = [...new Set(told.map((n) => n.text).filter(Boolean))].slice(0, 4);
  const waiting = (job ? 0 : d?.letters.length || 0) + (d?.asked.filter(isOpen).length || 0);
  const news = NEWS.filter((n) => !last.at || +new Date(n.at) > +last.at).map((n) => (job || c.stage < 3 ? { ...n, path: "/world/" } : n)); // those pages open later
  const before = last.name === w.name ? last : null; // the same startup as in the last email
  const grown = before ? w.value - before.value : 0;
  return { ...w, happened, waiting, news, grown, moved: before && before.step !== w.step, fresh: !!(happened.length || waiting || news.length || grown || !before) };
}
// The owner's preview of the other version: their own startup, or as an example the one that is worth the most.
export async function exampleWorld(user) {
  const own = await worldFor({ ...user, worldMail: null }, new Date(Date.now() - 30 * 864e5));
  if (own.kind === "mine") return own;
  const [id, c] = [...(await board())].sort((a, b) => b[1].value - a[1].value)[0] || [];
  return c ? { ...(await mineOf(c, id, null)), happened: [], waiting: 0, news: NEWS, grown: 0, example: true } : null;
}
export const worldMail = (w, now) => ({ at: now, ...(w.kind === "mine" && { name: w.name, value: w.value, step: w.step }) }); // what the next email is compared with
