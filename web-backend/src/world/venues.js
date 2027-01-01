// The attractions of India (founder, 2027-01-01: "I need city wise attractions ... earn like real billionaires do"): each stands in one city for everybody, and a founder buys a
// part of it with their own money. Plain rules; what happens with them is decided on the server only (services/world/venues.js), so nothing here is played again by a browser.
// Prizes come from the game, never from another player, so nobody can hand a friend money by losing on purpose.
import { hash } from "./numbers.js";
import { CLUBS, ELEVENS, OVERS, PLAYS } from "./matches.js";
import { HOUSES, NIGHTS } from "./houses.js";
import { RACE, TEAMS } from "./racing.js";
import { CREWS, DRIVERS, PASSES, WATERS } from "./races.js";
import { SIGHTS } from "./sights.js";

export const VENUES = { // solo: everybody at once, and the order counts; else two against each other
  track: { name: "Race track", city: "shillong", icon: "flag", say: "Own a racing team. Win in the hills.", team: "racing team", kind: "race", solo: true, match: "race", matches: "races", win: "Race", teams: TEAMS, parts: ["Engine", "Aero", "Tyres", "Pit crew", "Driver"], cases: RACE, points: [10, 8, 6, 5, 4, 3, 2, 1, 0, 0, 0], pace: 0.3 },
  cricket: { name: "Cricket stadium", city: "mumbai", icon: "trophy", say: "Own a team. Chase the target by the sea.", team: "cricket team", kind: "cricket", match: "match", matches: "matches", win: "Play", teams: ELEVENS, parts: ["Openers", "Big hitters", "Fast bowlers", "Spinners", "Fielding"], cases: OVERS, points: [2, 1, 0], pace: 0.07 },
  football: { name: "Football stadium", city: "guwahati", icon: "trophy", say: "Own a club. Fill the stands by the river.", team: "football club", kind: "football", match: "match", matches: "matches", win: "Play", teams: CLUBS, parts: ["Attack", "Midfield", "Defence", "Keeper", "Fitness"], cases: PLAYS, points: [3, 1, 0], pace: 0.09 },
  zoo: SIGHTS.zoo, film: SIGHTS.film, space: SIGHTS.space, dives: SIGHTS.dives, gems: SIGHTS.gems, art: SIGHTS.art,
  casino: { name: "Casinos", city: "panaji", icon: "dice", say: "Own the house. Run its nights.", team: "casino", kind: "night", solo: true, match: "night", matches: "nights", win: "Open the doors", teams: HOUSES, parts: ["Tables", "Shows", "Hotel", "Kitchen", "Security"], cases: NIGHTS, points: [6, 4, 3, 2, 1, 0], pace: 0.25, prizes: [0.022, 0.014, 0.009, 0.006, 0.003, 0] },
  boats: { name: "Snake boats", city: "kochi", icon: "flood", say: "Own a boat and a hundred oars.", team: "boat crew", kind: "boats", solo: true, match: "race", matches: "races", win: "Race", teams: CREWS, parts: ["Rowers", "Rhythm", "Hull", "Helm", "Song"], cases: WATERS, points: [8, 6, 5, 4, 3, 2, 1, 0], pace: 0.26 },
  rally: { name: "Mountain rally", city: "leh", icon: "road", say: "Own a rally team on the roof of the world.", team: "rally team", kind: "rally", solo: true, match: "stage", matches: "stages", win: "Drive", teams: DRIVERS, parts: ["Engine", "Grip", "Brakes", "Co-driver", "Nerve"], cases: PASSES, points: [8, 6, 5, 4, 3, 2, 1, 0], pace: 0.26 },
};
export const isTeam = (v) => !!VENUES[v]?.teams; // the others are in sights.js
export const DAY = 864e5, REST = 4 * 36e5, FRESH = 3; // a team can play three matches in a row, and is ready for one more after every four hours
export const UPKEEP = 0.035, FIXED = 0.03, FAME = 0.07, WEEK = 7; // each real day, in parts of what the team is worth: wages and travel, what comes in anyway, what comes on top in top form
export const BACK = 0.8, GONE = 14, TITLE = 0.08, STEP = 3, TOP = 98; // what selling brings; days without a visit until the team is sold; the prize of the season; how much one step of training adds, and where it ends
export const fromPrice = (v) => Math.min(...(VENUES[v].teams?.map((t) => t[4]) || VENUES[v].things.map((t) => t[2]))); // the cheapest beginning
export const teamOf = (venue, id) => VENUES[venue]?.teams.find((t) => t[0] === id);
export const skills = (v, t) => VENUES[v].parts.map((_, i) => Math.min(TOP, teamOf(v, t.team)[5] + [3, -2, 1, -3, 1][i] + STEP * t.lv[i]));
export const powerOf = (v, t) => { const all = skills(v, t); return Math.round(all.reduce((a, b) => a + b, 0) / all.length); };
export const stepCost = (v, t, i) => { const now = skills(v, t)[i]; return now >= TOP ? null : Math.round((25e6 * 1.075 ** (now - 35)) / 1e5) * 1e5; };
export const worthOf = (v, t) => teamOf(v, t.team)[4] + t.put;
export const formAt = (t, at) => t.form * 0.5 ** (Math.max(0, at - t.formAt) / (2 * DAY)); // half of it is gone after two days without a match
export const readyAt = (t, at) => Math.min(FRESH, t.fit[0] + (at - t.fit[1]) / REST); // how many matches it can play now
export const perDay = (v, t, at) => Math.round(worthOf(v, t) * (FIXED + FAME * formAt(t, at) - UPKEEP));
export function earned(v, t, at) { // since they have last collected, a week at most. Below zero it is what the team has cost
  const days = Math.min(7, (at - t.till) / DAY), N = 14; let n = 0;
  for (let i = 0; i < N; i++) n += perDay(v, t, t.till + ((i + 0.5) / N) * days * DAY);
  return Math.round((n / N) * days) + (t.due || 0); // due: from before the last match, when its form was another
}
export const weekOf = (at) => Math.floor((at / DAY + 5.5 / 24 + 3) / 7); // seasons go from Monday to Sunday, in India's time
export const weekEnds = (week) => ((week + 1) * 7 - 3 - 5.5 / 24) * DAY;
export const gamePoints = (v, id, week, at) => { const t = teamOf(v, id), days = Math.min(7, Math.max(0, (at - (weekEnds(week) - 7 * DAY)) / DAY)); let n = 0; for (let d = 0; d < Math.floor(days); d++) n += Math.round(t[5] * VENUES[v].pace * (0.6 + 0.8 * hash(week, d, t[4] / 1e8))); return n; }; // what a team nobody owns has by now

// ---- a match: four parts with a decision between them. Everything follows from its seed and the answers, so only those are kept ------------------------------------
export const PARTS = 4, PLANS = [["attack", "Attack"], ["steady", "Steady"]]; // attack: more luck, good and bad
export const casesOf = (v, seed) => { const list = VENUES[v].cases.map((_, i) => i), out = []; for (let k = 0; k < PARTS - 1; k++) out.push(...list.splice(Math.floor(hash(seed, 40, k) * list.length), 1)); return out; };
export const askOf = (v, seed, k) => { const [what, ...all] = VENUES[v].cases[casesOf(v, seed)[k]], turn = Math.floor(hash(seed, 41, k) * all.length), list = all.map((_, i) => all[(i + turn) % all.length]); return { what, answers: list }; };
// race: everybody at once. field: [[team, power] ...], the player's own first. Gives the order after every part so far: [[[team, seconds behind the first] ...] ...], the grid first
export function race(v, { seed, plan, field, said }) {
  const sum = field.map(([, power], i) => power * 0.05 + (hash(seed, 1, i) - 0.5) * 2), table = () => { const best = Math.max(...sum); return field.map(([id], i) => [id, Math.round((best - sum[i]) * 10) / 10]).sort((a, b) => a[1] - b[1]); }, out = [table()];
  for (let k = 0; k < PARTS && k <= said.length; k++) {
    field.forEach(([, power], i) => { sum[i] += power * 0.12 + (hash(seed, 2 + k, i) - 0.5) * (i ? 7 : plan === "attack" ? 9 : 4); });
    if (k) sum[0] += askOf(v, seed, k - 1).answers[said[k - 1]][1] * 0.75;
    out.push(table());
  }
  return out;
}
// duel: two against each other. field: [[yours, power], [theirs, power]]. Gives how it stands after every part so far, the beginning first. Football: { score: [yours, theirs], when: [[which
// tenth of the part, whose goal] ...] }. Cricket: { runs, out, balls: six to show }, and everybody knows the target from the start
// hash() takes three numbers, and a match needs more draws than that
const draw = (seed, n) => hash(Math.floor(hash(seed, n * 7919) * 2147483647), n * 104729 + 13);
export const foeOf = (v, t, table) => { const list = table.filter((x) => x.id !== t.team); return list[Math.floor(hash(teamOf(v, t.team)[4] / 1e8, t.played, 7) * list.length)]; }; // who comes next
export const targetOf = ({ seed, field: [[, a], [, b]] }) => Math.round(157 - (a - b) * 0.32 + (draw(seed, 50) - 0.5) * 34);
export function duel(v, { seed, plan, field, said }) {
  const edge = (field[0][1] - field[1][1]) / 100, wild = plan === "attack", ball = VENUES[v].kind === "cricket", out = [ball ? { runs: 0, out: 0, balls: [] } : { score: [0, 0], when: [] }], target = ball && targetOf({ seed, field });
  for (let k = 0; k < PARTS && k <= said.length; k++) {
    const help = k ? askOf(v, seed, k - 1).answers[said[k - 1]][1] : 0, was = out[k], last = k === PARTS - 1;
    if (!ball) {
      const when = [], score = [...was.score];
      for (const half of [2, 6]) { const turn = draw(seed, 100 + k * 10 + half) < 0.5 ? 0 : 2; for (const side of [0, 1]) { const p = Math.min(0.8, Math.max(0.03, 0.5 * (0.4 + (side ? -1 : 1) * (edge * 0.9 + help * 0.06)) * (wild ? 1.35 : 0.85))); if (draw(seed, 200 + k * 20 + half * 2 + side) < p) { when.push([half + (side ? 2 - turn : turn), side]); score[side]++; } } }
      out.push({ score, when: when.sort((a, b) => a[0] - b[0]) });
      continue;
    }
    const made = Math.max(8, Math.round(39 + edge * 16 + help * 2.6 + (draw(seed, 300 + k) - 0.5) * (wild ? 38 : 22))), lost = Math.min(9 - was.out, Math.max(0, Math.round(0.6 + draw(seed, 320 + k) * 2 - help * 0.35 + (wild ? 0.6 : 0))));
    const runs = last ? Math.min(was.runs + made, target + Math.floor(draw(seed, 340) * 5)) : Math.min(was.runs + made, target - 12), won = last && runs >= target;
    const balls = Array.from({ length: 6 }, (_, i) => { const r = draw(seed, 400 + k * 10 + i) * made; return r > 33 ? 6 : r > 20 ? 4 : r > 12 ? 2 : r > 5 ? 1 : 0; }); for (let i = 0; i < Math.min(2, lost); i++) balls[[1, 4][i]] = "W"; if (last) balls[5] = won ? 4 : 0;
    out.push({ runs, out: was.out + lost, balls });
  }
  return out;
}
export const wonBy = (v, p, end) => { const [a, b] = end.score || [end.runs, targetOf(p) - 1]; return a > b ? 0 : a === b ? 1 : 2; }; // 0 won, 1 a draw, 2 lost
export const duelEnd = (v, t, place) => ({ place, points: VENUES[v].points[place], prize: Math.round(worthOf(v, t) * [0.02, 0.008, 0.003][place]), form: [1, 0.5, 0][place] });
const PRIZE = [0.02, 0.014, 0.01, 0.007, 0.005, 0.004, 0.003, 0.002, 0.001, 0, 0]; // in parts of what the team is worth
export const raceEnd = (v, t, place) => ({ place, points: VENUES[v].points[place], prize: Math.round(worthOf(v, t) * (VENUES[v].prizes || PRIZE)[place]), form: 1 - (place / (VENUES[v].teams.length - 1)) * 1.43 });
