// Passwords are slow to scramble and to compare on purpose: about a tenth of a second of processor each, a whole second on the free
// server. They take turns, so that a crowd logging in never holds up everybody who is already here.
// A new password is stored at once with a light scramble, so nobody waits for it while signing up. The strong one follows within
// minutes and leaves most of the processor to those who are here. If the server stops before that, the next login does it.
import bcrypt from "bcrypt";

const LIGHT = 7, STRONG = 11, PAUSE = 3; // it rests three times as long as each strong one took
// Compared against when the email has no account, so a wrong email takes as long as a wrong password
// (otherwise the answer time tells which emails have accounts).
const NO_ACCOUNT_HASH = "$2b$11$PC8LTJrEG/Idq97V2H1fHe4tB7y0uC9KoNq5avjzsUzdkKoxK4Gdq"; // of "no-account-placeholder", made once: hashing it at every start slowed a waking server
const isLight = (hash) => hash.startsWith(`$2b$0${LIGHT}$`);

let last = Promise.resolve();
export function inTurn(job) {
  const mine = last.then(job);
  last = mine.catch(() => {}); // one that fails doesn't stop the next
  return mine;
}
export const samePassword = (text, hash = NO_ACCOUNT_HASH) => inTurn(async () => {
  const same = await bcrypt.compare(text, hash);
  if (isLight(hash)) await bcrypt.compare(text, NO_ACCOUNT_HASH); // or the answer time tells that this account is new
  return same;
});

export const lightHash = (text) => bcrypt.hash(text, LIGHT);

const waiting = new Map(); // who still needs a strong one: id -> { text, save }
let busy = false;
// save(strong) stores it, but only while the light one is still there: the person may have chosen a new password meanwhile.
export async function strengthen(id, text, hash, save) {
  if (!isLight(hash)) return;
  waiting.set(String(id), { text, save });
  if (busy) return;
  busy = true;
  for (const [who, job] of waiting) { // also goes on to those who come while it runs
    waiting.delete(who);
    const from = performance.now();
    try {
      await job.save(await inTurn(() => bcrypt.hash(job.text, STRONG)));
    } catch (e) {
      console.error("Password not strengthened yet:", e.message);
    }
    await new Promise((ok) => setTimeout(ok, PAUSE * (performance.now() - from)).unref());
  }
  busy = false;
}
