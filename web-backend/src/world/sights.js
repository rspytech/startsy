// The attractions where one collects things instead of owning a team: the zoo in Sikkim, the film studio in Hyderabad, the spaceport in Thiruvananthapuram, the dives of Visakhapatnam and the
// diamond house in Surat (founder, 2027-01-01). A member's record there is { list: [{ n, id, name, at, ... }], n, till, seen }. What comes out of something is decided when it is paid for
// (its seed) and told when it is over. Plain rules, used by the server only for anything that counts.
import { PIECES } from "./art.js";
import { hash } from "./numbers.js";

const HOUR = 36e5, DAY = 864e5, sum = (list, f) => list.reduce((n, x) => n + f(x), 0), luck = (x, k = 0) => hash(x.seed, 11, k);
const zooAt = (x, at) => 0.25 + 0.75 * 0.5 ** (Math.max(0, at - x.fed) / (2.5 * DAY)); // how well it feels: fresh food makes it 1, and after that it falls
const twins = (list, x) => list.filter((y) => y.id === x.id && y.n < x.n).length; // people come for the first and the second of a kind
// what each place says and sells. things: [id, name, price, in a few words, more]. hours: until something is over; most: how many at once; day: what comes in every real day, in parts of the price
export const SIGHTS = {
  zoo: {
    name: "Zoo", city: "gangtok", kind: "zoo", icon: "paw", say: "Each animal earns its part of the tickets.", one: "animal", many: "animals", buy: "Buy an animal", most: 24, named: true, news: true, back: 0.8, food: 0.004,
    things: [
      ["deer", "Spotted deer", 9e6, "Shy, until it has seen the carrots"], ["yak", "Yak", 24e6, "Wears its winter coat all year"], ["zebra", "Zebra", 6e7, "Never the same stripes twice"], ["redpanda", "Red panda", 14e7, "The one everybody comes for first"],
      ["bear", "Mountain bear", 22e7, "Sleeps in winter, eats in between"], ["giraffe", "Giraffe", 38e7, "Looks over every fence"], ["lion", "Lion", 65e7, "Awake four hours a day, and they count"], ["rhino", "Rhino", 9e8, "Heavy, and faster than you"],
      ["elephant", "Elephant", 12e8, "Forgets nobody"], ["tiger", "Tiger", 18e8, "The queue begins at the gate"], ["leopard", "Snow leopard", 26e8, "Few people have ever seen one"],
    ],
    day: (x, list, at) => x.price * 0.05 * zooAt(x, at) * [1, 1, 0.5, 0.25][Math.min(3, twins(list, x))], worth: (x) => x.price, look: (x, at) => ({ care: zooAt(x, at), ...(x.baby && { baby: true }) }),
  },
  film: {
    name: "Film studio", city: "hyderabad", kind: "film", icon: "film", say: "Hope for a full house.", one: "film", many: "films", buy: "Make a film", most: 1, keep: 12, named: true, hours: 5, over: "Premiere", waits: "Shooting",
    things: [["short", "Small film", 2e7, "Two rooms and a good idea"], ["feature", "Big film", 2e8, "Forty days, six songs"], ["epic", "Epic", 15e8, "Elephants, palaces, ten thousand extras"]],
    picks: [["comedy", "Comedy"], ["romance", "Romance"], ["action", "Action"], ["thriller", "Thriller"], ["family", "Family"], ["history", "History"]], ask: "What kind of film?",
    clue: (week) => [["comedy", "A hard month. People want to laugh."], ["romance", "Wedding season. Everybody hums love songs."], ["action", "School is out, and the young ones want noise."], ["thriller", "Rainy evenings. People like to be afraid together."], ["family", "Holidays. Grandparents and children go together."], ["history", "A big anniversary. Everybody talks about the old kings."]][Math.floor(hash(week, 77) * 6)],
    end: (x) => { const k = luck(x) + (x.pick === x.wish ? 0.18 : 0), i = k > 1.02 ? 0 : k > 0.75 ? 1 : k > 0.4 ? 2 : 3; return { pay: x.price * [2.2, 1.25, 0.9, 0.4][i], grade: i, say: ["A record. People queue around the block.", "A hit. They hum the songs on the bus.", "It ran for three weeks, and that was it.", "A flop. The critics slept well."][i] }; }, grades: ["Record", "Hit", "Fair", "Flop"],
  },
  space: {
    name: "Spaceport", city: "thiruvananthapuram", kind: "space", icon: "rocket", say: "It pays rent from space.", one: "satellite", many: "satellites", buy: "Launch a satellite", most: 8, named: true, hours: 2, over: "Launch", waits: "Countdown", back: 0, life: 30,
    things: [["cube", "Weather cube", 4e7, "Small as a shoebox, tells of rain"], ["eye", "Farm eye", 18e7, "Sees which field is thirsty"], ["relay", "TV relay", 6e8, "Carries the cricket to every village"], ["guide", "Navigator", 14e8, "Tells every phone where it is"], ["scope", "Space telescope", 32e8, "Looks back thirteen billion years"]],
    odds: { cube: 0.93, eye: 0.9, relay: 0.86, guide: 0.82, scope: 0.78 },
    end: (x) => (luck(x) < SIGHTS.space.odds[x.id] ? { ok: true, pay: 0, say: "In orbit, and the first signal is here." } : { pay: x.price * 0.4, gone: true, say: "It fell into the sea. The insurance pays a part of it." }),
    day: (x, list, at) => (x.ok && at < x.since + 30 * DAY ? x.price * 0.065 : 0), worth: (x, at) => (x.ok ? x.price * 0.065 * Math.max(0, 30 - (at - x.since) / DAY) * 0.8 : x.price), look: (x, at) => (x.ok ? { left: Math.max(0, 30 - (at - x.since) / DAY) } : {}),
  },
  dives: {
    name: "Treasure dives", city: "visakhapatnam", kind: "dives", icon: "anchor", say: "Something lies down there.", one: "find", many: "finds", buy: "Send a ship", most: 1, keep: 24, hours: 3, over: "Bring it up", waits: "Diving", back: 1,
    things: [["reef", "The reef", 5e6, "Twelve metres, and sunlight"], ["wreck", "The old wreck", 6e7, "A trader that never arrived"], ["trench", "The trench", 5e8, "Two thousand metres, and no light at all"]],
    finds: [["boot", "A boot", 0.02, 0.13], ["bell", "A ship's bell", 0.55, 0.2], ["jar", "A wine jar", 0.8, 0.2], ["compass", "A brass compass", 1.05, 0.17], ["cannon", "A cannon", 1.35, 0.13], ["pearl", "A black pearl", 1.9, 0.09], ["mask", "A golden mask", 3.2, 0.055], ["chest", "A chest of coins", 6, 0.025]],
    end: (x) => { let k = luck(x); const f = SIGHTS.dives.finds.find((y) => (k -= y[3]) < 0) || SIGHTS.dives.finds[0]; return { pay: 0, find: f[0], value: x.price * f[2] * 0.93, say: `${f[1]}, from ${x.id === "trench" ? "two thousand metres down" : x.id === "wreck" ? "the hold of the old trader" : "between the corals"}.` }; }, worth: (x) => x.value ?? x.price * 0.9,
  },
  gems: {
    name: "Diamond house", city: "surat", kind: "gems", icon: "gem", say: "The cut decides what it is worth.", one: "stone", many: "stones", buy: "Buy a rough stone", most: 1, keep: 12, hours: 6, over: "Look at it", waits: "Being cut", back: 1,
    things: [["clear", "Clear stone", 8e6, "As big as a pea"], ["honey", "Honey stone", 6e7, "Warm, like tea with sun in it"], ["blue", "Blue stone", 5e8, "One in a hundred thousand"], ["pink", "Pink stone", 24e8, "There are more kings than these"]],
    picks: [["round", "Round"], ["oval", "Oval"], ["step", "Step cut"]], ask: "Which cut?",
    clue: (day) => [["round", "Even on all sides, and clear to the middle."], ["oval", "Long, with one end thinner than the other."], ["step", "Flat and square, with a clean face."], ["round", "As wide as it is high, like a bead."], ["oval", "An egg of a stone, with a crack at the tip."], ["step", "A long block with sharp corners."]][Math.floor(hash(day, 78) * 6)],
    end: (x) => { const k = x.pick === x.wish ? 1.03 + 0.06 * luck(x) : 0.72 + 0.2 * luck(x); return { pay: 0, value: x.price * k, good: x.pick === x.wish, say: x.pick === x.wish ? "It catches the light from every side." : "The wrong cut. Half of the fire is gone." }; }, worth: (x) => x.value ?? x.price * 0.9,
  },
  art: {
    name: "Art auction", city: "kolkata", kind: "art", icon: "palette", say: "Every piece exists once. Who bids the most?", one: "piece", many: "pieces", most: 3, auction: true, back: 0.75, things: PIECES,
    day: (x) => x.price * 0.04, worth: (x) => x.price,
  },
};
export const thingIn = (v, id) => { const t = SIGHTS[v]?.things.find((y) => y[0] === id); return t && { id: t[0], name: t[1], price: t[2], say: t[3] }; };
export const wishOf = (v, at) => SIGHTS[v].clue?.(Math.floor((at / DAY + 5.5 / 24 + 3) / (v === "film" ? 7 : 1))) || [null, null]; // [what is right, what one is told]
export const begun = (v, x, at) => { const S = SIGHTS[v]; return { ...x, at, ...(S.hours && { open: at + S.hours * HOUR }), ...(S.food && { fed: at }) }; };
export const spent = (v, x, at) => !!SIGHTS[v].life && !!x.ok && at >= x.since + SIGHTS[v].life * DAY; // worn out: it pays nothing any more, and its place is free again
export const isOpen = (x) => !!x.open && !x.done; // still on its way, or waiting to be looked at
export const worthIn = (v, own, at) => sum(own.list, (x) => (SIGHTS[v].worth?.(x, at) ?? (isOpen(x) ? x.price * 0.9 : 0)) * (x.baby ? 0.5 : 1));
export const dayIn = (v, own, at) => (SIGHTS[v].day ? sum(own.list, (x) => SIGHTS[v].day(x, own.list, at) * (x.baby ? 0.6 : 1)) : 0);
export function earnedIn(v, own, at) { // since they have last collected, a week at most
  const days = Math.min(7, (at - own.till) / DAY), N = 14; let n = 0;
  for (let i = 0; i < N; i++) { const t = own.till + ((i + 0.5) / N) * days * DAY; n += sum(own.list, (x) => ((x.since || x.at) <= t ? (SIGHTS[v].day?.(x, own.list, t) || 0) * (x.baby ? 0.6 : 1) : 0)); }
  return Math.round((n / N) * days);
}
export const foodFor = (v, own) => Math.round(sum(own.list, (x) => x.price) * (SIGHTS[v].food || 0));
export function babies(own, at) { // two of a kind that feel well have a young one after three days: [the new ones]
  const out = [];
  for (const id of new Set(own.list.map((x) => x.id))) { const two = own.list.filter((x) => x.id === id && !x.baby), last = Math.max(...two.map((x) => Math.max(x.at, x.born || 0))); if (two.length < 2 || own.list.length + out.length >= SIGHTS.zoo.most || at - last < 3 * DAY || two.some((x) => zooAt(x, at) < 0.45)) continue; two[0].born = at; out.push({ n: ++own.n, id, name: `Little ${two[0].name}`.slice(0, 24), price: two[0].price, at, fed: at, baby: true }); }
  return out;
}
