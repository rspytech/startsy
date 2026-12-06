// The notification emails: short, plain, brand colours, one clear button. Every email has a plain-text
// version, a one-click unsubscribe link and a link to the email settings. All user text is escaped.
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const quote = (s, n = 60) => {
  const x = String(s || "").replace(/\s+/g, " ").trim();
  return x.length > n ? x.slice(0, n - 1).trimEnd() + "…" : x;
};
const names = (list, total) => {
  const shown = list.filter(Boolean).slice(0, 2);
  const others = total - shown.length;
  if (!shown.length) return total === 1 ? "Someone" : `${total} people`;
  return shown.join(shown.length === 2 && others <= 0 ? " and " : ", ") + (others > 0 ? ` and ${others} other${others === 1 ? "" : "s"}` : "");
};
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

function layout({ lines, button, links }) {
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f4;padding:24px 12px">
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;background:#0A0A0A;color:#fff;border-radius:12px;padding:28px">
<p style="font-size:20px;font-weight:bold;margin:0 0 20px;color:#1FD65C">startsy.</p>
${lines.map((l) => `<p style="font-size:15px;line-height:1.5;margin:0 0 12px">${l.html}</p>`).join("\n")}
<p style="margin:24px 0 8px"><a href="${esc(button.url)}" style="display:inline-block;background:#1FD65C;color:#0A0A0A;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:24px">${esc(button.label)}</a></p>
</div>
<p style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:12px auto 0;color:#777;font-size:12px;line-height:1.5;text-align:center">
You get this because you have a startsy account. <a href="${esc(links.unsubscribe)}" style="color:#777">Unsubscribe from these</a> · <a href="${esc(links.settings)}" style="color:#777">Email settings</a></p>
</body></html>`;
  const text = [...lines.map((l) => l.text), "", `${button.label}: ${button.url}`, "", `Unsubscribe from these: ${links.unsubscribe}`, `Email settings: ${links.settings}`].join("\n");
  return { html, text };
}
const line = (text, html = esc(text)) => ({ text, html });

// follow: actors = [{ name, username }]
export function followEmail({ actors, site, links }) {
  const who = names(actors.map((a) => a?.name || a?.username), actors.length);
  const subject = `${who} followed you on startsy`;
  const one = actors.length === 1 && actors[0]?.username;
  return {
    subject,
    ...layout({
      lines: [line(`${who} started following you.`), line("Follow back to message each other.")],
      button: { label: one ? "See their profile" : "See your followers", url: one ? `${site}/u/${actors[0].username}` : links.followers },
      links,
    }),
  };
}

// activity: posts = [{ postId, title, count, actorNames }]
export function activityEmail({ posts, site, links }) {
  const total = posts.reduce((s, p) => s + p.count, 0);
  const first = posts[0];
  const subject = posts.length === 1 ? `${plural(total, "new comment")} on “${quote(first.title, 50)}”` : `${plural(total, "new comment")} on your posts`;
  const lines = posts.slice(0, 5).map((p) => {
    const who = names(p.actorNames, p.actorNames.length || p.count);
    return line(`${who}: ${plural(p.count, "comment")} on “${quote(p.title)}”`, `${esc(who)}: ${plural(p.count, "comment")} on <b>“${esc(quote(p.title))}”</b>`);
  });
  return { subject, ...layout({ lines, button: { label: "See the comment" + (total === 1 ? "" : "s"), url: `${site}/post/${first.postId}` }, links }) };
}

// message: chats = [{ chatId, name (group name or the sender's name), isGroup }]
export function messageEmail({ chats, site, links }) {
  const first = chats[0];
  const subject = chats.length === 1 ? (first.isGroup ? `New messages in ${quote(first.name, 40)}` : `${quote(first.name, 40)} sent you a message`) : "You have unread messages on startsy";
  const lines = chats.slice(0, 5).map((c) => line(c.isGroup ? `New messages in the group “${quote(c.name)}”.` : `${quote(c.name)} sent you a message.`));
  return { subject, ...layout({ lines, button: { label: "Open your messages", url: chats.length === 1 ? `${site}/messages/${first.chatId}` : `${site}/messages` }, links }) };
}

// daily: upvotes = [{ title, count }], activity = [{ title, count }]
export function dailyEmail({ upvotes, activity, site, links }) {
  const up = upvotes.reduce((s, p) => s + p.count, 0);
  const com = activity.reduce((s, p) => s + p.count, 0);
  const parts = [up && plural(up, "upvote"), com && plural(com, "comment")].filter(Boolean);
  const subject = `Your day on startsy: ${parts.join(", ")}`;
  const lines = [
    ...upvotes.slice(0, 4).map((p) => line(`${plural(p.count, "upvote")} on “${quote(p.title)}”`)),
    ...activity.slice(0, 4).map((p) => line(`${plural(p.count, "comment")} on “${quote(p.title)}”`)),
  ];
  return { subject, ...layout({ lines, button: { label: "Open startsy", url: `${site}/notifications` }, links }) };
}

// weekly: top = [{ id, title }], people = [{ name, username, line }]
export function weeklyEmail({ top, people, place, site, links }) {
  const lines = [];
  if (top.length) {
    lines.push(line("Top posts this week:", "<b>Top posts this week</b>"));
    for (const p of top) lines.push(line(`• ${quote(p.title, 90)} (${site}/post/${p.id})`, `• <a href="${esc(`${site}/post/${p.id}`)}" style="color:#1FD65C">${esc(quote(p.title, 90))}</a>`));
  }
  if (people.length) {
    lines.push(line(`New people from ${place}:`, `<b>New people from ${esc(place)}</b>`));
    for (const u of people) lines.push(line(`• ${u.name || u.username}${u.line ? `, ${quote(u.line, 60)}` : ""}`, `• <a href="${esc(`${site}/u/${u.username}`)}" style="color:#1FD65C">${esc(u.name || u.username)}</a>${u.line ? `, ${esc(quote(u.line, 60))}` : ""}`));
  }
  return { subject: "This week on startsy", ...layout({ lines, button: { label: "See what's new", url: `${site}/home` }, links }) };
}
