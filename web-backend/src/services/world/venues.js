// The attractions (src/world/venues.js): who owns what there, what it earns, and the matches. All of it is decided here; the browser only asks and shows. A record keeps what its
// member owns in `venues`, { track: a team }, and everybody else learns from the board what a visitor may know. Money goes to and from somebody's own account.
import crypto from "node:crypto";
import { num } from "../../world/money.js";
import { purseOf } from "../../world/life.js";
import * as R from "../../world/venues.js";
import { cardsById } from "../shape.js";
import { allVenues, show, tell } from "./board.js";
import { gameFor, touch } from "./games.js";
import { letterFor, note, post, say } from "./letters.js";
import { grow, sightDo, viewOf } from "./sights.js";
import { bid, hammer, lotView, sign, signFor } from "./art.js";
import { earnedIn, isOpen, worthIn } from "../../world/sights.js";

const plays = (d) => d.game && !d.game.over && !d.job; // then their own account is in a game that a browser plays too, and money reaches it as a letter
const pocket = (d) => Math.max(0, Math.floor(purseOf(plays(d) ? d.game.me : d.game?.me || d.me) + d.letters.flatMap((l) => l.does).reduce((n, x) => n + (x[0] === "purse" && x[1] < 0 ? x[1] : x[0] === "firm" && x[8] ? -x[6] : 0), 0))); // less what is paid already, in a letter that isn't open yet
function move(d, sum, what) { // to their own account, or from it
  if (!sum) return null;
  if (plays(d)) { const l = letterFor("venue", null, what, [["purse", sum]]); post(d, l); return l; }
  const me = d.game?.me || d.me; me.purse = purseOf(me) + sum;
  return null;
}
const pays = (d, sum, what) => { if (sum > pocket(d)) throw say(`You have ${num(pocket(d))} S bills on your own account.`); return move(d, -sum, what); };

// ---- the table of a season ------------------------------------------------------------------------------------------------------------------------------
function tableOf(v, week, at = Date.now()) { // every team of a place: [{ id, name, power, points, by: whose }], the best first
  const own = new Map(allVenues(v).map(([by, t]) => [t.team, { by, ...t }]));
  return R.VENUES[v].teams.map(([id, name, , , , power]) => { const t = own.get(id); return t ? { id, name: t.name, power: t.power, points: t.weeks[week] || 0, by: t.by } : { id, name, power, points: R.gamePoints(v, id, week, at) }; }).sort((a, b) => b.points - a.points || b.power - a.power);
}
function season(d, v) { // the last one is over: who has won it gets the prize, once
  const t = d.venues[v], week = R.weekOf(Date.now()) - 1;
  if (!t.weeks[week] || t.told === week) return null;
  const place = tableOf(v, week, R.weekEnds(week)).findIndex((x) => x.by === String(d._id));
  t.told = week;
  if (place) return { place: place + 1 };
  t.titles = (t.titles || 0) + 1;
  const prize = Math.round(R.worthOf(v, t) * R.TITLE);
  if (d.game) tell(d, "title", v);
  return { place: 1, prize, letter: move(d, prize, t.name) };
}
async function sweep(v) { // whoever hasn't looked after their team for two weeks has sold it
  if (v === "art") await hammer(move);
  for (const [id, t] of allVenues(v)) if (Date.now() - t.seen > R.GONE * R.DAY) {
    const d = await gameFor(id), own = d.venues?.[v];
    if (!own || Date.now() - own.seen <= R.GONE * R.DAY) continue;
    const team = R.isTeam(v), got = Math.max(0, Math.round(team ? R.worthOf(v, own) * R.BACK + R.earned(v, own, Date.now()) : worthIn(v, own, Date.now()) * (R.VENUES[v].back || 0.5) + earnedIn(v, own, Date.now()))), what = team ? own.name : `What you had at the ${R.VENUES[v].name.toLowerCase()}`;
    d.venues = { ...d.venues, [v]: undefined }; move(d, got, team ? own.name : R.VENUES[v].name); show(d); touch(d, true);
    note(id, "world_team", null, `${what} was sold for ${num(got)} S bills, because nobody had looked after it for two weeks. The money is on your own account.`);
  }
}

// ---- what a page shows ------------------------------------------------------------------------------------------------------------------------------------
function match(v, t) { // the one that is running, without what hasn't been decided yet
  const p = t.play; if (!p) return null;
  const solo = R.VENUES[v].solo, rows = solo ? R.race(v, p) : R.duel(v, p), k = p.said.length, over = k >= R.PARTS - 1, ask = !over && R.askOf(v, p.seed, k), last = k && R.askOf(v, p.seed, k - 1).answers[p.said[k - 1]];
  return { rows, part: k, plan: p.plan, ...(!solo && { foe: p.field[1][0], foeName: p.foe }), ...(R.VENUES[v].kind === "cricket" && { target: R.targetOf(p) }), ...(ask && { ask: { what: ask.what, answers: ask.answers.map((x) => x[0]) } }), ...(last && { came: [last[2], last[1]] }) };
}
const next = (v, t, table) => { const x = !R.VENUES[v].solo && table && R.foeOf(v, t, table); return x && { foe: { id: x.id, name: x.name, power: x.power } }; };
const mine = (v, t, table, at = Date.now()) => t && { ...t, play: match(v, t), skills: R.skills(v, t), power: R.powerOf(v, t), costs: t.lv.map((_, i) => R.stepCost(v, t, i)), worth: R.worthOf(v, t), form: R.formAt(t, at), ready: R.readyAt(t, at), day: R.perDay(v, t, at), till: R.earned(v, t, at), ...next(v, t, table) };
export async function view(me, v, more = {}) {
  await sweep(v);
  if (!R.isTeam(v)) {
    const d = me && (await gameFor(me._id)), born = grow(v, d?.venues?.[v]);
    if (born.length) { show(d); touch(d, true); }
    return { ...(await viewOf(me, v, d)), ...(v === "art" && (await lotView(me, d))), ...(born.length && { born: born.map((x) => x.name) }), ...(d && !plays(d) && { me: d.game?.me || d.me }), ...more };
  }
  const d = me && (await gameFor(me._id)), week = R.weekOf(Date.now()), t = d?.venues?.[v], last = t && season(d, v);
  if (last) { show(d); touch(d, true); }
  const table = tableOf(v, week), people = me ? await cardsById(table.map((x) => x.by).filter(Boolean)) : new Map();
  return { id: v, ...signFor(me, v), table: table.map(({ by, ...x }) => { const u = by && people.get(by); return { ...x, ...(by && { owned: true }), ...(u && { by, username: u.username, who: u.name || u.username }), ...(me && by === String(me._id) && { mine: true }) }; }), ends: R.weekEnds(week), mine: mine(v, t, table) || null, ...(last && { last }), ...(d && !plays(d) && { me: d.game?.me || d.me }), ...more };
}
export async function overview(me) { // what somebody owns in all of them, for Life
  await hammer(move);
  const d = await gameFor(me._id), out = {};
  for (const v in R.VENUES) { const t = d.venues?.[v]; if (t && !R.isTeam(v)) out[v] = { n: t.list.length, name: t.list.length ? `${t.list.length} ${t.list.length > 1 ? R.VENUES[v].many : R.VENUES[v].one}` : "", worth: Math.round(worthIn(v, t, Date.now())), till: earnedIn(v, t, Date.now()), ready: t.list.filter((x) => isOpen(x) && x.open <= Date.now()).length, ...(t.bid && { bid: true }) };
    else if (t) { const m = mine(v, t); out[v] = { team: t.team, name: t.name, worth: m.worth, till: m.till, ready: Math.floor(m.ready) }; } }
  return out;
}

// ---- what somebody does -----------------------------------------------------------------------------------------------------------------------------------
const DO = {
  buy(d, v, team, name) {
    const x = R.teamOf(v, team);
    if (!x) throw say("There is no such team.");
    if (d.venues?.[v]) throw say(`One ${R.VENUES[v].team} for each founder. Sell yours first.`);
    if (allVenues(v).some(([, t]) => t.team === team)) throw say("Somebody was faster. Pick another team.", 409);
    const at = Date.now(), letter = pays(d, x[4], name || x[1]);
    d.venues = { ...d.venues, [v]: { team, name: name || x[1], put: 0, lv: R.VENUES[v].parts.map(() => 0), form: 0.3, formAt: at, fit: [R.FRESH, at], till: at, seen: at, since: at, played: 0, wins: 0, titles: 0, weeks: {}, play: null } };
    if (d.game) tell(d, "team", v);
    return { letter };
  },
  name(d, v, name) { own(d, v).name = name; },
  up(d, v, i) {
    const t = own(d, v), cost = t.lv[i] !== undefined && R.stepCost(v, t, i);
    if (!cost) throw say("Better than that nobody gets.");
    const letter = pays(d, cost, t.name);
    DO.collect(d, v); // what has come in so far was earned with the team as it was: else training just before collecting would pay for itself
    t.lv[i]++; t.put += cost;
    return { letter };
  },
  collect(d, v) {
    const t = own(d, v), at = Date.now(), sum = R.earned(v, t, at);
    t.till = at; t.due = 0;
    return { got: sum, letter: move(d, sum < 0 ? -Math.min(-sum, pocket(d)) : sum, t.name) };
  },
  start(d, v, plan) {
    const t = own(d, v), at = Date.now(), ready = R.readyAt(t, at);
    if (t.play) throw say("You are in the middle of one.");
    if (ready < 1) throw say(R.VENUES[v].kind === "night" ? "The house needs a rest." : "The team needs a rest.");
    t.fit = [ready - 1, at];
    const table = tableOf(v, R.weekOf(at)), others = R.VENUES[v].solo ? table.filter((x) => x.id !== t.team) : [R.foeOf(v, t, table)];
    t.play = { seed: crypto.randomInt(2 ** 31), plan, said: [], field: [[t.team, R.powerOf(v, t)], ...others.map((x) => [x.id, x.power])], ...(others.length === 1 && { foe: others[0].name }) };
  },
  answer(d, v, n) {
    const t = own(d, v), p = t.play, at = Date.now();
    if (!p || p.said.length >= R.PARTS - 1) throw say("That one is over.");
    if (!R.askOf(v, p.seed, p.said.length).answers[n]) throw say("Pick one of the answers.");
    p.said = [...p.said, n];
    if (p.said.length < R.PARTS - 1) return {};
    const done = match(v, t), last = done.rows.at(-1), end = R.VENUES[v].solo ? R.raceEnd(v, t, last.findIndex(([id]) => id === t.team)) : R.duelEnd(v, t, R.wonBy(v, p, last)), week = R.weekOf(at);
    t.due = R.earned(v, t, at); t.till = at; // the new form counts from now on, not for the days before
    Object.assign(t, { form: Math.min(1, R.formAt(t, at) * 0.75 + Math.max(0, end.form) * 0.4), formAt: at, played: t.played + 1, wins: t.wins + (end.place === 0 ? 1 : 0), weeks: { ...Object.fromEntries(Object.entries(t.weeks).filter(([w]) => w >= week - 1)), [week]: (t.weeks[week] || 0) + end.points }, play: null });
    return { done: { ...done, ...end }, letter: move(d, end.prize, t.name) };
  },
  sell(d, v) {
    const t = own(d, v), got = Math.round(R.worthOf(v, t) * R.BACK);
    DO.collect(d, v);
    d.venues = { ...d.venues, [v]: undefined };
    return { got, letter: move(d, got, t.name) };
  },
};
Object.assign(DO, sightDo({ pays, move }));
const own = (d, v) => { const t = d.venues?.[v]; if (!t) throw say("That isn't yours.", 404); return t; };
export async function act(me, v, [what, ...rest]) {
  const d = await gameFor(me._id), before = d.venues?.[v], team = R.isTeam(v);
  if (["take", "open", "feed", "gather", "away", "bid"].includes(what) === team) throw say("That doesn't go here.");
  if ((what === "bid") !== (v === "art") && ["bid", "take"].includes(what)) throw say("That doesn't go here.");
  if (v === "art") await hammer(move);
  if (d.letters.some((l) => l.kind === "venue" && l.does[0]?.[1] < 0 && Date.now() - l.at > 2 * 60_000)) throw say("Your last payment is still on its way. Open your letters first."); // or somebody could spend the same money twice
  if (team && before && Date.now() - before.till > 6 * R.DAY) { const sum = R.earned(v, before, Date.now()); if (sum > 0 && what !== "collect") DO.collect(d, v); } // nothing is lost for whoever forgets to collect
  const out = (what === "bid" ? await bid(d, rest[0], { pays, move }) : what === "sign" ? sign(d, v, { pays }) : DO[what](d, v, ...rest)) || {};
  if (d.venues?.[v]) d.venues[v].seen = Date.now();
  show(d); touch(d, true);
  return view(me, v, out);
}
