# R1 progress

- [x] §0 decisions recorded (`R1_DECISIONS.md`)
- [x] Render: website server `startsy-web` (Singapore) + secrets group created
- [x] §1 P0 security fixes (development-app)
- [x] §2 web-backend (development-web)
- [x] §3 web front end (development-web)
- [x] §4 local tests, contract check, load test, quality checks
- [x] §5 gate (`R1_GATE.md`): green locally; Render service still to create
- [x] §6 release + smoke tests (PR #7, PR #8, 2026-12-03)
- [x] §7 report (`R1_RELEASE_REPORT.md`)
- [ ] Website code clean-up and READMEs

## After R1: follow and chat (development-web, 2026-12-03, not released)

- [x] Founder decisions D11 to D14 (`R1_DECISIONS.md`)
- [x] Server: follow, block, chats, groups, message reports, live updates (`web-backend/`, 7 new tests, 17 in all)
- [x] Website: Messages, chat, new group, group info, followers / following lists, Follow / Message / Block on profiles,
      "Following" feed filter, follower notifications, chat messages in the admin queue (8 new browser tests, 20 in all)
- [x] Released: PR #12 into `production-web` (6b24ff2), GitHub Pages and `startsy-web` redeployed, live checks passed (`R1_RELEASE_REPORT.md`)

## Audit of 2026-12-06 (development-web, not released)

- [x] Landing keeps the old design (founder's choice), APK removed, Community preview, role on signup, code waiting/resend
- [x] Security quick wins: /admin-legacy and source maps gone, frame guard, CSP, code-email limits
- [x] Blog pages: server wake + retry at build, share tags, sitemap
- [x] After login: checklist, people to follow, pinned posts, empty-state buttons
- [x] Notification emails built behind `EMAIL_NOTIFICATIONS` (off), 10 unit tests
- [x] Released: PR #14 into `production-web` (4fac1f9), 2026-12-06
- Details and founder TODOs: `AUDIT_2026-12-06.md`

## HQ, "My Startup" (development-web, 2026-12-06, not released)

- [x] Design notes (`docs/hq/DESIGN.md`), data (Startup, Membership, Invite, ActionItem, Submission, WeeklyReport)
- [x] Server: `/web/v1/hq` addresses, team chat kept in step with the team, link previews, uploads, 12 new tests
- [x] Website: HQ card on profiles, /hq, set-up, join by link, Overview / Items / Team / Ship Log / Reports, item page
- [x] Browser test of the whole flow on phone and desktop (`website/tests/e2e.mjs`)
- [x] Report: `docs/hq/RELEASE_REPORT.md`
- [x] Released: PR #14 into `production-web` (4fac1f9), 2026-12-06
