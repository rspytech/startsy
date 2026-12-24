// The profile reminder: for someone who made an account but stopped before the profile step of sign-up, so nobody on
// startsy can find them yet. Same dark look and mail-app-safe tables as the activity summary (away-template.js).
// Up to three, each a little different (services/email/profile.js decides when); every fact in it is real.
import { FONT, INK, art, bigNumber, cut, esc } from "./away-template.js";

const SOFT = "#cccccc", MUTED = "#a1a1aa", CARD = "#141515", LINE = "#2a2c2c", NIGHT = "#0A0A0A";

// What finishing opens up, by the role they picked at sign-up (none picked yet: a bit of both).
const WAITING = {
  founder: [
    ["Find the people to build it with", "Builders here list their skills and the hours they can give each week. Follow the ones who fit and message them."],
    ["Run your startup from one place", "Set up your HQ: your team, their tasks, a team chat and a log of everything you ship."],
    ["Ask people a step ahead", "Post a question, anonymously if you like, and get answers from founders who have been there."],
  ],
  builder: [
    ["Join a startup early", "Founders here are looking for people to build with. Your profile is how they find you."],
    ["Let your work speak", "Your profile shows your skills, your hours a week and a link to something you made."],
    ["Earn your level", "Play the builder game, pass L1, L2 and L3, and the level shows next to your name."],
  ],
  any: [
    ["Founders and builders, in one place", "Founders find people to build with; builders find a startup to join early."],
    ["A community that answers", "Post, ask questions anonymously if you like, and follow the people worth following."],
    ["Earn your level", "Play the founder or builder game, pass L1, L2 and L3, and the level shows next to your name."],
  ],
};

const SUBJECT = [
  "Your startsy profile is one step away",
  (n) => (n >= 20 ? `${n.toLocaleString("en-IN")} founders and builders are on startsy. Your profile isn't yet` : "People on startsy can't find you yet"),
  "Last reminder: finish your startsy profile",
];

// d: { nudge (1-3), roles, joinedAt, stats: { members, postsThisWeek }, newest: [{ name, avatarUrl, line }], site, links }
export function profileEmail(d) {
  const { nudge, roles = [], joinedAt, stats, newest, site, links } = d;
  const url = (path) => `${site}${path}?utm_source=email&utm_medium=email&utm_campaign=profile${nudge}`;
  const subject = typeof SUBJECT[nudge - 1] === "function" ? SUBJECT[nudge - 1](stats.members) : SUBJECT[nudge - 1];
  const role = roles.length === 1 ? roles[0] : "any";
  const date = new Date(joinedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const finish = url("/login");

  const hello = nudge === 3 ? "Your profile is still waiting" : "You're one step from startsy";
  const why = `You made a startsy account on ${date}, but stopped before your profile. Until it's done, nobody on startsy can find you, follow you or message you.`;
  const time = "It takes about a minute: your name, a username and your college or city. A photo and bio can wait.";
  const inbox = "Pick a username and you're in. It takes about a minute.";

  const stat = [[stats.members, "members"], [stats.postsThisWeek, "posts this week"]].filter(([n]) => n > 0);
  const statRow = stat.length ? `<tr><td style="padding:4px 0 8px"><div style="font-size:0">${stat
    .map(([n, label]) => `<div style="display:inline-block;width:160px;vertical-align:top;padding-bottom:12px;${FONT}">${bigNumber(n)}<div style="font-size:14px;line-height:20px;color:${MUTED};padding-top:4px">${label}</div></div>`)
    .join("")}</div></td></tr>` : "";

  const card = (rows) => `<tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:12px;padding:0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .map((r, i) => `<tr><td style="${FONT};padding:14px 0;${i ? `border-top:1px solid ${LINE}` : ""}">${r}</td></tr>`)
    .join("")}</table></td></tr>`;
  const title = (t) => `<tr><td style="${FONT};padding:24px 0 12px;font-size:18px;line-height:24px;color:${INK}">${t}</td></tr>`;

  const avatar = (u) =>
    /^https:\/\//.test(u.avatarUrl || "")
      ? `<img src="${esc(u.avatarUrl)}" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border-radius:20px;object-fit:cover">`
      : `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="40" height="40" align="center" valign="middle" style="${FONT};width:40px;height:40px;border-radius:20px;background:#2a2c2c;color:${INK};font-size:17px;line-height:20px">${esc(u.name.slice(0, 1).toUpperCase())}</td></tr></table>`;
  const person = (u) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="52" valign="middle">${avatar(u)}</td>
<td valign="middle" style="${FONT};font-size:15px;line-height:20px;color:${INK}">${esc(cut(u.name, 40))}${u.line ? `<br><span style="font-size:13px;color:${MUTED}">${esc(cut(u.line, 60))}</span>` : ""}</td></tr></table>`;

  const button = `<a href="${esc(finish)}" style="color:${INK}">${art("finish", 192, 48, "Finish my profile")}</a>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${NIGHT}" bgcolor="${NIGHT}">
<div style="display:none;max-height:0;overflow:hidden;color:${NIGHT}">${esc(inbox)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${NIGHT}" style="background:${NIGHT}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left">
<tr><td style="${FONT};font-size:22px;line-height:28px;color:${INK};padding-bottom:28px"><a href="${esc(url("/"))}" style="color:${INK};text-decoration:none">${art("logo", 83, 34, "startsy", "font-size:22px")}</a></td></tr>
<tr><td style="${FONT};font-size:26px;line-height:34px;color:${INK}">${hello}</td></tr>
<tr><td style="${FONT};font-size:15px;line-height:22px;color:${SOFT};padding:8px 0 20px">${esc(why)}</td></tr>
<tr><td style="padding:0 0 12px">${button}</td></tr>
<tr><td style="${FONT};font-size:14px;line-height:21px;color:${MUTED};padding:0 0 12px">${esc(time)}</td></tr>
${title("What's waiting for you")}
${card(WAITING[role].map(([t, line]) => `<div style="font-size:15px;line-height:21px;color:${INK}">${esc(t)}</div><div style="margin-top:2px;font-size:14px;line-height:20px;color:${MUTED}">${esc(line)}</div>`))}
${newest.length || stat.length ? title("Already on startsy") : ""}
${statRow}
${newest.length ? card(newest.map(person)) : ""}
<tr><td style="padding:28px 0 0">${button}</td></tr>
<tr><td style="${FONT};font-size:14px;line-height:21px;color:${SOFT};padding:28px 0">Forgot your password? <a href="${esc(url("/forgot"))}" style="color:${SOFT}">Set a new one</a>. Is startsy not for you, or did something not work? Just reply to this email, we read every one.</td></tr>
<tr><td style="${FONT};border-top:1px solid ${LINE};padding-top:20px;font-size:12px;line-height:19px;color:${MUTED}">You get this because you made a startsy account with this email.${nudge === 3 ? " This is the last reminder about your profile." : ""}<br><a href="${esc(links.unsubscribe)}" style="color:${MUTED}">Unsubscribe from these reminders</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    hello, "", why, "", `Finish my profile: ${finish}`, time, "",
    "What's waiting for you:", ...WAITING[role].map(([t, line]) => `- ${t}: ${line}`),
    ...(stat.length ? ["", `Already on startsy: ${stat.map(([n, l]) => `${n} ${l}`).join(", ")}`] : []),
    "", `Forgot your password? ${url("/forgot")}`,
    "Is startsy not for you, or did something not work? Just reply to this email.",
    "", `Unsubscribe from these reminders: ${links.unsubscribe}`,
  ].join("\n");
  return { subject, html, text };
}
