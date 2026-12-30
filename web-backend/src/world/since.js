// Startups from before the rules changed. The founder of startsy, 2026-12-27: "the current players keep what they have but the rules will change for them as
// well. All of their heads and managers would be automatically fired and they will have to hire new". So the money, the stage, products, marketing,
// improvements, papers, cities, rounds and badges stay as they were, every department keeps what it has learned for whoever is hired next, and startsy pays
// for finding them this once: without that, big ones would work for hours to be where they were.
import { USUAL, act, empty, valueOf } from "./engine.js";
import { HARDER, VERSION } from "./numbers.js";

export function renew(s) {
  if (s.v < 6 && s.t) s.taxFrom = s.t; // there were no taxes: the free months of a certificate begin now
  if (s.v >= HARDER) { s.v = VERSION; return s; } // nothing to change: what came later is simply not there yet
  delete s.who; delete s.outside;
  Object.assign(s, { v: VERSION, old: s.team.flatMap((n, h) => (n ? [h] : [])), franchise: [], staff: {}, left: {}, hired: 0, holders: [], red: 0, asked: null, ev: null, evs: [] }); // old: the jobs startsy finds somebody for; whoever has this list is told once what is new. The questions are other ones now
  s.team.forEach((n, h) => { if (n && !s.crew[h]) empty(s, h, n); });
  for (const h in s.crew) { const [id, , since, earned] = s.crew[h]; s.crew[h] = [id, since, 0, earned]; } // real builders with a salary leave when the startup is opened (services/world/crew.js, freed)
  return s;
}

// Somebody who began without an account back then and makes one now: the server plays all of their moves again (play.js). Those until ["renew", their
// money, products, channels], where their page changed to the new rules, are played with more than enough money (engine.js, rates: s.before), so that
// everything they bought can be bought again, and then they get no more than they had. shortcut: somebody could make up such moves and begin with a bigger startup; this goes in February 2027, a page
// keeps a startup for 14 days.
export const isOld = (parts) => parts.some(([log]) => log.some((m) => m[1] === "renew"));
export function asBefore(move, s) { // gives the move as it is now, or null when it has been done here or can't be
  const [kind, h, line, chan] = move, least = (n, x) => (x >= Math.min(1, n) ? Math.min(n, x) : n);
  if (!s.before) return kind === "renew" ? null : move;
  if (kind === "head" && !s.team[h]) { if (act(s, ["head", h, 1])) s.staff[h] = [...USUAL, 0]; return null; }
  if (kind === "raise" && s.rounds.length < s.stage - 2) { const v = Math.round(valueOf(s)); act(s, ["mail", { does: [["round", Math.round(v * 0.1), 0.1, 2, v]] }]); }
  if (kind === "renew") { delete s.before; s.v = 1; s.cash = least(s.cash, h); for (const [k, had] of [["line", line], ["chan", chan]]) s[k] = s[k].map((n, i) => least(n, had?.[i])); renew(s); }
  return ["renew", "raise", "swap", "ev"].includes(kind) ? null : move; // the questions were other ones
}
