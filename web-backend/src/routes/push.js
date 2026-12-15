// Phone notifications for the startsy app (services/push.js):
// - POST /me/push-token { token }: this phone wants notifications for the signed-in account. A token belongs to
//   one account at a time (a shared phone that changes account moves it); an account keeps its 5 newest phones.
// - DELETE /me/push-token { token }: stop (the app calls it when you log out).
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { requireUser } from "../middleware/auth.js";
import { body, h } from "../middleware/validate.js";
import { MAX_TOKENS, TOKEN } from "../services/push.js";

const r = Router();
const tokenBody = z.object({ token: z.string().regex(TOKEN, "That is not a phone notification token.") }).strict();

r.post("/me/push-token", requireUser, body(tokenBody), h(async (req, res) => {
  const { token } = req.body;
  await WebUser.updateMany({ "pushTokens.token": token }, { $pull: { pushTokens: { token } } });
  await WebUser.updateOne({ _id: req.user._id }, { $push: { pushTokens: { $each: [{ token, addedAt: new Date() }], $slice: -MAX_TOKENS } } });
  res.json({ ok: true });
}));

r.delete("/me/push-token", requireUser, body(tokenBody), h(async (req, res) => {
  await WebUser.updateOne({ _id: req.user._id }, { $pull: { pushTokens: { token: req.body.token } } });
  res.json({ ok: true });
}));

export default r;
