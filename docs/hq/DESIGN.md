# HQ (My Startup): screen design

Follows the app's design system (`DESIGN.md`: dark `#0A0A0A` app, Alata headings, Roboto text, pill buttons,
44 px touch targets, visible focus). HQ adds one thing the rest of the app doesn't have: a **solid card** (dark, `surface` #141515 with a light border; the founder asked on 2026-12-06 for a dark shade instead of white)
on the profile, so a founder's company stands out from everything else on the page. Solid colours only.

Note: the plan asked for `/impeccable shape` before building. It was not run as a separate step in this build
(the screens follow the existing design system directly); run `/impeccable audit` and `critique` on the HQ
screens before release.

## HQ card (profile, below "Building")
- Dark `surface` #141515, light border, white text, 16 px radius. Top row: logo or monogram (black square, green letter), name,
  stage chip (outlined). Middle: up to 5 overlapping avatars (title in the tooltip and screen-reader
  text), "5 people · Build Week 3". Progress: this week's goal + a 6 px green `#1FD65C` bar on light grey.
  Stats row: "3 open · 2 in review · 12 shipped". Button: solid green "Open HQ →".
- Visitor version: no goal, no progress, no open/review numbers; shows "12 shipped" and the team.
- Builder's profile: one smaller "Building at" dark card per team: name, their title, Open HQ (members only).
- Founder's own profile with no HQ: a dark card with a green border: "Run your startup from here. Add your
  team, assign work, get a weekly report." + "Set up HQ".

## Inside HQ (`/hq/:id`)
- Header: logo, name, stage; tabs that scroll sideways on a phone: Overview, Items, Team, Ship Log, Reports
  (founder only), and Chat (opens the team chat).
- Overview: goal + progress bar (founder edits the goal inline), Due soon, Waiting for your review (founder),
  Latest shipped.
- Items: "My items / All" chips + status chips (To do, Doing, In review, Shipped); a list of rows (title,
  assignees, due date in red when late, High tag). Founder: "New item" form at the top.
- Item page: brief, assignees, due, status; "Submit your work" box (text with a small toolbar, links that turn
  into preview cards, upload image/PDF); earlier submissions with their cards; founder sees "Ship it" (green)
  and "Request changes" (needs a comment). Ship it shows a short celebration (skipped with reduced motion).
- Team: people with titles; founder adds by username (with a title), copies an invite link (shares to WhatsApp
  on a phone), edits titles, removes. Members see "Leave team".
- Ship Log: newest first, who shipped it, when.
- Reports: "Generate report now" and the latest reports, plain sections.
