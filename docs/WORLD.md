# startsy world: how the game works

This is the one extra document the founder approved (2026-12-25), besides CLAUDE.md. Part 1 is for the founder. Part 2 is for
whoever builds on it.

It used to be the plan of the first version (PR #38 and #39: one shared world with 5,000 people who lived on the server). The
founder played it on 2026-12-25: "there is nothing to do on it and it's very confusing". So the game was made anew, and this file
describes the new one. The old plan: `git show 6d88977:docs/WORLD.md`. On 2026-12-26 came simpler screens, competition between startups
in the same city, and real builders who can be hired.
On 2026-12-27 the game was made hard and more social: every bill higher and bankruptcy, hiring by luck, co-founders for a part of the
company instead of a salary, all money from the startsy fund, founders buying each other's companies, and money of one's own to live on.

---

# Part 1. The game

## In one line

Open one of 25 businesses in a city of India, serve the first customers by hand, and grow it to the S Exchange. It goes on while you
are away, it can go bankrupt, and it goes better with friends: take a real person from startsy as a co-founder and run it together.

## What the founder asked for, and where it is

| The founder's words (2026-12-25 and 26) | In the game |
|---|---|
| "it should open a whole new webapp itself, which has other controls below", "dividing the game into pages like world, finance, marketing, product/service" | `/world` has its own frame: money on top, at most three segments, the picture, one line of Dot with the next goal, and five pages at the bottom: World, Product (or Service), Marketing, Finance, Admin |
| "it should have a back to the app button" | "Back to startsy", top left on every page |
| "The games UI should feel like Idle games online" | Levels, doublings, "While you were away", a daily gift, ten stages, badges |
| "doesn't have a clear path forward" | Dot's line above the five pages always names the next goal, "Go" leads to it, and World shows the best next step with what it brings (more of them behind a tap) |
| "Use real world terms like marketing … opex, capex COGs (you can explain it with a small button below)", "you can put that small i button" | A real profit and loss statement in real words, each with a small i: what it means, your own number, what moves it |
| "do not use real world names like RBI guidelines, whatsapp, laws etc" | S Bank, S Tax, S Chat, S Pay, S Exchange, S Mark, the S Office with its desks |
| "Don't use Rs currency, use S bill as a currency" | All money is S bills. In the texts of the code `§` stands for their picture |
| "Each day in simulation keep it as 24 minutes" | One second is a minute, one minute an hour; a month has 30 days |
| "the customers According to the intelligence should be segregate according to the geography" | Four kinds of customers, by how they decide, and every city has its own mix. No place is ranked by how clever its people are |
| "that pixel animation is superb, use that everywhere" | A pixel picture on every page: the town, the workshop, the street, the vault, the office |
| "make the buttons more modern and classy", "use proper icons" | Pixels only in the pictures. Buttons, cards and icons are startsy's own calm style, with thin line icons (Lucide) |
| "dont make the map colorfull, the older map was better dots one", "Green dots in the map can be the startups and white dots can be customers" | India in dots: green startups, white customers, grey people who have not heard of you. All on one even grid, none with an outline (2026-12-26) |
| "also show the expense" | On top of every page: the cash, what comes in, what goes out. A tap shows what it goes out for |
| "a way where startups can interact with other startups" | Cheers, three kinds of deals, visits, rankings, letters |
| "an option of posting it in startsy app with a default image of pixel form of his startup" | Offered when a startup opens and at every big moment. The picture and the words are shown first |
| "an option of starting over on the settings of the game" | Settings: start over (reputation, badges and friends stay) or erase everything |
| "unforeseen issues also which can happen at anytime" | 78 surprises, 14 kinds of issues, 12 calamities |
| "a complete view of whats happing, drilldown if i click on it and I should be able to manipulate the whole game" | Admin -> World |
| "if i reject a funding round from admin, i should be able to send a note of rejection" | Admin -> World -> Fund: every answer can carry a note |
| The blueprint: 25 businesses in four layers that supply each other, city supply and demand, ripples, hiring, three ways to play | The next sections |
| "The game screen looks too complicated", "make every screen clean, intuitive, and mobile-first" | At most two rows of navigation, three or four numbers, one green button; everything else is one tap away, and nothing was taken out ("it wont loose any essence right?"). The rules are in part 2 |
| "if in a city 2 people have same business the customers will split and go to the one who has a better strategy" | "Competition" |
| "a option for hiring real people … view all the builders on the app with their skills, if he clicks on them and agree on monthly salary they can co op in the startup" | "Real builders" |
| "if someone has joined other persons startup they can't have their own unless they leave that. Don't allow moon lighting" | One startup at a time, whoever you are: their own one sleeps until they leave |
| "a random person with a random skill set should appear" (2026-12-27) | "Your team" |
| Co-founders "purely based of what number they agree on" (2026-12-27) | "Co-founders" |
| "every funding request should be routed to me" (2026-12-27) | "Money" |
| "a switch in admin where any of the co-founder can click to transfer it into their personal account" with everybody's approval; "only the founder who has the highest equity" removes a co-founder; only what "the company is earning" can be taken out (2026-12-27) | "Money of your own", "Co-founders" |
| "each and every achievement or each and everything that they buy, there should be an option for them to post it" (2026-12-27) | A "Post on startsy" button on every one of them |

## The first ten minutes

1. **Pick** one of three ways to play, one of 25 businesses, a city on the map, a name and a colour.
2. **Serve people by hand:** tap the big button or the shop. Every tap is a sale.
3. **Buy levels** of the first product, reach level 5 and hire an Operations executive. From now on money comes in by itself.
4. **Posters** bring more people than you can serve, so you make the product bigger; then it is the other way round. A small scale on
   World says which of the two is short: too quiet on the left, too busy on the right, the green middle is right.
5. Dot points at the one next thing and explains each page the first time. Settings switches his tips off and on.

Somebody who comes through a friend's link, or opens the game without being signed in, plays at once and makes an account later (asked
after 45 minutes of play). "Play" on the front page goes through the account and the profile first, as the founder wished.

## Ten stages

Everything on the shelves is open from the first day; a stage is a list of goals and a reward.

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

A round's goal counts from the moment the request is with the startsy fund.

How fast that goes, measured on 2026-12-27 with simulated players (`scripts/world-pace.mjs`):

- **Three looks of eight minutes a day:** the Angel round after 16 to 40 minutes of playing, Series B after 49 to 73 minutes (the second
  day), Unicorn on day 4 to 5, the IPO stage on day 12 to 14.
- **Day and night without a break:** the IPO stage on day 8 to 10.
- **Somebody who taps everything without reading** is bankrupt after 20 to 70 minutes. Under the old rules they were nearly always in
  profit.

## The 25 businesses

Each has six products, from something one person can do alone to something nobody expects. All share the same numbers, so none is the
easy one (measured: the best earns 1.24 times what the slowest does).

| Layer and way to play | Businesses (first … last product) |
|---|---|
| 1 Infra, energy and deeptech: **The Kingmaker** (slower start, stronger later) | Rooftop solar (lanterns for a night … panels in space), Semiconductors (blinking badges … your chip factory, by the hour), Indian-language AI (wake-up calls … your own language model), SpaceTech (water rockets … seats to space), Precision AgriTech (field photos … vertical farms), Eco-friendly packaging (leaf plates … wrappers you can eat) |
| 2 Rails for everybody: **The Kingmaker** | Smart freight (parcels by scooter … cargo balloons), EV charging (phones charged at the tea stall … roads that charge you), Digital payments (stickers to scan … pay with a smile), Cybersecurity (scam calls blocked … a vault nobody can open), Creator studio (reels for shops … a film city), Job-linked skilling (a skill in ten minutes … your own skills university) |
| 3 Daily habits: **The Hustler** (faster start; costs and trouble are felt more) | 10-minute quick commerce (milk and bread … drone drops), Cloud kitchen (cutting chai … robot kitchens), 15-minute home services (small repairs … robot butlers), Electric mobility (shared rickshaws … air taxis), Healthy snacks (roasted makhana … snack printers), Pet care (a bath and a brush … cat translators), Refurbished electronics (screens fixed … the twenty-year phone) |
| 4 Lifestyle, health and culture: **The Brand Builder** (the rating counts more, marketing costs more) | D2C sneakers (sneaker cleaning … mushroom-leather shoes), Clinical skincare (sunscreen sachets … cream made for you), At-home diagnostics (pressure and sugar checks … the toilet that knows), Mental wellness (ten quiet minutes … nap hotels), Boutique fitness (morning bootcamps … gyms in the metro), Live events (open-mic tickets … hologram shows) |

There are no fixed company names: players name their own startups. One startup in every city is run by the game itself and always
marked as such, so nobody opens in an empty street.

## What decides how it goes

- **Who comes** (marketing): eight channels, from posters to cricket sponsorship. Each speaks to one kind of customer: price first,
  compare first, trend first, trust first. 52 cities, each with its own mix.
- **How many you can serve** (product): six products with levels; the output doubles at level 25, 50, 100, 200 and so on.
- **What is left** (finance): revenue, minus COGS (what making it costs), minus salaries, rent, marketing and the loan. Six price
  steps, from Penetration to Luxury.
- **How they like it:** the rating makes people come and come back. Improvements, a Product executive and a fair price lift it, issues
  pull it down.
- **Sixteen improvements, seven papers, a bigger office:** each once, each with its reason in plain words.

**The supply web.** What a product costs to make follows ten commodities (milk and tea, power and gas, freight and fuel, packaging and
paper …). Packaging, power, freight and payments can be made by players: in a city where nobody makes one it costs 15% more, and the
city's page says so.

## Your team

Five departments: Operations, Marketing, Finance, Product and Customer care, one person each.

- **Hiring is luck.** Whoever comes has three skills from 1 to 5: the craft of the job, a cool head (fewer issues) and how fast they learn
  (cheaper training). Most are a 2, 3 or 4; a 1 or a 5 is rare. They can be kept, trained or let go.
- **Letting go costs** 24 hours of their salary, and the next search costs money again. The next one starts a level lower.
- **Without an Operations executive the doors are closed while you are away.**

## Competition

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

## Co-founders

- **Finding one:** Admin -> Team -> "Find a co-founder" lists the members of startsy, founders and builders alike, with their skills. The
  founder picks a department and a part of the company (0.1 to 99%; the game suggests none). The other says yes, no, or names another
  number, and so back and forth until one of them says yes or no. No salary.
- **Vesting:** the part is earned over 12 months of the game (six days of playing together). Whoever leaves or is removed keeps what they
  have earned until then; the rest goes back.
- **Together:** from then on both play the same startup and see each other's moves at once. A real person is better than the usual hire.
  Everybody may serve, repair, catch presents and answer surprises; what costs money belongs to the department. Raising money, deals,
  selling and closing stay with the founder.
- **Removing:** only whoever owns the highest part removes a co-founder (with equal parts, the founder). The founder can never be removed.
- **One startup at a time.** Who joins has no startup of their own as long: an earlier one sleeps (off the map, out of the competition,
  nothing is lost) and goes on where it stopped once they leave.

## Money

- **All investment comes from the startsy fund,** and a real person (the owner of startsy) reads every request. The founder shows one to
  three slides of the startup's own numbers, offers 5 to 25% at a price of their choosing, and says what the money is for. The answer:
  yes, no (with a note) or another offer, which may be to buy all of it. No answer in three days: a small present, and they can ask again.
- **A loan** from S Bank, paid back with a fee.

## Bankruptcy

- Every bill is high enough that a badly run company loses money. The top of every page says so, and "Where the money goes" names up to
  four leaks with one button each.
- **Eight hours of the game (eight minutes of playing) below zero is bankrupt.** S Bank closes the account and the company is sold for
  40% of its worth; the game says what went wrong and what to do differently next time. Then a new start.
- Selling by yourself while below zero brings 30% less. S Bank's clock waits while you are away.

## Money of your own

- **Paying out:** only what the company has earned itself (never money from the fund, loans or money put in), and eight hours of bills
  stay in the company. Each gets their part. With co-founders, one of them asks, everybody else has to say yes within a day, and one no
  ends it; the sum is set aside meanwhile.
- **Life** (World -> Life): homes, cars, planes, boats, islands and gifts for a city, bought with one's own money. They stand in the
  cities for everybody to see. A weekly thing at a lower price; something owned sells again for 70%.
- **Net worth** and the list of the richest founders. One's own money can be put back to save the company from going under.

## Buying companies

A founder can offer for another founder's company (0.5 to 3 times its worth). The owner says yes, no or names another price. The buyer
keeps their own startup; the bought one adds part of its profit to theirs, and its founder starts a new one with the money.

## What happens to you

- **Surprises** (78, from the second stage on, about every three minutes): two answers, a minute to pick one, no wrong one.
- **Issues** (14, from the third stage on, every 10 to 20 minutes): a breakdown, a power cut, a strike, a theft, a letter from the
  court … Pay somebody, repair it by tapping, or wait. A good department stops some before you notice, and insurance (2% of the gross
  profit) pays 80% of a repair.
- **Calamities** (12): flood, heatwave, power crisis, festival rush … in a city, a region or all of India. They hit every
  business differently: a festival nearly doubles sneakers, a flood fills quick commerce and stops the lorries. One thing can be done
  against half of the damage; a deal with the right startup does the same.
- While you are away, calamities and issues don't hurt you.

## Friends and other startups

- **Bring a friend:** both are 5% better at everything for good (up to ten friends), and for the first minutes everything counts double.
- **Deals:** buy from them (your COGS fall 10%, they get 15% more customers), sell to them, or advertise each other (both 20%). A
  match, where one makes what the other needs, brings more and lasts four days instead of two. Three a day; both must agree.
- **Cheer** once a day per startup: a small present for both.
- **Rankings:** India, New (opened in the last seven days), your city, your friends. While fewer than 40 members play, the startups of
  the game stand in them too.
- **Post it on startsy**, or send it through the phone, with the pixel picture of the startup. Every member's profile shows theirs.
- **Posting:** stages, rounds, badges, deals, cities, purchases, gifts and more can be posted on startsy with a picture, never by itself.

## Coming back, selling, starting over

- **While you were away** the team goes on for 2 to 14 hours, depending on the office, at 20 to 33% of the speed, if there is an
  Operations executive. A company that loses money loses it then too, down to nothing; then the doors close and wait.
- **The daily gift:** 3 hours of your own gross profit, growing to 15 on the seventh day in a row.
- **Selling** (any day), bankruptcy or the **IPO** ends a startup. Your shares become reputation: each point makes everything you
  build next 2% better. Badges (31) add 1% each and stay too.

## The control room (Admin -> World, owner only)

- **Live:** who plays, who comes back, the map with every startup; behind a tap the money of all together, the stages, the businesses, the news.
  Every number opens the startups behind it.
- **Startups:** by city, business, stage or state; one startup with its books, its team, its market share and everything it owns. "Actions":
  send it an issue or a present in your own words, or take away a name that breaks the rules (its founder gets a notice and picks a new
  one).
- **Control:** six tiles: calamities, demand (everybody, a kind of customer, a region, a city, a business), issues, the S Bank,
  commodities, presents for everybody. Each goes in steps, and the last one shows what it would do to the startups before anything is sent. It
  arrives in open games within about eight seconds. Players see what happens, not that it came from you. "What you changed" lists everything,
  with "End it" and "Take it back".
- **Fund:** every request with its slides and the startup's true numbers; give what was asked, make another offer (any sum and part,
  100% buys the company) or say no, with a note.

---

# Part 2. For whoever builds on it

## Rules that must stay

- Everything in "What the founder asked for". `tests/world-engine.test.mjs` looks for real names in every text.
- **Every screen stays simple** (founder, 2026-12-26): clear within 3 seconds; three or four numbers or actions, the rest behind a tap
  (`Fold`, `Sheet`); at most two rows of navigation; the stage in the line above the pages; choices with `Pick`, never the phone's own list; one green button; labels of one to three words; a warning leads to where it is solved;
  steps instead of long forms; nothing twice on one screen. Look at every change at 320 x 568, 360 x 640, 390 x 780, 844 x 390 (a phone on its side), 768 x 1024 and 1280 x 800.
- **And it keeps its essence:** the pictures keep their height and movement; serving, buying and hiring are one tap on the page; what comes
  in and goes out stays on top; every business word that shows has its small i; Dot explains.
- Game money is never sold, there are no prizes, and nothing can be traded for something real (India's online gaming law). The Terms
  say so.
- No emojis, no exclamation marks, no hype words. Calamities stay respectful: nobody is hurt in a text. No caste, no religion.
- Only what a real startup would tell the world is public (`services/world/board.js`): never cash, costs or loans.

## Where things are

| Where | What |
|---|---|
| `web-backend/src/world/` | The rules, plain JavaScript without a database: `numbers.js` every number, `businesses.js` the 25, `path.js` stages, papers, rounds and badges, `fund.js` what a request to the startsy fund shows and is worth, `deals.js`, `life.js` what money of one's own buys, `money.js`, `since.js` brings a game from before the new rules up to date (delete it in February 2027), `cities.js`, `economy.js` commodities, calamities, issues, banks and how things are at a moment, `events.js` surprises, `rivals.js` the game's own startups, `engine.js` what a second and a move do |
| `web-backend/src/services/world/` | What needs the database: `games.js` records in memory, `play.js` opening, saving and starting over, `board.js` what is public, `market.js` who shares a city with whom, `crew.js` job offers, beginning and leaving, `together.js` one startup played by several, `letters.js` cheers, deals, invitations, presents and the fund, `firms.js` buying companies, `payouts.js` paying out together, `deals.js` deals between startups, `economy.js` the owner's log |
| `web-backend/src/routes/world.js`, `admin-world.js` | The addresses |
| `web-backend/src/models/WorldGame.js` | One record per member: the startup (`game`), what stays (`me`), letters, deals, the job they have (`job`), offers made |
| `website/src/world/` | The web app: `store.js` the game in the browser, `Layout.jsx` the frame and everything that opens over a page, `pages/`, `Crew.jsx` co-founders, `Deals.jsx` deals and buying companies, `Deck.jsx` the slides, `Money.jsx` where the money goes, `Payout.jsx`, `pages/Life.jsx`, `Rivals.jsx` competition, `City.jsx` a city, `Books.jsx` the books, `ui.jsx`, `world.css`, `terms.js` the words behind the small i, `steps.js` goals in words, `coach.js` Dot's tips, `art/` every picture, drawn in code (`art/life.js` the things to buy; their pictures are drawn again with `node scripts/life-art.mjs` from `website/scripts/life-art/`) |
| `website/src/world/light.jsx`, `light.css` | The parts other pages of startsy use (Home, profiles, front page, waiting place). They never load the rules, which are three times as big |
| `website/src/pages/admin/World*.jsx`, `Fund.jsx` | The control room |

## One game, two places

- The browser plays with the server's own rules, so every tap counts at once and works without a connection. Every 28 seconds it sends
  its moves (`POST /world/sync`); the server plays the same moves again and compares (`mark`). What can't have been is refused, and the
  browser gets the server's game (`reset`). So nobody can write money into their account.
- Both must always get the same result: in `src/world` only `+ - * /` and `Math.floor/min/max/round/ceil/sqrt/imul`, never the real
  time or `Math.random`. Chance comes from `hash(seed, …)`.
- Raise `VERSION` in `numbers.js` when a number or a rule changes after a release: open pages with older rules then ask to load again.
- A startup is played in one place at a time; the other one says "You are playing somewhere else".
- A record is in the server's memory while somebody plays and is saved every two minutes, when they leave, and before the server
  stops. The browser keeps its moves until they are saved, so a crash of the server loses nothing.
- Commodities, willingness, banks, calamities and what players make in a city are lines with a beginning and an end in one list
  (`Setting` "economy"). `conditions(log, at)` says how things were at any moment, so the server can check what a browser played with.

## Several people, one startup

- As soon as there is a co-founder only the server's game counts (`together.js`). A browser sends what its player does over the live
  connection (`play`, answered with a check value); the server does it in the order in which it comes in, checks the rights (`may` in
  `engine.js`) and tells everybody the same numbered list (`crew`). The browser shows the server's game with its own unconfirmed moves on
  top, so a tap still counts at once. If something got lost, it opens the game again.
- Somebody counts as "here" for 45 seconds after their last message. Shared startups are saved every 30 seconds, so a
  crash of the server can cost them that much.
- It needs the live connection: in a network that blocks it, one can only play alone (marked as a shortcut).
- Notices in startsy: `world_job` is a question and opens the inbox, `world_team` is news and opens the team, `world_rival` opens the customers.
- How a city is split is worked out when somebody syncs (`split` in `market.js`) and kept with a time in the record, because the server must
  be able to play a browser's moves again with what was true at that moment. The formula is in `engine.js`, "How a city is split".

## Addresses

Members: `POST /world/open`, `/sync`, `/start`, `/name`, `/over`, `/cheer`, `/invite`, `/deal`, `/deal/answer`, `/deal/nudge`, `/fund`,
`/fund/answer`, `/firm`, `/firm/answer`, `/life`, `/job`, `/job/answer`, `/job/end`, `/pay`, `/pay/answer`; `GET /world/invite`,
`/partners`, `/deal/:id`, `/firms`, `/people`, `/rich`, `/market?city=`, `/card`. Without an account: `GET /world/map`, `/ranks`,
`/town?city=`, `/s/:username`, `/now`. Owner: `GET /admin/world`, `/admin/world/startup/:id`, `/admin/world/fund`; `POST /admin/world/change`,
`/admin/world/change/:line/end`, `/admin/world/present`, `/admin/world/fund/:id`. The website sends every call to `/world…` through `POST
/w`.

Shared links are `/world/?by=<username>` (a friend's invitation), `/world/?s=<username>` (a startup) and `/world/?by=…&open=<business>` (a
friend asks for a business that is missing), because GitHub Pages only answers with a page and its preview picture (`public/world.png`)
where a file exists.

## Changing the numbers

`node scripts/world-pace.mjs` (in `web-backend/`) plays with simulated people, from three short looks a day to three hours, and prints
when each stage starts and how long they wait with nothing to buy. Run it after every change in `numbers.js`, `path.js` or
`engine.js`. The engine test holds the fairness of the 25 businesses (at most 1.35 between the best and the slowest).
`scripts/world-load.mjs` measures many players at once, also in shared startups (CLAUDE.md, section 9, "The free plan").

## Left out for now

- **Shares in other players' startups** other than a co-founder's part.
- Parties, a metro line, buying the startups the game runs, putting one's own money in other than to save the company, ready-made chat
  lines.
- **Speed and pause** of the whole world: every startup has its own clock, so there is no world to stop.
- **The Android app** does not have the game; its members play it on startsy.in.
- The records of the first version (`World`, `WorldPlayer`, `WorldStartup`, `WorldJob`, `WorldOffer`, `WorldTalk`, `WorldLine`) stay in the
  database, unused. Everybody starts fresh.
