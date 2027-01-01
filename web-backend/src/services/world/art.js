// The art auction of Kolkata and the names on the stadiums (rules: src/world/art.js). A bid is kept in the record of whoever made it, { round, id, sum }, and the board knows all of them; so there is one place less
// that could disagree. venues.js calls this, and has the money.
import { CITY } from "../../world/engine.js";
import { LIMIT, SIGN, SIGNS, collector, endOf, leastOf, lotOf, pieceOf, roundAt } from "../../world/art.js";
import { num } from "../../world/money.js";
import { SIGHTS } from "../../world/sights.js";
import { VENUES } from "../../world/venues.js";
import { cardsById } from "../shape.js";
import { allSigns, allVenues, cardOn, freshMap, show, tell } from "./board.js";
import { gameFor, touch } from "./games.js";
import { note, say } from "./letters.js";

let lot = { round: -1 }; // shortcut: a server that starts again between two rounds may pick another piece if nobody has bid yet; keep it in Setting if that ever bothers somebody
const bids = (round) => allVenues("art").filter(([, t]) => t.bid?.round === round).map(([by, t]) => ({ by, ...t.bid })).sort((a, b) => b.sum - a.sum);
function lotNow(at) {
  const round = roundAt(at), [lead] = bids(round);
  if (lot.round !== round) lot = { round, id: lead?.id || lotOf(round, new Set(allVenues("art").flatMap(([, t]) => t.ids))) };
  const house = lot.id && collector(round, lot.id, at), ahead = lead && lead.sum >= house ? lead : house ? { sum: house } : null;
  return { round, id: lot.id, lead: ahead };
}
export async function hammer(move) { // the rounds that are over: the piece to whoever bid the most, and their money back to whom the collector has beaten
  const now = roundAt(Date.now());
  for (const [id, t] of allVenues("art")) if (t.bid && t.bid.round < now) {
    const d = await gameFor(id), own = d.venues?.art, bid = own?.bid;
    if (!bid || bid.round >= now) continue; // somebody else has looked in the same moment
    const end = endOf(bid.round), p = pieceOf(bid.id), won = bid.sum >= collector(bid.round, bid.id, end);
    own.bid = null;
    if (won) { if (!own.list.length) own.till = end; own.list = [...own.list, { n: ++own.n, id: p.id, name: p.name, price: p.price, at: end, paid: bid.sum }]; if (d.game) tell(d, "sight", ["art", p.name]); } else move(d, bid.sum, p.name);
    show(d); touch(d, true);
    note(id, "world_team", null, won ? `The hammer has fallen: ${p.name} is yours for ${num(bid.sum)} S bills.` : `A collector has paid more for ${p.name}. Your ${num(bid.sum)} S bills are back on your own account.`);
  }
}
export async function lotView(me, d, at = Date.now()) {
  const { round, id, lead } = lotNow(at), bid = d?.venues?.art?.bid, who = lead?.by && me ? (await cardsById([lead.by])).get(lead.by) : null;
  return { lot: id && { id, ends: endOf(round), least: leastOf(id, lead?.sum), ...(bid?.round === round && { paid: bid.sum }), ...(lead && { sum: lead.sum, ...(lead.by ? { ...(who && { username: who.username }), ...(me && lead.by === String(me._id) && { mine: true }) } : { house: true }) }) } };
}
export async function bid(d, sum, { pays, move }) {
  const before = lotNow(Date.now()).lead, other = before?.by && before.by !== String(d._id) ? await gameFor(before.by) : null, at = Date.now(), { round, id, lead } = lotNow(at), me = String(d._id); // from here on nothing waits, so nobody can come in between
  if (!id) throw say("Nothing is for sale today.");
  if (lead?.by === me) throw say("You are in front already.");
  if (lead?.by !== before?.by) throw say("Somebody was faster. Look again.", 409);
  if (sum < leastOf(id, lead?.sum)) throw say(`The next bid is ${num(leastOf(id, lead?.sum))} S bills.`, 409);
  const p = pieceOf(id), own = d.venues?.art || { list: [], n: 0, till: at, seen: at, bid: null };
  if (sum > p.price * LIMIT) throw say("That is far more than it is worth.");
  if (own.list.length >= SIGHTS.art.most) throw say(`${SIGHTS.art.most} pieces for each founder. Sell one first.`);
  if (own.bid && own.bid.round !== round) throw say("The last round is being counted. Try again.");
  const had = own.bid?.sum || 0, letter = pays(d, sum - had, p.name); // the collector was ahead of them: only the difference
  d.venues = { ...d.venues, art: { ...own, bid: { round, id, sum } } };
  const theirs = other?.venues?.art?.bid;
  if (theirs?.round === round) { other.venues.art.bid = null; move(other, theirs.sum, p.name); show(other); touch(other, true); note(before.by, "world_team", null, `Somebody has bid more for ${p.name}. Your ${num(theirs.sum)} S bills are back on your own account.`); }
  return { letter };
}

// ---- a company's name on a stadium -------------------------------------------------------------------------------------------------------------------------
export function signOn(v) { // whose name is on it: the one the company has today, so a name that was taken away is gone here too
  const row = SIGNS[v] && allSigns(v).find(([id, at]) => at + SIGN > Date.now() && cardOn(id));
  return row ? { by: row[0], name: cardOn(row[0]).name, ends: row[1] + SIGN } : null;
}
export const signFor = (me, v) => { if (!SIGNS[v]) return {}; const x = signOn(v); return { sign: { price: SIGNS[v], ...(x && { name: x.name, ends: x.ends, ...(me && x.by === String(me._id) && { mine: true }) }) } }; };
export function sign(d, v, { pays }) {
  if (!SIGNS[v]) throw say("There is no wall for a name here.");
  if (!d.game || d.game.over || d.job) throw say("You need a company of your own for that.");
  const on = signOn(v);
  if (on) throw say(`${on.name} is up there until ${new Date(on.ends).toLocaleDateString("en-GB", { weekday: "long", timeZone: "Asia/Kolkata" })}.`, 409);
  const letter = pays(d, SIGNS[v], `${VENUES[v].name}, ${CITY[VENUES[v].city].name}`);
  d.venues = { ...d.venues, signs: { ...d.venues?.signs, [v]: Date.now() } };
  tell(d, "sign", v); show(d); freshMap();
  return { letter };
}
