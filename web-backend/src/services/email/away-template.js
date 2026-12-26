import { num } from "../../world/money.js";
// The activity summary email: dark like the site, built from tables and inline styles because mail apps
// (Outlook, Gmail) ignore most modern CSS. Every link carries utm tags, so Admin -> Insights shows visits from it.
export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
export const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const names = (list) => {
  const shown = list.slice(0, 2);
  const rest = list.length - shown.length;
  return rest > 0 ? `${shown.join(", ")} and ${plural(rest, "other")}` : shown.join(" and ");
};
export const FONT = "font-family:Roboto,'Segoe UI',Arial,Helvetica,sans-serif";
export const INK = "#ffffff", SOFT = "#cccccc", MUTED = "#a1a1aa", CARD = "#141515", LINE = "#2a2c2c", NIGHT = "#0A0A0A";
// Green is always a picture: Gmail's dark mode on Android turns green text and buttons dull, but leaves pictures alone.
// Made by website/scripts/email-art.mjs.
export const art = (file, w, h, alt, style = "") => `<img src="https://www.startsy.in/email/${file}.png" width="${w}" height="${h}" alt="${alt}" style="display:inline-block;border:0;width:${w}px;height:${h}px;vertical-align:middle;${FONT};font-size:16px;color:${INK};${style}">`;
export const bigNumber = (n) => [...String(n)].map((c, i) => art(c, 18, 32, i ? "" : n)).join("");
const KIND = { post: "Post", question: "Question", article: "Article" };

function subjectOf({ counts: c, messages, followers, onPosts, world: w }) {
  if (w.kind === "new" && w.first) return w.back ? "Your next startup can open today in startsy world" : "startsy world is open: run a startup before you start one";
  const post = (list) => (list.length === 1 ? "post" : "posts");
  if (c.messages) return messages.length === 1 ? `${cut(messages[0].name, 30)} sent you ${c.messages === 1 ? "a message" : `${c.messages} messages`} on startsy` : `${names(messages.map((m) => cut(m.name, 30)))} messaged you on startsy`;
  if (c.followers) return `${names(followers.map((f) => cut(f.name, 30)))} followed you on startsy`;
  if (c.comments) return `${plural(c.comments, "new comment")} on your ${post(onPosts.filter((p) => p.comments))}`;
  if (w.kind === "mine" && w.fresh !== false && (w.waiting || w.happened.length)) return w.happened.length ? cut(w.happened[0].replace(/\.$/, ""), 90) : `${plural(w.waiting, "letter")} waiting for ${cut(w.name, 30)} in startsy world`;
  if (c.upvotes) return `Your ${post(onPosts)} got ${plural(c.upvotes, "upvote")} on startsy`;
  return c.posts ? `${plural(c.posts, "new post")} on startsy` : `News from ${cut(w.name, 30)} in startsy world`;
}

export function awayEmail(d) {
  const { name, since, counts, messages, followers, onPosts, posts, world, site, links } = d;
  const url = (path) => `${site}${path}?utm_source=email&utm_medium=email&utm_campaign=${path.startsWith("/world") ? "world" : "away"}`;
  const a = (path, inner, style = "") => `<a href="${esc(url(path))}" style="color:${INK};text-decoration:none;${style}">${inner}</a>`;
  const date = new Date(since).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const subject = subjectOf(d);

  const stats = [[counts.messages, "new message"], [counts.followers, "new follower"], [counts.upvotes, "upvote"], [counts.comments, "comment"], [counts.posts, "new post"]].filter(([n]) => n);
  // All in a row on a laptop, two or three in a row on a phone, without media queries (some mail apps drop those)
  const statRow = `<div style="font-size:0">${stats
    .map(([n, label]) => `<div style="display:inline-block;width:${stats.length > 4 ? 96 : 140}px;vertical-align:top;padding-bottom:16px;${FONT}">${bigNumber(n)}<div style="font-size:14px;line-height:20px;color:${MUTED};padding-top:4px">${(n === 1 ? label : label + "s").replace("new ", "")}</div></div>`)
    .join("")}</div>`;

  const section = (title, rows) => `<tr><td style="${FONT};padding:20px 0 12px;font-size:18px;line-height:24px;color:${INK}">${title}</td></tr>
<tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:12px;padding:0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .map((r, i) => `<tr><td style="${FONT};padding:14px 0;${i ? `border-top:1px solid ${LINE}` : ""}">${r}</td></tr>`)
    .join("")}</table></td></tr>`;

  const avatar = (u) =>
    /^https:\/\//.test(u.avatarUrl || "")
      ? `<img src="${esc(u.avatarUrl)}" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border-radius:20px;object-fit:cover">`
      : `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="40" height="40" align="center" valign="middle" style="${FONT};width:40px;height:40px;border-radius:20px;background:#2a2c2c;color:${INK};font-size:17px;line-height:20px">${esc(u.name.slice(0, 1).toUpperCase())}</td></tr></table>`;

  const person = (path, u, line, alt) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="52" valign="middle">${avatar(u)}</td>
<td valign="middle" style="${FONT};font-size:15px;line-height:20px">${a(path, esc(u.name))}${line ? `<br><span style="font-size:13px;color:${MUTED}">${esc(cut(line, 60))}</span>` : ""}</td>
<td width="32" valign="middle" align="right">${a(path, art("see", 20, 20, alt))}</td></tr></table>`;
  const more = (path, n) => a(path, `And ${plural(n, "other")}`, "font-size:14px;text-decoration:underline");

  const parts = [];
  const announce = world.kind === "new" && world.first;
  const lines = (title, text) => `<div style="font-size:15px;line-height:21px;color:${INK}">${title}</div><div style="margin-top:2px;font-size:13px;line-height:18px;color:${MUTED}">${text}</div>`;
  const toWorld = (words) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="${FONT};font-size:15px;line-height:20px">${a("/world/", words)}</td><td width="32" align="right">${a("/world/", art("see", 20, 20, "Open startsy world"))}</td></tr></table>`;
  if (world.kind === "mine") {
    const w = world, money = (n) => `${art("bill", 24, 15, "S bills", "font-size:13px")}&nbsp;${num(n)}`;
    const fact = (label, value) => `<td width="33%" valign="top" style="${FONT};padding:12px 8px 0 0"><div style="font-size:13px;line-height:18px;color:${MUTED}">${label}</div><div style="font-size:15px;line-height:22px;color:${INK}">${value}</div></td>`;
    const rows = [
      `${lines(a("/world/", esc(w.name), "font-size:18px;line-height:24px"), esc(w.job ? `You are its ${w.job}` : `${w.what} in ${w.where}`))}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${fact("Worth", `<span style="white-space:nowrap">${money(w.value)}</span>`)}${fact("Stage", esc(w.step))}${w.place ? fact("Rank", `${w.place} of ${w.of}`) : ""}</tr></table>`,
      ...(w.moved ? [`It has reached ${esc(w.step)} since your last email.`] : []),
      ...(w.grown ? [`Worth ${money(Math.abs(w.grown))} ${w.grown > 0 ? "more" : "less"} than in your last email.`] : []),
      ...w.happened.map(esc),
      toWorld(w.waiting ? `${plural(w.waiting, "letter")} waiting for you` : "Your people are at work. See what they have earned"),
    ];
    parts.push(section("Your startup in startsy world", rows.map((r) => (r.startsWith("<") ? r : `<div style="font-size:15px;line-height:21px;color:${SOFT}">${r}</div>`))));
    if (w.news.length) parts.push(section("New in the game", w.news.map((n) => lines(a(n.path, esc(n.title)), esc(n.text)))));
  }
  if (messages.length) {
    const rows = messages.slice(0, 4).map((m) => person(`/messages/${m.chatId}`, m, plural(m.count, "unread message"), "Open chat"));
    if (messages.length > 4) rows.push(more("/messages", messages.length - 4));
    parts.push(section("They messaged you", rows));
  }
  if (followers.length) {
    const rows = followers.slice(0, 4).map((u) => person(`/u/${u.username}`, u, u.line, "See profile"));
    if (followers.length > 4) rows.push(more("/notifications", followers.length - 4));
    parts.push(section("They followed you", rows));
  }
  if (onPosts.length)
    parts.push(section("On your posts", onPosts.slice(0, 4).map((p) => {
      const facts = [p.upvotes && `${plural(p.upvotes, "upvote")} from ${esc(names(p.upvoters))}`, p.comments && plural(p.comments, "comment")].filter(Boolean).join(" · ");
      const c = p.lastComment ? `<div style="margin-top:8px;font-size:14px;line-height:20px;color:${SOFT}">${esc(p.lastComment.by)}: “${esc(cut(p.lastComment.text, 110))}”</div>` : "";
      return `<div style="font-size:15px;line-height:21px">${a(`/post/${p.id}`, esc(cut(p.title, 90)))}</div><div style="margin-top:2px;font-size:13px;line-height:18px;color:${MUTED}">${facts}</div>${c}`;
    })));
  if (posts.length)
    parts.push(section("New on startsy", posts.map((p) => {
      const facts = [KIND[p.type], p.by, p.upvotes && plural(p.upvotes, "upvote"), p.comments && plural(p.comments, "comment")].filter(Boolean).map(esc).join(" · ");
      return `<div style="font-size:15px;line-height:21px">${a(`/post/${p.id}`, esc(cut(p.title, 110)))}</div><div style="margin-top:2px;font-size:13px;line-height:18px;color:${MUTED}">${facts}</div>`;
    })));

  if (world.kind === "new" && !world.first) parts.push(section("startsy world", [toWorld("Run a startup before you start one. Fail here, not in real life")]));

  const hello = announce ? `${name ? `${name}, ` : ""}${world.back ? "your next startup can open today" : `${name ? "run" : "Run"} a startup before you start one`}` : name ? `${name}, here's your startsy summary` : "Here's your startsy summary";
  const pitch = world.back ? "startsy world is made anew: simpler, with real builders to hire and rivals in your city. Your reputation comes along." : "startsy world is our new free startup simulator game. Fail here, not in real life.";
  const ways = [
    ["Pick what you build", "25 businesses, from cutting chai to satellites, in 52 cities of India."],
    ["Grow it", "Serve your first customers by hand, then hire, open in new cities and raise money, up to the IPO."],
    ["Play with real people", "Compete with other members for the same customers, or hire a real builder and run it together."],
  ];
  const numbers = stats.map(([n, l]) => plural(n, l)).join(", ");
  const inbox = announce ? pitch : numbers ? `Since ${date}: ${numbers}` : `News from ${world.name} since ${date}`; // the grey line next to the subject
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${NIGHT}" bgcolor="${NIGHT}">
<div style="display:none;max-height:0;overflow:hidden;color:${NIGHT}">${esc(inbox)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${NIGHT}" style="background:${NIGHT}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left">
<tr><td style="${FONT};font-size:22px;line-height:28px;color:${INK};padding-bottom:28px">${a("/", art("logo", 83, 34, "startsy", "font-size:22px"))}</td></tr>
<tr><td style="${FONT};font-size:26px;line-height:34px;color:${INK}">${esc(hello)}</td></tr>
<tr><td style="${FONT};font-size:15px;line-height:22px;color:${SOFT};padding:8px 0 20px">${announce ? pitch : `What happened on your profile and on startsy since ${date}.`}</td></tr>
<tr><td style="padding:0 0 28px">${announce ? a("/world/", art("play", 200, 48, "Play startsy world")) : a("/home", art("open", 152, 48, "Open startsy"))}</td></tr>
${announce ? `<tr><td>${a("/world/", `<img src="https://www.startsy.in/email/town.png" width="560" alt="A small town drawn in pixels, with your startup in the middle" style="display:block;border:0;width:100%;max-width:560px;height:auto;border-radius:12px;${FONT};font-size:14px;color:${MUTED}">`)}</td></tr>
${section("How it works", ways.map(([t, s]) => lines(t, s)))}
${stats.length ? `<tr><td style="${FONT};padding:32px 0 16px;font-size:18px;line-height:24px;color:${INK}">On startsy since ${date}</td></tr>` : ""}` : ""}
${stats.length ? `<tr><td>${statRow}</td></tr>` : ""}
${parts.join("\n")}
<tr><td style="${FONT};font-size:14px;line-height:21px;color:${SOFT};padding:28px 0">Is something not working, or do you have an idea? Just reply to this email.</td></tr>
<tr><td style="${FONT};border-top:1px solid ${LINE};padding-top:20px;font-size:12px;line-height:19px;color:${MUTED}">You get this because you have a startsy account.<br><a href="${esc(links.unsubscribe)}" style="color:${MUTED}">Unsubscribe from these</a></td></tr>
</table></td></tr></table></body></html>`;

  const facts = (p) => [p.upvotes && plural(p.upvotes, "upvote"), p.comments && plural(p.comments, "comment")].filter(Boolean).join(", ");
  const text = [
    hello,
    inbox,
    ...(announce ? ["", ...ways.map(([t, s]) => `- ${t}: ${s}`), "", `Play startsy world: ${url("/world/")}`, ...(numbers ? ["", `On startsy since ${date}: ${numbers}`] : [])] : []),
    ...(world.kind === "mine" ? ["", `${world.name} in startsy world: ${world.step}, worth ${num(world.value)} S bills${world.place ? `, number ${world.place} of ${world.of} in India` : ""}`, ...world.happened.map((t) => `- ${t}`), ...(world.waiting ? [`- ${plural(world.waiting, "letter")} waiting for you`] : []), `Open it: ${url("/world/")}`, ...(world.news.length ? ["", "New in the game:", ...world.news.map((n) => `- ${n.title}: ${n.text}`)] : [])] : []),
    ...(messages.length ? ["", "They messaged you:", ...messages.slice(0, 4).map((m) => `- ${m.name} (${plural(m.count, "unread message")}): ${url(`/messages/${m.chatId}`)}`)] : []),
    ...(followers.length ? ["", "They followed you:", ...followers.slice(0, 4).map((u) => `- ${u.name}: ${url(`/u/${u.username}`)}`)] : []),
    ...(onPosts.length ? ["", "On your posts:", ...onPosts.slice(0, 4).map((p) => `- ${cut(p.title, 90)} (${facts(p)}): ${url(`/post/${p.id}`)}`)] : []),
    ...(posts.length ? ["", "New on startsy:", ...posts.map((p) => `- ${cut(p.title, 110)} (${p.by}): ${url(`/post/${p.id}`)}`)] : []),
    "", `Open startsy: ${url("/home")}`, "", `Unsubscribe from these: ${links.unsubscribe}`,
  ].join("\n");
  return { subject, html, text };
}
