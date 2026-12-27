// What founders buy with their own money (me.purse) and give to cities. It is theirs for good, also after a bankruptcy: me.things, each
// [what, city, hue, what it cost, the real day]. Pictures: website/scripts/life-art.mjs, one for every id. No real names of anything here.
import { SEA } from "./cities.js";
import { hash } from "./numbers.js";

export const KINDS = { wheels: "On wheels", homes: "Homes", air: "In the air", sea: "On the water", isles: "Islands", gifts: "For a city" };
export const LIFE = [
  { id: "cycle", kind: "wheels", name: "Bicycle", price: 9e3, say: "No petrol, no parking, no excuses" },
  { id: "scooter", kind: "wheels", name: "Scooter", price: 11e4, say: "Carries three people and a gas cylinder" },
  { id: "bike", kind: "wheels", name: "Motorbike", price: 24e4, say: "Loud enough for the whole lane" },
  { id: "hatch", kind: "wheels", name: "Small car", price: 8e5, say: "Fits everywhere, even in Mumbai" },
  { id: "rover", kind: "wheels", name: "Off-roader", price: 28e5, say: "For the road that isn't there yet" },
  { id: "electric", kind: "wheels", name: "Electric car", price: 75e5, say: "Quiet, quick, and always looking for a socket" },
  { id: "classic", kind: "wheels", name: "Classic convertible", price: 22e6, say: "Older than your company, and better kept" },
  { id: "sport", kind: "wheels", name: "Sports car", price: 45e6, say: "Two seats, no boot, no regrets" },
  { id: "limo", kind: "wheels", name: "Limousine", price: 9e7, say: "The meeting can start in the back" },
  { id: "hyper", kind: "wheels", name: "Hypercar", price: 32e7, say: "Faster than your pitch" },
  { id: "flat", kind: "homes", name: "Flat", price: 65e5, say: "Second floor, a balcony, kind neighbours" },
  { id: "house", kind: "homes", name: "House with a garden", price: 24e6, say: "With a mango tree of your own" },
  { id: "villa", kind: "homes", name: "Villa with a pool", price: 14e7, say: "Everybody visits in May" },
  { id: "penthouse", kind: "homes", name: "Penthouse", price: 6e8, say: "The whole top floor, and the sky" },
  { id: "mansion", kind: "homes", name: "Mansion", price: 35e8, say: "You need a map for the first week" },
  { id: "palace", kind: "homes", name: "Palace", price: 18e9, say: "Domes, lawns, and a page in the guidebook" },
  { id: "balloon", kind: "air", name: "Hot-air balloon", price: 45e5, say: "Goes where the wind goes" },
  { id: "prop", kind: "air", name: "Propeller plane", price: 35e6, say: "Four seats and a lot of noise" },
  { id: "heli", kind: "air", name: "Helicopter", price: 18e7, say: "Over the traffic, not in it" },
  { id: "jet", kind: "air", name: "Light jet", price: 7e8, say: "Delhi for lunch, home for tea" },
  { id: "long", kind: "air", name: "Business jet", price: 48e8, say: "Eight beds, and any ocean" },
  { id: "liner", kind: "air", name: "Airliner", price: 32e9, say: "For the whole team and their families" },
  { id: "speed", kind: "sea", name: "Speedboat", price: 9e6, say: "Polished wood and a lot of spray" },
  { id: "houseboat", kind: "sea", name: "Houseboat", price: 12e6, say: "Slow is the point" },
  { id: "sail", kind: "sea", name: "Sailing yacht", price: 12e7, say: "Free fuel, if the wind agrees" },
  { id: "yacht", kind: "sea", name: "Motor yacht", price: 16e8, say: "The weekend has an anchor now" },
  { id: "super", kind: "sea", name: "Superyacht", price: 26e9, say: "A pool, a helipad, a crew of thirty" },
  { id: "hut", kind: "isles", name: "Sandbank with a hut", price: 14e8, say: "One hut, six palms, no signal" },
  { id: "green", kind: "isles", name: "Green island", price: 11e9, say: "A villa, a jetty, and nobody else" },
  { id: "big", kind: "isles", name: "Island with a lighthouse", price: 75e9, say: "Your own place on the map" },
  { id: "play", kind: "gifts", name: "Playground", price: 3e7, say: "For everybody who is still small" },
  { id: "library", kind: "gifts", name: "Library", price: 12e7, say: "Open to everybody, and quiet for once" },
  { id: "school", kind: "gifts", name: "School", price: 45e7, say: "The best return there is" },
  { id: "hospital", kind: "gifts", name: "Hospital", price: 4e9, say: "Free for whoever needs it" },
  { id: "stadium", kind: "gifts", name: "Stadium", price: 15e9, say: "Thirty thousand seats and one ball" },
];
const OF = Object.fromEntries(LIFE.map((x) => [x.id, x]));
export const thing = (id) => (Object.hasOwn(OF, id) ? OF[id] : null);
export const fits = (x, city) => (x.kind !== "sea" && x.kind !== "isles") || SEA.has(city); // boats and islands need a harbour
export const BRINGS = 0.7, LESS = 0.2, MOST = 60; // what selling brings of what it cost; how much cheaper the thing of the week is; things one person can have
const shop = LIFE.filter((x) => x.kind !== "gifts");
export const weekly = (day) => shop[Math.floor(hash(23, Math.floor((day + 3) / 7), 1) * shop.length)].id; // a new one every Monday (day: India's real day)
export const costOf = (x, day) => (day !== undefined && day !== null && x.id === weekly(day) ? Math.round(x.price * (1 - LESS)) : x.price);

export const purseOf = (me) => me.purse ?? (me.exits || []).reduce((n, x) => n + (x.stake || 0), 0); // their own account: their part of every company that is over and of every dividend, less what they have spent
export const wealth = (me) => (me.things || []).reduce((n, x) => n + x[3], 0);
export function buy(me, id, city, hue, day) {
  const x = thing(id), all = me.things || [], paid = x && costOf(x, day);
  if (!x || !fits(x, city) || all.length >= MOST || purseOf(me) < paid || !(Number.isInteger(hue) && hue >= 0 && hue < 8)) return null;
  Object.assign(me, { purse: purseOf(me) - paid, things: [...all, [id, city, hue, paid, day ?? 0]] });
  return { paid };
}
export function sell(me, i) { // a gift stays where it is
  const all = me.things || [], x = Number.isInteger(i) && all[i];
  if (!x || thing(x[0])?.kind === "gifts") return null;
  const got = Math.floor(x[3] * BRINGS);
  Object.assign(me, { purse: purseOf(me) + got, things: all.filter((y) => y !== x) });
  return { got };
}
