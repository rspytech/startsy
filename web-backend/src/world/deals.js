// Deals: one startup uses what another one makes, and pays it a share of every sale (who can supply whom, and what that brings:
// supply.js). What a deal is worth to both is here: the website shows it while somebody moves the share, and the startups run by the
// game decide with it.
import { calm, priceOf, rates, tradesOf } from "./engine.js";
import { hash } from "./numbers.js";
import { GAME, HIGH, LOW, SERVE, SUPPLY, marginOf, usual, within } from "./supply.js";

export const OPEN = 1; // the stage they open with: as soon as somebody is hired
export const NOTICE = 864e5; // whoever ends a deal gives the other one a real day
export const revOf = (s) => calm(s).rev; // what a share is a share of: the sales of an average hour, without what other deals bring

// What a deal brings this startup in an hour: { all, saves: that against the outside seller, help: what is better on top, full: whether it could serve more }.
export function brings(s, x) {
  const others = tradesOf(s).filter((y) => y.c !== x.c), see = (trial) => rates({ ...s, trial }, 1, "deals"), was = see(others), now = see([...others, { ...x, on: 1 }]), all = now.net - was.net;
  if (!x.buys) return { all, full: now.trade.full };
  const same = see([...others, { ...x, on: 1, rate: usual(x.biz, s.biz) }]).net - was.net; // at the usual price only the help is left
  return { all, saves: all - same, help: same };
}
export const earns = (seller, buyer, rate, rev) => (rate - SERVE * usual(seller, buyer)) * rev; // what the seller has of it, before CAP
export const saves = (seller, buyer, rate, rev) => (usual(seller, buyer) - rate) * rev;
export const aims = (seller, buyer) => within(usual(seller, buyer) * 0.85, seller, buyer); // where a talk begins: less than outside, and more than it costs

// ---- the startups run by the game: they answer at once, and they haggle ----------------------------------------------------------------------------
export const TEMPERS = ["Easy to deal with", "Wants it fair", "Drives a hard bargain"];
export const PATIENCE = 3; // so many offers until they go home for the day
export function mood(c, day) { // how a startup of rivals.js feels today, the same for everybody
  let a = 0, b = 1e10;
  for (let i = 0; i < 50; i++) { const g = (a + b) / 2; if (priceOf(g) < c.value) a = g; else b = g; }
  const gross = Math.round(a);
  return { gross, rev: Math.round(gross / marginOf(c.biz)), temper: Math.floor(hash([...c.city].reduce((x, l) => x * 31 + l.charCodeAt(0), 7) % 1e6, day, 41) * TEMPERS.length) };
}
// The last price they take. A real founder can give more: the ones of the game are always worth it, a tenth to a fifth below the outside seller, and pay a little less than one.
export const lastPrice = (c, biz, buys, temper) => (buys ? within(usual(c.biz, biz) * (0.82 + 0.04 * temper), c.biz, biz) : within(usual(biz, c.biz) * (1 - 0.05 * temper), biz, c.biz));
export function haggle(rate, last, buys, left) { // [what they say, the share they would sign]. buys: the player is the customer; left: how many offers they still listen to
  if (buys ? rate >= last : rate <= last) return ["yes", rate];
  if (left <= 1) return ["no", null];
  return [Math.abs(rate / last - 1) > 0.12 ? "far" : "near", left > 2 ? Math.round(last * (buys ? 1.05 : 0.95) * 1e4) / 1e4 : last];
}
export { GAME, HIGH, LOW, SUPPLY };
