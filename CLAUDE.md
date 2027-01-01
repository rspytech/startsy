# CLAUDE.md: the one guide to startsy

The owner is a non-technical founder. Explain everything in plain English.

This is the only document about the project: startsy, startsy world, how things run, what was decided and what is open. `README.md` is the
short public front page. No other handoffs, logs or plans: change this file instead ("Current state" and "Open items" with every release),
and keep it the same on `development-app` and `development-web`. Older detail is in git history (`git log -- CLAUDE.md docs/`).

---

## 1. HARD RULES (never break these)

1. Never commit, merge, rebase, push, force-push, delete or rename anything on the production
   branches (`production-app`, `production-web`, and anything Render, Expo or GitHub Pages publishes
   from), nor on any branch of Anshgala333/Startsy or rspytech/Startsy-Production_Frontend,
   until the founder explicitly says so.
2. Every commit goes on `development-app` (app and server) or `development-web` (website and admin
   panel) only. Before every commit, run `git branch --show-current` and confirm it is one of them.
3. Push only `development-app` and `development-web` to origin. Never push any other branch or tag,
   and never use `--force`. (Founder-approved exceptions: 2026-11-10 created `production/frontend`;
   2026-12-01 created `production/website`; 2026-12-02 created the four current branches and deleted
   all the others; release branches pushed once per approved release. These used `--no-verify` because
   the local hooks block them.)
4. Never connect to or run anything against the production database. Never print, move
   or commit secrets (keys, passwords, database links). Refer to them by variable name only.
5. If anything is unclear or risky, stop and ask the founder.

Also:
- Never open a PR or merge anything unless the founder asks. A release is a Pull Request from a development
  branch into its production branch, merged only with the founder's OK.
- Never run `eas build`, `eas update` or publish anything without the founder's OK.
- Never type passwords, one-time codes or keys for the founder; the founder pastes secrets into Render/Brevo.
- **Test things yourself** (emulator, browser pane, test servers). Do not ask the founder to test.
- **Keep the old startsy.in look** (the animated entry page and its cards). Plug new features into it.
- The founder declined a separate test database (2026-11-29): do not keep suggesting one, and avoid
  changing real data unasked.

Local git hooks in `.githooks/` enforce rules 2 and 3. Enable them once per clone with:
`git config core.hooksPath .githooks`

---

## 2. What startsy is

A network for India's first-time founders and the people who join them. Everybody is a **founder** or a **builder**, never both, and can
switch in Settings.

| Product | Code | Runs on |
|---|---|---|
| **Website** startsy.in, with the game **startsy world** at `/world` | `website/` (React 19, Vite, Tailwind v4) | GitHub Pages |
| **Android app** (APK), the member area without the game | `frontend/` (React Native, Expo) | phones |
| **Server** for both | `web-backend/` (Node, Express, Mongoose, Socket.IO) | Render `startsy-web` (Singapore, free plan), https://startsy-web.onrender.com |
| **Database**, one for both, so one login works in both | `startsy_web` | MongoDB Atlas, RspyCluster (rspymedia's Org, Mumbai, free) |

Also used: Cloudinary (uploads), Brevo (code emails), a Gmail script (summary emails), Expo's push service.

**What members can do:** a Community feed (posts with photos, questions also anonymous, articles, topics, upvotes, comments, Following filter,
pinned posts, "Waiting for a reply"), profiles, follow, block and report, instant chat (one-to-one between people who follow each other,
groups up to 50), HQ for a startup's team, a Search page with the levels game, notifications, a public blog, and startsy world.
Not to promote yet: notification emails (built, switched off) and the Android download button (hidden).

---

## 3. Branches and hosting

Repo **rspytech/startsy** (public: free GitHub Pages needs it). Four branches, nothing else:

| Branch | Folders | What publishes from it |
|---|---|---|
| `production-app` (default) | `frontend/` | Expo builds an APK on every push that changes `frontend/` (`frontend/.eas/workflows/build-apk.yml`). Merging an approved release there **is** the build OK |
| `development-app` | `frontend/` | nothing |
| `production-web` | `website/`, `web-backend/` | GitHub Pages publishes startsy.in (`.github/workflows/website-pages.yml`); Render redeploys `web-backend/` (health check `/web/v1/health`) |
| `development-web` | `website/`, `web-backend/` | nothing |

- **On the founder's PC:** `C:\Users\rajas\OneDrive\Desktop\startsy` is on `development-app`, its folder `.wt-web` on `development-web`.
- **gh is not signed in:** PRs are opened and merged in the browser pane, where the founder is signed in to GitHub.
- **DNS (GoDaddy):** `startsy.in` A records 185.199.108-111.153, `www` CNAME `rspytech.github.io`, Brevo's TXT and DKIM records.
- **Branches from before 2026-12-02** are in `C:\Users\rajas\OneDrive\Desktop\startsy-github-backup-2026-12-02.bundle`.
- **Retired 2026-12-16:** the old app, its server (`backend/`, Render `startsy`, suspended), its admin panel. Code: `git show e6ba615:backend/...`.
  The old database `startsy` is kept for now.

---

## 4. Current state

As of **2027-01-02**. What exactly is live: `git log -1 origin/production-web`, `git log -1 origin/production-app`, and `/web/v1/health` for the server.

| What | Live | Only on a development branch |
|---|---|---|
| Website and server | PR #57 (2027-01-02; the server is unchanged since #56): startsy world with 13 attractions across India where one's own money earns (section 8, "Attractions") | nothing |
| Android app | version 1.1.0 (PR #35, 2026-12-21, APK build 20ff9bbc) | founder or builder, never both, at sign-up and in Settings. Look at it on the emulator before the next APK; until then the app's second tick gets "Pick one" |

Releases so far (the full list with descriptions: the closed pull requests on GitHub):

| When | What |
|---|---|
| Dec 3 to 6 | The new website with its own server and accounts (#8), chat (#12), HQ (#14) |
| Dec 10 to 12 | Visit counter and Insights (#16), login hardening (#17) |
| Dec 16 | One server for app and website (#21), the new Android app (#22) |
| Dec 17 to 20 | Dot (#25), admin controls, links, feedback, summary email (#29) |
| Dec 21 | Speed work, Search and the levels game (#34), app 1.1.0 (#35) |
| Dec 24 to 25 | Phone widget totals (#36), profile reminders (#37), startsy world (#38), 100 players on the free plan (#39) |
| Dec 26 to 27 | startsy world made anew (#40), every screen size (#41), broken pages (#42), the last sign-up step (#43) |
| Dec 28 | The harder startsy world, the shorter sign-up (#44); clearer funding with counter offers, the revenue of cities, how hard decisions are (#46); results in one sum, buying back parts, bankrupt by how far below zero (#47); "Buy a company" on the Finance page (#48); several companies for one founder, notes in offers, money that was not earned stays with the companies (#49); co-founders agree before a company is bought or sold to another founder (#50) |
| Dec 29 | An offer for a company can be cancelled, and another one made (#51) |
| Dec 30 | Deals anew: a share of every sale (#52) |
| Dec 31 | Life shown in the living city with 73 things to buy, presents, companies bought with one's own money, taxes, zooming in the town (#53); towns grow, everybody's homes and cars in the street and on the map of India with their owner's username (#54); 33 more cars and all cars realistic, usernames only after a tap, every company of a founder shows, licences of bought companies (#55) |
| Jan 2 | 13 attractions across India: race track, cricket and football stadiums, zoo, casinos, film studio, spaceport, treasure dives, diamond house, snake boats, mountain rally, art auction, names on the stadiums (#56); off the map of India, each a large pixel district of its city (#57) |

Rollback tags are only on the founder's PC: `git tag -l 'pre-*'`.

---

## 5. Releasing

**Website and server (`development-web` to `production-web`):**
1. On the exact code: `npm test` in `web-backend/`, `npm run lint`, `npm run test:e2e` and the full build (`bash build-with-admin.sh`; in Git Bash
   first `export MSYS2_ENV_CONV_EXCL='*'`) in `website/`.
2. A local rollback tag on `origin/production-web` (`pre-<topic>-<date>-web`), never pushed.
3. Open the PR in the browser pane, merge only on the founder's OK, then fast-forward `development-web` to the merge. For a part of the work:
   `release/web-<date>` from `origin/production-web` with just those commits, push once, PR, merge back, delete the branch.
4. Live checks without making accounts: `/web/v1/health` shows the new commit (when `web-backend/` changed), pages answer 200, the new
   files are served, no console errors.
5. Update section 4.

**App:** `release/frontend-<date>` from `origin/production-app`, take `frontend/` from `development-app`, push once with the founder's OK
(`--no-verify`), PR. Release what it needs from the server first. The merge starts the APK build (one of the Expo plan's monthly
builds). Raise `version` in `app.json` each time, then put the version and an APK link that lasts into Admin, App.
**Expo:** account `rspytechs-team` (owner `rspytech`), project `@rspytechs-team/startsy`, package `com.rspytech.startsy`.

**Undo:** revert the PR on GitHub with the founder's OK.

---

## 6. Running things on the founder's PC

### Website and server (made-up data, never the live database)
```
cd web-backend && npm install && node scripts/test-server.mjs     # http://localhost:5300, in-memory database
                                                                  # email codes at http://localhost:5301/code?email=...
cd website && npm install && VITE_API_URL=http://localhost:5300 npm run dev    # http://localhost:5173
```
- Test accounts (password `Test@12345`): `founder0@example.com` … `founder9@`, `builder0@` … `builder9@`, and
  `rajaschaudhari9@gmail.com` (admin, test copy only).
- `DEMO=1` (set for `r1-web-api` in the main checkout's `.claude/launch.json`) adds 40 made-up demo members and 60 days
  of made-up visits, so Admin → Insights has something to show on a PC. The automated tests leave it off.
- Checks: `npm test` in `web-backend/` (each file starts its own server and database, so files may run side by
  side), `npm run lint` and `npm run test:e2e` in `website/` (browser tests, phone 360 px and desktop 1280 px, start their own
  test server; `node --test --test-name-pattern="^phone:" tests/e2e.mjs` runs a part). Lint also fails when a page uses a part it
  never imports (`startsy/jsx-known` in `eslint.config.js`): the build does not notice that, the visitor would.
- Test server side doors (port 5301): `/code?email=`, `/pushes`, `/forget` (empties the short-term memory: everybody arrives for the
  first time), and for startsy world `/world-play?email=&biz=&city=&days=&who=casual&name=` (gives somebody a startup that has been
  played for so many days), `/world-older?email=&seconds=` (pretends a startup was opened that much earlier; `&gone=1` also that nobody has
  played it since), `/world-crew?email=&crew=&h=&part=` (makes somebody a co-founder of that startup), `/world-purse?email=&sum=` (so much on their own account), `/world-outside?email=&sum=` (so much of the bank was not earned), `/world-things?email=&list=villa:mumbai,sport:pune&hue=` (this is what they own), `/world-team?email=&id=track&hours=` (so many hours have gone by for their team), `/world-deals?email=` (the notice of their ended deals is over), `/world-restart` (saves the games and forgets them, like a restart; `?crash=1` without saving).
- A test server that is killed leaves its made-up database behind (`mongo-mem-…` in the temp folder, 300 MB each). The next one
  deletes those whose server is gone. By 2026-12-25 there were 788 of them and the disk was full, hence this rule: keep it.
- The test server returns the same placeholder URL for every upload, so lists of images need index-based React keys.
- `VITE_API_URL` empty means `https://startsy-web.onrender.com`. The page's CSP (added in `vite.config.js`) only allows
  that server, including its `wss://` address.

### App (`frontend/`)
- No phone needed: the **Android emulator** `Pixel_8a_API_35` with Expo Go 58 is set up; start it with `-gpu angle_indirect`;
  if Expo Go sticks on "Downloading 100%", retry.
- The new app talks to the website's server. To test on a PC without touching real data, start the website's test
  server first (section 6, "Website and server"), then (PowerShell, in `frontend/`):
  `$env:REACT_NATIVE_PACKAGER_HOSTNAME='<PC Wi-Fi IP>'; $env:EXPO_NO_TYPESCRIPT_SETUP='1'; $env:EXPO_PUBLIC_WEB_API_URL='http://<PC Wi-Fi IP>:5300'; npx expo start --offline --clear`.
  Without `EXPO_PUBLIC_WEB_API_URL` the app uses the live website server (`https://startsy-web.onrender.com`).
  Check the Wi-Fi IP first (`Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi'`): it flips between
  `192.168.29.114` and `.132`; a stale one gives an endless loading screen. `--offline` avoids an Expo login prompt.
  Test accounts are the website's (`founder0@example.com` ... with `Test@12345`); codes at `http://<PC>:5301/code?email=`.
- Phone checks need the **Expo Go that matches the SDK** (58 = the Play Store version).
- Expected harmless messages in Expo Go: notification-channel errors and SafeAreaView warnings.
- Inside Expo Go, Android shrinks the whole app when the keyboard opens; a real APK may draw the keyboard over the
  app instead. `useKeyboardSpace` in `src/components/ui.js` handles both (it measures the app's outer frame).
- Claude's sandbox cannot reach the PC's Wi-Fi address: test that address with the sandbox off.

---

## 7. The Android app (`frontend/`)

A screen-by-screen copy of the website's member area with the same server calls, words and colours (founder, 2026-12-15). Each file's first
comment names the website file it copies. Not in it: the landing page, blog, admin and startsy world.

- `index.js`, `src/App.js` (fonts, sign-in state, screens), `src/screens/` (`hq/` inside), `src/components/`, `src/lib/` (`api`, `auth`, `live`, `push`,
  `saved`, `update`, `theme`). Tabs: Home, Search, Messages, Notifications, Profile; Settings by the gear.
- It opens at once with the last feed kept on the phone; no internet signs nobody out. The refresh token is in the phone's secure storage.
- **Update popup:** when Admin, App names a newer version, members see Download / Later. The same entry shows the website's download button.
- **Phone notifications** need a real APK and a Firebase (FCM V1) key in Expo (section 13).
- `EXPO_PUBLIC_USE_RN_FETCH=1` in `.env` and `eas.json`: without it every photo upload fails. Do not remove.
- Many package versions are pinned on purpose; cloud builds use npm 10 (`npm ci --dry-run`). `expo prebuild` hangs on this PC; a full bundle:
  `npx expo export --platform android`.

---

## 8. startsy world, the game

**In one line:** open one of 25 businesses in one of 52 cities of India, serve the first customers by hand, and grow it to the S Exchange. It
goes on while you are away, it can go bankrupt, and it goes better with a real person from startsy as a co-founder.

It is an idle game in a web app of its own (`/world`), with five pages: World (Town, India, Ranks, Life), Product, Marketing, Finance, Admin. One second is a
minute, one minute an hour, a day 24 minutes. Money is S bills (`§` in the code). Every business word has a small i. Dot names the next goal
and explains each page once. Visitors can play at once and make an account later; "Play" on the front page goes through sign-up.

**Where startsy shows it:** a card on Home, the startup on every profile, a scene on `/`, notices (`world_…`), posts with a pixel picture, the
summary email, Insights. Deleting an account deletes its startup.

### The rules

#### Ten stages

Everything on the shelves is open from the first day; a stage is a list of goals and a reward. A round's goal counts once the request is
with the startsy fund.

| Stage | Its goals |
|---|---|
| 1 Day one | Serve 10 people by hand, first product to level 5, hire an Operations executive |
| 2 First customers | Posters to level 5, first product to level 10, start the second one, 3,000 of net profit an hour |
| 3 Product-market fit | 3.3 stars, first product to level 25, register the company, 12,000 an hour |
| 4 Angel round | Hire a Marketing executive, third product, the Angel round, 60,000 an hour |
| 5 Seed round | S Tax number, second city, 3.7 stars, the Seed round |
| 6 Series A | Fourth product, your own licence, 5 cities, Series A |
| 7 Series B | Fifth product, 9 cities, 4.1 stars, Series B |
| 8 Unicorn | Cricket sponsorship, 13 cities, Series C, be worth 8,500 crore |
| 9 Decacorn | Sixth product, S 9001 certificate, 17 cities, be worth 85,000 crore |
| 10 IPO | Sixth product to level 65, 4.7 stars, S Exchange approval, be worth 5,00,000 crore, then ring the bell |

Measured with simulated players (`scripts/world-pace.mjs`): with three looks of eight minutes a day the Angel round comes after 16 to 40 minutes of
playing, the IPO stage on day 12 to 14. Whoever buys everything without reading and does nothing about it is bankrupt 40 to 80 minutes after going below zero (longer while they keep serving by hand).

#### The 25 businesses

Each has six products, from something one person can do alone to something nobody expects. All share the same numbers.

| Layer and way to play | Businesses (first … last product) |
|---|---|
| 1 Infra, energy and deeptech: **The Kingmaker** (slower start, stronger later) | Rooftop solar (lanterns for a night … panels in space), Semiconductors (blinking badges … your chip factory, by the hour), Indian-language AI (wake-up calls … your own language model), SpaceTech (water rockets … seats to space), Precision AgriTech (field photos … vertical farms), Eco-friendly packaging (leaf plates … wrappers you can eat) |
| 2 Rails for everybody: **The Kingmaker** | Smart freight (parcels by scooter … cargo balloons), EV charging (phones charged at the tea stall … roads that charge you), Digital payments (stickers to scan … pay with a smile), Cybersecurity (scam calls blocked … a vault nobody can open), Creator studio (reels for shops … a film city), Job-linked skilling (a skill in ten minutes … your own skills university) |
| 3 Daily habits: **The Hustler** (faster start; costs and trouble are felt more) | 10-minute quick commerce (milk and bread … drone drops), Cloud kitchen (cutting chai … robot kitchens), 15-minute home services (small repairs … robot butlers), Electric mobility (shared rickshaws … air taxis), Healthy snacks (roasted makhana … snack printers), Pet care (a bath and a brush … cat translators), Refurbished electronics (screens fixed … the twenty-year phone) |
| 4 Lifestyle, health and culture: **The Brand Builder** (the rating counts more, marketing costs more) | D2C sneakers (sneaker cleaning … mushroom-leather shoes), Clinical skincare (sunscreen sachets … cream made for you), At-home diagnostics (pressure and sugar checks … the toilet that knows), Mental wellness (ten quiet minutes … nap hotels), Boutique fitness (morning bootcamps … gyms in the metro), Live events (open-mic tickets … hologram shows) |

#### What decides how it goes

- **Who comes** (marketing): eight channels, from posters to cricket sponsorship. Each speaks to one kind of customer: price first,
  compare first, trend first, trust first. 52 cities, each with its own mix.
- **How many you can serve** (product): six products with levels; the output doubles at level 25, 50, 100, 200 and so on.
- **Your cities** (World -> India): what each brings an hour, revenue and customers. From the second city on one can grow in each, five steps: the home
  city gets a tenth bigger, a branch by half, with a team that serves them. A step costs 300 hours of the gross profit it adds, each further one in
  the same city four times more (`GROWS` in `numbers.js`). A franchise is bought back first.
- **What is left** (finance): revenue, minus COGS (what making it costs), minus salaries, rent, marketing and the loan. Six price
  steps, from Penetration to Luxury.
- **How they like it:** the rating makes people come and come back. Improvements, a Product executive and a fair price lift it, issues
  pull it down.
- **Sixteen improvements, seven papers, a bigger office:** each once, each with its reason in plain words.

**The supply web.** What a product costs to make follows ten commodities (milk and tea, power and gas, freight and fuel, packaging and
paper …). Packaging, power, freight and payments can be made by players: in a city where nobody makes one it costs 15% more, and the
city's page says so.

#### Your team

Five departments: Operations, Marketing, Finance, Product and Customer care, one person each.

- **Hiring is luck.** Whoever comes has three skills from 1 to 5: the craft of the job, a cool head (fewer issues) and how fast they learn
  (cheaper training). Most are a 2, 3 or 4; a 1 or a 5 is rare. They can be kept, trained or let go.
- **Letting go costs** 24 hours of their salary, and the next search costs money again. The next one starts a level lower.
- **Without an Operations executive the doors are closed while you are away.**
- **Buying by themselves** (Operations and Marketing, from level 15, a switch): half of the net profit at most, never money that came all at once, and eight hours of bills
  always stay in the bank. Their window lists what they bought.

#### Competition

Startups with the same business in the same city share its customers, and the better one gets more of them.

- **What decides** is what a customer notices, never how big somebody is: the price, the rating, how much of the gross profit goes into
  marketing, and how many of those who come are served.
- **How much:** two who are equally good each keep 65% of what one would have alone (two shops also bring more people into the street).
  A clear winner can get up to 1.3 times as many as alone, and nobody ever loses more than half of a city.
- **When:** not on the first two stages. It begins with a third at Product-market fit and counts in full from the Seed round on. A startup
  nobody has played for three days takes nobody's customers. The game's own startups take part too.
- **Where one sees it:** Marketing -> Customers shows the share in every city; a tap compares the two side by side and says what would help
  most. The map says who does the same before one opens there. A notice comes when somebody arrives next door or takes the lead, once a day at
  most.
- So a smaller city, or a business that is missing somewhere, is a real choice.

#### Co-founders

- **Finding one:** Admin -> Team -> "Find a co-founder" lists the members of startsy, founders and builders alike, with their skills. The
  founder picks a department and a part of the company (0.1 to 99%; the game suggests none). The other says yes, no, or names another
  number, and so back and forth until one of them says yes or no. No salary.
- **Vesting:** the part is earned over 12 months of the game (six days of playing together). Whoever leaves keeps what they
  have earned until then; the rest goes back.
- **Together:** from then on both play the same startup and see each other's moves at once. A real person is better than the usual hire.
  Everybody may serve, repair, catch presents and answer surprises; what costs money belongs to the department. Raising money, deals,
  selling and closing stay with the founder.
- **Removing:** only whoever owns the highest part removes a co-founder (with equal parts, the founder), and only by paying them from their own account what the
  part they have earned is worth (the highest worth of the last days counts, below). The other has to go then; without the money nobody goes. What was not earned yet goes back to the founder. The founder can never be removed.
- **Buying back:** Finance -> "Who owns it". The founder offers their own money for a part of the startsy fund, a co-founder or somebody who has left. The other
  says yes, no, or names other numbers, and so back and forth (`stakes.js`; the fund's in Admin -> World -> Fund). The money goes to the seller's own account.
- **One startup at a time.** Who joins has no startup of their own as long: an earlier one sleeps (off the map, out of the competition,
  nothing is lost) and goes on where it stopped once they leave.

#### Money

- **All investment comes from the startsy fund,** and a real person (the owner of startsy) reads every request. The founder types in
  the money and the part (0.1 to 100%, all of it sells the company), says what it is for, and shows one to three slides of the startup's own numbers. A tenth of the money lands
  in the bank, the rest goes into product or marketing; the form says both sums. The answer:
  yes, no (with a note) or a counter offer, which may be to buy all of it. The founder takes it, says no, or answers with numbers of their own, and so back
  and forth (`talk` in the record) until one says yes or no; both sides see what was named before. No answer in three days: a small present, and they can ask again.
- **A loan** from S Bank, paid back with a fee.

#### Bankruptcy

- Every bill is high enough that a badly run company loses money. The top of every page says so, and "Where the money goes" names up to
  four leaks with one button each.
- **Too far below zero is bankrupt:** by a tenth of what the company is worth, or eight hours of its bills if that is more (`brinkOf`). The warning names the sum.
  What it was worth when it went below zero counts too, so a sudden fall in worth ruins nobody. S Bank closes the account and the company is sold for
  40% of its worth; the game says what went wrong and what to do differently next time. Then a new start.
- Selling by yourself while below zero brings 30% less. Nobody goes further below zero while they are away.

#### Money of your own

- **Paying out:** only what the company has earned itself (never money from the fund, loans or money put in), and eight hours of bills
  stay in the company. Each gets their part. With co-founders, one of them asks, everybody else has to say yes within a day, and one no
  ends it; the sum is set aside meanwhile.
- **Life** (World -> Life): 106 things in 11 groups (on wheels, everyday cars, luxury cars, ultra luxury, homes, places, in the air, on the water, islands, for a city, landmarks), bought with one's own money. They
  stand in the cities for everybody to see, in the living city, in the street of every startup there (`art/street.js`: up to five homes and three cars, one's own first, then the dearest), and
  on the map of India (the dearest thing of each city). Whose it is shows only after a tap on it: `@username` pops up above, and a tap on that visits them (founder, 2026-12-31; `tags` in `art/owned.js`, `Dots.jsx`; for members). The page Life shows one's own, one after the other.
  The 33 cars (15 everyday, 13 luxury, 5 ultra luxury) have the lines of well-known real cars, names of our own and never a badge or a logo. They and the eight older cars look like photographs (founder, 2026-12-31): `scripts/life-art/cars.mjs` describes each, `studio.mjs` and `studio.glsl` photograph it on the graphics card (about half a minute a car); everything else is still built of small blocks (`voxel.mjs`). One thing can be the "dream" to save for (kept in the browser). A weekly thing at a lower price; something owned sells again for 70%. At most 120 things.
- **Presents** (founder, 2026-12-31): anything bought, except a gift for a city, can be given to another member, from the shop, from one's own things or on their page; ten a day. It waits in their inbox, says who it is from,
  and can't be sold or given on, nor does it count for net worth. What can't be delivered comes back (`presents.js`). Whoever has no startup sees it where one opens a startup.
- **Companies with one's own money** (founder, 2026-12-31): the window to buy one asks whose money. Bought with one's own, it belongs to the buyer alone, and only the seller's co-founders are asked.
- **Net worth** and the list of the richest founders. One's own money can be put back to save the company from going under.

#### Attractions

Founder, 2027-01-01: places of India where money of one's own earns like a billionaire's. Each has whole blocks of its city (below, "In the city"), a card in Life and a page of its own (`/world/place/<id>`).
Who owns what shows in the season's table, on the founder's page and in net worth. One after the other, each finished before the next:

| Place | State |
|---|---|
| Race track, Shillong: 11 racing teams in the colours of the real ones, names of our own | built |
| Cricket stadium, Mumbai (10 teams), and football stadium, Guwahati (10 clubs), in the colours of real ones, names of our own (`matches.js`, `Duel.jsx`) | built |
| Zoo, Gangtok: 11 kinds of animals, all of them walk in the one zoo | built |
| Casinos, Goa: 6 houses on one evening beach (`houses.js`, `Night.jsx`). One owns the house and runs its nights; nobody places a bet, and no text may speak of it | built |
| Film studio, Hyderabad: pay for a film, pick its kind (the clue says what people want), five hours later it is a record, a hit, or a flop | built |
| Spaceport, Thiruvananthapuram: a satellite gets there or falls into the sea (insurance pays a part), then it pays rent for 30 days; worn out it makes room for another (8 at most) | built |
| Treasure dives, Visakhapatnam: a ship is gone for three hours and comes back with something to keep or to sell | built |
| Diamond house, Surat: buy a rough stone, pick the cut, sell it or keep it | built |
| Snake boats, Kochi (8 crews), and mountain rally, Leh (8 teams): a race for all at once, like the race track (`races.js`) | built |
| Art auction, Kolkata: 16 pieces, each there once (`art.js`, `Auction.jsx`) | built |
| A company's name on the race track or a stadium for seven days, on its page and on its gate in the city (`art.js`) | built |

**A team** (rules and every number in `venues.js`): one for each founder and sport, one owner for each team. Five parts to train. A match is four parts with a decision between them; the clue is in the question.
Three matches in a row, then one every four hours. Prize money comes from the game, never from another player. Good results lift the form, and form decides whether a day pays or costs; what comes in waits for a week. Training, a match and a sale
settle what came in until then first, at the worth and form of that time (`due`): keep it so.
A season is a week, Monday to Sunday, and its winner gets 8% of the team's worth. Selling brings 80% back. After two weeks without a visit it is sold and the owner gets the money.
**A collection** (`sights.js`, `Sight.jsx`; the zoo is the first): up to 24 animals, each named. One brings 5% of its price a real day times its care, which falls by half in two and a half days and is full again after feeding. The first two of a kind bring
the full amount, a third half. Two of a kind that feel well have a young one after three days. Selling brings 80% back.
**The auction:** the hammer falls at nine in the morning and nine in the evening. A bid is paid at once and comes back at once when another founder bids 5% more. A collector of the game bids too, up to a price nobody knows, but not in the last hour; behind
the collector one's money stays until the hammer, and a higher bid costs only the difference. At most three pieces for each
founder; one earns 4% of its worth a real day and brings 75% when sold, and then it can come up again. The money goes to the house, never to another player.
**Only the server decides** (`services/world/venues.js`, the field `venues` of a record): a browser gets the question, never the seed or what an answer brings. Whoever has a startup pays and is paid by a letter (`venue`) that opens by itself.
**In the city** (founder, 2027-01-02: not on the map of India; pixels like the town, in true proportion, in a corner of the city, and no sea in the middle of it): `art/districts.js` draws each in code on four to nine blocks (`SITE`), at the scale
of the houses and in the light of the hour. Streets end there, houses and walkers stay out, the town grows until it fits. The casinos lie by the beach, the dives and the lagoon of the snake boats in the sea. The button with its name below the town goes there; a tap on it opens its page.
**Pictures** (for its page and its card, not for the town): `node scripts/venue-art.mjs <name>` on a PC with a graphics card; long work is lost by the card without a word, so `render.mjs` does it in short pieces and checks each; a heavy place is drawn in bands (`split`).

#### Taxes

As in India, made simple (founder, 2026-12-31; `tax.js`, all numbers there):

| Tax | How much |
|---|---|
| Company tax | A quarter of the net profit, from the S Tax number on. The startsy certificate makes the first six months free (three real days of playing). No profit, no tax |
| Income tax | On what a company pays out to somebody: nothing on the first 12 lakh, then 15, 20, 25 and 30% (above 24 lakh). It counts what they were ever paid |
| Gains tax | 12.5% of what selling a company or a part of it brings above what it cost |
| S Tax on things | Inside the price: 5, 18 or 40% (luxury); none on gifts for a city |

Where one sees it: Finance ("Tax"), the books, and the windows to pay out and to sell. A startup from before counts its free months from its first opening with the new rules (`taxFrom`).

#### Buying companies

Finance -> "Buy a company" (the list is in Friends -> Deals) shows every company there is, with what it is worth and what is missing to buy it.

- **From another founder:** an offer of 0.5 to 3 times its worth, with a note if one likes. The owner says yes, no, or replies with another price or only a few words, and so
  back and forth; both sides see the talk so far. One offer at a time: the buyer can cancel it until the company is theirs, and make another one (`takeBack` in `firms.js`). Only money the company has earned itself pays for it (founder, 2026-12-28), else two friends could turn the fund's money into their own.
- **From the game** (the 52 startups it runs): a fixed price, theirs at once, also with money of the fund. `startupOf` in `rivals.js` makes a real startup of it that is worth at most that much. It has one
  owner then: the game's own one is gone from the map, the rankings, the deals and the list for everybody, until its owner closes it or it is sold to the fund (`taken` in `board.js`; founder, 2026-12-31).
- **The worth that counts** for these prices, for removing a co-founder and for buying back a part is the highest of the last three real days, kept until it has also been played for an hour
  since (`fairOf` in `engine.js`). What is shown elsewhere is the worth of the moment.
- **Co-founders agree** (founder, 2026-12-28): buying any company, and selling one to another founder, needs a yes from every co-founder of both sides. They are asked once the two founders agree,
  have three days, and one no ends it (`agreed`, `vote` and `settle` in `firms.js`). Selling the whole company outright, to the fund or on the S Exchange stays with the founder.
- **What one gets:** products, team, cities and stage, an empty bank and no loan. The seller is paid for what was in the bank and starts a new one. It belongs to those who
  own the company that paid, each with the same part; a co-founder gets what they have earned of theirs so far.

**Several companies.** A founder has up to six and plays one at a time: Admin -> "Your other companies" -> Switch. Each has its own bank, bills and team, and its profit stays in it
(it replaces the 35% that went to the buyer before; who bought before keeps that). Money comes out as from any company ("Take money out"). One's own money, name and badges come along.
- One that waits goes on like any startup while its founder is away. **With co-founders they play on in it** while the founder runs another one; a payout still needs the founder's yes.
- Switching has to wait while the startsy fund reads a request or a letter that changes the company is not opened yet.
- **All of them stand in their cities, on the map and in the rankings** (founder, 2026-12-31; `rests` in `board.js`), and net worth counts all of them. One that waits has a page of its own (`/world/s/<username>?c=<id>`)
  with a button for its founder to switch to it. It takes no customers from anybody, and others can neither buy it nor make a deal with it meanwhile.
- **Money nobody has earned stays with the companies** (founder, 2026-12-28). A company bought with money of the fund, a loan or money put in remembers how much (`lent`). When it is sold, that
  much goes back into the bank of the company that paid, still as not earned; with no company left, to the startsy fund. What lies in a sold company's own bank and was not earned
  goes to the startsy fund too (`afterLent` in `engine.js`). The sale screen says so.
- A company bought from the game holds the licences its stage needs from the start (second 0); the page Licences shows them as "Yours".
- Selling a company that was bought makes the name bigger only by what it has grown since.

#### What happens to you

- **Surprises** (78, from the second stage on, about every three minutes): two answers, a minute to pick one. The result says one sum for all of it (what came, what was paid, what it
  brings until it is over); before the choice no sum is shown, so that it stays a decision. Issues, calamities and what is going on say their sum too, never "an hour" beside real minutes.
- **Issues** (14, from the third stage on, every 10 to 20 minutes): a breakdown, a power cut, a strike, a theft, a letter from the
  court … Pay somebody, repair it by tapping, or wait. A good department stops some before you notice, and insurance (2% of the gross
  profit) pays 80% of a repair.
- **Calamities** (12): flood, heatwave, power crisis, festival rush … in a city, a region or all of India. They hit every
  business differently: a festival nearly doubles sneakers, a flood fills quick commerce and stops the lorries. One thing can be done
  against half of the damage; a deal with the right startup does the same.
- While you are away, calamities and issues don't hurt you.

#### Deals

Friends -> Deals (founder, 2026-12-30). One startup's product runs inside another one's company, and is paid with a share of every sale: Haan Pay's checkout in Sindhi Sneakers.

- **Suppliers:** every business has five places, four for what it needs (`NEEDS` in `supply.js`) and one for the team. Until somebody real is there, a nameless outside seller takes the
  usual share, which is part of the COGS. Less than that is saved, and the product helps too (`SUPPLY`: one line and one effect for each of the 25).
- **Customers:** up to ten. The supplier gets the share of their sales, minus 40% for serving them. All deals together bring at most 30% of one's own gross profit (`CAP`).
- **The share** is 60 to 140% of the usual one, never outside of it. The two name shares, with a note if one likes, until one says yes or no; both sums are on the screen. Then it runs, also while one is away,
  until somebody ends it: one real day's notice. Either can ask for another share meanwhile.
- **A partner who hasn't played for three days** rests: no money, no help, the outside seller is back. One who closes or goes bankrupt ends the deal, with a notice.
- **The game's startups** sell and buy too (half the help, three offers a day, one of them as a customer at a time).
- Deals don't count for what a company is worth. Those signed before 2026-12-30 run until their end.
- Every place filled makes a player about a third faster through the stages (simulated).

#### Friends and other startups

- **Bring a friend:** both are 5% better at everything for good (up to ten friends), and for the first minutes everything counts double.
- **Cheer** once a day per startup: a small present for both.
- **Rankings:** India, New (opened in the last seven days), your city, your friends. While fewer than 40 members play, the startups of
  the game stand in them too.
- **Post it on startsy**, or send it through the phone, with the pixel picture of the startup. Every member's profile shows theirs.
- **Posting:** stages, rounds, badges, deals, cities, purchases, gifts and more can be posted on startsy with a picture, never by itself.

#### Coming back, selling, starting over

- **While you were away** the team goes on for 2 to 14 hours, depending on the office, at 20 to 33% of the speed, if there is an
  Operations executive. A company that loses money loses it then too, down to nothing; then the doors close and wait.
- **The daily gift:** 3 hours of your own gross profit, growing to 15 on the seventh day in a row.
- **Selling** (any day), bankruptcy or the **IPO** ends a startup. Your shares become reputation: each point makes everything you
  build next 2% better. Badges (55) add 1% each and stay too.

#### The control room (Admin -> World, owner only)

- **Live:** who plays, who comes back, the map with every startup; behind a tap the money of all together, the stages, the businesses, the news.
  Every number opens the startups behind it.
- **Startups:** by city, business, stage or state; one startup with its books, its team, its market share and everything it owns. "Actions":
  send it an issue or a present in your own words, or take away a name that breaks the rules (its founder gets a notice and picks a new
  one).
- **Control:** seven tiles: calamities, demand (everybody, a kind of customer, a region, a city, a business), issues, the S Bank,
  commodities, decisions (easy, usual, hard, brutal: what the answers to surprises cost and how much a wrong one hurts), presents for everybody. Each goes in steps, and the last one shows what it would do to the startups before anything is sent. It
  arrives in open games within about eight seconds. Players see what happens, not that it came from you. "What you changed" lists everything,
  with "End it" and "Take it back".
- **Fund:** every request with its slides and the startup's true numbers; give what was asked, make a counter offer (any sum and part, as often as it takes,
  100% buys the company) or say no, with a note.

### For whoever builds on it

#### Rules that must stay

- No real-world names (S Bank, S Tax, S Chat, S Pay, S Exchange, S Mark, the S Office). `tests/world-engine.test.mjs` looks for real names in every text.
- **Every screen stays simple** (founder, 2026-12-26): clear within 3 seconds; three or four numbers or actions, the rest behind a tap
  (`Fold`, `Sheet`); at most two rows of navigation; the stage in the line above the pages; choices with `Pick`, never the phone's own list; one green button; labels of one to three words; a warning leads to where it is solved;
  steps instead of long forms; nothing twice on one screen. Look at every change at 320 x 568, 360 x 640, 390 x 780, 844 x 390 (a phone on its side), 768 x 1024 and 1280 x 800.
- **Messages** show at the top of a page only and go when one scrolls down (founder, 2026-12-28). News waits until the player is back at the top; the
  answer to one's own tap shows at once.
- **And it keeps its essence:** the pictures keep their height and movement; serving, buying and hiring are one tap on the page; what comes
  in and goes out stays on top; every business word that shows has its small i; Dot explains.
- Game money is never sold, there are no prizes, and nothing can be traded for something real (India's online gaming law). The Terms
  say so.
- No emojis, no exclamation marks, no hype words. Calamities stay respectful: nobody is hurt in a text. No caste, no religion.
- Only what a real startup would tell the world is public (`services/world/board.js`): never cash, costs or loans.

#### Where things are

| Where | What |
|---|---|
| `web-backend/src/world/` | The rules, plain JavaScript without a database: `numbers.js` every number, `businesses.js` the 25, `path.js` stages, papers, rounds and badges, `fund.js` what a request to the startsy fund shows and is worth, `supply.js` who supplies whom with what, `deals.js` what a deal brings and how the game's startups haggle, `life.js` what money of one's own buys, `tax.js` the four taxes, `venues.js` the attractions with teams, `sights.js` those where one collects, `racing.js`, `matches.js`, `races.js` and `houses.js` their teams and questions, `art.js` the auction and the names on the stadiums, `money.js`, `since.js` brings a game from before the new rules up to date (delete it in February 2027), `cities.js`, `economy.js` commodities, calamities, issues, banks and how things are at a moment, `events.js` surprises, `rivals.js` the game's own startups, `engine.js` what a second and a move do |
| `web-backend/src/services/world/` | What needs the database: `games.js` records in memory, `play.js` opening, saving and starting over, `board.js` what is public, `market.js` who shares a city with whom, `crew.js` job offers, beginning and leaving, `together.js` one startup played by several, `letters.js` cheers, deals, invitations, presents and the fund, `firms.js` buying companies, `garage.js` several companies and switching, `presents.js` things given to somebody else, `venues.js`, `sights.js` and `art.js` the attractions, `stakes.js` buying back parts, `payouts.js` paying out together, `deals.js` deals between startups, `economy.js` the owner's log |
| `web-backend/src/routes/world.js`, `admin-world.js` | The addresses |
| `web-backend/src/models/WorldGame.js` | One record per member: the startup (`game`), what stays (`me`), letters, deals, the job they have (`job`), offers made, the companies that wait (`garage`). A company that its co-founders play without the founder has a record of its own with `boss`, the founder's id: it is no member and is left out of every count |
| `website/src/world/` | The web app: `store.js` the game in the browser, `Layout.jsx` the frame and everything that opens over a page, `pages/`, `Crew.jsx` co-founders, `Deals.jsx` deals, `Firms.jsx` buying companies and switching, `Deck.jsx` the slides, `Stake.jsx` who owns it and buying back, `Money.jsx` where the money goes, `Payout.jsx`, `pages/Life.jsx`, `pages/Place.jsx` an attraction, `Race.jsx` the live race, `Rivals.jsx` competition, `City.jsx` a city, `Books.jsx` the books, `ui.jsx`, `world.css`, `terms.js` the words behind the small i, `steps.js` goals in words, `coach.js` Dot's tips, `art/` every picture, drawn in code (`art/city.js` the living city, up to 2.25 times as wide and high as a small one, `art/districts.js` the attractions as parts of their cities, `art/street.js` the street with what founders own, `art/owned.js` how those pictures and names lie over the pixels, `art/life.js` the things to buy; their pictures are drawn again with `node scripts/life-art.mjs` from `website/scripts/life-art/`) |
| `website/src/world/light.jsx`, `light.css` | The parts other pages of startsy use (Home, profiles, front page, waiting place). They never load the rules, which are three times as big |
| `website/src/pages/admin/World*.jsx`, `Fund.jsx` | The control room |

#### One game, two places

- The browser plays with the server's own rules, so every tap counts at once and works without a connection. Every 28 seconds it sends
  its moves (`POST /world/sync`); the server plays the same moves again and compares (`mark`). What can't have been is refused, and the
  browser gets the server's game (`reset`). So nobody can write money into their account.
- Both must always get the same result: in `src/world` only `+ - * /` and `Math.floor/min/max/round/ceil/sqrt/imul`, never the real
  time or `Math.random`. Chance comes from `hash(seed, …)`.
- Raise `VERSION` in `numbers.js` when a number or a rule changes after a release: open pages with older rules then ask to load again (8 since the
  attractions of 2027-01-01: an older page can't read their news). `HARDER` stays at 2: only a startup from before that version lets its team go (`since.js`).
- A startup is played in one place at a time; the other one says "You are playing somewhere else".
- A record is in the server's memory while somebody plays and is saved every two minutes, when they leave, and before the server
  stops. The browser keeps its moves until they are saved, so a crash of the server loses nothing.
- Commodities, willingness, banks, calamities and what players make in a city are lines with a beginning and an end in one list
  (`Setting` "economy"). `conditions(log, at)` says how things were at any moment, so the server can check what a browser played with.

#### Several people, one startup

- As soon as there is a co-founder only the server's game counts (`together.js`). A browser sends what its player does over the live
  connection (`play`, answered with a check value); the server does it in the order in which it comes in, checks the rights (`may` in
  `engine.js`) and tells everybody the same numbered list (`crew`). The browser shows the server's game with its own unconfirmed moves on
  top, so a tap still counts at once. If something got lost, it opens the game again.
- Somebody counts as "here" for 45 seconds after their last message. Shared startups are saved every 30 seconds, so a
  crash of the server can cost them that much.
- It needs the live connection: in a network that blocks it, one can only play alone (marked as a shortcut).
- Notices in startsy: `world_job` is a question and opens the inbox, `world_team` is news and opens the team, `world_rival` opens the customers.
- Running deals are in the record of both startups (`links`) and reach the rules like the split of a city does, with a time (`env.trade`).
- How a city is split is worked out when somebody syncs (`split` in `market.js`) and kept with a time in the record, because the server must
  be able to play a browser's moves again with what was true at that moment. The formula is in `engine.js`, "How a city is split".

#### Addresses

Members: `POST /world/open`, `/sync`, `/start`, `/name`, `/over`, `/cheer`, `/invite`, `/deal`, `/deal/answer`, `/deal/price`, `/deal/end`, `/fund`,
`/fund/answer`, `/firm`, `/firm/answer`, `/firm/back`, `/switch`, `/life`, `/job`, `/job/answer`, `/job/end`, `/pay`, `/pay/answer`, `/stake`, `/stake/answer`, `/venue`; `GET /world/venues`, `/invite`,
`/partners`, `/deal/:id`, `/firms`, `/people`, `/rich`, `/market?city=`, `/card`. Without an account: `GET /world/map`, `/ranks`, `/venue?id=`,
`/town?city=`, `/s/:username`, `/now`. Owner: `GET /admin/world`, `/admin/world/startup/:id`, `/admin/world/fund`; `POST /admin/world/change`,
`/admin/world/change/:line/end`, `/admin/world/present`, `/admin/world/fund/:id`. The website sends every call to `/world…` through `POST
/w`.

Shared links are `/world/?by=<username>` (a friend's invitation), `/world/?s=<username>` (a startup) and `/world/?by=…&open=<business>` (a
friend asks for a business that is missing), because GitHub Pages only answers with a page and its preview picture (`public/world.png`)
where a file exists.

#### Changing the numbers

`node scripts/world-pace.mjs` (in `web-backend/`) plays with simulated people, from three short looks a day to three hours, and prints
when each stage starts and how long they wait with nothing to buy. Run it after every change in `numbers.js`, `path.js` or
`engine.js`. The engine test holds the fairness of the 25 businesses (at most 1.35 between the best and the slowest).
`scripts/world-load.mjs` measures many players at once, also in shared startups (section 9, "The free plan").

#### Left out for now

Shares in other players' startups other than a co-founder's part, one's own money for a part of somebody else's company (decided, section 13), a loss that lowers later tax, opening
a second company of one's own without buying one, speed and pause, the Android app. The records of the first version (`World`, `WorldPlayer`, `WorldStartup`, `WorldJob`, `WorldOffer`,
`WorldTalk`, `WorldLine`) stay in the database, unused.

---

## 9. The website (`website/`) and its server (`web-backend/`)

### Pages
- **Public:** `/` (the animated page), `/blog`, `/privacy`, `/terms` (drafts), `/signup`, `/login`, `/forgot`, `/world`.
- **Members:** `/home`, `/search`, `/post/<id>`, `/u/<username>`, `/messages`, `/notifications`, `/settings`, `/hq`, `/feedback`.
- **Admin** (`/admin`): Overview, Insights, World and Emails (owner only), Links, Users, Feedback, App, moderation (3 reports hide a post), articles, topics,
  3 pinned posts. The owner is in `web-backend/src/config/admins.js` and can make members admins.

### Sign-up
Email, 6-digit code, password, Founder or Builder, a short profile. Whoever came through "Join as a Founder" is not asked again. The code goes
off with its last digit; a phone that reloads the page after a look at the inbox goes on where it was; the username is suggested from the name; a button is never
switched off but says what is missing. A founder adds a startup name, a builder what they are good at; the rest is in Settings. A code is
only sent when the email has no account, and the page says so without telling which.

### Dot, the landing page and search engines
- **Dot**, the founder's pixel mascot (`lib/dot.js`), greets visitors on `/` on one page (`DotIntro.jsx`), then guides them (`DotGuide.jsx`); all his lines are in
  `dotLines.js`. He teases himself and founder life, never the visitor. Not with reduced motion or for robots; `?intro=first|back|member` forces him.
- `scripts/postbuild.mjs` makes a page per address with its own title and description, the blog pages and the sitemap. A new article gets its own page at the
  next publish.

### Insights, links, feedback
- `lib/track.js` sends page views and presses (`data-cta="name"`, labels in `services/insights.js`) to `POST /events`: a random visitor number, no IP, deleted after 90 days,
  off with Do Not Track and in browsers where an admin signed in.
- Admin, Links makes addresses that count unique people. Admin, Feedback holds what members send at `/feedback`.
- `GET /public/pulse`: totals for the founder's phone widget, open to anybody. Never add names, and never rename or remove it.

### Emails
- **Codes:** Brevo, 300 a day (Render free blocks Gmail).
- **Summary** (`services/email/away.js`, `world.js`): sent only when the owner presses Send now in Admin, Emails; 80 a day; through a Google script in teamstartsy@gmail.com
  (`scripts/gmail-relay.gs`). What is new in the game: add a line to `NEWS` in `world.js`. Green parts are pictures (`scripts/email-art.mjs`), because Gmail's dark mode dulls
  green text.
- **Profile reminders** (`profile.js`): up to three to people who stopped before the profile; the owner's switch, on since 2026-12-25.
- **Notification emails** (`plan.js`): off until `EMAIL_NOTIFICATIONS=on`. Members can't mute emails in Settings (founder); the unsubscribe link stays.

### Search page and the levels game
`/search`: the levels game of one's role, its ranking, people search. Three levels, 5 of 15 situations a round (`config/play.js`, the right answer first in each line),
4 right pass. Points: best passed round per level. The tag (`RoleTag.jsx`) shows L1, L2 green, L3 gold.

### HQ, "My Startup"
One HQ per founder: team up to 15 (by username or invite link; a builder in up to 3), a team chat that always matches the team, action items, submissions with link cards and files,
Ship it or Request changes, a Ship Log and weekly reports on demand. `pages/app/hq/`, `services/hq.js`, `services/linkPreview.js` (https only, no private addresses).

### The free plan: 100 players at once
The founder keeps the free plan for the pilot. Measured 2026-12-26 on Linux at its size (a tenth of a processor, 512 MB); before the harder game, whose server side does
the same work:

  | People at once | Usual wait | Slowest 5% | Longest | Over 3 s | Over a minute | Processor (limit 10%) | Memory |
  |---|---|---|---|---|---|---|---|
  | 100, 20 of them hired by others | 0.06 s | 0.6 s | 2.3 s | none | none | 5.6% | 117 MB |
  | the same, five minutes long | 0.04 s | 0.3 s | 8.3 s | 0.6% | none | 5.3% | 129 MB |
  | the same, all in one second | 0.06 s | 5.4 s | 12.5 s | 7.5% | none | 7.4% | 141 MB |
  | 100, all of them in pairs | 0.06 s | 2.2 s | 11.9 s | 3.2% | none | 7.1% | 130 MB |
  | 100 newcomers who sign up first, within a minute | 0.09 s | 0.4 s | 1.4 s | none | none | 5.2% | 115 MB |
  | 200, 40 of them hired | 0.26 s | 3.1 s | 28 s | 5% | none | 9.6% | 192 MB |
  | 300, 60 of them hired | 1.1 s | 30 s | 85 s | 16% | 30 of 1,349 | 10% | 172 MB |

  The long waits are the arriving, not the playing. GitHub's machines are not all equally fast: the first line gave 13 s as the longest wait
  the time before. In no run did the server disagree with a browser about a game. With 100 people the server answers a move in a shared
  startup within a few thousandths of a second (slowest 5%: 0.1 s). With 200 one move in nine waited more than 8 s (the browser then opens
  the game again by itself), and with 300 two people in one startup hardly hear of each other any more. Measure again with
  `web-backend/scripts/world-load.mjs` (its first lines list the settings; `NEW` = so many sign up first, `CREW` = so many work in another
  player's startup, `ARRIVE` = within so many seconds). On Windows the processor limit stops the server for a second at a time: believe
  only Linux (`SERVER=docker`).
- **How it got light.** The game is played in the browser with the server's own rules (taps too: one entry a second at most, however fast somebody taps, sent with the
  rest; in a startup several people run, at most every 3 seconds); every 28 seconds the browser sends its moves
  and the server plays them again (section 8, "One game, two places"). What a page needs is in the server's memory:
  `services/arrive.js` (everything about somebody who comes back, in one database call), `services/unread.js`,
  `services/world/games.js` (the games being played, saved every two minutes) and `board.js` (what is public about every startup).
  Answers are packed in one go (`middleware/packed.js`). The website sends the whole game to one address, `POST /w { path, method,
  body }`, because a browser asks permission before the first call to every address.
- **Passwords** (`services/passwords.js`): one check is a whole second of the free processor, so they take turns. A
  new password is stored with a light scramble at once and gets the strong one within seconds (minutes in a crowd), or
  at the next login if the server stopped before. Without that, making an account took 32 s, for some 83 s, when 100
  newcomers came in a minute.
- **Waking up:** our own part takes 7.5 s instead of 11 s (same machine); the rest of the minute is Render's.
  `web-backend/.npmrc` (npm does not look for a newer npm), `npm start` with `--single-threaded
  --max-old-space-size=256`, packages needed rarely load when needed, and the indexes are gone through once per new
  set of indexes (`Setting` "indexes": a fingerprint) instead of at every start. Tried and left out: one bundled file
  (2 s more, too many moving parts).
- **The waiting place** (`components/StatusBar.jsx`, `Waiting.jsx`, `Stall.jsx`, rules in `lib/waiting.js` and
  `lib/stall.js`, pictures in `lib/stall-art.js`): a page with nothing to show opens it by itself, after 4 seconds while the server
  wakes up and after 8 when it is only busy: "startsy is waking up" with the seconds so far, Dot saying that this is a pilot on a small
  free server, your last town (`startsy.town` in the browser) rising house by house, and a small game: hand people at
  Dot's chai stall what they ask for before they walk off (best round in `startsy.stall`). Whoever only watches goes
  on by themselves; whoever plays gets a button. Where a page is already in use, only a small note with "Play
  meanwhile" shows. New loading states: `Spinner` (add `aside` when the page is in use) or, for own placeholders,
  `<Stuck />`. Insights counts `wait_play`, `wait_again`.
- **A server that is starting signs nobody out** (`refresh()` in `lib/api.js` throws when nobody answered). Before,
  returning members landed on the login page.
- **What the free plan still limits** (Render's and Atlas's own pages, read 2026-12-25):
  - It sleeps after 15 quiet minutes and takes about a minute to wake. No trick to keep it awake: it is against the
    point of the free plan.
  - 750 free hours a month are enough for one server day and night (the old app server is suspended and uses none).
  - **5 GB of traffic a month**, answers and calls to the database together. One player of the new game uses about 2.6 MB an hour,
    so that is about 190 people playing 20 minutes every day, or about 19 hours a month with 100 at once. Above it
    Render stops the server until next month, or bills $0.15 a GB if a card is on file.
  - Brevo sends 300 emails a day, so at most 300 sign-ups a day; and 10 codes an hour go to one network address
    (`codePerIp`), so a class on one college Wi-Fi can't sign up together. The founder keeps it at 10 (2026-12-25):
    with more, one abuser could use up the day's emails faster. (The new game can be tried without an account.)
  - Atlas free: 100 calls a second (100 players need about 28, 88 in the busiest second), 0.5 GB, asleep after 30 days without a
    connection.

### Server facts
- Every address starts with `/web/v1/`; `GET /web/v1/health` answers `{ ok, commit }`.
- Login: short-lived Bearer token in memory + rotating refresh token in localStorage (`startsy.web.refresh`; one that was
  swapped counts until its successor is used, section 11), strict CSP, sanitised markdown, no third-party scripts (D7).
- Code emails: 1 per 30 s and 3 per hour per email, 10 per hour per visitor; same answer whether or not the email has
  an account.
- Chat: one-to-one only between mutual follows; groups up to 50, made by any member with mutual follows; owner renames,
  adds, removes; an owner who leaves hands over to the longest member. Delete own messages; report others' (admin
  queue); block removes follows both ways. Live events on Socket.IO path `/web/v1/live` (`message`, `message:update`,
  `chat`, `chat:removed`, `read`), at most 10 tabs per person, closed after a tab is hidden 5 minutes.
- Phone notifications for the new app (`services/push.js`, `routes/push.js`; live since PR #21): `POST`/`DELETE
  /me/push-token` keeps up to 5 Expo push tokens per account (`pushTokens`, never sent out; a token moves to the account
  that registers it last). Every new in-app notification except upvotes and the welcome note (hook in
  `models/Notification.js`, new ones only) and every chat message (to the other members) is sent through Expo's free push
  service; dead tokens are removed. `PUSH_DRIVER=memory` keeps them in memory (default in tests; test server side door
  `/pushes`). Tests: `tests/push.test.mjs`.
- Notification emails (`services/email/`, rules in `plan.js`): followers, comments/replies, messages unread 15 min,
  daily upvote digest, weekly digest Mondays 9:00 IST; at most 5 a day per person, 200 a day in total.
  Off unless `EMAIL_NOTIFICATIONS=on`; `EMAIL_DRIVER=console` prints instead of sending.
- Render settings (names only; values in Render group `startsy-web-secrets`): `MONGODB_URI`, `WEB_JWT_SECRET`,
  `EMAIL_USER`, `EMAIL_PASS`, `BREVO_API_KEY`, `BREVO_SENDER` (`no-reply@startsy.in`), `CLOUDINARY_*`; optional
  `WEB_DB_NAME` (must start with `startsy_web`), `CORS_ORIGINS`, `RATE_LIMIT_PER_MIN` (300), `EMAIL_NOTIFICATIONS`,
  `NOTIFY_SENDER`, `EMAIL_DAILY_LIMIT`, `EMAIL_DRIVER`, `SITE_URL`, `PUBLIC_API_URL`.
- Free plan, capacity and its ceilings: "The free plan" above.

### Folders
`website/src/`: `pages/{public,app,admin}/`, `components/`, `lib/`, `world/` (the game), `styles.css` (design tokens); `tests/e2e.mjs`. `web-backend/src/`: `config/`, `models/`, `routes/`,
`middleware/`, `services/`, `world/` (the game's rules); `scripts/`, `tests/`. A page file that does not arrive makes the site load again, up to three times; a page that
crashes says why in small (`components/Broken.jsx`).

### Design (website)
North star "The Night Shift Ledger": a dark, calm workspace; one green means "go". No gradients, glows, glass, emoji
labels, purple, uppercase tracked labels or exclamation marks.
- Colours: night `#0A0A0A`, surface `#141515`, surface-raised `#1E2020`, hairlines `rgba(255,255,255,0.08/0.14)`,
  text `#FFFFFF` / `#cccccc` / muted `#a1a1aa`, go-green `#00DE62` (pressed `#00C457`, text on green `#0A0A0A`),
  alert-red `#f26d6d`, gold `#f0bf45` (only for level 3 and number one in the game). Cards are dark (`bg-surface`, `border-line-strong`), never white.
- Type: Roboto for reading and tapping; Alata for page titles, the wordmark and primary buttons; weights 400/500.
- Shapes: buttons and chips are pills; fields 8 px, cards 12 px, sheets 16 px.
- Layout: one column at 360 px with a bottom tab bar; from 1024 px a 240 px left rail and a 640 px column; wide
  screens add a 320 px right column. Between 768 and 1023 px the column is in the middle. Check at 320, 360, 390, 768, 1280, 1440 and on its
  side (844 x 390): there the game has the picture left, the page right and its pages as a rail (end of `world.css`).
- Motion 150–250 ms, transform and opacity only, off with reduced motion. Focus: 2 px green outline.
- Entry page (kept from the 2025 site): Lenis glide scrolling, the big green "startsy." word that opens and zooms,
  three code-drawn cards (green marble, white, grey plastic) floating at different speeds, each showing one feature
  with a real slice of the web app inside (Connect, Post, HQ; `pages/public/FeatureCards.jsx`, released 2026-12-15; landscape on phones too since 2026-12-16), "Starting made easy." with
  a moving focus frame and, under it, a short paragraph whose middle line "startsy is India's most accessible startup
  community" is green (founder, 2026-12-18: the message is accessibility, not "free"), hero `#16181A`. The name is always lowercase: **startsy**.

---

## 10. Decisions (founder)

| # | Decision |
|---|---|
| D1 | Website users get separate accounts in `startsy_web`; app accounts do not log in on the web (until the new app is released: see 2026-12-15) |
| D2 | Website owner: rajaschaudhari9@gmail.com; since 2026-12-20 the owner can make other members admins |
| D3 | (R1 release only) Claude could merge the R1 PRs once every check was green |
| D4 | Two Render servers: app `startsy` (Oregon) and website `startsy-web` (Singapore) |
| D6 | The web server has its own secrets; the founder pastes private values, Claude never handles them |
| D7 | Bearer token + refresh token in localStorage (GitHub Pages cannot proxy `/api`) |
| D8 | `/admin` on startsy.in is the only admin (the old app admin panel was removed 2026-12-16) |
| D11 | Website chat is instant (Socket.IO) |
| D12 | Website chat is separate from the app's chat |
| D13 | Direct messages only between people who follow each other; groups as described in section 9 |
| D14 | Block a person, report a message, delete your own message |
| 2026-11-29 | New Expo account `rspytechs-team` (users reinstall once); no separate test database |
| 2026-12-02 | Only `rajaschaudhari` is an app admin; four branches |
| 2026-12-06 | Keep the old landing design; dark (not white) HQ cards; Instagram-style photo crop |
| 2026-12-07 | This file is the single doc |
| 2026-12-15 | New app = a real Android app copying the startsy.in web app, on the website's server and database (`startsy_web`, shared accounts). Once it is good to go, the old app database is deleted and the app starts fresh |
| 2026-12-20 | The owner can make members admins; the owner sends the activity summary by hand; members can't mute emails in Settings; Dot's hello is one page, by source |
| 2026-12-25 | startsy world: on top of Home in place of the top 3, on `/` right below the three cards in place of the quiz; Play leads to the account, the profile and the game. How it works: section 8 |
| 2026-12-25 | startsy world made anew: a web app of its own inside startsy with a way back, an idle game, pages World, Product, Marketing, Finance, Admin, real business words each with a small i, S bills as money, startsy names instead of real ones, the map in dots, modern buttons and line icons with pixels only in the pictures, 25 businesses from the founder's blueprint, issues and calamities, starting over in Settings |
| 2026-12-25 | The owner sees and changes everything in the game (Admin -> World); a refused pitch can carry a note |
| 2026-12-25 | A member is a founder or a builder, never both, and can switch in Settings |
| 2026-12-25 | The free plan stays while the pilot shows how many people come; where somebody has to wait, the site says so honestly and gives them something to play |
| 2026-12-25 | At most 10 sign-ups an hour from one network: stays as it is |
| 2026-12-26 | Simpler screens in the game and in Admin -> World, without losing its essence: clear within 3 seconds, three or four numbers, at most two rows of navigation, one green button, the rest behind a tap |
| 2026-12-26 | Competition: startups with the same business in a city share its customers, and the better strategy gets more |
| 2026-12-26 | Founders can hire real builders in the game: all builders with their skills, a monthly salary both agree on, then one startup together. No moonlighting: whoever works in somebody else's startup has no own one until they leave |
| 2026-12-26 | The clock of the game stays: one real minute is one hour there (asked for twice, taken back twice) |
| 2026-12-27 | startsy world gets hard: every bill higher, eight hours below zero is bankrupt, with the reasons and a new start; everything open from the first day; hiring is luck, letting go costs; money only from the startsy fund, answered by the founder in Admin -> World; real people join as co-founders for a part both agree on, founders and builders alike; founders can buy each other's companies; an account of one's own, homes, cars, planes, boats, islands and gifts that stand in the cities, the richest list; every achievement can be posted. Current players keep everything except their team, which is let go once |
| 2026-12-27 | startsy world payouts: the founder or any co-founder asks, every co-founder has to agree, paid by each one's part, only from what the company has earned, the sum set aside for one real day; only whoever has the highest part removes a co-founder. A player's own money is theirs to use as they like, also in somebody else's startup (not built yet) |
| 2026-12-28 | One document (this file) with everything about startsy and startsy world, and the README; sign-up for founders and builders asks only what other members need |
| 2026-12-28 | startsy world: messages only at the top of a page; the owner sets how hard the decisions are; every city shows its revenue, and one can grow in it; asking for funding is three plain questions with the real sums, the founder types the money and the part, and both sides can make counter offers |
| 2026-12-28 | startsy world: every result as one clear sum; executives keep a reserve; bankrupt by a part of the worth instead of after eight hours (the founder left the number to Claude: 20% was named first, then 10%, because with 20% nobody careless went under for hours); a founder can buy back parts from the fund and co-founders; whoever has the highest part removes a co-founder only by buying them out with their own money |
| 2026-12-28 | startsy world: a founder owns and runs several companies and switches between them in Admin, also when one has co-founders, who play on; a bought company starts with an empty bank and no loan, its profit stays in its own bank and can be paid out; every company shows with what it costs; offers carry notes and both sides can reply; money that was not earned can't become one's own by buying a company and selling it |
| 2026-12-28 | startsy world: every co-founder has to agree before a company is bought, or sold to another founder; prices go by the highest worth of the last days |
| 2026-12-29 | startsy world: whoever offered to buy a company can cancel the offer and make another one |
| 2026-12-30 | startsy world: deals made anew. One's product runs in the other's company for a negotiable share of every sale, one connection for each kind of business; it runs until somebody ends it, one real day before |
| 2026-12-31 | startsy world: Life shows one's things in the living city instead of a list, sharper, with many more things and groups; they can be given to others; companies can be bought with one's own money; taxes after India's; a city opens only when it is the only one left in sight, and the town zooms with two fingers; zooming out never leaves the town, the button "India" does; a town grows with its startups and with what founders own; what founders own shows to everybody on every page with a town or the map, with the owner's username; a startup of the game that somebody has bought has that one owner, and all companies of a founder show, not only the one they play; whose something is shows only after a tap on it; 33 cars that look like real ones, realistic and not like a cartoon, with made-up names |
| 2027-01-01 | startsy world: attractions in the cities where one's own money earns: a race track, two stadiums, a zoo, casinos and eight more (section 8); the best pictures possible, shown on every page; each finished and pushed before the next |
| 2027-01-02 | startsy world: no attractions on the map of India; in its city each is a large district at the edge, in the town's pixels and in true proportion, and the sea stays at the edge of a city |
| 2026-12-16 | One server for the app and the website (`web-backend/`); the old app server, its admin panel and code removed; old app server suspended the same day; old app database `startsy` kept for now |

---

## 11. Security

In place: short access tokens and rotating refresh tokens (a copied one ends the whole sign-in; one that was just swapped still counts for a minute), 30 wrong tries an hour per email,
the same answer for unknown emails, strict CSP, sanitised markdown, strict input checks, owner checks, no source maps.

Still open:
- **The repo is public,** and its history holds `backend/userdetails.csv` (53 real users' names and emails) and an old session key. Make it private (needs a paid Pages plan)
  or rewrite the history.
- Headers such as `frame-ancestors` and HSTS need Cloudflare in front of GitHub Pages.
- Uploads are checked by the type the phone reports, not by reading the file.

## 12. Known bugs

- The test server returns one placeholder picture for every upload.
- On Linux `npm run test:e2e` never ends by itself: `--test-force-exit`.

## 13. Open items

**Founder:**
1. The database password was typed in chat once: change it in Atlas (rspy, Database Access) and in Render, then in the git-ignored `web-backend/.env` (`LIVE_MONGODB_URI`),
   URL-coded (`@` is `%40`). Then delete the two old copies (Startsy's Org, the former CTO's cluster).
2. Phone notifications: a Firebase service account key into Expo (Credentials, Android, FCM V1).
3. The repo private, or its history cleaned (section 11).
4. Google Search Console and Bing: add startsy.in and submit `https://www.startsy.in/sitemap.xml`.
5. Have Privacy and Terms reviewed.
6. Notification emails: the sender `notifications@startsy.in` in Brevo, then `NOTIFY_SENDER` and `EMAIL_NOTIFICATIONS=on` on Render.
7. Before a summary email, look at "Sent from" in Admin, Emails: it has to be teamstartsy@gmail.com.

**To watch:** Admin, World, "Do they come back?" (of the first ten who open a startup, five should play on three more days of their first week); the startsy fund needs an answer
within three days; Render, Billing (5 GB of traffic a month are free).

**Next, decided 2026-12-27:** a player's own money is theirs to use as they like, also in somebody else's startup, for a part both agree on. Suggested, not decided: gifts and
investments only after a few days of play.

**Not checked:** the game on a real phone; photo upload, keyboard and notifications in a real APK; a Lighthouse score.

---

## 14. Working method

- One small concern per commit, with a clear message (`fix(web): ...`, `docs: ...`).
- After each change: tests, lint, build, and for anything visible a look in the browser pane or emulator.
- Explain results to the founder in plain English; say what was not checked.
- Before any change to live data or anything outward-facing, ask.
- Update sections 4, 12 and 13 as things change, on both development branches.
