// Who supplies whom (founder, 2026-12-30: "they will use my payment method ... plan it for each and every industry one connection point").
// Every startup buys a few things from somebody: its checkout, its boxes, its power. Until it has a deal that is a nameless outside
// seller at the usual price, which is in its COGS already. In a deal a real startup takes that place and gets a share of every sale.
import { BUSINESSES } from "./businesses.js";

// what: how the page calls it; takes: the usual price, as a part of the buyer's gross profit; does: what the buyer gets on top; why: in words.
const S = (what, takes, does, why) => ({ what, takes, does, why });
export const SUPPLY = {
  solar: S("Power", 0.1, ["bills", 0.97], "Cheaper power keeps the bills down."),
  semis: S("Chips and sensors", 0.11, ["cogs", 0.97], "Cheaper parts in everything that is made."),
  ai: S("Answered calls", 0.1, ["cap", 1.05], "Every call is answered, so more people are served."),
  space: S("Weather from above", 0.08, ["calm", 0.75], "Trouble is seen before it is there."),
  farms: S("Fresh ingredients", 0.11, ["cogs", 0.97], "Straight from the field, without a dealer in between."),
  packaging: S("Boxes", 0.1, ["star", 0.08], "A box that people like to open."),
  freight: S("Delivery", 0.11, ["cap", 1.05], "Faster lorries, so more orders go out."),
  charging: S("Charged vehicles", 0.1, ["cap", 1.05], "Full batteries make more trips a day."),
  payments: S("Checkout", 0.1, ["want", 1.05], "Fewer payments fail, so fewer sales are lost."),
  security: S("Protection", 0.09, ["calm", 0.75], "Fewer thefts and breakdowns."),
  studio: S("Ads", 0.11, ["want", 1.05], "Good films bring more customers."),
  skilling: S("Trained staff", 0.09, ["train", 0.88], "Training a team costs less."),
  quick: S("A place in the app", 0.1, ["want", 1.05], "The riders bring more orders."),
  kitchen: S("Staff lunches", 0.08, ["cap", 1.04], "A team that has eaten works faster."),
  home: S("Cleaning and repairs", 0.08, ["calm", 0.75], "What is looked after breaks less often."),
  cabs: S("Rides for the team", 0.09, ["cap", 1.05], "Nobody is late, so more people are served."),
  snacks: S("Stocked fridges", 0.09, ["want", 1.05], "People come back for a snack."),
  pets: S("Pet days", 0.07, ["star", 0.08], "Everybody likes a place with a dog."),
  refurb: S("Laptops and phones", 0.1, ["cogs", 0.97], "Good equipment for half the money."),
  sneakers: S("Staff shoes", 0.08, ["star", 0.08], "A team that looks good is remembered."),
  skincare: S("Care kits", 0.08, ["star", 0.08], "Small gifts make customers happy."),
  diagnostics: S("Health checks", 0.09, ["want", 1.05], "People trust who has been checked."),
  wellness: S("Rest for the team", 0.08, ["calm", 0.75], "A rested team doesn't go on strike."),
  fitness: S("Gym for the team", 0.08, ["cap", 1.04], "A strong team gets more done."),
  events: S("Launches and outings", 0.09, ["want", 1.05], "A good launch brings a crowd."),
};
export const NEEDS = { // what each business can't do without. With PERKS that makes every one of the 25 a seller and a buyer
  solar: ["semis", "space", "freight", "skilling"], semis: ["solar", "security", "packaging", "freight"], ai: ["semis", "solar", "security", "refurb"], space: ["semis", "ai", "security", "events"], farms: ["semis", "space", "freight", "solar"], packaging: ["farms", "solar", "freight", "home"],
  freight: ["charging", "space", "wellness", "semis"], charging: ["solar", "payments", "semis", "snacks"], payments: ["security", "ai", "refurb", "skilling"], security: ["ai", "semis", "refurb", "wellness"], studio: ["events", "ai", "cabs", "sneakers"], skilling: ["ai", "payments", "studio", "refurb"],
  quick: ["farms", "snacks", "payments", "charging"], kitchen: ["farms", "packaging", "payments", "quick"], home: ["skilling", "payments", "skincare", "cabs"], cabs: ["charging", "payments", "wellness", "refurb"], snacks: ["farms", "packaging", "fitness", "quick"], pets: ["farms", "diagnostics", "packaging", "quick"], refurb: ["semis", "packaging", "freight", "payments"],
  sneakers: ["payments", "packaging", "freight", "studio"], skincare: ["packaging", "diagnostics", "studio", "payments"], diagnostics: ["ai", "cabs", "security", "home"], wellness: ["ai", "security", "skincare", "pets"], fitness: ["diagnostics", "sneakers", "snacks", "payments"], events: ["payments", "kitchen", "cabs", "security"],
};
export const feeds = (from, to) => NEEDS[to].includes(from); // the one makes what the other needs
export const PERK = "perk", PERKS = ["kitchen", "home", "pets", "sneakers", "skincare", "wellness", "fitness", "events"]; // one more place in every startup: something for the team, from any of these
export const slotsOf = (biz) => [...NEEDS[biz], PERK];
export const slotOf = (buyer, seller) => (NEEDS[buyer].includes(seller) ? seller : PERKS.includes(seller) && seller !== buyer ? PERK : null); // which place of the buyer this seller can take
export const trades = (a, b) => !!(slotOf(a, b) || slotOf(b, a)); // one of the two can supply the other

export const LOW = 0.6, HIGH = 1.4; // the least and the most of the usual price: nobody can give a friend money with a deal that isn't one
export const SERVE = 0.4; // what serving a customer costs the seller, as a part of the usual price
export const CAP = 0.3; // deals bring at most so much of a startup's own gross profit: a small team can only serve so much
export const GAME = 0.5; // a seller run by the game is half as good
export const CUSTOMERS = 10; // so many startups can use what one makes
const margins = Object.fromEntries(Object.entries(BUSINESSES).map(([id, b]) => [id, b.lines.reduce((n, l) => n + 1 - l.price[1] / l.price[0], 0) / b.lines.length]));
export const marginOf = (biz) => margins[biz];
const round = (x) => Math.round(x * 1e4) / 1e4; // a share of sales, to a hundredth of a percent
export const usual = (seller, buyer) => round(SUPPLY[seller].takes * margins[buyer]); // the outside seller's share of every sale. Who keeps little of a sale pays little
export const within = (rate, seller, buyer) => Math.min(round(usual(seller, buyer) * HIGH), Math.max(round(usual(seller, buyer) * LOW), round(rate)));
// A deal as the engine sees it: { c: its number, id, name, biz, hue, city: the partner, buys: 1 when this startup is the customer, slot, rate: the
// share of the customer's sales, rev: what the customer sells in an hour, on: 0 while the partner doesn't play, game, to: when it ends }.
export const helpOf = ({ biz, game }) => { const [kind, v] = SUPPLY[biz].does, none = kind === "star" ? 0 : 1; return [kind, none + (v - none) * (game ? GAME : 1)]; };
