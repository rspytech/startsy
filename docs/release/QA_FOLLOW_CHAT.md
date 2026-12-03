# QA: follow, chat, groups and the website polish (2026-12-03)

Done in a real browser (Chromium) on a private copy of the website's server with made-up accounts, never the live
database. Several people signed in at once, on a 360px phone and a 1280px desktop, to see live updates between them.
Result after fixes: **56 of 56 checks pass**, plus the regular tests (server 17/17, browser 20/20).

## What was checked

**Follow**
- Own profile: counts and Edit profile, no Follow button. Another member: Follow → Following, count goes up.
- Followers / following lists and their tabs. "Started following you" notification, its badge, and the link to the profile.
- "Follows you" tag and "Follow back"; Message appears only when you follow each other.
- Unfollow and follow again: counts right, only one notification (no spam from clicking back and forth).
- Following feed: only people you follow, works with the Posts / Questions / Articles filters, switches off;
  a clear message when you follow nobody. Unknown profile shows "No one here".

**One-to-one chat**
- Empty Messages page explains how to start. New message lists only people you follow each other with, with search;
  someone with nobody to message gets an explanation.
- Send button off when empty; Shift+Enter makes a new line; Enter sends; box clears.
- Unread badge on the Messages tab and dot in the list; both clear when the chat is opened.
- Messages arrive instantly both ways; the chat list updates live.
- Typed HTML is never run (tags removed, "a < b && c > d" kept as typed); a very long word wraps; 2,000-character limit.
- Phone: the message box sits above the bottom tabs. Older messages load with "Load earlier messages"; the newest is in view on opening.
- Delete your own message (asks first): "Message deleted" for both, live, and in the list preview.
- Others' messages offer only Report: asks for a reason, says thanks; the admin sees it under Moderation and removes it;
  both people then see "Removed by startsy" and the sender gets a notification.
- If someone unfollows: the message box is replaced by an explanation (and a clear error if you were mid-message);
  following again brings it back.
- Going offline and back: missed messages appear without reloading. A tab hidden for 5 minutes closes its live
  connection (saves free server hours) and catches up when you come back.
- The chat's name opens the person's profile. A chat you are not in, or a wrong address, shows "Chat not found".

**Groups**
- New group asks for a name and at least one person; people you don't follow each other with are not offered.
- Members see a new group appear live. Group messages show who wrote them.
- A member who is not the owner has no Rename / Add / Remove, but can leave.
- Owner renames: others see the new name live. Owner adds someone: they see the group live, without older messages.
- Owner removes someone who has the chat open: they are sent back to Messages and the group is gone for them.
- Owner leaves: the longest-standing member becomes owner and gets the owner tools.

**Block**
- Block from a profile (asks first): shows Unblock, follows removed both ways.
- The blocked person: no Message button, Follow refused with a clear message, cannot send in the old chat,
  not offered in New message. Unblock brings back Follow.

**Dropdowns and polish**
- Home Topic and Sort dropdowns: open on screen, keyboard (arrows, Enter, Escape), outside click closes, feed filters.
- Topic dropdown in the post box saves the topic; Settings Stage dropdown saves.
- New entry-page paragraph shown. With "reduce motion" switched on in the phone or PC settings, animations are off.

**Layout and errors**
- Every new screen fits the width on phone and desktop (no sideways scrolling).
- No errors in any browser console during the whole run.

## Found and fixed (commit 800aa94, on development-web)
1. **Phones: the "Following" feed filter was cut off** at the right edge of the sideways-scrolling filter row, so
   most people would never see it. It now sits next to the Topic and Sort dropdowns. A browser test guards it.
2. **Chat list repeated the other person's name** in one-to-one previews ("Asha: hi" under Asha). It now shows
   "You:" only for your own messages; groups still show who wrote the last message.

## Not covered
- A real two-person chat on the live site (needs two real accounts; sign-up sends a real email code).
  Live checks without accounts passed (pages, login checks, live connection through Render): `R1_RELEASE_REPORT.md`.
- Real phones and Safari: tested in Chromium at phone size only.
