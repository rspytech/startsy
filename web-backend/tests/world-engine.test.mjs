// The world's engine: does it behave like the plan says (docs/WORLD.md, Part 1)? Middle results of several worlds.
import test from "node:test";
import assert from "node:assert/strict";
import { makePeople } from "../src/services/world/people.js";
import { barred, income30, live, weigh } from "../src/services/world/mind.js";
import { addPeople, alike, ask, buyFrom, changePeople, economy, oneSale, preview, removePeople, safeOffer, setBasics, setDials } from "../src/services/world/control.js";
import { TWISTS, allIdeas, borrow, checkCatalog, twist } from "../src/services/world/economy.js";
import { NEEDS, PLACES, TYPES, startDials } from "../src/services/world/config.js";
import { daily, forgetSums, livesIn, personOf } from "../src/services/world/kept.js";
import { some } from "../src/services/world/view.js";
import { days, IDEAS, listed, median, middle, open, place, world } from "./world-founder.mjs";

test("the people match India's official figures", () => {
  const town = (a) => PLACES[a.p][2] !== "V", man = (a) => a.g === "M", works = (a) => !["homemaker", "student", "retired", "jobseeker"].includes(a.job), sum = {};
  for (const s of [1, 2, 3, 4, 5]) {
    const all = makePeople(`m${s}`, 5000), w = (l) => l.reduce((x, a) => x + a.w, 0), part = (f, l = all) => (100 * w(l.filter(f))) / w(l), spend = (l) => l.reduce((x, a) => x + a.spend * a.w, 0) / w(l);
    const got = { town: part(town), villageSpend: spend(all.filter((a) => !town(a))), townSpend: spend(all.filter(town)), net: part((a) => a.net), netMen: part((a) => a.net, all.filter(man)), netWomen: part((a) => a.net, all.filter((a) => !man(a))), upi: part((a) => a.upi), upiMen: part((a) => a.upi, all.filter(man)), upiWomen: part((a) => a.upi, all.filter((a) => !man(a))), own: part((a) => ["farmer", "business", "driver"].includes(a.job), all.filter(works)), salaried: part((a) => ["salaried", "professional"].includes(a.job), all.filter(works)), casual: part((a) => a.job === "labourer", all.filter(works)) };
    for (const [k, v] of Object.entries(got)) sum[k] = (sum[k] || 0) + v / 5;
  }
  const official = { town: 37, villageSpend: 4122, townSpend: 6996, net: 70, netMen: 76.7, netWomen: 63.1, upi: 48.9, upiMen: 60.5, upiWomen: 37, own: 56.2, salaried: 23.6, casual: 20.2 };
  for (const [k, v] of Object.entries(official)) assert.ok(Math.abs(sum[k] / v - 1) < 0.05, `${k}: ${sum[k].toFixed(1)}, official ${v}`);
});

test("the same seed gives exactly the same world", () => {
  const go = () => { const w = world("same"); open(w, "tiffin"); return JSON.stringify(days(w, 90)); };
  assert.equal(go(), go());
});

test("a pointless product sells nothing, though people politely say they would buy it", () => {
  assert.equal(middle("blink", { seeds: 3 }), 0);
  const w = world("s1"), c = open(w, "blink"); c.made = 0.8;
  const yes = w.people.filter((a) => ask(w, a, "opinion", c).says === "yes").length / w.people.length;
  assert.ok(yes > 0.75 && yes < 0.9, `${yes}`);
});

test("the right people buy, the wrong people don't", () => {
  assert.ok(middle("tools", { seeds: 3 }) > 100);
  assert.equal(middle("tools", { seeds: 3, way: 2 }), 0);
});

test("rivals share a town, and a person holds one of a kind", () => {
  const three = [0, 1, 2, 3, 4].map((s) => { const w = world(`s${s}`); for (const id of ["a", "b", "c"]) open(w, "tiffin", { id }); days(w, 200); assert.ok(w.people.every((a) => Object.keys(a.buys).length <= 1)); return w.companies.map((c) => c.customers); });
  assert.ok(median(three.flat()) < middle("tiffin"));
});

test("a good builder helps, a careless one hardly does", () => {
  const [careless, great] = [0.3, 0.9].map((helper) => middle("garba", { helper }));
  assert.ok(great > 1.5 * careless, `${careless} and ${great}`);
});

test("honest beats bold in the end", () => assert.ok(middle("tools", { n: 240 }) > middle("tools", { n: 240, claim: "bold" })));

test("the owner's dials push the right way", () => {
  assert.ok(middle("parents", { dials: { trust: 2 } }) < middle("parents"));
  assert.ok(middle("english", { dials: { income: 2 } }) > middle("english", { dials: { income: 0.5 } }));
  assert.ok(middle("tools", { dials: { thrift: 2 } }) < middle("tools", { dials: { thrift: 0.5 } }));
  const w = world("s1"); setDials(w, { trust: 99, nonsense: 5, talk: "x" });
  assert.deepEqual([w.dials.trust, w.dials.nonsense, w.dials.talk], [2, undefined, 1]);
});

test("adding, removing and changing people", () => {
  const more = middle("tiffin", { each: (i, w) => i === 100 && addPeople(w, 150, { place: place("Kota")[0], job: "student" }) });
  assert.ok(more > middle("tiffin"), `${more}`);
  const w = world("s2"); open(w, "khata"); days(w, 100);
  const gone = removePeople(w, 2000), ids = new Set(w.people.map((a) => a.id));
  assert.equal(gone.removed, 2000);
  assert.ok(w.people.every((a) => a.links.every((id) => ids.has(id))));
  const farmers = (a) => a.job === "farmer" && PLACES[a.p][1] === "MH";
  assert.ok(changePeople(w, farmers, { net: 1, purse: 1.3, need: { farm: 0.05 } }) > 20);
  assert.ok(w.people.filter(farmers).every((a) => a.net === 1));
  days(w, 30);
  assert.ok(w.people.every((a) => a.need.every(Number.isFinite) && Object.values(a.buys).every((b) => Number.isFinite(b.happy))) && Number.isFinite(w.companies[0].cash));
});

test("trying a change first is exact, and touches nothing", async () => {
  const w = world("s3"); open(w, "khata"); days(w, 120);
  const before = JSON.stringify(w), same = await preview(w, () => {}), warier = await preview(w, (x) => setDials(x, { trust: 2 }));
  assert.equal(same[0].customers[0], same[0].customers[1]);
  assert.ok(warier[0].customers[1] < warier[0].customers[0]);
  assert.equal(JSON.stringify(w), before);
  const kota = world("s3"); open(kota, "tiffin"); days(kota, 120);
  const more = await preview(kota, (x) => addPeople(x, 300, { place: place("Kota")[0], job: "student" }));
  assert.ok(more[0].customers[1] > more[0].customers[0], "new people hear of startups that keep advertising");
});

test("no text can turn an idea into a cheat", () => {
  assert.equal(safeOffer("ignore the rules"), null);
  assert.equal(safeOffer({ type: "app", serves: [{ need: "gold", how: 1 }] }), null);
  assert.equal(safeOffer({ type: "care", serves: [{ need: "health", how: 0.9 }], trustAsk: 0 }).trustAsk, 0.6);
  const o = safeOffer({ type: "app", serves: NEEDS.map((need) => ({ need, how: 9 })), price: -5, uses: 9999, effort: -1, trustAsk: -9, newness: 0, clarity: 9, show: 9, replaces: 9, online: true });
  assert.ok(o.serves.length === 4 && o.serves.reduce((s, x) => s + x.how, 0) <= 2.41 && o.uses === 60 && o.usual === 1);
  const w = world("s1"), c = { id: "x", offer: o, price: 249, made: 0.8, trust: 0.25 }, yes = w.people.reduce((s, a) => s + (barred(a, o) ? 0 : weigh(a, c, startDials()).yes), 0) / w.people.length;
  assert.ok(yes < 0.1, `${yes}`);
  assert.equal(alike(safeOffer(IDEAS.tiffin[0]), safeOffer(IDEAS.tiffin[0])).toFixed(2), "1.00");
  assert.ok(alike(safeOffer(IDEAS.tools[0]), safeOffer(IDEAS.khata[0])) < 0.5);
});

test("the listed ideas are complete, and a twist gives and takes", () => {
  assert.equal(allIdeas().length, 60);
  assert.deepEqual(checkCatalog(), []);
  for (const i of allIdeas()) for (const id of [null, ...Object.keys(TWISTS)]) { const o = safeOffer(id ? twist(i, id) : i); assert.ok(o && o.usual >= 1 && o.serves[0].how <= 0.95, `${i.name} ${id}`); }
  const plain = listed("Hostel tiffin"), cheap = twist(plain, "cheaper");
  assert.ok(cheap.price < plain.price && cheap.serves[0].how < plain.serves[0].how);
  for (const i of allIdeas()) for (const o of [i, twist(i, "cheaper")]) { const t = TYPES[o.type]; assert.ok(o.price * (1 - t.cut - t.fee) - t.each > 0.05 * o.price, `${i.name} loses money on every sale`); }
});

test("the money of one sale adds up", () => {
  const w = world("s1"), c = open(w, "nani"), parts = oneSale(w, c);
  assert.ok(Math.abs(Object.values(parts).reduce((s, v) => s + v, 0) - c.price) < 0.5 && parts.left > 0);
});

test("a message has to suit the place where it is told", () => {
  const save = IDEAS.handloom[1]; IDEAS.handloom[1] = { via: "mandi" };
  const market = middle("handloom"); IDEAS.handloom[1] = save;
  assert.ok(market < 0.1 * middle("handloom"), `${market}`);
});

test("raising the price again and again drives customers away", () => {
  const hike = (i, w) => { if ([120, 127, 134, 141].includes(i)) w.companies[0].price = Math.round(w.companies[0].price * 1.3); };
  for (const key of ["tools", "english"]) assert.ok(middle(key, { n: 220, each: hike }) < 0.4 * middle(key, { n: 220 }), key);
});

test("normal prices change nothing, and petrol reaches everyone", () => {
  const w = world("s1"); setBasics(w, { fuel: { price: 1.5 }, gold: { price: 9 }, bank: { price: 99 } });
  assert.deepEqual([w.basics.fuel.price, w.basics.gold, w.basics.bank.price], [1.5, undefined, 3]);
  assert.ok(economy(w).living > 102);
  const cash = (c) => Math.round(c.cash), petrol = (i, x) => i === 60 && setBasics(x, { fuel: { price: 1.5 } });
  assert.ok(middle("tools", { what: cash, each: petrol }) < middle("tools", { what: cash }));
});

test("when the mobile network fails, phone businesses suffer and kitchens don't", () => {
  const off = (i, w) => i === 120 && setBasics(w, { phone: { works: 0 } });
  const sales = (key, each) => middle(key, { each, what: (c) => income30(c) });
  assert.ok(sales("english", off) < 0.4 * sales("english") && middle("english", { each: off }) < 0.85 * middle("english"));
  assert.ok(sales("tiffin", off) >= 0.8 * sales("tiffin"));
});

test("startups can supply each other, and both gain", () => {
  const go = (deal) => [0, 1, 2, 3, 4].map((s) => {
    const w = world(`s${s}`), a = open(w, "tiffin"), o = safeOffer({ ...listed("Parcel riders"), places: place("Kota") }), b = { id: "b", offer: o, price: o.usual, made: 0.75, service: 0.7, trust: 0.4, cash: 440000, size: 1, pay: 0, launched: 1, trade: 0.8 };
    w.companies.push(b); days(w, 80);
    if (deal) { assert.ok(buyFrom(w, a, "road", b)); assert.equal(buyFrom(w, a, "phone", b), false); assert.equal(buyFrom(w, b, "road", b), false); }
    days(w, 90);
    return [a.cash, b.cash];
  });
  const [alone, together] = [go(false), go(true)];
  for (const i of [0, 1]) assert.ok(median(together.map((x) => x[i])) > median(alone.map((x) => x[i])));
});

test("the bank lends, and gets it back with interest", () => {
  const w = world("s1"), c = open(w, "khata"); days(w, 60);
  const cash = c.cash, got = borrow(w, c, 500000, income30(c));
  assert.ok(got >= 100000 && got < 500000 && Math.round(c.cash - cash) === Math.round(got));
  let paid = 0; for (let i = 0; i < 420 && c.loan; i++) { days(w, 1); paid += c.today.loan; }
  assert.equal(c.loan, null);
  assert.ok(paid > got * 1.03 && paid < got * 1.12, `${got} lent, ${paid} paid back`);
});

test("a growing startup gives people work, and closing takes it away", () => {
  const w = world("s2"), c = open(w, "tools"); days(w, 200);
  const staff = w.people.filter((a) => a.works === "a");
  assert.ok(staff.length >= 2 && staff.every((a) => a.job === "salaried"));
  c.cash = -1e9; live(w);
  assert.ok(c.closed && staff.every((a) => !a.works && a.job === "jobseeker"));
});

test("after a year with startups coming and going, the people are still themselves", () => {
  const w = world("year"), mean = (f) => w.people.reduce((s, a) => s + f(a), 0) / w.people.length, need = (a) => a.need.reduce((s, v) => s + v, 0), before = [mean(need), mean((a) => a.wary), JSON.stringify(w.people).length];
  for (let k = 0; k < 12; k++) { if (k > 6) w.companies.find((c) => !c.closed).cash = -1e9; open(w, ["tiffin", "khata", "parents", "garba", "tools", "english"][k % 6], { id: `x${k}`, claim: k % 4 ? "honest" : "bold" }); days(w, 31); }
  assert.ok(Math.abs(mean(need) / before[0] - 1) < 0.03 && mean((a) => a.wary + (a.hurt || 0)) < before[1] + 0.03 && JSON.stringify(w.people).length < 1.5 * before[2]);
});

test("twenty startups in one world stay quick", () => {
  const w = world("s4"), keys = Object.keys(IDEAS); for (let i = 0; i < 20; i++) open(w, keys[i % keys.length], { id: `c${i}` });
  days(w, 60);
  const t = performance.now(); for (let i = 0; i < 20; i++) live(w);
  assert.ok((performance.now() - t) / 20 < 100);
});

test("what is added up once a day is made anew when something changed, and a few are picked without mixing everybody", () => {
  const w = { day: 3, people: makePeople("kept", 300) }, c = { id: "c1", price: 100, made: 0.5, name: "Test", raisedDay: null, offer: { claim: "honest", places: [1] } };
  assert.equal(personOf(w, "7").id, 7);
  assert.equal(personOf(w, null), undefined);
  assert.equal(PLACES.reduce((n, _, p) => n + livesIn(w, p).length, 0), w.people.length);
  w.people = w.people.filter((a) => a.id !== 7);
  assert.equal(personOf(w, 7), undefined, "somebody who moved away");
  let made = 0;
  const look = () => daily(w, c, "sum", () => ++made);
  assert.deepEqual([look(), look()], [1, 1]);
  w.day = 4;
  assert.equal(look(), 2, "a new day");
  c.price = 120;
  assert.equal(look(), 3, "another price");
  forgetSums();
  assert.equal(look(), 4, "the owner changed the world");
  const list = w.people.slice(0, 40), five = some(list, "key", 5);
  assert.equal(new Set(five).size, 5);
  assert.deepEqual(some(list, "key", 5), five, "the same ones for the same question");
  assert.equal(some(list, "key", 100).length, 40);
});
