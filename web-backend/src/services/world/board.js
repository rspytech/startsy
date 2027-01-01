// What everybody may see of a startup: on the map of India, in the rankings, on its page, on Home and on a profile. One card per
// player, in memory, made again whenever their game goes on. Only the numbers a real startup would tell the world are on it.
import { WorldGame } from "../../models/WorldGame.js";
import { Notification } from "../../models/Notification.js";
import { BUSINESSES, brief } from "../../world/businesses.js";
import { CITY, calm, clock, counts, fairOf, valueOf } from "../../world/engine.js";
import { purseOf, thing, wealth } from "../../world/life.js";
import { STAGES } from "../../world/path.js";
import { SIGN, SIGNS } from "../../world/art.js";
import { BACK, VENUES, isTeam, powerOf, worthOf } from "../../world/venues.js";
import { boardOf } from "./sights.js";
import { rivalsAt } from "../../world/rivals.js";
import { cardsById } from "../shape.js";
import { memo } from "../cache.js";
import { played } from "./games.js";

export const today = (at = Date.now()) => Math.floor((at + 5.5 * 36e5) / 864e5); // India's day, as a number
const DAY = 864e5, sum = (a) => a.reduce((n, v) => n + v, 0);
const cards = new Map(); // member's id -> card
export const sides = new Map(); // the same for companies that only their co-founders play at the moment (garage.js)
const rests = new Map(); // founder's id -> their companies that wait while they play another one: they stand in their cities and in the rankings too (founder, 2026-12-31), but take no customers from anybody
const riches = new Map(); // member's id -> { own: on their own account, things: what they have bought }, also of whoever runs no startup at the moment
const taken = new Map(); // record's id -> which startups of the game it owns, played or waiting. Whoever buys one has it alone: it is gone for everybody else until it closes or is sold to the fund (founder, 2026-12-31)
const lists = memo(15_000);
let loading = null;

export const board = () => (loading ||= WorldGame.find({ $or: [{ card: { $ne: null } }, { rich: { $ne: null } }, { "garage.0": { $exists: true } }] }).select(`card rich boss ${LOOKS.map((k) => `garage.${k}`).join(" ")}`).lean().then((rows) => {
  for (const { _id, card, rich, boss, garage } of rows) { const id = String(_id); if (!taken.has(id) && !rests.has(id)) owns(id, card, garage); if (boss) { if (card && !sides.has(id)) sides.set(id, card); continue; } if (card && !cards.has(id)) cards.set(id, card); if (rich && !riches.has(id)) riches.set(id, rich); }
  for (const { card, boss } of rows) if (card && !boss && !kings.has(card.city)) kings.set(card.city, firstIn(card.city));
  return cards;
}).catch((e) => { loading = null; throw e; }));
const LOOKS = ["id", "name", "biz", "city", "hue", "stage", "value", "own", "at", "in", "from", "openedAt"], keep = (map, id, list) => (list.length ? map.set(id, list) : map.delete(id));
function owns(id, played, garage) { // what somebody owns, after every change
  const was = JSON.stringify([taken.get(id), rests.get(id)]), wait = (garage || []).map((x) => Object.fromEntries(LOOKS.map((k) => [k, x[k]])));
  keep(taken, id, [played, ...wait].map((x) => x?.from).filter(Boolean)); keep(rests, id, wait);
  if (JSON.stringify([taken.get(id), rests.get(id)]) !== was) { lists.clear(); towns.clear(); }
}
const waiting = () => [...rests].flatMap(([id, list]) => list.map((x) => [id, sides.has(x.at) ? { ...sides.get(x.at), of: x.id } : { ...x, id: undefined, at: x.in || [x.city], opened: +new Date(x.openedAt || 0), seen: 0, of: x.id }])); // [whose, card], of: which one of theirs
export const waitsOf = (id, of) => waiting().find(([x, c]) => x === String(id) && c.of === of)?.[1];
const bought = () => new Set([...taken.values()].flat());
export const gameOnes = () => { const not = bought(); return rivalsAt(today()).filter((r) => !not.has(r.id)); }; // those the game still runs. The board is loaded by then
export const forgetBoard = () => { cards.clear(); sides.clear(); riches.clear(); taken.clear(); rests.clear(); lists.clear(); towns.clear(); kings.clear(); loading = null; };

const cardOf = (d) => {
  const s = d.game, r = calm(s);
  return {
    name: s.name, biz: s.biz, city: s.city, hue: s.hue, stage: s.stage, value: Math.round(valueOf(s)), fair: Math.round(fairOf(s)), net: Math.round(r.net), gross: Math.round(r.gross), star: Math.round(r.star * 100) / 100, at: [...s.at],
    price: s.price, ads: Math.round((100 * r.ads) / Math.max(1, r.gross)) / 100, serve: Math.round((100 * r.served) / r.want) / 100, seen: +d.seenAt || Date.now(), // what the others in a city are compared with (market.js)
    team: sum(s.team), lines: s.line.filter((n) => n > 0).length, rounds: s.rounds.length, own: Math.round(s.own * 100), badges: [...s.me.badges], rep: s.me.rep, exits: s.me.exits.slice(-5), jobs: (s.me.jobs || []).slice(-5), crew: Object.entries(s.crew).map(([h, [id, , part]]) => [Number(h), id, Math.round((part || 0) * 1000) / 1000]), firms: (s.firms || []).slice(-5).map((f) => f.slice(1, 4)),
    rev: Math.round(r.rev), buys: d.links.filter((l) => l.buys).map((l) => l.slot), sells: d.links.filter((l) => !l.buys).length, // for deals.js: what it sells in an hour, what it has a supplier for, how many it supplies
    ...(s.from && { from: s.from }), // it was run by the game before
    day: clock(s.t).day, opened: +d.openedAt, // jobs: where its founder has worked before; crew: their co-founders
  };
};
// The same startup for the owner of startsy only (Admin -> World): never part of a card.
const booksOf = (s) => { const r = calm(s); return { rev: Math.round(r.rev), spend: Math.round(r.rev - r.net), cash: Math.round(s.cash), loan: Math.round(s.loan?.owe || 0), bad: s.bad.map((b) => b.k), play: s.tot.play }; };
export function show(d) { // after every change of a game; the board is loaded by then
  owns(String(d._id), d.game && !d.game.over ? d.game : null, d.garage);
  if (d.boss) { const c = d.game && !d.game.over ? { ...cardOf(d), boss: String(d.boss) } : null; Object.assign(d, { card: c, books: c && booksOf(d.game) }); if (c) sides.set(String(d._id), c); else sides.delete(String(d._id)); return; }
  const id = String(d._id), me = d.game?.me || d.me || {}, things = me.things || [], had = riches.get(id)?.things.length || 0;
  const firms = (d.garage || []).reduce((n, x) => n + (x.at ? 0 : x.value * x.own), 0); // their part of the companies that wait
  const venues = Object.entries(d.venues || {}).filter(([v, t]) => t && VENUES[v] && (isTeam(v) || t.list.length || t.bid)).map(([v, t]) => [v, !isTeam(v) ? boardOf(v, t) : { team: t.team, name: t.name, power: powerOf(v, t), worth: worthOf(v, t), weeks: t.weeks, seen: t.seen, titles: t.titles || 0 }]); // what they own in the attractions
  const signs = d.venues?.signs;
  d.rich = purseOf(me) || things.length || firms || venues.length || signs ? { own: purseOf(me), things, ...(signs && { signs }), ...(firms && { firms }), ...(venues.length && { venues: Object.fromEntries(venues) }) } : null;
  if (d.rich) riches.set(id, d.rich); else riches.delete(id);
  if (things.length !== had) towns.clear();
  if (d.game && !d.game.over && !d.job) { if (!cards.has(id)) lists.clear(); d.card = cardOf(d); d.books = booksOf(d.game); cards.set(id, d.card); crown(id, d.card); } else { d.card = d.books = null; cards.delete(id); lists.clear(); towns.clear(); }
}
export const allVenues = (v) => [...riches].filter(([, x]) => x.venues?.[v]).map(([id, x]) => [id, x.venues[v]]); // who owns something in an attraction: [member's id, what]
export const allSigns = (v) => [...riches].filter(([, x]) => x.signs?.[v]).map(([id, x]) => [id, x.signs[v]]).sort((a, b) => b[1] - a[1]); // whose company had its name on a stadium: [member's id, since when], the newest first
export const freshMap = () => lists.clear();
export const takesPart = (c) => counts(c.stage) > 0 && Date.now() - c.seen < 3 * DAY; // it shares the customers of its cities (market.js); one nobody has played for three days takes nobody's
export const hide = (id) => { cards.delete(String(id)); riches.delete(String(id)); owns(String(id)); lists.clear(); towns.clear(); };

// ---- number one of a city: worth more than every other startup there, the one run by the game included ----------------------------------
const kings = new Map(), told = new Map(); // told: who heard today that somebody has overtaken them
let rivals = { day: 0 };
const rivalIn = (city) => { if (rivals.day !== today()) rivals = { day: today(), of: Object.fromEntries(rivalsAt(today()).map((r) => [r.city, r.value])) }; return rivals.of[city]; };
function firstIn(city) {
  let best = null;
  const least = bought().has(`game-${city}`) ? 0 : rivalIn(city);
  for (const [id, c] of cards) if (c.city === city && c.value > (best?.value ?? least)) best = { id, value: c.value };
  return best?.id || null;
}
function crown(id, c) {
  const old = kings.get(c.city), was = old && cards.get(old);
  if (old === id || (was && c.value < was.value * 1.02) || firstIn(c.city) !== id) return;
  kings.set(c.city, id);
  tell({ _id: id, game: c }, "first", c.city);
  if (!was || told.get(old) === today()) return;
  told.set(old, today());
  Notification.create({ userId: old, type: "world_crown", actorId: id, text: `${c.name} has overtaken ${was.name}: it is number one in ${CITY[c.city].name} now.` }).catch(() => {});
}
export const cardOn = (id) => cards.get(String(id)) || sides.get(String(id));
export const workers = () => new Map([...cards, ...[...sides.values()].map((c) => [c.boss, c])].flatMap(([at, c]) => c.crew.map(([h, id]) => [id, { at, h, c }]))); // who works in whose startup: member's id -> the founder's id, the department, the card
export const isFirst = (id) => { const c = cards.get(String(id)); return !!c && firstIn(c.city) === String(id); };

// ---- what has just happened in the world -----------------------------------------------------------------------------------------------
const news = [];
export function tell(d, kind, what) { // open, stage, raise, city, exit, first, deal
  const { name, biz, city, hue } = d.game, id = String(d._id), old = news.findIndex((x) => x.id === id && x.kind === kind && Date.now() - x.n < 5 * 60_000);
  if (old >= 0) news.splice(old, 1); // five new cities in a row are one piece of news
  news.push({ n: Math.max(Date.now(), (news.at(-1)?.n || 0) + 1), id, kind, what, name, biz, city, hue });
  if (news.length > 40) news.shift();
}
export const newsSince = (n, most = 4) => news.filter((x) => x.n > n && cards.has(x.id)).slice(-most);

// ---- lists ------------------------------------------------------------------------------------------------------------------------------
const small = (id, c, who) => ({ id: c.of ? `${id}-${c.of}` : id, ...(c.of && { of: c.of }), name: c.name, biz: c.biz, city: c.city, hue: c.hue, stage: c.stage, value: c.value, cities: c.at.length, ...(who && { username: who.username, by: who.name || who.username }) });
// In words, for Home and the profiles: those pages don't load the game's rules.
export const inWords = (c) => ({ name: c.name, icon: BUSINESSES[c.biz].icon, what: brief(c.biz), hue: c.hue, city: c.city, where: CITY[c.city].name, stage: c.stage, step: STAGES[c.stage].name, value: c.value, cities: c.at.length });
export async function named(rows, me) { // [[id, card]] with the founders' names, for members only; whoever is suspended is left out
  const people = await cardsById(rows.map(([id]) => id));
  return rows.filter(([id]) => people.get(id)?.status === "active").map(([id, c]) => small(id, c, me && people.get(id)));
}
export async function whoIs(ids) { // for letters and questions: id -> who sent it, with their startup if they run one
  const people = await cardsById(ids), out = {};
  for (const id of new Set(ids.filter(Boolean).map(String))) {
    const u = people.get(id), c = cards.get(id);
    if (u) out[id] = c ? small(id, c, u) : { id, username: u.username, by: u.name || u.username };
  }
  return out;
}
const sorted = () => lists.get("all", async () => [...(await board()), ...waiting()].sort((a, b) => b[1].value - a[1].value));

export const theMap = (me) => lists.get(me ? "map" : "map|guest", async () => {
  const cities = {};
  const at = (id) => (cities[id] ||= { n: 0, top: [], same: {} }); // same: how many of each business have a shop there
  for (const row of await sorted()) { const [, { city, biz, at: all }] = row, c = at(city); c.n++; if (c.top.length < 3) c.top.push(row); if (!row[1].of && takesPart(row[1])) for (const x of all) { const { same } = at(x); same[biz] = (same[biz] || 0) + 1; } }
  const best = {}; // the dearest thing somebody owns in each city stands beside its dot: [what, hue, whose id, username (for members only)]
  for (const [id, { things }] of riches) for (const [what, city, hue] of things) { const cost = thing(what)?.price || 0; if (cost > (best[city]?.cost || 0)) best[city] = { cost, row: [what, hue, id] }; }
  const people = await cardsById([...Object.values(cities).flatMap((c) => c.top.map(([id]) => id)), ...Object.values(best).map((x) => x.row[2])]); // all the names in one go
  for (const c of Object.values(cities)) c.top = await named(c.top, me);
  for (const [id, { row }] of Object.entries(best)) { const u = people.get(row[2]); if (u?.status === "active") at(id).life = [...row, ...(me ? [u.username] : [])]; }
  const signs = {}; for (const v in SIGNS) { const row = allSigns(v).find(([id, from]) => from + SIGN > Date.now() && cardOn(id)); if (row) signs[v] = cardOn(row[0]).name; }
  return { cities, signs, players: cards.size, gone: [...bought()] }; // gone: startups of the game that somebody has bought
});
// Everybody who is at home in one city, for its living town. Worked out from memory at most once in half a minute for everybody together.
const towns = memo(30_000);
export const town = (city, me) => towns.get(me ? city : `${city}|guest`, async () => ({ list: await named((await sorted()).filter(([, c]) => c.city === city).slice(0, 200), me), ...(await thingsIn(city, me)) }));
const ROOM = { homes: 40, wheels: 50, places: 20, air: 12, sea: 16, isles: 8, gifts: 14, marks: 14 }, LISTED = 300; // so many of each kind have a place in the picture (the town grows with them: art/city.js), the dearest; so many of all are told to a visitor of the city
async function thingsIn(city, me) { // things: in the picture, more: only in the list. Each [what, hue, whose: their id, username and name (names for members only)]
  const left = { ...ROOM }, all = [...riches].flatMap(([id, { things }]) => things.filter((x) => x[1] === city).map((x) => [x[0], x[2], id, thing(x[0])?.price || 0])).sort((a, b) => b[3] - a[3]); // by what it costs in the shop: a present was free
  const drawn = new Set(all.filter(([what]) => left[thing(what)?.kind]-- > 0)), rest = all.filter((x) => !drawn.has(x)).slice(0, LISTED - drawn.size), people = await cardsById([...drawn, ...rest].map((x) => x[2]));
  const tell = (rows) => rows.filter((x) => people.get(x[2])?.status === "active").map(([what, hue, id]) => { const u = people.get(id); return [what, hue, id, ...(me ? [u.username, u.name || u.username] : [])]; });
  return { things: tell([...drawn]), ...(rest.length && { more: tell(rest) }) };
}
// Who is the richest: their own account, their things, and their part of the startup they run or work in. For members only, because it is about people.
const fortunes = () => lists.get("rich", async () => {
  await board();
  const all = new Map(), add = (id, n) => all.set(id, (all.get(id) || 0) + n);
  for (const [id, x] of riches) add(id, x.own + (x.firms || 0) + wealth(x) + Object.values(x.venues || {}).reduce((n, t) => n + t.worth * BACK, 0));
  for (const [id, c] of [...cards, ...[...sides.values()].map((c) => [c.boss, c])]) { add(id, (c.value * c.own) / 100); for (const [, x, part] of c.crew) add(x, c.value * (part || 0)); }
  return [...all].filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1]);
});
export const richOf = async (id) => { // one person: { worth, things: [[what, city, hue], the dearest first] }
  const worth = (await fortunes()).find(([x]) => x === String(id))?.[1];
  return worth ? { worth: Math.round(worth), things: [...(riches.get(String(id))?.things || [])].sort((a, b) => b[3] - a[3]).map((x) => x.slice(0, 3)), ...(riches.get(String(id))?.venues && { venues: Object.entries(riches.get(String(id)).venues).filter(([v, t]) => isTeam(v) || t.n).map(([v, t]) => (isTeam(v) ? [v, t.team, t.name, t.titles] : [v, t.best[0]?.find || t.best[0]?.id || null, t.best[0]?.name || "", t.n])) }) } : null;
};
export async function richest(me) {
  const rows = await fortunes(), top = rows.slice(0, 50), people = await cardsById(top.map(([id]) => id)), at = rows.findIndex(([id]) => id === String(me._id));
  const best = (id) => (riches.get(id)?.things || []).reduce((a, x) => (!a || x[3] > a[3] ? x : a), null);
  return { list: top.filter(([id]) => people.get(id)?.status === "active").map(([id, worth]) => { const u = people.get(id), c = cards.get(id), b = best(id); return { id, username: u.username, by: u.name || u.username, avatarUrl: u.avatarUrl, worth: Math.round(worth), ...(c && { name: c.name, biz: c.biz, hue: c.hue }), ...(b && { best: [b[0], b[2]] }) }; }), place: at < 0 ? null : at + 1, of: rows.length };
}
export const NOW = 2 * 60_000; // whoever has played within the last two minutes is here
const FULL = 40; // with fewer real startups than this the ones run by the game are in the rankings too, so there is somebody to overtake
export async function ranking(kind, me, { city, ids } = {}) {
  let rows = await sorted();
  const alone = cards.size < FULL;
  if (kind === "week") rows = rows.filter(([, c]) => Date.now() - c.opened < 7 * DAY);
  if (kind === "city") rows = rows.filter(([, c]) => c.city === city);
  if (kind === "friends") rows = rows.filter(([id]) => ids.has(id));
  if (kind === "now") rows = rows.filter(([id, c]) => !c.of && id !== String(me?._id) && Date.now() - c.seen < NOW);
  const extra = alone && (kind === "india" || kind === "city") ? gameOnes().filter((r) => kind === "india" || r.city === city) : [];
  const mine = me && rows.find(([id, c]) => id === String(me._id) && !c.of);
  const list = [...(await named(rows.slice(0, 50), me)), ...extra].sort((a, b) => b.value - a.value).slice(0, 50);
  return { list, place: mine ? 1 + rows.filter(([, c]) => c.value > mine[1].value).length + extra.filter((r) => r.value > mine[1].value).length : null, of: rows.length + extra.length };
}
export const online = () => played(NOW);
