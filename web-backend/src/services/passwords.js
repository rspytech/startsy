// Passwords are slow to scramble and to compare on purpose: about a tenth of a second of processor each, a whole second on the free
// server. They take turns, so that a crowd logging in never holds up everybody who is already here.
import bcrypt from "bcrypt";

let last = Promise.resolve();
export function inTurn(job) {
  const mine = last.then(job);
  last = mine.catch(() => {}); // one that fails doesn't stop the next
  return mine;
}
export const hashPassword = (text) => inTurn(() => bcrypt.hash(text, 11));
export const samePassword = (text, hash) => inTurn(() => bcrypt.compare(text, hash));
