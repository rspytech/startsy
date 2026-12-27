import test from "node:test";
import assert from "node:assert/strict";
import { nameAllowed } from "../src/services/names.js";

test("rude words and our own names are refused, people's names are not", () => {
  for (const name of ["Fuck you", "startsy", "Dot", "f.u.c.k you", "Shit"]) assert.equal(nameAllowed(name), false, name);
  for (const name of ["आशा", "José", "D'Souza", "Dorothy", "Shital", "Meera Iyer"]) assert.ok(nameAllowed(name), name);
});
