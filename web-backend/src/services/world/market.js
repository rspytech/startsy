// Who shares a city with whom. Startups that do the same business in the same city split its customers; how is in src/world/engine.js
// ("How a city is split"). Every record carries the last states of its own cities, d.market: [[since when, { city: [how strongly the
// others pull for every bit of effort made here, how much they count, how many, the strongest one's name and id, whether this one is
// first] }], and the deals that run (deals.js)], ...], because the server must be able to play a browser's moves again with what was true at that moment.
import { Notification } from "../../models/Notification.js";
import { CITY, counts, effort, pull } from "../../world/engine.js";
import { rivalsAt } from "../../world/rivals.js";
import { board, named, takesPart, today } from "./board.js";
import { runningOf } from "./deals.js";
import { moment } from "./economy.js";
import { touch } from "./games.js";
import { bossOf } from "./together.js";

const byGame = () => rivalsAt(today()).map((r) => [r.id, { ...r, at: [r.city], price: 2, star: 3 + r.stage * 0.2, ads: 0.06, serve: 0.9, seen: Infinity }]);
const told = new Map(); // who heard today that somebody came next door or took the lead: once a day is enough
const sum = (list, of) => list.reduce((n, x) => n + of(x), 0), round = (n) => Number(n.toPrecision(4));
const plays = (c, biz) => c.biz === biz && takesPart(c);

function neighbours(all, id, me) { // whoever does the same in one of my cities, the strongest first: { city: [{ id, c, force }] }
  const out = {};
  for (const [x, c] of [...all, ...byGame()]) if (x !== id && x !== me.from && plays(c, me.biz)) for (const city of c.at) if (me.at.includes(city)) (out[city] ||= []).push({ id: x, c, force: pull(c, city) * counts(c.stage) });
  for (const list of Object.values(out)) list.sort((a, b) => b.force - a.force);
  return out;
}
function hears(id, d, text) {
  if (id.startsWith("game-") || told.get(id) === today()) return;
  told.set(id, today());
  Notification.create({ userId: id, type: "world_rival", actorId: bossOf(d), text }).catch(() => {});
}

export async function split(d) { // looks again how the cities of this startup are split; only what makes a difference is written down
  const all = await board(), id = String(d._id);
  if (!d.card) return;
  const trade = await runningOf(d), me = d.card;
  if (!me) return;
  const last = (d.market ||= []).at(-1), was = last?.[1] || {}, now = {}, cities = counts(me.stage) ? neighbours(all, id, me) : {};
  for (const [city, list] of Object.entries(cities)) {
    const Q = sum(list, (x) => x.force) / effort(me), old = was[city], [top] = list; // it moves half of the way each time, so two big ones who answer each other settle down
    now[city] = [round(old ? (old[0] + Q) / 2 : Q), round(sum(list, (x) => counts(x.c.stage))), list.length, top.c.name, top.id, pull(me, city) * counts(me.stage) > top.force ? 1 : 0];
  }
  const same = (a, b) => b && Math.abs(a[0] / b[0] - 1) < 0.03 && a.every((v, i) => !i || v === b[i]);
  if (JSON.stringify(trade) === JSON.stringify(last?.[2] || []) && Object.keys(now).length === Object.keys(was).length && Object.keys(now).every((c) => same(now[c], was[c]))) return;
  d.market = [...d.market, [moment(), now, trade]].slice(-6);
  touch(d, true);
  for (const c of Object.keys(now)) if (now[c][5] && was[c] && !was[c][5]) hears(was[c][4], d, `${me.name} gets more customers in ${CITY[c].name} than ${was[c][3]} now.`);
}
export async function arrived(d, cities) { // it takes part in these cities from now on: whoever is there already hears about it. shortcut: ten of them at most, until a city has more than that
  const { name, biz } = d.game, me = String(d._id);
  let n = 0;
  for (const [id, c] of await board()) {
    const city = id !== me && plays(c, biz) && cities.find((x) => c.at.includes(x));
    if (city && n++ < 10) hears(id, d, `${name} does the same as ${c.name} in ${CITY[city].name} now. You share the customers.`);
  }
}
export async function market(d, city, me) { // one city in detail: what everybody there does, this startup first. part: how the others divide what it doesn't get
  if (!d?.card?.at.includes(city)) return [];
  const list = (neighbours(await board(), String(d._id), d.card)[city] || []).slice(0, 8), all = sum(list, (x) => x.force), who = new Map((await named(list.filter((x) => !x.c.game).map((x) => [x.id, x.c]), me)).map((x) => [x.id, x]));
  const row = (id, c, part) => ({ ...(who.get(id) || { id, name: c.name, biz: c.biz, city: c.city, hue: c.hue, stage: c.stage, game: c.game }), part, price: c.price, star: c.star, ads: c.ads, serve: c.serve });
  return [row(String(d._id), d.card, 0), ...list.filter((x) => x.c.game || who.has(x.id)).map((x) => row(x.id, x.c, x.force / all))];
}
