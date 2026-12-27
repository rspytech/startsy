# Plan: finish the harder startsy world

Written 2026-12-27. Everything is decided, the rules, the server, the drawings, the tips and the word explanations are built and tested. What is missing are the screens.
Part A builds them (steps 1 to 8), part B tests and tidies up (steps 9 to 12). **Delete this file when everything is done** (and its mention in CLAUDE.md on both branches).

Who does what (founder, 2026-12-27: plan with the strongest, build and test with cheaper ones): part A Claude Opus 5.6 at medium effort, part B Claude Sonnet 5.6 at high effort, each in a session of its own.

**Progress** (tick a step in its own commit; a new session goes on with the first open one):
- [x] 1 Small places · [x] 2 Team and co-founders · [x] 3 Funding, the game loads again · [x] 4 Losing money and bankruptcy · [x] 5 Own money, Life, richest · [x] 6 Buying companies · [x] 7 Posting · [x] 8 Newcomer and cities
- [x] 8b Payouts and removing co-founders (before the release) · [x] 9 Tests · [x] 10 Clean code, README · [ ] 11 Documents · [ ] 12 Ask about the release

**Open (2026-12-28):** of step 11 only `CLAUDE.md` is left (auto mode blocked the edit; it needs the founder's OK), with this file deleted and its mention removed after it. `docs/WORLD.md`, `NEWS` and the Insights words are done.

If the usage limit gets close: commit what works, push, tick what is done, and write under the open step what is left of it. Nothing is lost then.

## 0. How to work

- Folder `C:\Users\rajas\OneDrive\Desktop\startsy\.wt-web`, branch `development-web`. CLAUDE.md holds the hard rules. Do not release and do not open a PR: at the end ask the founder.
- One step after the other, no questions in between. For each step read only the files it names. After each step: in `website/` `npx eslint src scripts` and, from step 3 on, `npm run build`; one look
  with `look.mjs` at all sizes in ONE picture; fix; commit with the message given (ending with the attribution line); `git push origin development-web`. Never commit `admin/` or `demo-cards/`.
- Test site: `preview_start` with `r1-web-api` (5300, side doors on 5301) and `r1-site` (5173). After a change in `web-backend/` start `r1-web-api` again.
- Look at screens: `node scripts/look.mjs C:/.../out.png founder1@example.com 320x568,390x780,844x390,1280x800 world "world/admin>Hire"` (first lines of the file explain it; prints page errors and
  anything too wide). Give a player a startup first: `curl "http://localhost:5301/world-play?email=founder1@example.com&biz=kitchen&city=mumbai&days=2&name=Tiffin+Town&cash=5000000"`
  (a kitchen: `days` 0.003 = after four minutes, 0.3 = Product-market fit, 1 = Angel round, 2 = Series A, 3 = Series B, 5 = Unicorn, 8 = Decacorn, 14 = IPO; `cash=-2000` = in the red; the very first minute: open a startup by hand). A co-founder: `/world-crew?email=founder1@example.com&crew=builder1@example.com&h=1&part=12`, then look as `builder1@example.com`. An old game from before the rules changed: `/world-old?email=&n=0|1|2&crew=<another email>`.
- The game's rules live in `web-backend/src/world/` (used by browser and server alike: no imports from outside, no real time, no Math.random). Run once:
  `grep -hn "^export" web-backend/src/world/{engine,life,fund,path,numbers}.js | cut -c1-190`. That is the whole API. `calm(s)` = an average hour (`rev cogs gross pay rent ads fee net lines[] chans[]`).
- Moves go through `play(kind, ...)` in `store.js` and return the move's result, or null when it isn't possible. `useWorld()` gives `S`: `game user id me letters asked sent orders mate fund crew seat day online`.
  `seat` −1 is the founder, 0 to 4 a co-founder's department. `can(kind, ...)` says whether this player may do it. `mine()` = the player's own account and things, also for a co-founder.
- Parts to use, nothing new unless a step says so (`ui.jsx`): `Icon Tile Bar Stars Btn(tone quiet|gold|red, small) Switch Seg Card Figures Note Tag Item Fold Pick Why Sheet Cash Part Buy`, `Level`, `Decides`; icons from `icons.jsx` (`safe` for the own account, `crown` for the richest; a new Lucide one only if nothing fits); `Account` in `Crew.jsx` asks a guest to
  make an account. Numbers: `num small pct real ago many` in `format.js`; money is always `§` inside `<Say>` or `<Money n>`.
- Every screen: clear within 3 seconds; at most 3 or 4 numbers; the rest behind a tap; at most two rows of navigation; labels of 1 to 3 words; ONE green button; no exclamation marks, emojis or hype; no colour, font or
  logo changes; gold only for claims, level 3 and number one; a small i (`<Why term="...">`) where a business word shows. No real names of banks, apps, cars, boats. Never "manager", "head" or "director": the five are "executives", real people are "co-founders".
  Never "bet", "stake" or "prize". Never change the clock: one real minute is one hour of the game. Nothing new may ask the server while somebody taps, drags or zooms.
- Ponytail: smallest complete change, reuse what is there, delete what becomes dead, comments only for the why.

### What exists since today
- `web-backend/src/world/life.js`: `LIFE` (35 things: `{ id, kind, name, price, say }`), `KINDS`, `thing(id)`, `fits(x, city)`, `weekly(day)` (one thing 20% cheaper each week), `costOf(x, day)`, `BRINGS` (0.7), `wealth(me)`, `purseOf(me)`. A thing somebody has: `[id, city, colour 0-7, paid, day]` in `me.things`.
- Engine: `take` (a dividend: `play('take', 0..3)` → `{ taken, mine }`, parts `TAKE` of `spare(s)`), `put` (own money in, only below zero → `{ put }`), `fortune(s)` = net worth, `billsOf(s)`, `s.firms` `[id, name, biz, city, gross, price, t]`.
- `store.js`: `life('buy', id, city, colour)` → `{ paid }` or null, `life('sell', i)` → `{ got }` or null, for everybody, also co-founders and people without a startup.
- `website/src/world/art/life.js`: `paint(canvas, id, colour)` draws the large picture into a canvas; the living city already shows all things (`art/city.js`, `useThings(city)` in `map.js`); `Living` takes `find` (`"<member id or me>:<thing id>"`) to go there.
- Server: `GET /world/rich` → `{ list: [{ id, username, by, avatarUrl, worth, name?, biz?, hue?, best?: [thing, colour] }], place, of }`; `GET /world/town?city=` also `things: [[thing, colour, member id, username, name]]`; `GET /world/s/:username` also `rich: { worth, things: [[thing, city, colour]] }`
  (members only, also when somebody runs no startup: `gone: true`); `GET /world/firms` → `{ can, waits: null | { id, price, mine }, list: [{ id, name, biz, hue, by, stage, value, gross, ... }] }`; `POST /world/firm { id, price }`; `POST /world/firm/answer { id, how: yes|no|price, price? }`.
  Questions in `S.asked`: `job share` (co-founders), `fund`, `buy` (somebody wants your company: `price value was?`), `sell` (the owner asks for another price). Letters in `S.letters`: also `part` (`what` = the company), `firm` (it is yours), `buy` (yours is sold).
- `GET /world/people?q=&page=` → `{ more, list: [{ id, name, username, avatarUrl, roles, levels, near, skills, hours, bio, place, works, runs, asked: null|"open"|"no" }] }`; `POST /world/job { id, h, share }` (percent, 0.1 to 99), `/world/job/answer { id, how: yes|no|share, share? }`, `/world/job/end { id? }`.
- `POST /world/fund { show: [[what, how], 1 to 3], part, price, use, note? }`, `/world/fund/answer { id, how: yes|no }`; `S.fund = { status: open|yes|no|offer|taken|refused|late|gone, at, sum, part, use, show, note, value, words }`; older records have `status small|medium|large|no|late` and `text`: show them only as "Answered before".
- Tips, terms, Dot's lines, the tour and `effects.js` already speak about the new rules: do not rewrite them, only use them.

### Why it doesn't build yet: every old name that is still used (checked by script, 2026-12-27)
| File | Gone |
|---|---|
| `world/Layout.jsx` | `opens` (steps.js) |
| `world/pages/Product.jsx` | `lineOpen`, `LINES[i].from` (68) |
| `world/pages/Marketing.jsx` | `CHANNELS[j].from`, `c.from` (57, 68) |
| `world/pages/India.jsx` | `PAPERS[TAX].from` (27, 28) |
| `world/pages/Visit.jsx` | `l.from` (53) |
| `world/pages/Settings.jsx`, `world/pages/Finance.jsx` | `EXIT_FROM`; Finance also `offerCash`, `pitch`, `mood`, and `ROUNDS[i]` is a plain name now |
| `world/pages/Admin.jsx` | `FRESHER REAL TRAINED TRAITS applicants swapCost`, `s.who`, `.from` of `HEADS` (72), `OFFICE` (81, 82) and `PAPERS` (97, 106) |
| `world/Crew.jsx` | `PART`, `HEADS[h].from` (67, 78), `/world/builders` (71), question kind `pay` (93, 118, 125), `s.crew[seat][1]` as a salary (167; an entry is `[id, since, part]` now) |
| `pages/admin/WorldControl.jsx` | `offerCash`, `pitch`, `mood` (30, 157, 161), `l.from` (256) |
| `pages/admin/WorldStartups.jsx` | `TRAITS` (10, 92), `s.crew[h][3]` (82), `s.who` |
| `pages/admin/Fund.jsx` | rebuilt in step 3 |
| `pages/public/World.jsx` (the picture on `/`) | line 23 says 'First investor': 'First funding'; look at it once, the words sit in a picture |

What a co-founder may do is in the rules already (`E.may`, `can(...)`): their own department, never money out, never selling or closing; Customer care also hires and lets go.

---

# Part A: build

## Step 1. The small places that still know the old rules
`Layout.jsx`: no `opens` import; `Road` (stages to come) and `Party` list `STAGES[k].goals.map((g) => goal(s, g).text)` under "Next goals"; `Tabs` without the filter for Price; `Dock` without the lock on Marketing and Finance; the link to the books in `Hour` always; `Over`: `s.stage >= MOVE.from`
becomes `working(s)`; both time bars of a question `/ 60` become `/ 90`; `WHY` gets `late: ['clock', 'Nobody decided']`; the menu says "Co-founder, runs {DUTIES[seat][0]}". `pages/Product.jsx`: `lineOpen` and `.from` go; show what is owned and the cheapest product that isn't, everything else in a
`Fold name="All products"`, out of reach = dimmed price, never a lock. Each owned product: "{n}% full" and "makes §X an hour"; if `lines[i].idle` costs something, in red "§X an hour for empty places". In the product's sheet a quiet button "Sell one level, +§X" (`resale(s, i, 1)`, `play('less', i, 1)`) and
"Sell ten" when it has more than ten. `pages/Marketing.jsx`: all channels open, same pattern with "All channels"; each running one says "costs §X, brings §Y an hour" (Y red when smaller), with Pause. `pages/India.jsx` `Paper`: no `early`. `pages/Visit.jsx`: all products it has; a deal is possible "once somebody works for
you". `Deals.jsx`: the same words instead of a stage. `pages/Settings.jsx`: `EXIT_FROM` becomes `working(s)`. `share.js`: `ROUNDS[i]` is a plain name. `Startups.jsx` `newsText` and every list of ended companies know `how`: `broke` "went bankrupt", `fund` "was sold to the startsy fund", `bought` "was sold to {by}", `sold`, `ipo`.
`Books.jsx`: "Goals, gifts and funding". `pages/World.jsx` line 37: the button in `Balance` from the first minute on, without `s.stage > 0` (full or empty is the one lesson of the game).
`pages/Friends.jsx` `said(l)`: `fund` yes "The startsy fund is in", no "Not this time, says the startsy fund", late "Nobody answered in time. A small present instead" · `part` "{what} paid you" · `firm` "{firm} is yours now" · `buy` "{what} was sold". `Invite.jsx`: "I run {DUTIES} at {name}" and "Bring a co-founder: they run it with you, for a part of the company". `pages/Start.jsx`: a third step "Your own money", only when `purseOf(mine())` is at least 10,000: `Seg` with `CAPITAL` as far as it goes, 0 = "Nothing", one line "It is gone if the company fails."; pass `capital` to `start`.
No green "best" marks from `advice()` after the first two stages: show the numbers and let people decide.
Commit: `feat(web): startsy world without locks: every product, channel and licence is open`. (The build still fails until step 3.)

## Step 2. Team and co-founders (`pages/Admin.jsx`, `Crew.jsx`, `art/rooms.js` as it is)
**Team, tab 1 of Admin.** Five rows and one more:
- Nobody there: an empty chair (dashed `Tile`, icon `person`), "{HEADS[h].name}", under it what for (`TEAM[h][1]`), right the button "Hire §{searchCost(s, h)}" ("Hire, free" when it is 0). Keep `data-spot="head-{h}"`.
- Somebody: pixel face (`faceOf(s, h)`), the name of the job, "{name} · level {n}", right `§{wageOf} an hour`. A tap opens the window. A co-founder: avatar, "Co-founder · owns {x}%".
- Last row: "Find a co-founder", "A real person runs a department with you, for a part of the company" → `/world/admin/hire`.
**Hire** takes the money at once: `play('head', h, 1)`. Then a window (`Sheet`) with whoever came: face, name, job, one verdict by the first number of `s.staff[h]`: 5 "A rare talent. Hold on to them" · 4 "Good at the job" · 3 "Solid. Does what the job needs" · 2 "Not great. Others do more for the same money" ·
1 "A bad hire. They cost more than they bring". Three rows of five small squares: `TEAM[h][4]`, "Cool head", "Learns fast" (`personOf` says what each does; label for screen readers "4 of 5"). Then what they bring and the salary an hour (`Figures`, two). Green "Keep", quiet "Let go".
**Let go**: window "Let {name} go?" with `Figures`: "Notice pay" `noticePay` (i `notice`), "New search" `searchCost` (i `hiring`), "Next one starts at level" `afterSwap(level)`. Red "Let go", quiet "Keep". `play('fire', h)`, toast "{name} has left".
The same window later has "Train to level {n}, §X" as its green button, the switch "Buys by themselves" from level 15 (`auto`, Operations and Marketing) and "Let go".
**Find a co-founder** (`/world/admin/hire`): search field "Name, skill, college or city", list from `/world/people` (30 at a time, "More"): avatar, name, `RoleTag`, three skills, on the right one word: "Runs {runs}", "Works for {works}", "Asked", "Said no", else a small "Invite". A tap opens their window: bio, all skills, hours; "Which department"
(`Pick`, only those without a co-founder; if somebody is hired there: "{name} goes, and their level stays"); "Their part" a number field with % (0.1 to 99, one decimal, empty at first, no suggestions: the founder wants no standard numbers); under it live "Worth §X today. You keep Y%" (the part comes off the founder's own: own − part); "They earn it over six days of playing together" (i `vesting`);
green "Invite for {12}%". Guests get `Account`.
**The one who is asked** (`job`, also on the start page): "{name} wants you as a co-founder of {startup}" · "You run {Marketing} and own {12}% of it. No salary." · "Worth §X today" · if they have a startup "Your own startup sleeps meanwhile." Green "Join for {12}%", quiet "Ask for another number" (opens the same number field, "Ask for {15}%"), quiet "No".
**The founder's answer** (`share`): "{name} asks for {15}%. You offered {12}%." Green "Agree on {15}%", quiet "Offer another number", quiet "No".
**Together** (a co-founder's Admin page): "You own {x}% of {startup}", "{v}% of it is yours for good already" (`vested`), who runs what, quiet "Leave" → window "Leave {startup}?" "You keep the {v}% you have earned, the rest goes back to {founder}. Your own startup wakes up again." Red "Leave" (`endJob()`). The founder taps a co-founder: the same numbers and "Part ways" → "They keep the {v}% they have earned. The rest comes back to you." (`endJob(id)`; `play('fire')` is only for hired people)
Remove everything about salaries, traits, applicants, courses, veterans. Finance → Overview gets a fold "Who owns it": you, co-founders, former ones, the startsy fund (the rest to 100%).
Commit: `feat(web): hiring by luck, letting people go, and co-founders with a part both agree on`.

## Step 3. Funding through the startsy fund (`pages/Finance.jsx`, new `Deck.jsx`, `pages/admin/Fund.jsx`, `WorldControl.jsx`, `WorldStartups.jsx`)
`Deck.jsx`: `Slide({ what, how, data })` draws `slide(s, what, how)` of `fund.js`: number = big figure with its name, chart = plain bars in one colour with the last one in the startup's colour, growth = "Then §A" "Now §B". Used in Funding and in the admin page.
**Finance → Funding**, `roundOf(s)` open and nothing asked: title "{Angel round}" (i `round`), "Money for a part of your company. A real person at the startsy fund reads every request." Then 1. "What do you show?" one to three slides, each two `Pick`s ("Show", "As") and the slide below them, "Add another"; 2. "You give" (`PARTS`) and "At" (`PRICES`);
`Figures`: "You get" `priceOfPart`, "You keep", "Valuation"; 3. "What is it for?" `Seg` from `USES` with one line what it lifts; 4. "A note, if you like" (300 letters). Green "Send to the startsy fund". It needs the first licence (`paperDone(s, 0)`): without it show that licence's row with "Get it", as `Paper` in India does. In the browser the request is `askFund(...)` in `store.js`, which also plays the move `ask`.
Waiting: "With the startsy fund since {ago}. Usually answered within a day or two. After three days without an answer you get a small present and can ask again." and the slides in a fold. The goal of the stage counts from the request on: say "The goal counts already".
Answers: `yes` letter "The startsy fund is in: §X for Y%", `Tell`; `no` "Not this time" with the note and "Ask again"; question `fund`: "The startsy fund offers §X for Y%. You asked for §A for B%." with the note, green "Take it", quiet "No" (`answerFund(a, how)` brings the letter: `openLetter` it); when the part is 100%: "The startsy fund wants to buy all of {name} for §X" → "Sell it" asks once more "Sell all of {name}? You get §Z on your own account, and the company is gone."
Loans stay (no `mood`). The card "Sell the company" (i `exit`): "§{exitValue} today. §{own part} of it is yours." and, when in the red, "Below zero it brings 30% less."; button quiet "Sell", then the window with who gets what, red "Sell it". Guests: `Account` "The startsy fund only deals with members. Make a free account, and your startup comes along."
**Admin → World → Fund** (`GET /admin/world/fund` → `{ asks }`): cards, those waiting first: startup, founder, city, stage, "§X for Y%, {A fifth more} than it is worth", what for, the slides with the true numbers, their note, "Worth §V today". One line of actions: green "Give §X for Y%", quiet "Make another offer" (two fields: "S bills" with the amount in words under it, "Part in %", 100 = "buys all of it"),
quiet "No"; one note field for all three (400 letters, "They read this"). `POST /admin/world/fund/:id { how: yes|offer|no, sum?, part?, note? }`. "Answered before" in a fold, old records as text.
`WorldControl.jsx`: without `offerCash`, `pitch`, the `mood` range and "Next round brings"; the sample startup needs `staff`. `WorldStartups.jsx`: without `TRAITS`: team = level and first number; co-founders = their part; own account, net worth, things; the new `fund` record and all `over.how`.
Now `npm run build` must pass and `/world` must load. Look: all pages of the game with `days=0.003`, `1`, `3`, as founder, guest and co-founder. Commit: `feat(web): all money comes from the startsy fund; the game loads again`.

**Looked at (2026-12-27):** founder, co-founder, guest, a game of a few minutes and one from before the new rules, at all five sizes; hiring, letting go, asking the fund, the owner's other offer in Admin and taking it. The line on top now says "this hour", because Finance shows an average one.

## Step 4. Hard, but always with a reason (`Layout.jsx`, `Next`, new `Money.jsx`)
- **HUD**: while `calm(s).net < 0` a red chip beside the money: "−§X an hour"; below zero "In the red: {n} h left" (`GRACE` − time since `s.red`). Tap = "Where the money goes".
- **`Next`**: order: something to claim · in the red ("Below zero. {n} hours until {name} is bankrupt") · losing money and money for less than 24 hours ("Your money lasts {n} hours") · something broken · Dot · the goal. The two new ones are `w-next red` and open "Where the money goes".
- **Where the money goes** (`Sheet`): on top "You lose §X an hour" or "You make §X an hour", under it "Your money lasts {n} hours" when losing. Then up to four rows of `leaks(s)` (`{ id, hour, i }`), each with "§{hour} an hour" and one button that goes there: `empty` "{product}: too many places", "Sell some" → product · `ads` "{channel} costs more than it brings", "Pause" →
  marketing · `team` "{name} costs more than they bring", "Look" → admin · `price` "{price name} would earn more", "Change" → price · `loan` "Pay it back when you can", "Look" → funding · `trouble` "Something is broken", "Fix" · `spent` "New things in the last two days. Keep the bills of 8 hours in the bank", no button. Nothing found: "Nothing leaks. Bring more people, or raise the price."
  Below zero and money on the own account: green "Put my own money in, §X" (`play('put')`).
- **Away** (`S.report` = `{ secs, counted, cash, days, full }`): `cash < 0`: "Lost while you were away: §X" and the button "Where the money goes"; `counted` 0: "The doors were closed. Hire an Operations executive, and the shop runs without you."; `cash < 0` and less than 1 S bill left: "The money ran out, so the team closed the doors."
- **Bankrupt** (`Sold`, `over.how === 'broke'`): "{name} is bankrupt" · "S Bank closed the account after eight hours below zero." · `Figures`: "It was worth" `over.worth`, "Sold in a hurry" `over.value`, "Debts" `over.debts`, "Yours" `over.stake` · "What went wrong" the first three of `over.why`, each with a "Next time" line:
  empty "Places nobody needed cost §X an hour. Next time: build when people leave the line, not before." · ads "{channel} cost §X an hour more than it brought. Next time: look at what one customer costs." · team "{executive} cost §X an hour more than they brought. Next time: let a bad hire go early." ·
  price "The price was wrong by §X an hour. Next time: try another one and watch the profit." · loan "The loan cost §X an hour. Next time: borrow for something that pays it back." · trouble "Issues took §X an hour. Next time: fix them while they are small." · spent "New things for §X an hour in two days. Next time: keep eight hours of bills in the bank." · none "The bills were higher than the sales."
  Green "Start another business", quiet "Post on startsy". A guest with something left: green "Make a free account", "Your §X are waiting for you", quiet "Start again without one". A co-founder sees their part (`over.pays`, id = `S.user`).
- **New rules**, one window, once (`s.old && !s.seen.includes('rules')`, then `play('seen', 'rules')`): "The game got harder" · "You keep everything: your money, your products, your cities, your stage." · "Every bill is higher now. A company that stays below zero for eight hours is bankrupt." · "Your team was let go. Hire again: luck decides who comes, and this once startsy pays for the search." ·
  "Money for a part of the company comes from the startsy fund now." · "Real people don't work for a salary any more. Invite them as co-founders, for a part of the company." Green "Hire my team" → `/world/admin`. It comes before the tour and before anything else.
- **Question** (`Event`): under the text one line of facts "{n}% full · money for {n} hours" (or "you make §X an hour"); each option: what it costs, its effects in words (`effects`), "Works {70}% of the time, else ..." when it needs luck, "Changes nothing" when it has none; the time bar over 90 seconds; afterwards the result with "§X an hour" for as long as it lasts.
Look: `cash=-2000`, a bankruptcy (`/world-older?email=&seconds=600` while the page is open), an old game. Commit: `feat(web): the game says why it loses money, and why it went bankrupt`.

**Looked at (2026-12-27):** losing money, below zero, bankrupt (founder, co-founder and guest, played until S Bank closed the account), the post and the new start, the window of an event on 320 px. Fixed: the title after a decision without luck.

## Step 5. Your own money: Life, the richest, and things in the towns
- **World gets a fourth tab "Life"** (`PARTS['']`, route `life`, new `pages/Life.jsx`, `coach` page `life`, title in the menu). From top to bottom:
  1. Card "Your own money": the sum large, "Net worth §X" (i `networth`), right "Number {place} in India" → Ranks, Richest. Quiet "Take money out" → window: "Yours alone, whatever happens to the company", four rows for `TAKE` (10%, a quarter, half, all) with "§{n}, §{mine} for you" (n = `Math.floor(spare(s) * TAKE[k])`, mine = n × `s.own`), under it "Co-founders get their part too." and "Eight hours of bills stay in the company.", i `dividend`; the sum chosen on the green button "Take §X". Nothing to take: "Eight hours of bills stay in the company. Everything above that can be yours."
     Co-founders: "Your founder decides when money is paid out."
  2. "This week" one row: the thing of the week with its picture, old price struck through, new price, "until Sunday night".
  3. "Yours" (only when there is something): small pictures in a row, tap = its window.
  4. `Pick` "Show" with `KINDS`, then two columns of pictures (`<canvas>` with `paint`, `image-rendering: pixelated`, only loaded when in sight: `IntersectionObserver` as elsewhere or `loading`), name, price, dimmed when too dear. 1024 px and more: three columns.
- **A thing's window**: large picture, `say`, `Pick` "Where" (its cities: sea and islands only `SEA` cities; first the player's own city), eight colour dots (`HUES`, labels), green "Buy for §X" ("§X more to go" quiet when too dear). For a gift: "Your name stays on it." Then "It is yours" (gift: "{city} says thank you"), green "See it in {city}" (India with `state: { city, see: 'me:' + id }`), quiet "Post on startsy".
  Something owned: "See it", "Post on startsy", quiet "Sell for §X" (70% of what it cost; asks once). Gifts can't be sold.
- **Towns** (`pages/India.jsx`, `City.jsx`): `state.see` → `Living find`; in the city's card a `Fold` "Homes, cars and more" with the number: rows "{Mansion}" "of {name}" ("given by {name}" for gifts, "of a member" for guests), a tap goes there in the picture and scrolls up. `useThings(city)` has them.
- **Ranks**: a fifth list "Richest founders" (`/world/rich`): podium of three with their best thing's picture, then place, avatar, name, startup, "§X"; own place on top "You are number {place} of {of}". Guests: `Account`.
- **Visit**: "Net worth §X" and "Owns" with pictures of the first six (`rich`), also when somebody runs no startup now.
- `insights.js` labels: `world_life` "Opened Life", `world_buy` "Bought something", `world_take` "Took money out". Set `data-cta` on the buttons.
`store.js`: `play()` saves soon after `take`, `put`, `buy` and `sell` too (the list with `goal`, `stage`, `ask` ...). `Layout.jsx`: the page `life` gets the picture of the town (`'town'` in the list of scenes).
Look: things in Mumbai and Kochi by day and night, on 360 px and 1280 px; a co-founder buying; a guest buying. Commit: `feat(web): own money, homes, cars, planes, boats and islands, and the richest founders`.

**Looked at (2026-12-27):** Life, the shop, buying, selling, "See it", the list of a town, the richest list and somebody's page, on all five sizes and as a guest. Fixed: "See it" went to the wrong place when the town was built anew, letters in place of faces on the richest list, its picture floated, an empty picture for guests, commas in the big sum on top.

## Step 6. Buy another founder's company (`Deals.jsx`, `pages/Friends.jsx`, `pages/Visit.jsx`)
- Friends → Deals: `Seg` "Partners | Buy a company" (founder only). The list from `/world/firms` (asked once when the tab opens): tile, name, "by {name}", "makes §X an hour", right "§value"; those that can't be paid yet dimmed. `waits`: on top "You offered §X for {name}. They have three days." or "{name} asks for §X" → question.
- Window "Buy {name}" (i `acquisition`): `Figures` "Worth today", "Makes an hour", "You can pay" (`can`); field "Your offer" (starts at its worth, 0.5 to 3 times); "Adds §{gross × 0.35} an hour to your profit. Paid back in {time}." Green "Offer §X". Below: "{first name} can say yes, no, or name another price."
- The owner (`buy`): "{name} wants to buy {startup} for §X" · "Worth §V today. §{own part} would be yours." · co-founders "get their part too" · green "Sell for §X" → asks once more "Sell {startup}? The company is gone, the money is yours." · quiet "Ask for another price" · quiet "No". The buyer (`sell`): "{name} asks for §X. You offered §Y." green "Pay §X", quiet "Another price", "No".
- Letters `buy` and `firm` open by themselves (`store.js`, like the `round` letter): `buy` ends the company and shows `Sold` with `how: 'bought'`: "{by} has bought {name}" "§X, and §Y of it is yours". `firm`: window "{firm} is yours", "+§X an hour", "Post on startsy". Finance → Overview: fold "Companies you own". Store helpers `askFirm(id, price)`, `answerFirm(a, how, price)` like `offerDeal`/`answerDeal`.
- A startup's page: quiet button "Buy this company" when it is in reach (team, smaller than yours). `insights.js`: `world_firm` "Offered to buy a company".
Commit: `feat(web): founders can buy each other's companies`.

**Looked at (2026-12-27):** played with two accounts: offer, another price, paid, the windows on both sides, the posts, Finance, an offer from somebody's page, no. Fixed: the window and the list now say what the company adds for the buyer (they named its profit before salaries, its own page the one after).

## Step 7. Post on startsy, everywhere (`Tell.jsx`, `share.js`, `art/picture.js`, `Layout.jsx` toasts)
One quiet button "Post on startsy" that opens the existing window with a text people can change. Never by itself; guests get `Account`. `saying(s, what)` gets:
stage, deal, city, exit as they are · round "The startsy fund is in: §X for Y% of {name}." · cofounder "{friend} is now a co-founder of {name}." · bought "{by} has bought {name} for §X. On to the next one." · broke "{name} is bankrupt after {n} days. Lesson learned: {the 'Next time' line}. Starting again." ·
thing "Mine now: a {thing} in {city}, paid with what {name} earned." · gift "A {thing} for {city}, from {name}." · firm "{name} has bought {firm}." · badge "New badge in startsy world: {badge}." · top "{name} is number one in {city}." · rich "Number {n} of the richest founders in startsy world."
For a thing or a gift `pictureOf` draws 1080 × 1080: dark card, the large picture whole-number-scaled in the middle, name and city under it. Toasts for badges, number one and the richest list get a small "Post" (`toast(icon, text, what)`). Every window of steps 2 to 6 that celebrates something has the button.
A real thing for the founder: "each and every achievement or each and everything that they buy, there should be an option for them to post it".
Commit: `feat(web): every achievement and every purchase can be posted on startsy`.

**Looked at (2026-12-27):** all 20 kinds of posts with their text and picture, a guest is asked for an account, one post really sent on the test site and seen in the Community. Fixed: the small label on the picture ran into the sign when the name is long.

## Step 8. Does somebody new understand it?
Write a throwaway Playwright script (not committed) at 390 × 780: a guest who only ever does what the screen says next (the goal strip, Dot, the green button) for 20 minutes of playing (one real minute is one hour there; the server doesn't check a guest's game before it is saved, so try Playwright's `page.clock` to go faster, else play in real time). Look at the pictures of the first ten minutes in one sheet. Every moment without a clear next step, or longer than about a minute with nothing sensible to do,
gets fixed with a word or an order, not with more screens. Check first: "First customers" for packaging, skilling, freight and cabs (up to four minutes of waiting measured): if it is long, let Dot say what to save for. Then the leftovers in the cities: (1) the deal window says, when their city isn't yours and the S Tax number is there, "They are at home in {city}. While the deal runs, your branch there costs half.";
(2) on a phone the camera of a town aims at its most valuable building including the sign, and dragging never ends with only water in sight; (3) look at: partner's way with a running deal, guest, co-founder, missing S Tax number, `/world/india` at 844 × 390 and 768 × 1024, reduced motion.
Commit: `fix(web): clearer first minutes in startsy world`.

---

**Looked at (2026-12-27):** guests who only follow the screen (cloud kitchen for 20 minutes, packaging and freight for 12): first hire within a minute, always a next step. The stretch to net profit 3,000 takes 9 to 12 minutes, that is the balance of the numbers and stays. Fixed: in the first minute the pages below did nothing for a newcomer; the green button is the one the goal asks for; the S Tax number shows its price. Seen: a deal from offer to handshake, partner's way with a running deal, guest, co-founder, no S Tax number, India at 844 × 390 and 768 × 1024, reduced motion, an old game.

**Part A is finished (2026-12-27).** Next: step 8b, then part B.

## Step 8b. Payouts together, only earned money, and who removes a co-founder (founder, 2026-12-27, before the release)
Their words: "there should be a switch in admin where any of the co-founder can click to transfer it into their personal account, when they click on it it sends an approval request to the other cofounders, when everyone accepts, according to the share in the company the money will be transferred" · "to remove a co-founder, only the founder who has the highest equity can take that decision" · "The amount which can be transferred be only the amount the company is earning in its kitty".
**A. Only earned money** (`engine.js`): `s.outside` = how much of the cash did not come from sales. It grows with money from the fund, a loan, own money put in (also at the start) and levels sold back (`less`: else fund money becomes profit by buying and selling). Whatever is spent or lost uses it up first (never below 0), paying back a loan too. `payable(s)` = what is above eight hours of bills (`spare`), but at most `cash - outside`. `take` pays from `payable`, not from `spare`. Old and running games without the field: the sum of their rounds plus open loans, at most the cash. The browser and the server must agree on it (`mark`).
**B. Together** (`services/world/crew.js`, `routes/world.js`): no co-founder: `take` works at once, as now. With co-founders `take` from a browser is refused; the founder or any co-founder asks for a sum (at most `payable`), one request at a time, kept with the startup's record so that a restart keeps it. Whoever asks has said yes. Everybody else (the founder too, if a co-founder asked) says yes or no. One no ends it. No answer for 24 real hours ends it. Somebody joining, leaving or being removed ends it. The sum is set aside for as long (founder, 2026-12-27, asked whether the game should do that while the co-founders answer: "yes keep it for 1 real world day"; `hold`, `free` and `take` in `engine.js`, `s.held`): it leaves the cash at once, so no bill, level or department head that buys by itself can spend it, and a payout can push a weak company below zero. When the last one says yes the server pays exactly that sum, to each by their part (`shareOut`). Whenever a request ends without being paid, all of it goes back as earned money. A company that is sold or goes bankrupt meanwhile gets it back first and is settled as usual. The startsy fund and former co-founders get their part too, but have no vote. Two last answers at the same moment pay once.
**C. Removing**: only whoever has the highest part (the agreed one, `crew[h][2]`; the founder's `own`) removes a co-founder; equal parts: the founder. A co-founder with the highest part removes other co-founders, never the founder, because the startup belongs to the founder's account. Leaving by oneself stays. What somebody has earned they keep, as now. Checked on the server, and in the screen the button only shows for whoever may.
**Screens**: Admin -> Team, card "Pay out" for everybody who runs the startup: "You can pay out §X" (small i: "What the company has earned itself. Money from the startsy fund, loans and money put in stay in the company, and so do eight hours of bills."), window with the sum (a quarter, half, all, or a number), under it who gets how much, green "Ask everyone" (alone: "Pay out §X"). Waiting: "§X for everybody. Waiting for {names}." and a quiet "Take it back" for whoever asked. The others get a question like the other ones, and a notice: "{name} wants to pay out §X. You would get §Y." green "Yes, pay out", quiet "No". Afterwards everybody reads "§Y is on your own account", "{name} said no" or "Nobody answered in time". `Life`: "Take money out" opens the same window; the line "Your founder decides when money is paid out" goes.
**Tests**: engine: fund money, loans, money put in and levels sold back can't be paid out, earned money can; an old game. Server: one yes missing pays nothing, all yes pays each their part once, a no, 24 hours, more than `payable`, money set aside can't be spent, is paid in full once or comes back (also after a restart, a sale, a bankruptcy), `take` refused with co-founders, a stranger; who may remove whom, with equal parts and a co-founder on top.
Commits: `feat(web): only what a company has earned can be paid out` · `feat(web): payouts need the yes of every co-founder; the highest part removes`. Current players keep everything.

---

# Part B: test and tidy up

## Step 9. Tests
- `web-backend/`: `node --test tests/world-engine.test.mjs`, `tests/world.test.mjs`, `tests/away-world.test.mjs`, `tests/speed.test.mjs`, then the rest of `npm test`, two files at a time (the PC has little free memory).
- `website/tests/e2e.mjs`: around line 640 the test "Hire a real builder" and the words "Marketing head" are old. New, each on phone and desktop: hiring, letting go and hiring again; inviting a co-founder with a counter-number; asking the fund and the owner's answer in Admin; below zero → "Where the money goes" → bankrupt → start again; buying a car and finding it in the city; offering for a company and selling it; posting a purchase.
  Run it alone (ports 5320, 5321, 4173), phone and desktop one after the other: `node --test --test-force-exit --test-name-pattern="^phone:" tests/e2e.mjs`.
- By eye with `look.mjs`: every page of the game and Admin → World at 320x568, 360x640, 390x780, 768x1024, 1280x800, 1440x900, 844x390, as founder, co-founder, guest, somebody without a startup, and an old player (`/world-old`, three games: nothing they had may be missing, only the team is gone, and the window "The game got harder" comes once).
- Nothing new for the server: count requests in the browser during two minutes of tapping, zooming and buying: a sync about every 28 seconds, a town at most once in two minutes, `rich` and `firms` only when opened. Memory of an open town for four minutes stays level (once a saw-tooth of 17 to 20 MB was measured).
- `scripts/world-demo.mjs` and `scripts/world-load.mjs` still run (a short local run, never against the live site).
- Full build: `export MSYS2_ENV_CONV_EXCL='*'; bash build-with-admin.sh` in `website/`.
Fix what is found, one small commit each.

## Step 10. Clean code and README (founder: "clean the code and readme on github")
Dead code: old investors, applicants, salaries, traits, styles and icons nobody uses, the old quiz (`routes/game.js`, `config/game.js`; but `nameAllowed` is used by `routes/world.js`, and account deletion clears its names; the live Android app 1.1.0 must not need it: check `frontend/` on `development-app`). `README.md`: short, plain, with startsy world, `docs/WORLD.md`, the game's folders and Admin → World, Links, Emails; same text on both development branches.
GitHub's front page shows the README of `production-app`: that needs a release of its own (a README alone builds no APK).

## Step 11. Documents
- `docs/WORLD.md`: the header and "In one line", the first ten minutes, the table of stages (IPO: sixth product 65, worth 5,00,000 crore) and how long it takes (below), hiring by luck, co-founders, the harder rules and bankruptcy, while you are away, the fund, buying companies, own money and Life, posting, the control room; part 2 "Where things are": `since.js` (goes in February 2027), `fund.js`, `deals.js`, `life.js`, `services/world/firms.js`, `art/life.js`, `scripts/life-art/` (draw the pictures again: `node scripts/life-art.mjs`), addresses, left out.
- `CLAUDE.md` on both development branches, the same text: section 4, section 6 (side doors `cash=`, `/world-old`; `look.mjs`), section 9 (the game), section 10 (all decisions of 2026-12-26 and 27, also "the clock stays: one real minute is one hour of the game"), section 13; without this plan.
- `web-backend/src/services/email/world.js`: `NEWS` gets a line for co-founders, the startsy fund, own money and buying companies, dated with the release day; its first entry says "Find a co-founder" now. `insights.js`: words of `world_hire`, `world_job`, `world_leave`.
- Measured with `scripts/world-pace.mjs`: three looks of eight minutes a day: Angel after 16 to 40 minutes of playing, Series B 49 to 73 minutes (day 2), Unicorn day 4 to 5, IPO stage day 12 to 14; non-stop: IPO stage day 8 to 10. Somebody who taps everything without reading is bankrupt after 20 to 70 minutes; before, they were in profit nearly always.

## Step 12. Tell the founder and ask for the release
Plain English, short: what is new; what current players keep and lose (everything stays, the team is let go once, startsy pays the search this once, real builders are free again); a company can be sold any day; without an Operations executive the doors are closed while away; a stage's goal counts from the request to the fund on, and the fund now needs an answer from the founder every day or two; the town's memory leak is fixed (live it still loses about 360 MB an hour of open game);
whoever plays in the very minute of the release may lose half a minute; the README on GitHub's front page needs a release into `production-app`. Left out on purpose: parties, a metro line, buying startups the game runs, putting own money in except to save the company, ready-made chat lines. Then one question: release startsy world now?
Release only after a clear yes, by CLAUDE.md section 5.

## Risks to keep in mind
- Never write a script against the live database: old games are converted when they are opened (`since.js`).
- A stopped server between paying a dividend and saving could pay it twice; a buyer's cash can dip below zero if they spend it in the half minute before the letter arrives. Both are game money and accepted.
- `mark(s)` compares browser and server: a rule must never depend on real time, on `Math.random` or on something only one side knows.
