// The art auction of Kolkata (founder, 2027-01-01: "one-of-a-kind pieces, founders bid, one owner"). Each piece is there once. Twice a day, at nine in the morning and nine in the evening, the hammer falls on one of
// them. What somebody has bid is paid at once and comes back as soon as somebody bids more. The money goes to the house, never to another player. Plain rules; the server decides.
import { hash } from "./numbers.js";

const HOUR = 36e5;
export const PIECES = [ // [id, name, what it is worth, in a few words]
  ["kites", "Paper Kites", 12e6, "Painted on a roof in an afternoon wind"], ["moons", "Nine Moons", 28e6, "Nobody knows why the seventh is red"], ["stack", "Three Stones", 45e6, "They have never fallen. So far"], ["ridge", "Folded Hills", 75e6, "Blue, and bluer, and far away"],
  ["thread", "One Red Thread", 12e7, "A single line, four metres long"], ["ring", "Echo", 18e7, "Brass rings, one inside the other"], ["lotus", "Lotus, Four Ways", 26e7, "The same flower on four different days"], ["seed", "The Seed", 38e7, "Black outside, gold inside"],
  ["bluehour", "Blue Hour", 55e7, "A city, just before the lamps win"], ["twist", "Turning", 75e7, "Marble that seems to move"], ["cubes", "Cube, Leaving", 1e9, "Eighteen pieces of it have left already"], ["stripes", "Somebody Is Watching", 14e8, "Look at it until it looks at you"],
  ["ripple", "Still Water", 19e8, "One drop, cut out of white stone"], ["knot", "The Knot", 25e8, "No beginning, no end, two tons"], ["monsoon", "Monsoon Gold", 34e8, "The river, on the one good evening of July"], ["wave", "Breath", 48e8, "It took nine years and one chisel"],
];
export const ROUND = 12 * HOUR, FROM = 0.8, OVER = 1.05, LIMIT = 5; // the first bid, in parts of the worth; each next one has to be so much higher; nobody bids more than five times the worth by mistake
export const roundAt = (at) => Math.floor((at - 3.5 * HOUR) / ROUND); // nine o'clock in India is half past three in the other clock
export const endOf = (round) => (round + 1) * ROUND + 3.5 * HOUR;
const nice = (n) => Math.ceil(n / 1e5) * 1e5;
export const pieceOf = (id) => { const t = PIECES.find((x) => x[0] === id); return t && { id: t[0], name: t[1], price: t[2], say: t[3] }; };
export const lotOf = (round, taken) => { const free = PIECES.map((p, i) => [hash(round, i, 91), p[0]]).filter(([, id]) => !taken.has(id)).sort((a, b) => a[0] - b[0]); return free[0]?.[1] || null; };
// a collector of the game bids too, a little more every hour, up to a price nobody knows. In the last hour no more: whoever is in front then stays there unless another player bids
export const collector = (round, id, at) => { const k = Math.min(1, Math.max(0, 1 - (endOf(round) - at) / ROUND)), most = 0.3 * hash(round, 17, 92); return k < 0.1 ? 0 : nice(pieceOf(id).price * (FROM + most * Math.min(1, Math.floor(k * 10) / 9))); };
export const leastOf = (id, lead) => nice(lead ? lead * OVER : pieceOf(id).price * FROM);
// a company's name on a stadium for a week: what it costs
export const SIGNS = { football: 1e8, cricket: 12e7, track: 15e7 }, SIGN = 7 * 24 * HOUR;
