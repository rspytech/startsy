// For the test server only: startups in startsy world that a simulated player (world-pace.mjs) has run for some days, so the map,
// the rankings and the later stages have something to show on a PC.
import { WebUser } from "../src/models/WebUser.js";
import { BUSINESS_IDS } from "../src/world/businesses.js";
import { CITIES } from "../src/world/cities.js";
import { board, show, tell } from "../src/services/world/board.js";
import { gameFor, touch } from "../src/services/world/games.js";
import { brinkOf } from "../src/world/engine.js";
import { play } from "./world-pace.mjs";

export async function giveStartup(email, { biz = "kitchen", name = "Kadak Corner", city = "pune", days = 1, who = "casual", hue = 0, seed = 3, cash, red, purse } = {}) {
  await board();
  const user = await WebUser.findOne({ email }).lean(), { s } = play({ biz, city, days, who, seed }), d = await gameFor(user._id);
  Object.assign(s, { name, hue, ...(cash && { cash: Number(cash) }), ...(purse && { me: { ...s.me, purse: Number(purse) } }) });
  if (red) { s.team = s.team.map((n) => n + 10); s.cash = 0; s.cash = -Math.round(brinkOf(structuredClone(s)) * red); } // losing money, and so far on the way to bankruptcy (0 to 1)
  const from = Date.now() - s.t * 1000;
  Object.assign(d, { game: structuredClone(s), fund: null, openedAt: new Date(from), rev: d.rev + 1, seenAt: new Date(), sid: null, came: [...new Set(Array.from({ length: Math.ceil(days) }, (_, i) => new Date(from + i * 864e5 + 5.5 * 36e5).toISOString().slice(0, 10)))] });
  show(d);
  touch(d, true);
  return d;
}

const NAMES = {
  solar: ["Dhoop Works", "Chhat Power"], semis: ["Chhota Chip", "Sand & Silicon"], ai: ["Samajh Labs", "Haan Ji AI"], space: ["Shunya Orbit", "Patang Space"], farms: ["Kheti Copter", "Garud Fields"], packaging: ["Dabba Works", "Kagaz & Co"],
  freight: ["Thela Express", "Maal Mover"], charging: ["Plug Point", "Bijli Stop"], payments: ["Chillar", "Galla"], security: ["Taala Co", "Pehredaar"], studio: ["Reel Mill", "Lights On"], skilling: ["Hunar Hub", "Rank Up"],
  quick: ["Ten Minute Tokri", "Jhatpat Mart"], kitchen: ["Kadak Corner", "Dum & Done"], home: ["Jugaad Home", "Five Minute Fix"], cabs: ["Meter Down", "Rickshaw Raja"], snacks: ["Makhana Mandi", "Bhel Lab"], pets: ["Sheru & Co", "Billi Bazaar"], refurb: ["Second Innings", "Phir Se"],
  sneakers: ["Desi Drip", "Solemate"], skincare: ["Haldi Lab", "Neem & Tonic"], diagnostics: ["Report Ready", "Nabz Lab"], wellness: ["Sukoon Room", "Saans"], fitness: ["Chhat Fit", "Akhada 2.0"], events: ["Baraat Beats", "Mehfil"],
};
export async function seedWorld(n = 30) {
  for (let i = 0; i < n; i++) {
    const biz = BUSINESS_IDS[(i * 7) % 25], d = await giveStartup(`demo${i}@example.com`, { biz, name: NAMES[biz][Math.floor(i / 25) % 2], city: CITIES[(i * 7) % (i % 3 ? 52 : 12)].id, days: [0.05, 0.3, 1, 2, 3, 5, 8][i % 7], who: ["casual", "keen", "evening"][i % 3], hue: i % 8, seed: i + 1 });
    if (i % 4 === 0) tell(d, "open", d.game.city);
    if (i % 4 === 1 && d.game.rounds.length) tell(d, "raise", d.game.rounds.at(-1)[0]);
  }
}
