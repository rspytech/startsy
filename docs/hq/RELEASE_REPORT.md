# HQ ("My Startup"): release report

Built 2026-12-06 on `development-web`. **Not released yet**: startsy.in does not have it until the founder
OKs a Pull Request into `production-web`. Plan: `MY_STARTUP_HQ_PLAN.md` (Phase 0 and Phase 1, the MVP).

## What it does, in plain English

A founder sets up an **HQ** for their startup. The HQ is a small workspace where they:

- add their team (by username, or by sending an invite link). A team chat is made automatically and always
  matches the team: someone removed loses the chat at once.
- give out **action items** (a task, a person, a due date)
- receive work: the person writes what they did and adds links (GitHub, Figma, Canva or any site, shown as
  preview cards) or images/PDFs. The founder presses **Ship it** or **Request changes**.
- see a **Ship Log** of everything shipped, and make a **report** of the last 7 days whenever they want.

The founder's profile shows the HQ card under "Building". Team members see "Building at …" on their own profile.

Limits: one HQ per founder, 15 people per team, a builder can be on 3 teams.

## Checks done

| Check | Result |
|---|---|
| Server tests (`web-backend`, `npm test`) | 44 of 44 pass, including 7 HQ tests (who may do what, live chat removal within 1 second, the whole flow, profile cards, limits) and 5 link-preview safety tests |
| Website browser tests (`website`, `npm run test:e2e`) | 22 of 22 pass on a phone and a desktop screen. The new HQ test: a founder sets up an HQ, invites a builder by link, assigns a task, the builder hands it in with a GitHub and a Figma link, the founder ships it, and it appears in the Ship Log and the report |
| No sideways scrolling at 375 px | Checked by hand on Overview, Items, Team, Reports, the task page and the profile card, and automatically in the browser test |
| Link-preview safety | The server refuses private and local addresses, including those reached through redirects or changed DNS answers. It also refuses anything that isn't https on port 443, and gives up after 3 seconds |
| Website build (`build-with-admin.sh`) | Passes |

## Not done (on purpose or still open)

- **Not released.** This needs the founder's OK.
- **Usage numbers (`track()`)** from the plan were not added, because the website has no tracking yet. They need a
  decision about which tool to use.
- **Lighthouse accessibility score, `/impeccable audit` and `/unslop`** were not run as separate steps. The screens
  reuse the site's existing buttons, colours and fonts, and the copy is short and plain.
- **Phase 2 and Phase 3** of the plan (automatic weekly reports by email, editing items after creating them,
  admins other than the founder, and so on) are not built.
- Link previews on the live server use the real GitHub and Figma pages. The test server does not go on the
  internet, so there the cards show the address and site name only.

## Check this on startsy.in (after release)

1. Log in as a founder. Open your profile: under "Building" there is a card that says **Set up HQ**. Press it,
   check the name, and press **Set up HQ**.
2. On the Team tab, press **Make an invite link**, copy it, and open it in another browser as a builder account.
   Press **Join the team**.
3. As the founder, go to **Items**, press **New item**, give it a title, pick the builder and press **Add item**.
4. As the builder, open the item. In **Submit your work**, write a line, paste a GitHub link, press **Add link**
   (a preview card appears), and press **Hand in for review**.
5. As the founder: Overview shows it under **Waiting for your review**. Open it and press **Ship it**.
6. Check that the **Ship Log** tab lists it, the team **Chat** says it was shipped, and **Reports → Make a report**
   shows it.
7. On the Team tab, remove the builder. The builder's open HQ page and team chat should close at once.
8. On a phone, check that nothing on these pages scrolls sideways.
