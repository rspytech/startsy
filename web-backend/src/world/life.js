// What founders buy with their own money (me.purse) and give to cities. It is theirs for good, also after a bankruptcy: me.things, each
// [what, city, hue, what it cost, the real day, who has given it]; whatever was a present cost nothing, and stays with whoever got it. Pictures: website/scripts/life-art.mjs, one for every id. No real names of anything here.
import { CITIES, SEA } from "./cities.js";
import { hash } from "./numbers.js";

export const KINDS = { wheels: "On wheels", cars: "Everyday cars", luxury: "Luxury cars", ultra: "Ultra luxury", homes: "Homes", places: "Places", air: "In the air", sea: "On the water", isles: "Islands", gifts: "For a city", marks: "Landmarks" };
export const LIFE = [ // hue: the colour a car is shown in until its buyer picks one
  { id: "cycle", kind: "wheels", name: "Bicycle", price: 9e3, say: "No petrol, no parking, no excuses" },
  { id: "scooter", kind: "wheels", name: "Scooter", price: 11e4, say: "Carries three people and a gas cylinder" },
  { id: "bike", kind: "wheels", name: "Motorbike", price: 24e4, say: "Loud enough for the whole lane" },
  { id: "auto", kind: "wheels", name: "Auto-rickshaw", price: 32e4, say: "The meter works. Nobody believes it" },
  { id: "hatch", kind: "wheels", name: "Small car", price: 8e5, say: "Fits everywhere, even in Mumbai" },
  { id: "rover", kind: "wheels", name: "Off-roader", price: 28e5, say: "For the road that isn't there yet" },
  { id: "truck", kind: "wheels", name: "Painted truck", price: 36e5, say: "Painted by hand, heard from far away" },
  { id: "camper", kind: "wheels", name: "Camper van", price: 52e5, say: "Home is wherever you pull the handbrake" },
  { id: "electric", kind: "wheels", name: "Electric car", price: 75e5, say: "Quiet, quick, and always looking for a socket" },
  { id: "bus", kind: "wheels", name: "Open-top bus", price: 14e6, say: "Open on top, for the day the team wins" },
  { id: "classic", kind: "wheels", name: "Classic convertible", price: 22e6, say: "Older than your company, and better kept" },
  { id: "sport", kind: "wheels", name: "Sports car", price: 45e6, say: "Two seats, no boot, no regrets" },
  { id: "limo", kind: "wheels", name: "Limousine", price: 9e7, say: "The meeting can start in the back" },
  { id: "race", kind: "wheels", name: "Race car", price: 18e7, say: "One seat, and no time to look around" },
  { id: "hyper", kind: "wheels", name: "Hypercar", price: 32e7, say: "Faster than your pitch" },
  { id: "piku", kind: "cars", hue: 5, name: "Roussel Piku", price: 47e4, say: "Small, square, and it parks anywhere" },
  { id: "zip", kind: "cars", hue: 2, name: "Marwa Zip", price: 65e4, say: "Every second car in your lane is one" },
  { id: "sadar", kind: "cars", hue: 4, name: "Sadar Minister", price: 75e4, say: "Three generations and a red carpet" },
  { id: "volt", kind: "cars", hue: 2, name: "Nishiro Magno", price: 82e4, say: "A tall grille and a long list of extras" },
  { id: "neo", kind: "cars", hue: 3, name: "Taarak Neo", price: 9e5, say: "The roof falls, the resale value doesn't" },
  { id: "echo", kind: "cars", hue: 5, name: "Farrow Trek", price: 98e4, say: "Its spare wheel sees everything first" },
  { id: "honoka", kind: "cars", hue: 4, name: "Honoka Metro", price: 115e4, say: "The one your uncle recommends" },
  { id: "selvo", kind: "cars", hue: 1, name: "Kairo Selvo", price: 125e4, say: "More screens than your first office" },
  { id: "kriti", kind: "cars", hue: 4, name: "Hanbit Kriti", price: 13e5, say: "There is still a waiting list" },
  { id: "bug", kind: "cars", hue: 1, name: "Volkmar Ladybird", price: 145e4, say: "Round, cheerful, and older than your landlord" },
  { id: "marudhar", kind: "cars", hue: 2, name: "Mahadur Marudhar", price: 155e4, say: "Made for the dunes, seen at the mall" },
  { id: "vector", kind: "cars", hue: 2, name: "Morley Major", price: 17e5, say: "It answers when you talk to it" },
  { id: "jaunt", kind: "cars", hue: 7, name: "Jaunt Seven", price: 22e5, say: "Seven slots in front, dust behind" },
  { id: "oktan", kind: "cars", hue: 3, name: "Skarda Oktan", price: 28e5, say: "The boot fits a small warehouse" },
  { id: "sherpa", kind: "cars", hue: 4, name: "Tokoro Sherpa", price: 42e5, say: "Everybody makes way, nobody asks why" },
  { id: "nordhem", kind: "luxury", hue: 3, name: "Nordhem Hammer", price: 85e5, say: "Calm, square, and very hard to scratch" },
  { id: "somerby", kind: "luxury", hue: 7, name: "Somerby Fang", price: 125e5, say: "It growls before you do" },
  { id: "bavaro", kind: "luxury", hue: 1, name: "Bavaro Sprint", price: 14e6, say: "Two big nostrils and no patience" },
  { id: "tridenza", kind: "luxury", hue: 3, name: "Tridenza Mare", price: 21e6, say: "An orchestra with four doors too few" },
  { id: "falke", kind: "luxury", hue: 1, name: "Falke Nine", price: 23e6, say: "The same shape for sixty years, for a reason" },
  { id: "ringhaus", kind: "luxury", hue: 2, name: "Ringhaus Blade", price: 245e5, say: "The engine sits where your bags would" },
  { id: "highmoor", kind: "luxury", hue: 4, name: "Highmoor Estate", price: 26e6, say: "Crosses a river on the way to lunch" },
  { id: "tenzo", kind: "luxury", hue: 4, name: "Tenzo Sovereign", price: 29e6, say: "The quietest place in the whole city" },
  { id: "adler", kind: "luxury", hue: 7, name: "Adlerhof Kasten", price: 32e6, say: "A box, and proud of it" },
  { id: "ashdown", kind: "luxury", hue: 4, name: "Ashdown Agent", price: 38e6, say: "Looks best next to a dinner jacket" },
  { id: "kestrel", kind: "luxury", hue: 5, name: "Kestrow Glide", price: 49e6, say: "The doors open upwards, like your plans" },
  { id: "cavarro", kind: "luxury", hue: 2, name: "Cavarro Otto", price: 58e6, say: "It is always in a hurry, even parked" },
  { id: "toravo", kind: "luxury", hue: 5, name: "Toravo Saetta", price: 74e6, say: "Every edge is sharp, also the bill" },
  { id: "barrow", kind: "ultra", hue: 7, name: "Barrowby Grand", price: 11e7, say: "Hand-stitched, like the excuses for buying it" },
  { id: "hush", kind: "ultra", hue: 3, name: "Rajwada Silver Hush", price: 19e7, say: "The loudest thing in it is the clock" },
  { id: "soffio", kind: "ultra", hue: 4, name: "Ventaro Soffio", price: 36e7, say: "Four pipes in a circle, a sculpture around them" },
  { id: "sixteen", kind: "ultra", hue: 3, name: "Voltarre Sixteen", price: 48e7, say: "Sixteen cylinders and one tank of regret" },
  { id: "nordvik", kind: "ultra", hue: 4, name: "Nordvik One", price: 62e7, say: "Faster than most small planes" },
  { id: "tree", kind: "homes", name: "Treehouse", price: 18e5, say: "A ladder, two rooms, and many birds" },
  { id: "flat", kind: "homes", name: "Flat", price: 65e5, say: "Second floor, a balcony, kind neighbours" },
  { id: "house", kind: "homes", name: "House with a garden", price: 24e6, say: "With a mango tree of your own" },
  { id: "farm", kind: "homes", name: "Farmhouse", price: 55e6, say: "Mustard fields and very early mornings" },
  { id: "tea", kind: "homes", name: "Tea bungalow", price: 9e7, say: "Fog until ten, tea until five" },
  { id: "villa", kind: "homes", name: "Villa with a pool", price: 14e7, say: "Everybody visits in May" },
  { id: "haveli", kind: "homes", name: "Haveli", price: 36e7, say: "Carved balconies, and a cousin on each" },
  { id: "penthouse", kind: "homes", name: "Penthouse", price: 6e8, say: "The whole top floor, and the sky" },
  { id: "mansion", kind: "homes", name: "Mansion", price: 35e8, say: "You need a map for the first week" },
  { id: "palace", kind: "homes", name: "Palace", price: 18e9, say: "Domes, lawns, and a page in the guidebook" },
  { id: "fort", kind: "homes", name: "Hill fort", price: 65e9, say: "Nobody arrives here by accident" },
  { id: "stall", kind: "places", name: "Tea stall", price: 25e4, say: "Where every startup really begins" },
  { id: "cafe", kind: "places", name: "Rooftop café", price: 16e6, say: "Someone here is writing a pitch right now" },
  { id: "cinema", kind: "places", name: "Cinema", price: 18e7, say: "One screen, an interval, and samosas" },
  { id: "hotel", kind: "places", name: "Grand hotel", price: 42e8, say: "Four hundred rooms, and yours is on top" },
  { id: "fair", kind: "places", name: "Amusement park", price: 13e9, say: "Calmer than your first year" },
  { id: "hq", kind: "places", name: "Headquarters", price: 52e9, say: "Your name on top, seen from the highway" },
  { id: "glider", kind: "air", name: "Paraglider", price: 4e5, say: "Run down the hill and don't stop" },
  { id: "balloon", kind: "air", name: "Hot-air balloon", price: 45e5, say: "Goes where the wind goes" },
  { id: "prop", kind: "air", name: "Propeller plane", price: 35e6, say: "Four seats and a lot of noise" },
  { id: "taxi", kind: "air", name: "Air taxi", price: 85e6, say: "Over every signal, red or green" },
  { id: "heli", kind: "air", name: "Helicopter", price: 18e7, say: "Over the traffic, not in it" },
  { id: "jet", kind: "air", name: "Light jet", price: 7e8, say: "Delhi for lunch, home for tea" },
  { id: "airship", kind: "air", name: "Airship", price: 22e8, say: "Slow, silent, and impossible to miss" },
  { id: "long", kind: "air", name: "Business jet", price: 48e8, say: "Eight beds, and any ocean" },
  { id: "liner", kind: "air", name: "Airliner", price: 32e9, say: "For the whole team and their families" },
  { id: "rocket", kind: "air", name: "Rocket", price: 12e10, say: "The one trip nobody asks the price of" },
  { id: "swan", kind: "sea", name: "Swan boat", price: 15e4, say: "Two seats, four pedals, one long neck" },
  { id: "speed", kind: "sea", name: "Speedboat", price: 9e6, say: "Polished wood and a lot of spray" },
  { id: "houseboat", kind: "sea", name: "Houseboat", price: 12e6, say: "Slow is the point" },
  { id: "dhow", kind: "sea", name: "Wooden dhow", price: 4e7, say: "Built by hand, without a single drawing" },
  { id: "sail", kind: "sea", name: "Sailing yacht", price: 12e7, say: "Free fuel, if the wind agrees" },
  { id: "yacht", kind: "sea", name: "Motor yacht", price: 16e8, say: "The weekend has an anchor now" },
  { id: "sub", kind: "sea", name: "Submarine", price: 6e9, say: "Every window looks at fish" },
  { id: "super", kind: "sea", name: "Superyacht", price: 26e9, say: "A pool, a helipad, a crew of thirty" },
  { id: "cruise", kind: "sea", name: "Cruise ship", price: 11e10, say: "A small town that travels" },
  { id: "hut", kind: "isles", name: "Sandbank with a hut", price: 14e8, say: "One hut, six palms, no signal" },
  { id: "green", kind: "isles", name: "Green island", price: 11e9, say: "A villa, a jetty, and nobody else" },
  { id: "ring", kind: "isles", name: "Lagoon island", price: 28e9, say: "A lagoon in the middle, the sea all round" },
  { id: "big", kind: "isles", name: "Island with a lighthouse", price: 75e9, say: "Your own place on the map" },
  { id: "fire", kind: "isles", name: "Volcano island", price: 16e10, say: "It smokes, but it is trying to stop" },
  { id: "water", kind: "gifts", name: "Water point", price: 4e6, say: "Cold water for whoever walks by" },
  { id: "play", kind: "gifts", name: "Playground", price: 3e7, say: "For everybody who is still small" },
  { id: "garden", kind: "gifts", name: "Public garden", price: 7e7, say: "Benches, butterflies, and no ticket" },
  { id: "library", kind: "gifts", name: "Library", price: 12e7, say: "Open to everybody, and quiet for once" },
  { id: "train", kind: "gifts", name: "Toy train", price: 26e7, say: "One round is never enough" },
  { id: "school", kind: "gifts", name: "School", price: 45e7, say: "The best return there is" },
  { id: "science", kind: "gifts", name: "Science centre", price: 15e8, say: "Please touch everything" },
  { id: "hospital", kind: "gifts", name: "Hospital", price: 4e9, say: "Free for whoever needs it" },
  { id: "stadium", kind: "gifts", name: "Stadium", price: 15e9, say: "Thirty thousand seats and one ball" },
  { id: "metro", kind: "gifts", name: "Metro station", price: 45e9, say: "An hour back, every day, for everybody" },
  { id: "fountain", kind: "marks", name: "Dancing fountain", price: 32e6, say: "Dances every evening at seven" },
  { id: "gate", kind: "marks", name: "City gate", price: 8e7, say: "Everybody who arrives passes through it" },
  { id: "clock", kind: "marks", name: "Clock tower", price: 24e7, say: "Meet me under it, at six sharp" },
  { id: "eye", kind: "marks", name: "Observatory", price: 65e7, say: "For founders who are up at night anyway" },
  { id: "wheel", kind: "marks", name: "Giant wheel", price: 24e8, say: "From the top, every problem looks small" },
  { id: "dot", kind: "marks", name: "Golden Dot", price: 9e9, say: "It was his idea, of course" },
  { id: "spire", kind: "marks", name: "Sky tower", price: 25e10, say: "Seen from the next three cities" },
];
const OF = Object.fromEntries(LIFE.map((x) => [x.id, x]));
export const thing = (id) => (Object.hasOwn(OF, id) ? OF[id] : null);
export const drives = (x) => ["wheels", "cars", "luxury", "ultra"].includes(x?.kind);
const HERE = new Set(CITIES.map((c) => c.id));
export const fits = (x, city) => HERE.has(city) && ((x.kind !== "sea" && x.kind !== "isles") || SEA.has(city)); // boats and islands need a harbour
export const BRINGS = 0.7, LESS = 0.2, MOST = 120, GIVES = 10; // what selling brings of what it cost; how much cheaper the thing of the week is; things one person can have; presents a day
const shop = LIFE.filter((x) => x.kind !== "gifts");
export const weekly = (day) => shop[Math.floor(hash(23, Math.floor((day + 3) / 7), 1) * shop.length)].id; // a new one every Monday (day: India's real day)
export const costOf = (x, day) => (day !== undefined && day !== null && x.id === weekly(day) ? Math.round(x.price * (1 - LESS)) : x.price);

// S Tax is inside every price (tax.js): 5% on what everybody needs, 40% on luxury, 18% on the rest, and nothing on what is given to a city.
const PLAIN = ["cycle", "auto", "electric", "bus"], LUXURY = ["classic", "sport", "limo", "race", "hyper", "mansion", "palace", "fort", "speed", "sail", "yacht", "sub", "super", "cruise"];
export const taxRate = (x) => (x.kind === "gifts" ? 0 : PLAIN.includes(x.id) ? 0.05 : LUXURY.includes(x.id) || ["luxury", "ultra", "isles"].includes(x.kind) || (x.kind === "air" && x.id !== "glider" && x.id !== "balloon") ? 0.4 : x.kind === "homes" ? 0.05 : 0.18);
export const taxIn = (x, paid) => { const r = taxRate(x); return Math.round((paid * r) / (1 + r)); };

export const purseOf = (me) => me.purse ?? (me.exits || []).reduce((n, x) => n + (x.stake || 0), 0); // their own account: their part of every company that is over and of every dividend, less what they have spent
export const wealth = (me) => (me.things || []).reduce((n, x) => n + x[3], 0);
export function buy(me, id, city, hue, day) {
  const x = thing(id), all = me.things || [], paid = x && costOf(x, day);
  if (!x || !fits(x, city) || all.length >= MOST || purseOf(me) < paid || !(Number.isInteger(hue) && hue >= 0 && hue < 8)) return null;
  Object.assign(me, { purse: purseOf(me) - paid, tax: (me.tax || 0) + taxIn(x, paid), things: [...all, [id, city, hue, paid, day ?? 0]] });
  return { paid };
}
export const mine = (x) => !!x && x[3] > 0 && thing(x[0])?.kind !== "gifts"; // to sell, or to give away: not a present, and not what belongs to a city
export function send(me, i, to, day) { // a present for somebody else: it leaves this account, and the server takes it there (services/world/presents.js)
  const all = me.things || [], x = Number.isInteger(i) && all[i], n = me.sent && me.sent[0] === day ? me.sent[1] : 0;
  if (!mine(x) || typeof to !== "string" || !/^[0-9a-f]{24}$/.test(to) || !Number.isInteger(day) || n >= GIVES) return null;
  Object.assign(me, { things: all.filter((y) => y !== x), sent: [day, n + 1], given: (me.given || 0) + 1 });
  return { sent: x };
}
export function sell(me, i) { // a gift stays where it is
  const all = me.things || [], x = Number.isInteger(i) && all[i];
  if (!mine(x)) return null;
  const got = Math.floor(x[3] * BRINGS);
  Object.assign(me, { purse: purseOf(me) + got, things: all.filter((y) => y !== x) });
  return { got };
}
