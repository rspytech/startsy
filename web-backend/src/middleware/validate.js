// Checks a request body/query against a zod schema; answers 400 with the first problem in plain words.
export const body = (schema) => (req, res, next) => {
  const r = schema.safeParse(req.body ?? {});
  if (!r.success) return res.status(400).json({ error: r.error.issues[0]?.message || "Check what you entered." });
  req.body = r.data;
  next();
};

export const query = (schema) => (req, res, next) => {
  const r = schema.safeParse(req.query ?? {});
  if (!r.success) return res.status(400).json({ error: r.error.issues[0]?.message || "Bad request." });
  req.q = r.data;
  next();
};

// Wraps an async handler so a thrown error reaches the error handler instead of crashing the request.
export const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const isId = (s) => /^[a-f0-9]{24}$/i.test(String(s));
