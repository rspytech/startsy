// A present from one player to another (founder, 2026-12-31: "you should be able to gift others these things"). The rules take the thing out of the giver's account and
// note it (s.gave, engine.js); from there it comes here, as a dividend does (shareOut). It costs whoever gets it nothing, can't be sold, and is worth nothing in the
// rankings, so nobody can make a friend rich with it. If it can't be delivered, it goes back to the giver as it was.
import { WebUser } from "../../models/WebUser.js";
import { MOST, thing } from "../../world/life.js";
import { blockedIds } from "../social.js";
import { show } from "./board.js";
import { gameFor, gameOf, touch } from "./games.js";
import { called, letterFor, note, post } from "./letters.js";

const put = (d, letter) => { // whoever plays has the newer copy of their own things, so they get a letter
  if (d.game && !d.job) return post(d, letter);
  const me = d.game?.me || d.me;
  me.things = [...(me.things || []), letter.does[0][1]];
  show(d); touch(d, true);
};
const waits = (d) => d.letters.reduce((n, l) => n + l.does.filter((x) => x[0] === "thing").length, 0);
export async function deliver(by, to, x) {
  const [giver, who] = await Promise.all([WebUser.findById(by).select("name username").lean(), WebUser.findOne({ _id: to, status: "active", username: { $exists: true, $ne: "" } }).select("username").lean()]), { name } = thing(x[0]);
  const m = who && String(by) !== to && !(await blockedIds(by)).map(String).includes(to) && (await gameFor(who._id));
  if (!m || ((m.game?.me || m.me).things || []).length + waits(m) >= MOST) return put(await gameFor(by), letterFor("return", null, name, [["thing", x]]));
  const [id, city, hue, , day] = x;
  put(m, letterFor("thing", by, name, [["thing", [id, city, hue, 0, day, called(giver)]]]));
  note(to, "world_cheer", by, `${called(giver)} gave you a present in startsy world: ${name}`);
}
export async function passOn(d) { // what the founder of this startup has given away
  const { gave } = d.game;
  if (!gave?.length) return;
  d.game.gave = [];
  for (const [to, x] of gave) await deliver(d._id, to, x);
}
