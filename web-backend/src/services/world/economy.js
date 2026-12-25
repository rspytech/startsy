// The mini economy: the necessities the game runs itself, the industries and ideas founders pick from, and how they are tied
// together. When a necessity changes, everyone who depends on it feels it.
import { NEEDS, TYPES } from "./config.js";
import { clamp } from "./people.js";

// [name, what one unit is, its price in rupees when the index is 1]. Always there, run by the game, priced by the owner.
export const BASICS = {
  bank: ["Bank", "a year on a loan, in %", 14], fuel: ["Petrol pump", "a litre", 100], phone: ["Mobile network", "a month of calls and data", 299], power: ["Electricity and gas", "a unit", 8], road: ["Buses, trains and parcels", "a parcel", 60],
  mandi: ["Wholesale market", "a kilo of the usual basket", 40], rent: ["Land and rent", "a square foot a month", 45], office: ["Government office", "a registration", 8000], public: ["Government hospital and school", "a visit", 0],
};
export const startBasics = () => Object.fromEntries(Object.keys(BASICS).map((k) => [k, { price: 1, works: 1 }])); // works: 1 = running, 0.4 = badly, 0 = down

// Share of a family's spending that goes through each necessity (HCES 2023-24, rounded). Rent is nearly nothing in villages.
const HOME = { fuel: 0.04, road: 0.045, power: 0.057, phone: 0.025, mandi: 0.36, rent: 0.066 };
// Share of making one unit that each kind of startup buys from the necessities; the rest is its own people's work.
export const TAKES = {
  food: { mandi: 0.6, road: 0.18, power: 0.12 }, goods: { mandi: 0.48, road: 0.38, power: 0.06 }, clothes: { mandi: 0.55, road: 0.32, power: 0.05 }, app: { phone: 0.6, power: 0.3 }, teaching: { phone: 0.25, power: 0.1, mandi: 0.1 }, homeservice: { fuel: 0.14, road: 0.12, mandi: 0.12 },
  market: { phone: 0.35, road: 0.35 }, rental: { fuel: 0.3, mandi: 0.2, power: 0.1 }, device: { mandi: 0.6, road: 0.18, power: 0.08 }, place: { power: 0.35, mandi: 0.35 }, farm: { mandi: 0.35, fuel: 0.22, road: 0.2, power: 0.1 }, care: { mandi: 0.25, fuel: 0.12, road: 0.1 },
  travel: { fuel: 0.3, road: 0.3, power: 0.08 }, media: { phone: 0.6, power: 0.2 }, finance: { phone: 0.3, office: 0.2 }, agency: { phone: 0.15, office: 0.25 }, carry: { fuel: 0.55, mandi: 0.08 },
};
const MONTH = { rent: 0.45, power: 0.15, phone: 0.1, office: 0.1 }; // the same for the monthly bills

// What each necessity really costs today: petrol moves parcels and food, and food moves with power too.
export function prices(basics = startBasics()) {
  const p = Object.fromEntries(Object.entries(basics).map(([k, b]) => [k, b.price])), fuel = p.fuel - 1, power = p.power - 1;
  return { ...p, road: p.road * (1 + 0.45 * fuel), mandi: p.mandi * (1 + 0.1 * fuel + 0.05 * power) };
}
const dearer = (shares, now) => Object.entries(shares).reduce((s, [k, v]) => s + v * ((now[k] ?? 1) - 1), 0);
export const squeeze = (now, village) => dearer(village ? { ...HOME, rent: 0.005 } : HOME, now); // extra cost of living, as a share of spending
export const costOfLiving = (now) => Math.round(100 * (1 + squeeze(now, false))); // 100 = when the world opened

// Which necessities have to run for a startup to serve people well.
const NEEDS_RUN = { food: ["power", "road"], goods: ["road"], clothes: ["road"], app: ["phone"], teaching: ["phone"], homeservice: ["road"], market: ["phone", "road"], rental: ["fuel"], device: ["road"], place: ["power"], farm: ["fuel", "road"], care: ["road"], travel: ["fuel", "road"], media: ["phone"], finance: ["phone", "bank"], agency: ["phone"], carry: ["fuel"] };
export const running = (type, basics = startBasics()) => Math.min(1, ...(NEEDS_RUN[type] || []).map((k) => basics[k].works));

// A bill, split over the necessities it needs. c.supply = { road: "id of a startup" } buys that part from a startup instead, at its own
// price (`trade`, 0.6 to 1.4 of the necessity's). kind: "making" for each unit sold, "month" for the monthly bills.
export function bill(c, kind, spend, now, at) {
  const shares = kind === "month" ? MONTH : TAKES[c.offer.type], trades = [], parts = { work: spend * (1 - Object.values(shares).reduce((s, v) => s + v, 0)) }; // work = its own people
  for (const [k, share] of Object.entries(shares)) {
    const list = spend * share * (now[k] ?? 1), from = at[c.supply?.[k]];
    parts[k] = list * (from ? from.trade || 1 : 1);
    if (from) trades.push({ to: from, pays: parts[k], list, share });
  }
  return { total: Object.values(parts).reduce((s, v) => s + v, 0), parts, trades };
}
export const uses = (type) => [...new Set([...Object.keys(TAKES[type]), ...Object.keys(MONTH)])]; // what this kind of startup can buy from others

// A bank loan: up to 1 lakh, or twice the last 30 days of sales, paid back over 12 months.
export function borrow(world, c, amount, income) {
  const most = Math.max(100000, 2 * income) - (c.loan?.left || 0), take = Math.min(amount, most);
  if (take < 10000 || world.basics.bank.works < 0.5) return 0;
  const left = (c.loan?.left || 0) + take, year = (BASICS.bank[2] * world.basics.bank.price) / 100;
  c.loan = { left, daily: (left * (1 + year * 0.55)) / 360, year };
  c.cash += take;
  return take;
}
export function repay(c) { // each day
  if (!c.loan) return 0;
  const owed = c.loan.left * (1 + c.loan.year / 365), pay = Math.min(owed, c.loan.daily);
  c.loan.left = owed - pay;
  if (c.loan.left < 1) c.loan = null;
  return pay;
}

// The industries and their ideas. Each idea: [name, in one line, kind of business, needs it serves, rupees a use, uses a month, the rest].
// `gives` = a necessity it can also supply to other startups. `best` = a good first place.
const idea = (name, line, type, serves, price, uses, more = {}) => ({ name, line, type, serves: Object.entries(serves).map(([need, how]) => ({ need, how })), price, uses, effort: 0.25, trustAsk: 0.35, newness: 0.2, clarity: 0.92, show: 0.3, ...more });
export const INDUSTRIES = {
  food: ["Food and kitchens", [
    idea("Hostel tiffin", "Home-style meals for students and office workers", "food", { food: 0.92, thrift: 0.4, calm: 0.25 }, 65, 40, { replaces: 0.85, trustAsk: 0.4, newness: 0.05, best: "Kota" }),
    idea("Breakfast cart", "Poha, idli and chai before work", "food", { food: 0.8, time: 0.5, thrift: 0.3 }, 45, 18, { replaces: 0.4, trustAsk: 0.25, newness: 0.05, effort: 0.1, best: "Mumbai" }),
    idea("Pickles and snacks", "Made by grandmothers, posted anywhere", "goods", { food: 0.72, people: 0.3 }, 240, 1.2, { online: true, trustAsk: 0.25, show: 0.5 }),
    idea("Healthy lunch box", "Less oil, more dal, at your desk by one", "food", { health: 0.75, food: 0.6 }, 110, 16, { replaces: 0.5, newness: 0.25, best: "Bengaluru" }),
    idea("Cook on call", "A cook for a day, a party or a festival", "homeservice", { time: 0.8, food: 0.6, faith: 0.2 }, 450, 2, { trustAsk: 0.5, newness: 0.3, best: "Delhi" })]],
  farm: ["Farming and animals", [
    idea("Farm tools on rent", "Tractors and tools by the hour", "rental", { farm: 0.9, thrift: 0.5 }, 420, 2.5, { trustAsk: 0.45, effort: 0.35, newness: 0.3, best: "Rural Maharashtra" }),
    idea("Farm to kitchen", "Vegetables straight from farmers to homes and kitchens", "farm", { food: 0.85, thrift: 0.5, health: 0.35 }, 180, 5, { replaces: 0.7, gives: "mandi", best: "Pune" }),
    idea("Milk round", "Fresh, tested milk every morning, paid by the week", "farm", { food: 0.85, child: 0.45, health: 0.4 }, 230, 4.3, { replaces: 0.7, newness: 0.05, best: "Lucknow" }),
    idea("Crop doctor", "Call, describe the leaf, get the cure", "app", { farm: 0.82, calm: 0.3 }, 79, 1, { online: true, trustAsk: 0.5, newness: 0.45 }),
    idea("Cattle care at the door", "A vet who comes to the cow", "care", { farm: 0.82, pets: 0.6 }, 300, 0.9, { trustAsk: 0.5, newness: 0.3, best: "Rural Gujarat" })]],
  shops: ["Shops and daily goods", [
    idea("Kirana on call", "Your own shop's groceries, home in an hour", "market", { time: 0.8, food: 0.4 }, 30, 9, { trustAsk: 0.3, best: "Hyderabad" }),
    idea("Refill shop", "Soap, oil and grains in your own bottles", "place", { thrift: 0.85, green: 0.6, home: 0.3 }, 70, 6, { replaces: 0.4, newness: 0.4, best: "Bengaluru" }),
    idea("Festival box", "Everything for the puja in one box", "goods", { faith: 0.88, time: 0.45 }, 399, 0.5, { online: true, newness: 0.35, show: 0.6 }),
    idea("Baby box", "A month of what a new baby needs", "goods", { child: 0.78, time: 0.45, safe: 0.3 }, 549, 0.9, { online: true, trustAsk: 0.45, who: { kids: 1 } }),
    idea("Checked second-hand", "Used phones and fridges with a guarantee", "market", { thrift: 0.88, home: 0.4 }, 180, 0.5, { online: true, trustAsk: 0.6, newness: 0.35 })]],
  looks: ["Clothes and beauty", [
    idea("Sherwani on rent", "Designer wear for one wedding", "rental", { looks: 0.8, status: 0.6, thrift: 0.5 }, 1900, 0.18, { newness: 0.35, show: 0.8, best: "Jaipur" }),
    idea("Tailor at home", "Measured, stitched and brought back", "homeservice", { looks: 0.82, time: 0.5 }, 280, 0.9, { trustAsk: 0.4, newness: 0.3, best: "Chennai" }),
    idea("Skin care with a lab report", "Every cream comes with its test", "goods", { looks: 0.85, health: 0.35 }, 449, 0.7, { online: true, trustAsk: 0.5, show: 0.6 }),
    idea("Handloom direct", "Sarees and kurtas from the weaver", "clothes", { looks: 0.78, status: 0.5 }, 899, 0.35, { online: true, trustAsk: 0.4, show: 0.6 }),
    idea("Barber at the door", "For elders, children and busy people", "homeservice", { looks: 0.75, elders: 0.4, time: 0.4 }, 150, 1.3, { newness: 0.35, best: "Pune" })]],
  carry: ["Delivery and transport", [
    idea("Parcel riders", "Bikes that carry anything across town", "carry", { shop: 0.85, time: 0.6 }, 45, 7, { gives: "road", newness: 0.1, best: "Surat" }),
    idea("Shared auto to work", "Same auto, same time, every day", "carry", { move: 0.88, thrift: 0.5, time: 0.3 }, 22, 36, { replaces: 0.7, trustAsk: 0.4, best: "Delhi" }),
    idea("School van you can track", "Know where the van is, always", "carry", { child: 0.8, safe: 0.6, calm: 0.5 }, 900, 1, { trustAsk: 0.65, newness: 0.35, who: { kids: 1 }, best: "Ahmedabad" }),
    idea("Scooter by the hour", "Unlock, ride, leave it anywhere", "rental", { move: 0.85, fun: 0.35 }, 90, 6, { replaces: 0.4, net: 1, effort: 0.3, best: "Bengaluru" }),
    idea("Cabs driven by women", "A safe ride home for women, at any hour", "carry", { safe: 0.92, move: 0.7 }, 110, 8, { replaces: 0.4, trustAsk: 0.5, newness: 0.4, show: 0.6, who: { gender: "F" }, best: "Delhi" })]],
  home: ["Home services", [
    idea("Rent a nani", "Stories for the children and one old recipe", "homeservice", { child: 0.85, people: 0.6, time: 0.45 }, 300, 3, { trustAsk: 0.62, newness: 0.8, show: 0.8, who: { kids: 1 }, best: "Pune" }),
    idea("One number for repairs", "Plumber, electrician, carpenter", "homeservice", { home: 0.88, time: 0.5 }, 320, 0.8, { trustAsk: 0.5, newness: 0.15, best: "Kolkata" }),
    idea("Trusted house help", "Checked, trained, and replaced when on leave", "homeservice", { time: 0.92, calm: 0.35 }, 1900, 1, { trustAsk: 0.65, newness: 0.15, best: "Mumbai" }),
    idea("Dog spa at home", "Bath, nails and a very happy dog", "homeservice", { pets: 0.9, status: 0.4 }, 900, 1, { trustAsk: 0.5, newness: 0.5, show: 0.7, best: "Bengaluru" }),
    idea("Clean water round", "Drinking water cans and tank cleaning", "goods", { health: 0.7, home: 0.6 }, 190, 2, { replaces: 0.2, newness: 0.1, best: "Chennai" })]],
  learn: ["Learning and jobs", [
    idea("English by phone call", "No smartphone needed", "teaching", { learn: 0.8, status: 0.45, job: 0.45, earn: 0.25 }, 299, 1, { online: true, effort: 0.4, newness: 0.3, trustAsk: 0.3 }),
    idea("Doubt solver", "Send the question, get the steps", "app", { learn: 0.88, calm: 0.35 }, 199, 1, { online: true, net: 1, trustAsk: 0.3 }),
    idea("Skill school", "Learn a trade in eight weeks", "teaching", { job: 0.9, earn: 0.6, learn: 0.5 }, 550, 1, { trustAsk: 0.5, effort: 0.45, newness: 0.3, best: "Patna" }),
    idea("Mock interviews", "Practise with someone who hires", "teaching", { job: 0.85, calm: 0.45 }, 199, 2, { online: true, net: 1, newness: 0.4 }),
    idea("Evening tuition corner", "One teacher, ten children, every day", "teaching", { child: 0.88, learn: 0.5 }, 600, 1, { trustAsk: 0.45, newness: 0.05, who: { kids: 1 }, best: "Indore" })]],
  care: ["Health and care", [
    idea("Parent visits", "Someone sees your parents twice a week when you live far", "care", { elders: 0.92, calm: 0.5, health: 0.35 }, 900, 1, { online: true, trustAsk: 0.72, newness: 0.5 }),
    idea("Clinic in a van", "A nurse and a doctor on call, village by village", "care", { health: 0.9, elders: 0.4, time: 0.3 }, 130, 1.2, { trustAsk: 0.6, newness: 0.35, best: "Rural Bihar" }),
    idea("Medicines on time", "Monthly packets and a reminder call", "goods", { health: 0.8, elders: 0.55 }, 220, 1.5, { replaces: 0.5, trustAsk: 0.5, newness: 0.25, best: "Kochi" }),
    idea("Physio at home", "Back on your feet without the trip", "care", { health: 0.85, elders: 0.45 }, 450, 1.6, { trustAsk: 0.6, newness: 0.3, best: "Mumbai" }),
    idea("Someone to talk to", "A trained listener on the phone", "care", { calm: 0.92, people: 0.5 }, 149, 2, { online: true, trustAsk: 0.6, newness: 0.5 })]],
  money: ["Money and business", [
    idea("Bolta khata", "Speak your sales, the ledger writes itself", "app", { shop: 0.85, paper: 0.4 }, 249, 1, { online: true, net: 1, effort: 0.45, trustAsk: 0.4 }),
    idea("Filing helper", "Tax, licences and forms, done", "agency", { paper: 0.92, shop: 0.5 }, 399, 1, { online: true, gives: "office", trustAsk: 0.55 }),
    idea("Savings circle", "A chit fund everyone can see", "finance", { money: 0.88, people: 0.35 }, 99, 1, { online: true, trustAsk: 0.65, newness: 0.35 }),
    idea("Small shop loans", "Money for stock by evening", "finance", { shop: 0.75, money: 0.6, earn: 0.4 }, 180, 1, { online: true, trustAsk: 0.65 }),
    idea("Shared kitchens and desks", "Rent a corner, not a building", "place", { shop: 0.85, earn: 0.5 }, 900, 1, { gives: "rent", best: "Bengaluru" })]],
  fun: ["Media and fun", [
    idea("Silent garba", "Headphones on, neighbours asleep", "travel", { fun: 0.85, people: 0.6, faith: 0.45 }, 399, 0.6, { newness: 0.6, show: 0.9, best: "Ahmedabad" }),
    idea("Mohalla news", "What happened on your street today", "media", { people: 0.72, safe: 0.4, fun: 0.4 }, 29, 1, { online: true, net: 1, show: 0.5 }),
    idea("Stories in your language", "Ten-minute audio plays", "media", { fun: 0.85, people: 0.3 }, 49, 1, { online: true, net: 1, trustAsk: 0.25, effort: 0.1 }),
    idea("Turf by the hour", "Cricket and football under lights", "place", { fun: 0.93, people: 0.6, health: 0.35 }, 100, 4, { newness: 0.1, trustAsk: 0.2, show: 0.6, best: "Hyderabad" }),
    idea("Palm reader in your pocket", "Your hand, a photo, tomorrow", "app", { faith: 0.6, fun: 0.5, calm: 0.4 }, 49, 1, { online: true, net: 1, effort: 0.1, newness: 0.4, show: 0.8 })]],
  travel: ["Travel and stays", [
    idea("Village stays", "Two nights with a farming family", "travel", { fun: 0.8, calm: 0.5, people: 0.4 }, 1100, 0.3, { online: true, trustAsk: 0.45, newness: 0.4, show: 0.8 }),
    idea("Temple trips for parents", "A helper, a wheelchair, no worry", "travel", { faith: 0.88, elders: 0.6, calm: 0.35 }, 2200, 0.15, { online: true, trustAsk: 0.55, newness: 0.3 }),
    idea("Weekend treks", "Leave on Friday, back for Monday", "travel", { fun: 0.88, people: 0.5, health: 0.35 }, 800, 0.4, { trustAsk: 0.4, show: 0.8, best: "Pune" }),
    idea("Night bus with beds", "Sleep there, wake up here", "carry", { move: 0.88, calm: 0.4 }, 600, 0.7, { replaces: 0.5, trustAsk: 0.4, best: "Hyderabad" }),
    idea("PG finder", "Rooms seen by a real person first", "market", { home: 0.8, safe: 0.55, learn: 0.25 }, 250, 0.3, { online: true, net: 1, trustAsk: 0.5 })]],
  green: ["Energy and green", [
    idea("Solar on monthly payments", "Lower bills from the first month", "device", { thrift: 0.85, home: 0.65, green: 0.5 }, 550, 1, { gives: "power", trustAsk: 0.55, newness: 0.4, best: "Ahmedabad" }),
    idea("Kabadi on call", "A fair price for your scrap", "market", { thrift: 0.8, green: 0.65, home: 0.5 }, 40, 1.5, { newness: 0.25, best: "Lucknow" }),
    idea("Battery swap", "For e-rickshaws and scooters, in two minutes", "place", { earn: 0.88, move: 0.6 }, 60, 20, { trustAsk: 0.4, newness: 0.4, best: "Delhi" }),
    idea("Biogas at home", "Cooking gas from the cow shed", "device", { thrift: 0.82, home: 0.6, farm: 0.5 }, 300, 1, { trustAsk: 0.5, newness: 0.55, best: "Rural Punjab" }),
    idea("Solar insect trap", "Fewer sprays, better crop", "device", { farm: 0.85, green: 0.35 }, 220, 1, { trustAsk: 0.45, newness: 0.5, best: "Rural Andhra and Telangana" })]],
};

// Making a listed idea your own. Every twist gives something and takes something.
const more = (o, need, how) => { const s = o.serves.find((x) => x.need === need); if (s) s.how = Math.min(0.95, s.how + how / 4); else o.serves.push({ need, how }); };
export const TWISTS = {
  cheaper: ["Cheapest in town", (o) => { o.price *= 0.78; o.serves[0].how -= 0.02; more(o, "thrift", 0.5); }], finer: ["The finest one", (o) => { o.price *= 1.45; o.serves[0].how += 0.04; o.show += 0.2; o.trustAsk += 0.2; }], safer: ["Checked and guaranteed", (o) => { o.trustAsk -= 0.16; o.price *= 1.1; }], simpler: ["Easier than any other", (o) => { o.effort -= 0.15; o.newness -= 0.1; o.price *= 1.05; }],
  anyphone: ["Works on any phone, takes cash", (o) => { o.net = 0; o.upi = 0; o.effort += 0.05; }], women: ["By women, for women", (o) => { o.who = { ...o.who, gender: "F" }; o.trustAsk -= 0.2; o.serves[0].how += 0.04; more(o, "safe", 0.45); }], talked: ["Something to talk about", (o) => { o.show += 0.35; o.newness += 0.12; }], green: ["Kind to the earth", (o) => { more(o, "green", 0.4); o.price *= 1.08; }],
};
export function twist(o, id) { const n = structuredClone(o); TWISTS[id]?.[1](n); n.serves[0].how = clamp(n.serves[0].how, 0.1, 0.95); n.price = Math.max(1, Math.round(n.price)); return n; }
export const allIdeas = () => Object.entries(INDUSTRIES).flatMap(([id, [, list]]) => list.map((o) => ({ ...o, industry: id })));
export const checkCatalog = () => allIdeas().filter((o) => !TYPES[o.type] || !TAKES[o.type] || o.serves.some((s) => !NEEDS.includes(s.need))).map((o) => o.name);
