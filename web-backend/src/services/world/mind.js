// One day in the world. Plain objects in, plain objects changed; no database, clock or network, so it can be tested,
// repeated and run ahead. The same world and seed always give the same day.
import { CALENDAR, CHANNELS, NEEDS, PLACES, TYPES } from "./config.js";
import { bill, prices, repay, running, squeeze, startBasics } from "./economy.js";
import { bell, clamp, dice, freeShare, hash, pick, rng } from "./people.js";

const N = Object.fromEntries(NEEDS.map((n, i) => [n, i]));
const SPENT = { food: 0.43, move: 0.08, health: 0.066, looks: 0.066, home: 0.066, learn: 0.045, child: 0.045, fun: 0.035, time: 0.02 }; // share of spending that already goes there
const PAYS = { food: "mandi", move: "road" }, FREE = ["health", "learn", "child"], ONLINE = ["whatsapp", "instagram", "youtube", "search", "creators"]; // the necessity behind what they pay today; needs that government hospitals and schools serve
const has = (list, x) => !list?.length || list.includes(x);
const fits = (a, w = {}) => has(w.jobs, a.job) && (!w.gender || w.gender === a.g) && (!w.ages || (a.age >= w.ages[0] && a.age <= w.ages[1])) && (!w.kids || a.kids > 0) && (!w.away || a.away);
const within = (a, x) => has(x.places, a.p) && has(x.kinds, PLACES[a.p][2]);

// An offer: { type, serves: [{ need, how 0-1 }], uses a month, usual price, replaces 0-1, online, net, upi, places, kinds, who,
//   effort, trustAsk, newness, clarity, show (all 0-1), claim: "honest" | "bold" }
// A company: { id, offer, price, made 0-1, service 0-1, trust 0-1, cash, size, pay, launched, closed }

// How well today's way serves a need, with what good products have taught them to expect, and how careful people are after letdowns.
export const okOf = (a, i) => Math.min(0.95, a.ok[i] + (a.got?.[i] || 0));
const careful = (a) => Math.min(0.97, a.wary + (a.hurt || 0));

export function barred(a, o) { // "" or the reason this person can't have it at all
  if (!fits(a, o.who)) return "notme";
  if (!within(a, o)) return "nothere";
  return (o.net && !a.net) || (o.upi && !a.upi) ? "phone" : "";
}

// What one person makes of one offer: how much it helps, what it is worth to them, how likely they are to say yes, and what
// holds them back. d = the dials, with today's festivals and events mixed in.
export function weigh(a, c, d) {
  const o = c.offer, first = o.serves[0].need, others = Object.entries(a.buys).filter(([id]) => id !== c.id).map(([, b]) => b), rival = others.find((b) => b.need === first && b.type === o.type);
  const look = o.serves.map(({ need, how }, i) => { // what they use today, or a rival they already pay, is the thing to beat
    const ok = okOf(a, N[need]) * (FREE.includes(need) ? d.state ?? 1 : 1), bar = rival && !i ? Math.max(0.55 * ok, rival.good - 0.12) : 0.55 * ok;
    return { need, wants: clamp(a.need[N[need]] * (d.lift?.[need] || 1)), ok, lift: clamp((how * c.made - bar) / 0.66) };
  });
  const value = 1 - look.reduce((p, x) => p * (1 - x.wants * x.lift), 1), tied = others.reduce((s, b) => s + (b === rival ? 0 : b.takes), 0);
  const today = a.spend * (SPENT[first] || 0.01) * 1.3 * (o.replaces || 0) * d.money * (d.now?.[PAYS[first]] ?? 1); // money that already goes on this, which the offer would replace
  const free = Math.max(0, (a.purse * Math.max(0, 1 - (d.tight || 0) / freeShare(a.spend)) * (a.life?.purse ?? 1) * (d.purse || 1) + (o.serves.some((s) => s.need === "shop" || s.need === "farm") ? a.biz : 0)) * d.money * d.income - tied); // one wallet for every startup in the world
  const cost = c.price * o.uses, worth = (today * clamp(0.5 + 0.8 * value) + free * 0.55 * value ** 1.15) * Math.max(0.3, 1.35 - 0.7 * a.thrift * d.thrift) * (1 + 0.35 * o.show * a.showy), pinch = cost / Math.max(1, worth), stiff = 1.25 - clamp(a.open * d.open);
  const part = {
    price: pinch > 1 ? -0.36 - Math.min(6, 2.4 * (pinch - 1)) : 1.8 * (1 - pinch) - 0.36, trust: -2.4 * Math.max(0, o.trustAsk * (0.5 + careful(a)) * d.trust - 0.6 * c.trust - (a.know[c.id]?.t || 0)),
    trouble: -0.96 * o.effort * stiff, strange: -1.12 * o.newness * stiff, unclear: -1.1 * (1 - o.clarity),
  };
  const worst = Object.keys(part).sort((x, y) => part[x] - part[y])[0], score = 5.4 * value + Object.values(part).reduce((s, x) => s + x, 0) - 3.3 + (o.claim === "bold" ? 0.45 : 0), top = look.reduce((m, x) => (x.wants > m.wants ? x : m));
  const why = value < 0.25 || (value < 0.42 && part.price > -2.2) ? (top.wants < 0.42 ? "need" : rival ? "rival" : c.made < 0.5 ? "rough" : top.ok > 0.55 ? "fine" : "weak") : part[worst] > -0.25 ? "later" : worst; // "later" = nothing is wrong, they just need time
  return { value, worth, pinch, why, need: top.need, yes: 1 / (1 + Math.exp(-score)), helps: look.reduce((s, x) => s + x.wants * x.lift, 0) / Math.max(0.01, look.reduce((s, x) => s + x.wants, 0)), takes: Math.max(0, cost - today) };
}

const young = (a) => a.age < 30, village = (a) => PLACES[a.p][2] === "V";
const SEES = { // how likely each channel is to reach a person
  whatsapp: (a) => a.net * (a.job === "homemaker" ? 0.9 : 0.7), instagram: (a) => a.net * (young(a) ? 0.95 : a.age < 45 ? 0.45 : 0.12) * (village(a) ? 0.65 : 1), youtube: (a) => a.net * (young(a) ? 0.85 : 0.65), search: (a) => a.net * (village(a) ? 0.35 : 0.65), creators: (a) => a.net * (young(a) ? 0.8 : 0.35),
  doors: (a) => (["homemaker", "retired", "business"].includes(a.job) ? 0.85 : 0.45), stall: () => 0.55, shopkeepers: (a) => (a.job === "business" ? 0.95 : village(a) ? 0.6 : 0.4), pamphlets: (a) => (village(a) ? 0.4 : 0.55), radiotv: (a) => (a.age > 40 ? 0.7 : 0.4),
  campus: (a) => (a.job === "student" ? 0.95 : a.kids ? 0.2 : 0.03), mandi: (a) => (a.job === "farmer" ? 0.95 : village(a) ? 0.35 : 0.03), temple: (a) => a.need[N.faith],
};
export const sees = (a, via) => SEES[via](a);

const LIFE = [ // what happens to people: [how common, to whom, needs it raises, free money left, days, in words]
  [3, (a) => a.job === "student", { learn: 0.3, calm: 0.25 }, 0.9, 30, "exams are close"], [1.2, (a) => a.job === "salaried", { job: 0.5, money: 0.3, calm: 0.3 }, 0.4, 60, "lost the job"], [1.5, (a) => a.job === "salaried" || a.job === "jobseeker", { status: 0.2, move: 0.2 }, 1.35, 60, "started a better job"],
  [2, (a) => a.age > 22, { looks: 0.35, people: 0.3, faith: 0.15 }, 0.7, 30, "there is a wedding in the family"], [1, (a) => a.married && a.age < 38, { child: 0.6, health: 0.3, time: 0.3 }, 0.75, 120, "a baby has come home"], [2, () => true, { health: 0.45, calm: 0.25 }, 0.6, 25, "someone at home is unwell"],
  [2.5, (a) => a.job === "farmer", { home: 0.15 }, 1.7, 40, "the harvest money has come"], [1.5, (a) => a.job === "farmer", { farm: 0.1, money: 0.3 }, 0.5, 60, "the crop did badly"], [1.5, (a) => a.job === "business", { shop: 0.12, money: 0.2 }, 0.7, 45, "sales at the shop are slow"], [1, () => true, { move: 0.3, home: 0.4, people: 0.3 }, 0.8, 40, "just moved house"], [1.5, () => true, { fun: 0.1 }, 1.3, 25, "got a bonus"],
];

// Festivals and the admin's events, place by place. An event: { name, from, days, lift: { need: x }, purse, places }
function today(world, day, basics) {
  const now = prices(basics), state = 0.6 + 0.4 * basics.public.works, doy = ((world.startDay || 0) + day) % 365, on = [...CALENDAR.filter(([, from, days]) => (doy - from + 365) % 365 < days).map(([name, , , lift, purse, states]) => ({ name, lift, purse, states })), ...(world.events || []).filter((e) => day >= e.from && day < e.from + e.days)];
  return PLACES.map((x, p) => on.filter((e) => has(e.states, x[1]) && has(e.places, p)).reduce((d, e) => { for (const [n, v] of Object.entries(e.lift || {})) d.lift[n] = (d.lift[n] || 1) * v; d.purse *= e.purse || 1; return d; }, { ...world.dials, lift: {}, purse: 1, now, state, tight: squeeze(now, x[2] === "V") }));
}

// world: { seed, day, startDay, dials, people, companies, moves, events }. A move is work under way:
//   { id, c, kind: "build" | "serve" | "tell" | "fix", money, days, left, quality 0-1 }, "tell" adds { via, places, kinds, who, promise },
//   "fix" adds patch: changes to the offer once done, like { trustAsk: -0.16 } or { net: 0, upi: 0 }
// Returns what people said out loud today.
export function live(world) {
  const { people, dials } = world, day = ++world.day, key = hash(`${world.seed}|day|${day}`), byId = new Map(people.map((a) => [a.id, a])), basics = world.basics || startBasics(), now = prices(basics), here = today(world, day, basics), street = [];
  const open = world.companies.filter((c) => !c.closed), at = Object.fromEntries(open.map((c) => [c.id, c])), stand = (c, a) => (c.offer.online ? dials.crowdOnline * a.w : dials.crowdLocal);
  for (const c of open) c.today = { won: 0, lost: 0, no: {}, noticed: 0, work: 0 };
  const count = (c, why) => { c.today.no[why] = (c.today.no[why] || 0) + 1; };
  const speak = (r, a, c, why, need, loud) => { if (r() < loud * dials.talk) street.push({ day, who: a.id, c: c?.id || null, why, need }); };
  const note = (a, id, what) => { a.mem.push([day, id, what]); if (a.mem.length > 12 * dials.memory) a.mem.splice(0, a.mem.length - Math.round(12 * dials.memory)); };

  // 1. The work each team is doing
  for (const m of world.moves.filter((x) => x.left > 0 && at[x.c])) {
    const r = rng(`${key}|${m.c}|${m.kind}|${m.via}`), c = at[m.c], t = TYPES[c.offer.type], pay = m.money / m.days, q = m.quality, o = c.offer;
    m.left--; c.today.work += pay;
    if (m.kind === "build") c.made += 0.017 * (0.45 + q) * clamp(0.55 + (0.45 * pay * 7) / t.week, 0.55, 1.2) * Math.max(0, 1 - c.made / (0.42 + 0.6 * q)); // average work ends in an average product
    if (m.kind === "serve") { c.service = clamp(c.service + 0.022 * (0.4 + q)); c.extra = (c.extra || 0) + ((27 * pay) / Math.max(4, c.price * t.cut + t.each)) * (0.5 + q); }
    if (m.kind === "fix" && !m.left) for (const [k, v] of Object.entries(m.patch)) o[k] = k === "net" || k === "upi" ? 0 : clamp(o[k] + v * (0.5 + q), k === "trustAsk" ? 0.1 : 0.05, 1);
    if (m.kind === "tell") {
      const [each, lands, warm, suits] = CHANNELS[m.via], lead = m.promise || o.serves[0].need, ears = !suits || suits.includes(lead) ? 1 : 0.3, rivals = world.moves.filter((x) => x.kind === "tell" && x.left > 0 && x.via === m.via && x.c !== m.c).length, likes = m.who?.likes; // likes = people known to care about a need: dearer, better aimed
      const crowd = people.filter((a) => within(a, m) && fits(a, m.who) && (!likes || a.need[N[likes]] > 0.55)), cost = each * (likes ? 1.5 : 1) * dials.money * (1 + 0.1 * Math.min(rivals, 6));
      for (let left = pay / cost, tries = 0; crowd.length && left > 0 && tries < 400; tries++) {
        const a = crowd[(r() * crowd.length) | 0], size = stand(c, a);
        if (r() > sees(a, m.via) * (ONLINE.includes(m.via) ? basics.phone.works : 1)) continue;
        if (left < size && r() > left / size) break;
        left -= size; c.today.noticed += size;
        const k = (a.know[c.id] ||= { k: 0, t: 0 });
        k.k = clamp(k.k + 0.45 * lands * ears * (0.5 + q) * (0.35 + 1.1 * a.need[N[lead]])); // it lands when it talks about something they care about
        if (warm) k.t = clamp(k.t + 0.07 * ears * (0.5 + q), -0.6, 0.5);
      }
    }
  }

  // 2. Each person lives their day
  const runs = Object.fromEntries(open.map((c) => [c.id, 0.3 + 0.7 * running(c.offer.type, basics)])); // with the power or the network down, even a good startup serves badly
  for (const a of people) {
    const d = here[a.p], r = dice(key ^ Math.imul(a.id + 1, 2654435761)); // their own dice, so a preview differs only because of the change
    if (a.life && day >= a.life.until) { for (const [n, v] of Object.entries(a.life.up)) a.need[N[n]] = clamp(a.need[N[n]] - v); a.life = null; }
    if (!a.life && r() < dials.life / 150) {
      const e = pick(r, LIFE.filter((x) => x[1](a)).map((x) => [x, x[0]])), up = {};
      for (const [n, v] of Object.entries(e[2])) { up[n] = Math.min(v, 1 - a.need[N[n]]); a.need[N[n]] += up[n]; }
      a.life = { text: e[5], up, purse: e[3], until: day + e[4] };
    }
    if (a.hurt) a.hurt = a.hurt < 0.004 ? 0 : a.hurt * 0.996; // letdowns and luxuries both fade, over many months
    for (const i in a.got) { a.got[i] *= 0.998; if (a.got[i] < 0.004) delete a.got[i]; }
    // They use what they pay for, and feel something about it
    for (const id of Object.keys(a.buys)) {
      const c = at[id], b = a.buys[id];
      if (!c) { delete a.buys[id]; continue; }
      const w = weigh(a, c, d), gone = barred(a, c.offer), first = c.offer.serves[0], good = first.how * c.made, bold = c.offer.claim === "bold", rise = c.price / (b.paid ||= c.price) - 1; // a higher price than they are used to hurts, for a month or two
      b.paid += (c.price - b.paid) * 0.02;
      b.happy += 0.12 * (clamp(0.18 + (0.6 * w.helps + 0.2 * c.service) * runs[id] + 0.18 * (1 - clamp(w.pinch - 0.6)) - 1.1 * Math.max(0, rise) - (bold ? 0.8 * (1 - c.made) : 0)) - b.happy) + 0.012 * bell(r); Object.assign(b, { takes: w.takes, need: first.need, type: c.offer.type, good });
      const i = N[first.need], used = okOf(a, i); if (day - b.since > 30 && good > used) (a.got ||= {})[i] = (a.got[i] || 0) + 0.004 * dials.rising * (good - used); // good becomes normal, and the next one has to beat it
      if (gone || r() < (0.02 * Math.exp(6 * (0.5 - b.happy)) * (1.4 - 0.8 * a.loyal)) / dials.patience) {
        const why = `left_${gone || (w.pinch > 1.25 || rise > 0.12 ? "price" : c.service < 0.38 ? "service" : bold && c.made < 0.6 ? "promise" : w.helps < 0.35 ? "weak" : "drift")}`, k = (a.know[id] ||= { k: 0, t: 0 });
        delete a.buys[id]; c.today.lost += stand(c, a); count(c, why); note(a, id, why); speak(r, a, c, why, w.need, 0.5); k.k = 0.1; k.no = day + 40;
        if (why !== "left_drift" && !gone) { k.t = clamp(k.t - 0.2, -0.6, 0.5); a.hurt = clamp((a.hurt || 0) + 0.03 * dials.memory, 0, 0.5); } // once bitten, twice shy, of every startup
        continue;
      }
      const mood = b.happy - 0.55, f = r() < 0.75 * a.chatty * dials.talk * Math.abs(mood) * (mood < 0 ? 2.4 : 1.5) * (0.6 + 0.8 * c.offer.show) ? byId.get(a.links[(r() * a.links.length) | 0]) : null; // bad news travels further
      if (f) { const k = (f.know[id] ||= { k: 0, t: 0 }); k.k = clamp(k.k + 0.65); k.t = clamp(k.t + (mood > 0 ? 0.3 : -0.25), -0.6, 0.5); if (mood > 0) delete k.no; note(f, id, mood > 0 ? "friend_good" : "friend_bad"); if (Math.abs(mood) > 0.2) speak(r, a, c, mood > 0 ? "love" : "angry", w.need, 0.35); }
    }
    // They give a little thought to one new thing they have heard of
    const heard = Object.keys(a.know).filter((id) => at[id] && at[id].launched != null && !a.buys[id] && !(a.know[id].no > day));
    if (heard.length && r() < 0.1 * dials.attention) {
      const id = pick(r, heard.map((x) => [x, 0.02 + a.know[x].k])), c = at[id], k = a.know[id];
      if (r() < 0.15 + k.k) {
        const block = barred(a, c.offer), w = block ? null : weigh(a, c, d);
        if (w && r() < w.yes) {
          const o = c.offer, old = Object.keys(a.buys).find((x) => a.buys[x].need === o.serves[0].need && a.buys[x].type === o.type);
          if (old && at[old]) { delete a.buys[old]; at[old].today.lost += stand(at[old], a); count(at[old], "left_rival"); note(a, old, "left_rival"); } // they switch
          a.buys[id] = { since: day, happy: 0.58, paid: c.price, takes: w.takes, need: o.serves[0].need, type: o.type, good: o.serves[0].how * c.made }; c.today.won += stand(c, a); note(a, id, "bought");
        } else { const why = `no_${block || w.why}`; count(c, why); k.no = day + Math.round(30 + 40 * r()); note(a, id, why); speak(r, a, c, why, w?.need, 0.16); if (why === "no_rough") k.t = clamp(k.t - 0.15, -0.6, 0.5); } // a rough first look is remembered
      }
    }
    for (const id of Object.keys(a.know)) { const k = a.know[id]; if (!at[id]) { delete a.know[id]; continue; } k.k -= 0.02 / dials.memory; if (k.k <= 0) { k.k = 0; if (!a.buys[id] && !(k.no > day) && Math.abs(k.t) < 0.05) delete a.know[id]; } } // and they forget
    if (r() < 0.004 * dials.talk) street.push({ day, who: a.id, c: null, why: "wish", need: wish(a) });
  }

  // 3. Each company's day: people served, money in and out
  const n = {}, joy = {};
  for (const a of people) for (const id of Object.keys(a.buys)) if (at[id]) { const w = stand(at[id], a); n[id] = (n[id] || 0) + w; joy[id] = (joy[id] || 0) + w * a.buys[id].happy; }
  for (const c of open) c.sells = { income: 0, cost: 0, to: 0 };
  for (const c of open) {
    const t = TYPES[c.offer.type], size = c.size || 1, crowd = n[c.id] || 0, wanted = (crowd * c.offer.uses * runs[c.id]) / 30, room = t.room * size / 30 + (c.extra || 0) / 30, served = Math.min(wanted, room * 1.1), load = wanted / room, happy = crowd ? joy[c.id] / crowd : 0;
    const made = bill(c, "making", served * ((c.offer.usual || c.price) * t.cut + t.each) * dials.money, now, at), month = bill(c, "month", (t.month * size * dials.money) / 30, now, at), trades = [...made.trades, ...month.trades];
    for (const x of trades) { x.to.sells.income += x.pays; x.to.sells.cost += 0.74 * x.list; x.to.sells.to++; } // startups earn from each other
    const help = trades.reduce((s, x) => s + x.share * (x.to.made * (0.5 + 0.5 * x.to.service) - 0.5), 0); // a good supplier makes you better, a poor one worse
    c.service = clamp(c.service + (0.45 + 0.8 * help - c.service) * 0.012 - Math.max(0, load - 1) * 0.05); c.extra = (c.extra || 0) * 0.98; // good service fades unless someone keeps at it, and too many customers break it
    c.trust = clamp(c.trust + 0.03 * (0.16 + 0.85 * happy * clamp(Math.log10(1 + crowd) / 2.6) - c.trust), 0.05, 0.95);
    const income = served * c.price, making = made.total + income * t.fee, fixed = month.total + (c.pay || 0) / 30, loan = repay(c);
    c.cash += income - making - fixed - loan - c.today.work; c.customers = Math.round(crowd);
    Object.assign(c.today, { income: Math.round(income), making: Math.round(making), fixed: Math.round(fixed), loan: Math.round(loan), work: Math.round(c.today.work), customers: c.customers, happy: +happy.toFixed(2), load: +load.toFixed(2) });
  }
  for (const c of open) {
    c.cash += c.sells.income - c.sells.cost; c.today.trade = Math.round(c.sells.income); c.today.buyers = c.sells.to;
    (c.past ||= []).push([day, c.customers, c.today.income + c.today.trade, Math.round(c.cash)]); if (c.past.length > 400) c.past.shift();
    if (c.cash < 0) { c.closed = day; for (const a of people) delete a.buys[c.id]; for (const x of open) for (const k of Object.keys(x.supply || {})) if (x.supply[k] === c.id) delete x.supply[k]; }
    // Growing startups give people work, and closing ones take it away: one resident for every lakh of monthly sales
    const staff = people.filter((a) => a.works === c.id), want = c.closed ? 0 : Math.min(40, Math.floor(income30(c) / 100000)), r = rng(`${key}|staff|${c.id}`);
    if (staff.length > want) for (const a of c.closed ? staff : staff.slice(-1)) { a.works = null; a.job = "jobseeker"; a.purse = Math.round(a.purse / 1.6); a.need[N.job] = clamp(a.need[N.job] + 0.5); note(a, c.id, "fired"); speak(r, a, c, "fired", "job", 1); }
    if (staff.length < want && r() < 0.2) { const free = people.filter((a) => a.job === "jobseeker" && !a.works && within(a, c.offer)), a = free[(r() * free.length) | 0]; if (a) { a.works = c.id; a.job = "salaried"; a.purse = Math.round(a.purse * 1.6); a.need[N.job] = clamp(a.need[N.job] - 0.5); note(a, c.id, "hired"); speak(r, a, c, "hired", "job", 1); } }
  }
  world.moves = world.moves.filter((m) => m.left > 0 && at[m.c] && !at[m.c].closed);
  return street;
}

// The need a person feels most and is served worst.
export const wish = (a) => NEEDS[a.need.reduce((m, v, i) => (v * (1 - okOf(a, i)) > a.need[m] * (1 - okOf(a, m)) ? i : m), 0)];

export const income30 = (c, back = 0) => { const p = c.past || [], end = p.length - back; return p.slice(Math.max(0, end - 30), Math.max(0, end)).reduce((s, x) => s + x[2], 0); };
// Worth: a year of sales at the present rate x the trade's multiple, moved by growth and by how happy customers are, plus cash.
export function valueOf(c) {
  if (c.closed) return 0;
  const now = income30(c), before = income30(c, 30), growth = before > 0 ? clamp(now / before, 0.6, 1.5) : 1;
  return Math.max(0, Math.round(c.cash + 12 * now * TYPES[c.offer.type].times * growth * (0.5 + 0.8 * (c.today?.happy || 0))));
}
