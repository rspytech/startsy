// Taxes, as India has them, made simple (founder, 2026-12-31). The same four that real founders meet, with the game's own names:
//   the company      a quarter of its net profit, from the day it has its S Tax number; none for the first months of a certified startup (engine.js, taxOf)
//   what one is paid by a company   in steps: nothing on the first 12 lakh, 30% above 24 lakh
//   what one gains by selling       an eighth of what a company, or a part of one, brings above what it cost
//   things in a shop                S Tax is inside the price already (life.js, taxIn)
// me.income: what companies have paid out to somebody so far; me.tax: all the tax they have paid themselves.
// shortcut: the steps count what somebody was ever paid and not what they were paid this year, and a loss lowers no later tax; both need a year of one's own, which whoever runs no startup doesn't have
import { purseOf } from "./life.js";

export const COMPANY = 0.25, FREE_MONTHS = 6, GAINS = 0.125;
export const STEPS = [[12e5, 0], [16e5, 0.15], [20e5, 0.2], [24e5, 0.25], [Infinity, 0.3]]; // up to so much of all one was paid, so big a part is tax
const dueOn = (all) => { let n = 0, from = 0; for (const [to, part] of STEPS) { if (all > from) n += (Math.min(all, to) - from) * part; from = to; } return n; };
export const incomeTax = (me, sum) => Math.floor(dueOn((me.income || 0) + sum) - dueOn(me.income || 0)); // on the next `sum` somebody is paid
export const gainTax = (gain) => Math.floor(Math.max(0, gain) * GAINS);
export function paidOut(me, sum) { // a company pays its owner. Gives what is left after tax
  const tax = incomeTax(me, sum);
  Object.assign(me, { income: (me.income || 0) + sum, tax: (me.tax || 0) + tax, purse: purseOf(me) + sum - tax });
  return { got: sum - tax, tax };
}
export function sale(me, net, tax) { Object.assign(me, { purse: purseOf(me) + net, tax: (me.tax || 0) + tax }); } // a company, or a part of one, was sold and the tax on it is worked out already
