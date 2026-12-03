# R1 design brief (startsy.in)

Written from `docs/RESTRUCTURE_R1.md` Part B while the founder is away; assumptions are marked (A).

- **Job and audience.** Student and first-time founders in India, and the builders who want to join them, mostly
  on a phone in the evening. Landing is **Persuade** (decide to join as Founder or Builder); `/blog` and articles
  are **Read**; everything signed in (`/home`, profiles, notifications, settings, `/admin`) is **Operate**.
- **Outcome and proof.** Landing → sign-up in under 2 minutes. Proof is real only: recent public articles from
  the API; no invented numbers or testimonials. In the app the next action is always one green button.
- **Direction.** Keep the existing world, "The Night Shift Ledger" (DESIGN.md): dark, flat, hairline-separated,
  one green that means "go". R1 swaps in the plan's brand colours (#0A0A0A, #1FD65C, #FFFFFF) and keeps the
  fonts (Alata for titles and the wordmark, Roboto for everything read and tapped). Landing focal moment: the
  one-line promise set large in Alata, with two equal role doors (Founder / Builder) right under it; below, a
  plain 3-step "how it works" and a live list of recent articles. (A) No illustration or photography: none
  exists yet, and stock would be fake proof.
- **Scope.** Every page in the R1 site map with loading, empty, error and offline states; the server wake-up
  state ("Waking up…"); `/privacy` and `/terms` drafts; the old admin panel kept at `/admin-legacy`.
  Anti-goals: gradients, glows, glass, emoji icons, eyebrow labels, fake metrics, an APK push (one small footer
  link only).
- **Layout.** Mobile-first at 360px, one column, bottom tab bar (Home, Notifications, Profile, Settings; Admin
  for admins). From 1024px a 240px left rail and a 640px content column. Articles: 68ch measure.
- **Constraints.** GitHub Pages (static, no rewrites); initial JS under 200 KB gzipped (signed-in area, admin
  and article pages load on demand); WCAG AA; motion 150–300 ms, transform/opacity, off for reduced motion.
