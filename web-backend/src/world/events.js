// startsy world: decisions. Somebody with a "!" waits in the town; a tap shows what happened and the ways to react. Founder, 2026-12-27: "the decision
// questions should be more difficult and should affect more on the pnl". So nothing is free, and what is right depends on how things are: more customers
// are worth nothing to somebody who is full, and an advance payment is dangerous for somebody whose account is nearly empty.
// from, to: the stages in which it can happen; biz: only for this business. An option: label, costs (so many hours of your own gross profit),
// odds (how often it goes well; nothing written = always), does / else: what it brings (see give() in engine.js), say / bad: how it went.
// Everything is written in hours of the game and of gross profit, so one question fits a stall and a stock-market company.
const HOUR = 60;
const opt = (label, say, does, { costs, ...more } = {}) => ({ label, say, does, ...more, ...(costs && { costs: costs * HOUR }) });
const lift = (kind) => (m, hours) => ["boost", kind, m, hours * HOUR];
const want = lift("want"), cap = lift("cap"), cogs = lift("cogs"), bills = lift("bills"), all = lift("all"), star = lift("star"), hours = (n) => ["secs", n * HOUR];

export const EVENTS = [
  { icon: "shop", title: "The shop across the road cuts its prices by 30%", text: "Half of your queue is reading their sign.", options: [
    opt("Match their price", "Everybody stays. Every sale brings less.", [all(0.84, 12), want(1.2, 12)]),
    opt("Give more for the same price", "People compare, and then they stay with you.", [star(0.4, 24)], { costs: 2 }),
    opt("Do nothing", "Some of them come back. In their own time.", [want(0.8, 12)])] },
  { icon: "bill", title: "Your biggest customer can't pay yet", text: "They ask for two more weeks. They have asked before.", options: [
    opt("Wait two weeks", "They pay, with something on top.", [hours(2.5)], { odds: 0.6, bad: "They have closed down. The money is gone.", else: [hours(-4)] }),
    opt("Take 70% today", "Less than you were owed, but it is in the bank.", [hours(-1)]),
    opt("Send a lawyer", "They pay. They will never order again, and they tell people.", [star(-0.3, 16)], { costs: 0.4 })] },
  { icon: "box", title: "An order for 5,000, a quarter below your price", text: "It would keep everybody busy all day. Your usual customers would have to wait.", options: [
    opt("Take all of it", "Good money for one day, and a very long queue.", [hours(4), cap(0.65, 12)]),
    opt("Take half of it", "They grumble and sign.", [hours(2), cap(0.85, 12)]),
    opt("Say no", "Your regulars never hear about it.", [star(0.1, 12)])] },
  { icon: "key", title: "The landlord wants a lot more rent", text: "He says the area has become popular. He is right, and you are the reason.", options: [
    opt("Sign for another year", "He is so pleased that he paints the front.", [bills(1.12, 24)]),
    opt("Move to a cheaper street", "Boxes everywhere, and then a smaller bill for a long time.", [cap(0.7, 6), bills(0.9, 40)], { costs: 1.5 }),
    opt("Bargain", "He laughs, gives in and orders something.", [], { odds: 0.5, bad: "He is offended. Now he wants even more.", else: [bills(1.22, 24)] })] },
  { icon: "people", title: "Your team asks for 15% more", text: "They have done the sums, on a whiteboard, very neatly.", options: [
    opt("Agree", "Nobody leaves, and it shows at the counter.", [bills(1.1, 24), star(0.3, 24)]),
    opt("One bonus, no raise", "They take it. The whiteboard stays.", [], { costs: 2 }),
    opt("Not this year", "They grumble and stay.", [], { odds: 0.4, bad: "Four of them are gone by Friday.", else: [cap(0.72, 14), star(-0.2, 14)] })] },
  { icon: "camera", title: "Two million followers would like to try you", text: "The fee is as big as the smile.", options: [
    opt("Pay the fee", "The queue goes around the corner.", [want(1.45, 16), bills(1.08, 16)], { costs: 2.5 }),
    opt("Free products, no fee", "One story, nine seconds. It helps.", [want(1.3, 12)], { odds: 0.35, bad: "The parcel was opened. Nothing was posted.", else: [], costs: 0.5 }),
    opt("No, thank you", "The smile goes to the shop across the road.", [want(0.95, 8)])] },
  { icon: "clock", title: "Fast or good, today you can't be both", text: "Two people are ill and the orders keep coming.", options: [
    opt("Be fast", "Everybody gets something. Some of it is right.", [cap(1.25, 12), star(-0.4, 16)]),
    opt("Be good", "Some give up waiting. The others tell their friends.", [cap(0.75, 12), star(0.3, 24)]),
    opt("Pay for a night shift", "Fast and good, and dear.", [cap(1.15, 12), bills(1.12, 12)], { costs: 1 })] },
  { icon: "truck", title: "Pay a month ahead and save 15%", text: "Your supplier needs cash. He is very honest about it.", options: [
    opt("Pay all of it now", "Your COGS fall, and he sends sweets.", [cogs(0.85, 36)], { costs: 3.5, odds: 0.8, bad: "He closes down a week later. He is very sorry.", else: [] }),
    opt("Pay half now", "Half the risk, half the saving.", [cogs(0.93, 36)], { costs: 1.7, odds: 0.8, bad: "He closes down a week later, with your half.", else: [] }),
    opt("Keep the cash", "He finds somebody else.", [])] },
  { icon: "stamp", title: "An inspector finds that a paper is missing", text: "She has a stamp, and all day.", options: [
    opt("Pay the fine", "Two stamps, one receipt.", [hours(-2)]),
    opt("Close until it is there", "Nobody can say anything about you now.", [cap(0.45, 5), star(0.15, 16)]),
    opt("Tell her she is wrong", "She looks again. She was wrong.", [], { odds: 0.4, bad: "She finds two more.", else: [hours(-4.5)] })] },
  { icon: "lock", title: "Money is missing from the till", text: "The same small sum, every Tuesday.", options: [
    opt("Talk to everybody openly", "Somebody brings it back, with a letter.", [hours(0.5), star(0.2, 16)], { odds: 0.55, bad: "It goes on. On Wednesdays now.", else: [bills(1.12, 16)] }),
    opt("Put up cameras", "It stops. The team smiles less.", [star(-0.2, 12)], { costs: 1.2 }),
    opt("Let the person go", "You are nearly sure it was the right one.", [cap(0.85, 10)])] },
  { icon: "copy", title: "Somebody copies you, for half the price", text: "Same colours, one letter different, two streets away.", options: [
    opt("Go to court", "They take the sign down by Tuesday.", [want(1.12, 24)], { costs: 2.5, odds: 0.7, bad: "The judge can't tell the two of you apart either.", else: [want(0.9, 16)] }),
    opt("Do what they can't copy", "Your people think of something in one night.", [star(0.4, 24), cap(0.88, 8)], { costs: 1.5 }),
    opt("Ignore it", "They are still there. So are you.", [want(0.85, 16)])] },
  { icon: "mic", from: 3, title: "A television show wants you to pitch", text: "Five judges, one very bright light.", options: [
    opt("Go yourself", "All five of them want to buy in.", [want(1.5, 14), cap(0.88, 6)], { odds: 0.6, bad: "The judges laugh. So does everybody at home.", else: [star(-0.4, 16), cap(0.88, 6)] }),
    opt("Send the product, stay at home", "Forty seconds, nicely lit.", [want(1.15, 12)]),
    opt("Stay at work", "A quiet day in which a lot gets done.", [cap(1.08, 12)])] },
  { icon: "box", title: "One in ten orders comes back", text: "The boxes stand in the corridor. Nobody can get past.", options: [
    opt("Money back, no questions", "People trust you. It wasn't cheap.", [star(0.35, 24)], { costs: 2 }),
    opt("Only with a good reason", "The corridor is empty. So are some of the reviews.", [star(-0.3, 16)]),
    opt("Find out why", "One loose screw. It costs you less from now on.", [cogs(0.92, 36)], { costs: 2.5 })] },
  { icon: "shield", title: "A customer slipped at your place", text: "Nothing is broken. Somebody filmed it.", options: [
    opt("Pay the doctor, say sorry", "They send a card with a drawing of you.", [star(0.15, 16)], { costs: 2 }),
    opt("Say it wasn't your fault", "It wasn't. People agree, for once.", [], { odds: 0.35, bad: "The film has sound.", else: [star(-0.6, 24), want(0.9, 12)] }),
    opt("Close and make it safe", "New floor, new sign, no more films.", [cap(0.45, 5), star(0.3, 24)])] },
  { icon: "card", title: "S Pay keeps a bigger part of every sale", text: "The letter calls it an improvement.", options: [
    opt("Pay it", "You hardly notice. Your books do.", [cogs(1.08, 24)]),
    opt("Put it on the price", "Some people notice.", [want(0.92, 24)]),
    opt("Change to somebody else", "Cheaper, and the box has a nicer voice.", [cogs(0.97, 24)], { costs: 1, odds: 0.65, bad: "The new one is down on its first day.", else: [want(0.7, 6)] })] },
  { icon: "lamp", title: "The festival starts tomorrow", text: "Everybody will be in the street, and your team would like to be there too.", options: [
    opt("Hire thirty people for a day", "Your best day so far.", [want(1.4, 12), cap(1.4, 12)], { costs: 2.2 }),
    opt("Stay open with your own team", "Long queue, tired faces.", [want(1.4, 12), star(-0.3, 12), bills(1.1, 12)]),
    opt("Close and celebrate", "They come back rested. It shows.", [cap(0.4, 4), star(0.3, 24), cap(1.05, 24)])] },
  { icon: "star", title: "One star and 2,000 likes", text: "A long, angry review. Parts of it are true.", options: [
    opt("Put it right, then answer", "The same person writes again. Five stars.", [star(0.4, 24)], { costs: 1.8 }),
    opt("Answer with facts", "People read both sides.", [star(0.15, 16)], { odds: 0.45, bad: "It gets 3,000 likes now.", else: [star(-0.45, 16)] }),
    opt("Say nothing", "It sinks, slowly.", [star(-0.25, 16)])] },
  { icon: "down", title: "A slow week", text: "Fewer people than last week. Everybody has seen the empty chairs.", options: [
    opt("Send some of the team home", "Smaller bills, and nobody in reserve.", [want(0.9, 12), bills(0.84, 16), cap(0.8, 16)]),
    opt("Spend on marketing now", "The chairs fill up again.", [want(1.25, 16)], { costs: 2 }),
    opt("Sit it out", "Next week is better. It usually is.", [want(0.88, 12)])] },
  { icon: "person", title: "Your best worker has another offer", text: "More money, a shorter way home. They tell you before they decide.", options: [
    opt("Pay them more", "They stay, and train two others.", [bills(1.07, 24), cap(1.07, 24)]),
    opt("Promise a bonus next year", "They stay. You write it down somewhere.", [], { odds: 0.5, bad: "They have heard that before.", else: [cap(0.8, 16)] }),
    opt("Wish them luck", "You had no idea how much they did.", [cap(0.88, 16)])] },
  { icon: "wrench", title: "The old machine needs a new part", text: "Nobody makes that part any more.", options: [
    opt("Buy a new machine", "It hums. You can do more than before.", [cap(1.14, 48)], { costs: 3.5 }),
    opt("Repair the old one", "It runs. Don't look at it too long.", [], { costs: 0.8, odds: 0.6, bad: "It runs for an hour. A good hour.", else: [cap(0.72, 12)] }),
    opt("Rent one", "It works, and it costs you every hour.", [bills(1.1, 24)])] },
  { icon: "file", from: 3, title: "The city wants 10,000 of them", text: "Whoever bids lowest gets it. Writing the bid alone takes a day.", options: [
    opt("Bid low", "Yours. A lot of work, a little money.", [hours(4.5), cap(0.72, 12)], { costs: 0.8, odds: 0.65, bad: "Somebody was one S bill cheaper.", else: [] }),
    opt("Bid with a decent profit", "Nobody else had filled in page nine.", [hours(8), cap(0.72, 12)], { costs: 0.8, odds: 0.3, bad: "The low bidder smiles at you.", else: [] }),
    opt("Leave it", "A quiet day.", [])] },
  { icon: "bill", title: "Somebody paid ten times too much", text: "One zero too many on S Pay. They have not noticed.", options: [
    opt("Call them", "They tell the story at every dinner for a year.", [star(0.3, 24)]),
    opt("Wait and see", "They never ask.", [hours(3)], { odds: 0.45, bad: "They noticed. So did 900 people online.", else: [star(-0.5, 24), hours(-1)] })] },
  { icon: "person", to: 6, title: "An old friend needs a job", text: "He has never worked in this trade. He carried your books at school.", options: [
    opt("Hire him", "Slow for a week, and then nobody can do it without him.", [cap(1.14, 36), bills(1.03, 36)], { odds: 0.5, bad: "He is a wonderful friend.", else: [cap(0.9, 24), bills(1.05, 24)] }),
    opt("Help him find another job", "He gets one, and tells everybody how.", [star(0.15, 16)], { costs: 0.4 })] },
  { icon: "plug", title: "The power bill has doubled", text: "The man at the desk is surprised as well.", options: [
    opt("Pay it", "The lights stay on.", [bills(1.13, 24)]),
    opt("Switch off a third", "A little dark, a little slow.", [cap(0.8, 24), bills(0.96, 24)]),
    opt("Panels on the roof", "From tomorrow on, the sun pays a part of it.", [bills(0.9, 48)], { costs: 3.5 })] },
  { icon: "chart", from: 4, title: "A big chain wants your product without your name", text: "900 shops, their logo on the front.", options: [
    opt("Yes, without the name", "Good money, and nobody knows it is you.", [hours(4), cap(0.8, 12), want(0.93, 24)]),
    opt("Only with your name on it", "They grumble and agree.", [want(1.35, 20)], { odds: 0.4, bad: "They walk away. For now.", else: [] }),
    opt("No", "They ask the copycat.", [want(0.95, 12)])] },
  { icon: "phone", title: "A film about you is taking off", text: "A stranger filmed the queue. 40,000 views since lunch.", options: [
    opt("Pay to push it further", "It reaches half of the city.", [want(1.45, 14), bills(1.08, 14)], { costs: 1.8 }),
    opt("Thank them in the comments", "Your reply gets more likes than the film.", [want(1.18, 8)]),
    opt("Get ready for the crowd first", "Fewer come, but all of them are served.", [cap(1.15, 12), want(1.08, 8)], { costs: 0.8 })] },
  { icon: "eye", from: 3, title: "A data firm would like your customer list", text: "Names, numbers, habits. They pay well and ask no questions. Neither should you, they say.", options: [
    opt("Sell it", "The money is there. You don't sleep well.", [hours(5)], { odds: 0.5, bad: "It is in the newspaper on Monday.", else: [hours(2), star(-0.7, 24), want(0.85, 24)] }),
    opt("Never", "You tell people that you said no. They like that.", [star(0.15, 16)])] },
  { icon: "news", from: 3, title: "A journalist wants to spend a day with you", text: "She asks what makes you different, and she means it.", options: [
    opt("Let her work a shift", "She writes the best article of her life.", [want(1.4, 16)], { odds: 0.55, bad: "She drops a tray and writes about the chaos.", else: [star(-0.3, 16), cap(0.9, 6)] }),
    opt("Give her your numbers", "She prints them. People trust numbers.", [want(1.12, 14)]),
    opt("No time", "She writes about somebody else.", [])] },
  { icon: "bolt", from: 3, title: "Your site is down", text: "Too many people at once. In a way, a compliment.", options: [
    opt("Twice as many servers", "Back in four minutes. The bill stays.", [want(1.12, 12), bills(1.06, 24)], { costs: 1 }),
    opt("Wait until the evening", "It comes back by itself. Most people do too.", [want(0.75, 6)]),
    opt("A funny error page", "People load it again just to see it.", [want(0.8, 6), star(0.2, 16)], { costs: 0.4 })] },
  { icon: "swap", from: 4, title: "A shop in another state wants to sell your things", text: "They would like 60 days to pay.", options: [
    opt("Give them 60 days", "They pay on day 59.", [hours(3.5)], { costs: 1, odds: 0.7, bad: "Day 61. The number isn't in service any more.", else: [hours(-1.5)] }),
    opt("Only against cash", "They order a little less.", [hours(0.8)]),
    opt("No", "They ask your rival.", [])] },

  // ---- only in one business
  { biz: "solar", icon: "cow", title: "Goats sleep under your panels", text: "Eleven of them. It is the only shade in the village.", options: [opt("Let them stay", "They eat the weeds. The villagers bring cheese.", [cogs(0.93, 20), star(0.2, 13)]), opt("Film the goats", "The country knows their names by Friday.", [want(1.32, 12), bills(1.08, 12)])] },
  { biz: "solar", icon: "bulb", title: "A village has light for the first time", text: "They would like you to press the switch. All 900 of them are watching.", options: [opt("Let the oldest woman do it", "She presses it nine times, to be sure.", [star(0.4, 21)]), opt("Bring a camera team", "Nobody who sees it scrolls on.", [want(1.35, 13)], { costs: 2 })] },
  { biz: "semis", icon: "chip", title: "Somebody drew a cat on the chip", text: "It is smaller than a hair, and it is on 40,000 of them.", options: [opt("Leave the cat", "Engineers buy microscopes to find it.", [want(1.32, 13)], { odds: 0.65, bad: "The carmaker does not like cats.", else: [star(-0.2, 9)] }), opt("Remove it, politely", "The next batch is perfect. And a little sad.", [star(0.3, 17)])] },
  { biz: "semis", icon: "truck", title: "Two buyers, one crate of chips", text: "One makes ambulances, the other makes toasters. The toasters pay double.", options: [opt("The ambulances first", "The toaster people understand. They really do.", [star(0.4, 21)]), opt("Work through the night", "Two crates by morning. Nobody can feel their fingers.", [hours(3.8), cap(0.85, 6)])] },
  { biz: "ai", icon: "phone", title: "The AI called somebody's ex", text: "Wrong number, right name. They talked for forty minutes.", options: [opt("Say sorry, free month", "They are engaged. You are invited.", [star(0.35, 21)], { costs: 1 }), opt("Tell the story as an ad", "Everybody checks who it might call next.", [want(1.32, 11)], { odds: 0.6, bad: "The ex did not find it funny.", else: [star(-0.2, 8)] })] },
  { biz: "ai", icon: "robot", title: "It has learned to bargain", text: "Nobody taught it. It just saved a shop §900 on onions.", options: [opt("Sell it as a feature", "Every shop in the market wants one.", [want(1.29, 14), bills(1.08, 14)]), opt("Find out how it did that", "You learn something, and it gets cheaper to run.", [cogs(0.9, 27)])] },
  { biz: "space", icon: "crow", title: "A crow on the launch pad", text: "It has been sitting there since the countdown began.", options: [opt("Wait for the crow", "It leaves after an hour. The crow has fans now.", [star(0.35, 21), want(1.1, 11), bills(1.08, 11)]), opt("Play loud music", "It dances. Then it leaves.", [want(1.29, 11)], { odds: 0.6, bad: "It likes the music. It calls its friends.", else: [cap(0.8, 6)] })] },
  { biz: "space", icon: "book", title: "A child found a mistake in your maths", text: "Page 214. She is eleven, and she is right.", options: [opt("Hire her for the summer", "She finds two more.", [cap(1.2, 22)]), opt("Thank her in public", "Every school in India writes to you.", [want(1.26, 14), bills(1.08, 14)])] },
  { biz: "farms", icon: "bird", title: "Parrots are chasing your drone", text: "Thirty of them. They seem to think it is one of theirs.", options: [opt("Paint it like a hawk", "The parrots reconsider.", [cap(1.16, 18)], { costs: 1.5 }), opt("Film it", "The parrots are famous. So are you.", [want(1.29, 12), bills(1.08, 12)])] },
  { biz: "farms", icon: "fruit", title: "A farmer pays in mangoes", text: "Forty crates of the good ones. He has no cash until March.", options: [opt("Take the mangoes", "The team has never worked better.", [star(0.3, 17), cap(1.09, 17)]), opt("Pay me in March", "He does, on the first, with a crate on top.", [hours(2)])] },
  { biz: "packaging", icon: "cow", title: "A cow ate your sample box", text: "In front of the whole meeting. She looks for more.", options: [opt("Order signed on the spot", "What a cow can eat, a street can forget.", [hours(3.3), want(1.13, 14), bills(1.08, 14)]), opt("Make her the logo", "Children cut her out and put her on the fridge.", [want(1.29, 13)], { costs: 1.3 })] },
  { biz: "packaging", icon: "rain", title: "It rains on 90,000 boxes", text: "They were outside for ten minutes. Yours are supposed to survive that.", options: [opt("Open one in front of everybody", "Dry inside. Somebody claps, then everybody does.", [star(0.4, 21)], { odds: 0.7, bad: "Wet. The pancake jokes last a week.", else: [star(-0.2, 9)] }), opt("Sell them as compost", "Gardeners want more of them.", [hours(1.7)])] },
  { biz: "freight", icon: "road", title: "A lorry with 9 tonnes of onions is lost", text: "The driver took a short cut. There is no such road on any map.", options: [opt("Ask the villages by phone", "A schoolboy guides him out, field by field.", [star(0.3, 17), cap(1.09, 13)], { costs: 1.3 }), opt("Sell the onions where he is", "The best market day that village ever had.", [hours(2.5)])] },
  { biz: "freight", icon: "snow", title: "The ice cream arrived warm", text: "4,000 cups. It is soup now, but it is mango soup.", options: [opt("Pay for every cup", "They tell everybody how fast you paid.", [star(0.35, 21)], { costs: 3 }), opt("Free mango shakes at the depot", "The queue goes around the block, on your bill.", [want(1.29, 11)], { costs: 1.5 })] },
  { biz: "charging", icon: "cow", title: "A cow scratches herself on the charger", text: "She comes every day at four. The charger leans a little.", options: [opt("Build her a scratching post", "She has a queue of her own now.", [want(1.26, 13)], { costs: 1.3 }), opt("Set the charger in concrete", "It will outlive all of us.", [cap(1.16, 20)], { costs: 1.8 })] },
  { biz: "charging", icon: "heart", title: "Two people met at your charger", text: "Eight minutes, twice a week, for a year. They want to marry there.", options: [opt("Decorate the whole park", "Everybody charges a little longer that day.", [want(1.32, 13)], { costs: 2.3 }), opt("Free charging for life", "They name the car after you.", [star(0.35, 21)])] },
  { biz: "payments", icon: "horn", title: "The box says paid, and nobody has", text: "It says it every ten minutes, in a very friendly voice.", options: [opt("Send somebody at once", "It was a parrot. The shop keeps both.", [star(0.35, 21)], { costs: 1.3 }), opt("Call it a birthday greeting", "The shopkeeper laughs, and then he calls again.", [want(1.13, 11)], { odds: 0.5, bad: "He counts his money. Nobody laughs.", else: [star(-0.2, 9)] })] },
  { biz: "payments", icon: "bill", title: "A loan is paid back three years early", text: "She sells flowers. She brings it in coins, in a bucket.", options: [opt("Count every coin with her", "It takes until evening. She sends eleven others.", [star(0.3, 17), want(1.13, 18), bills(1.08, 18)]), opt("Offer her a bigger one", "She opens six more stalls. All of them take your payments.", [hours(3.2)])] },
  { biz: "security", icon: "key", title: "The minister's password is 'password'", text: "You found it in a test. It works on nine other accounts too.", options: [opt("Tell him in private", "His whole office signs up the next day.", [hours(3.5)]), opt("Teach a class about it, no names", "Everybody in the room changes something on their phone.", [want(1.29, 14), bills(1.08, 14)])] },
  { biz: "security", icon: "phone", title: "A scammer called your own office", text: "He says he is from your bank. Forty people are listening in.", options: [opt("Keep him talking", "Three hours. He tells you about his mother.", [want(1.35, 12), bills(1.08, 12)]), opt("Find out where he sits", "By evening, a whole call centre is closed.", [star(0.4, 21)], { costs: 1.8 })] },
  { biz: "studio", icon: "cow", title: "A cow walked into the love scene", text: "She looked straight into the camera. It is the best take of the day.", options: [opt("Keep the cow", "Nobody remembers the couple. Everybody loves the cow.", [want(1.35, 12), bills(1.08, 12)]), opt("Shoot it again", "Now the light is perfect as well.", [star(0.3, 17)], { costs: 1.3 })] },
  { biz: "studio", icon: "phone", title: "A client wants the logo bigger", text: "It covers half of the actor. He would like it a little bigger.", options: [opt("Show him both versions", "He looks for a long time. The small one wins.", [star(0.35, 21)]), opt("Fill the screen with it", "It is so big that people think it is a joke. They share it.", [want(1.29, 11)], { odds: 0.5, bad: "Nobody knows what the ad is for. Except the logo.", else: [want(0.85, 9)] })] },
  { biz: "skilling", icon: "heart", title: "A student wants to give up", text: "Third test, third time not enough. The interview is on Monday.", options: [opt("Sit down with her", "She gets the job. Her mother calls you.", [star(0.4, 21), cap(0.9, 4)]), opt("Give the class a day off", "Everybody needed it. The next test goes well.", [cap(1.14, 20)])] },
  { biz: "skilling", icon: "news", title: "Your student is on the front page", text: "She repairs lifts at 200 metres. Your bag is in the photo.", options: [opt("Put her on every poster", "She asked for a free course for her brother.", [want(1.38, 13)], { costs: 2.3 }), opt("Let her teach one class", "They listen to her like to nobody else.", [cap(1.16, 22)])] },
  { biz: "quick", icon: "hot", title: "Everybody wants ice", text: "Forty-four degrees, and all of them ordered in the same minute.", options: [opt("Ice free with every order", "They order things they don't need, for the ice.", [want(1.32, 11)], { costs: 2.3 }), opt("Water for your riders first", "A picture of it goes around. It should be normal.", [star(0.35, 21)])] },
  { biz: "quick", icon: "heart", title: "A rider brought back a lost puppy", text: "The family has written a very long message.", options: [opt("Post the picture", "A million hearts, and quite a few orders.", [want(1.29, 12), bills(1.08, 12)]), opt("Give him the day off", "He spends it with the puppy.", [star(0.3, 17), cap(1.05, 17)])] },
  { biz: "kitchen", icon: "milk", title: "Milk is dearer from today", text: "§4 more per litre. Every stall in town is talking about it.", options: [opt("Pay it, change nothing", "People notice who did not raise the price.", [star(0.3, 17), cogs(1.06, 10)]), opt("Offer lemon tea", "Half of the queue has a new favourite.", [cogs(0.93, 20)])] },
  { biz: "kitchen", icon: "person", title: "The minister wants chai", text: "Three cars, eight guards, no table free.", options: [opt("Please join the queue", "The photo of him waiting is everywhere by night.", [want(1.38, 12), bills(1.08, 12)]), opt("Clear a table", "He drinks four and pays for everybody.", [hours(2.5)])] },
  { biz: "kitchen", icon: "angry", title: "Somebody found a potato in the biryani", text: "Half the city is insulted. The other half wants to know where.", options: [opt("The potato stays", "Kolkata sends flowers.", [want(1.35, 11)], { odds: 0.55, bad: "Hyderabad sends a letter.", else: [want(0.8, 7)] }), opt("Two pots, with and without", "Everybody orders both, to compare.", [hours(2.3)])] },
  { biz: "kitchen", icon: "pot", title: "Four hundred wedding guests, tonight", text: "The bride's caterer has vanished. It is four in the afternoon.", options: [opt("Light every stove", "They dance until three. Two uncles order for their daughters.", [hours(4.6), cap(0.8, 6)]), opt("Send what is ready", "Small portions, big gratitude.", [hours(1.7), star(0.2, 13)])] },
  { biz: "home", icon: "wrench", title: "The tap was fine. The wall was not", text: "Your plumber leaned on it. There is a view into the neighbour's kitchen now.", options: [opt("Rebuild it tonight", "Straighter than before. The neighbour orders too.", [star(0.35, 21)], { costs: 2.3 }), opt("Offer both of them a hatch", "They pass tea through it every morning.", [want(1.29, 12)], { odds: 0.6, bad: "They were not on speaking terms.", else: [star(-0.2, 9)] })] },
  { biz: "home", icon: "heart", title: "She only wanted somebody to talk to", text: "The lamp was never broken. Your electrician stayed for an hour.", options: [opt("Send him every Thursday", "On your bill. The whole building knows about it.", [star(0.4, 21)], { costs: 1 }), opt("Start a tea hour for the building", "Fourteen people, one lamp, and nine new orders.", [want(1.26, 14)], { costs: 1.5 })] },
  { biz: "cabs", icon: "road", title: "Cows on the ring road", text: "Eleven of them, sitting down. Traffic is a poem.", options: [opt("Stop the meter for everybody", "Nobody forgets a cab that waits for free.", [star(0.35, 21)], { costs: 1.8 }), opt("Take the lane by the canal", "Your drivers know every lane there is.", [cap(1.23, 8)])] },
  { biz: "cabs", icon: "ring", title: "A wedding ring on the back seat", text: "The wedding is in two hours. In another city.", options: [opt("Drive it there", "The driver is in every family photo.", [want(1.29, 14)], { costs: 2 }), opt("Send it by plane", "It arrives with nine minutes to spare.", [star(0.3, 17)], { costs: 1.3 })] },
  { biz: "snacks", icon: "can", title: "The new flavour turns tongues blue", text: "All of them. For about a day. Nobody told you.", options: [opt("Print it on the can", "Schools compare tongues in every break.", [want(1.35, 13), bills(1.08, 13)]), opt("Take it back, say why", "People like a company that says why.", [star(0.35, 21)], { costs: 2 })] },
  { biz: "snacks", icon: "trophy", title: "A wrestler lives on your protein bars", text: "Nineteen a day. She has just won gold.", options: [opt("Send her a year's worth", "It fills a truck. She posts the truck.", [want(1.32, 13)], { costs: 2.3 }), opt("Name the bar after her", "It costs the same and tastes stronger.", [star(0.3, 17), want(1.1, 14), bills(1.08, 14)])] },
  { biz: "pets", icon: "paw", title: "The dog doesn't want to go home", text: "Bath, brush, biscuit. He is lying in front of the door.", options: [opt("Give the family a biscuit too", "They come back every Saturday, all five.", [star(0.35, 21)]), opt("Offer him a job", "He greets everybody. Sales go up with his tail.", [want(1.29, 14), bills(1.08, 14)])] },
  { biz: "pets", icon: "cat", title: "The cat translator said something rude", text: "It was very clear, and it was about the mother-in-law.", options: [opt("Say it was a mistake", "It was not. But everybody can live with it.", [star(0.3, 17)]), opt("Add a polite mode", "People switch it off again, to hear the truth.", [want(1.32, 12)], { costs: 1.5 })] },
  { biz: "refurb", icon: "phone", title: "Forty love letters on an old phone", text: "They were never sent. The phone is on your bench.", options: [opt("Find the owner", "He sends them now. She says yes.", [star(0.4, 21)], { costs: 0.8 }), opt("Erase it like every other phone", "Rules are rules. That is why people trust you.", [star(0.2, 17), cap(1.05, 17)])] },
  { biz: "refurb", icon: "box", title: "A lorry full of old phones", text: "9,000 of them. The price is a joke. Half are broken, he says.", options: [opt("Take the whole lorry", "More than half of them work after one new battery.", [cogs(0.86, 36)], { costs: 3.5, odds: 0.75, bad: "Most of them are television remotes.", else: [cogs(0.98, 13)] }), opt("Take the hundred best", "Small, clean, sold by Sunday.", [hours(2)])] },
  { biz: "sneakers", icon: "robot", title: "Bots bought half the drop", text: "One address, 140 pairs, all in size 9.", options: [opt("Cancel every bot", "Real people get real shoes. They won't forget it.", [star(0.4, 21), hours(-0.5)]), opt("Money is money", "Sold out in a second. The comments are not kind.", [hours(3.2), star(-0.2, 10)])] },
  { biz: "sneakers", icon: "mic", title: "A rapper wears them on stage", text: "He cut the laces off. On purpose, it seems.", options: [opt("Sell them without laces", "Everybody cuts their laces now.", [want(1.35, 12), bills(1.08, 12)]), opt("Send him new laces, gold", "He frames them, and posts the frame.", [star(0.25, 13), want(1.13, 12)], { costs: 1.5 })] },
  { biz: "skincare", icon: "phone", title: "A filter makes your cream look magic", text: "The reel is not true. It is also doing very well.", options: [opt("Ask them to take it down", "Your honest post does even better.", [star(0.4, 21)]), opt("Leave it up", "A great week. Then the questions start.", [want(1.32, 9), star(-0.2, 10)])] },
  { biz: "skincare", icon: "sun", title: "The hottest day of the year", text: "Sunscreen is sold out in the whole city. Except at yours.", options: [opt("Same price as always", "People take photos of the price tag.", [star(0.3, 17), want(1.19, 11), bills(1.08, 11)]), opt("Free sachets for traffic police", "They wave at you now.", [want(1.29, 11)], { costs: 1.8 })] },
  { biz: "diagnostics", icon: "blood", title: "He faints when he sees the needle", text: "He is a wrestler. He takes your nurse down with him.", options: [opt("Bring the tiny needle", "He didn't notice. He tells the whole gym.", [want(1.29, 13)], { costs: 1.3 }), opt("Teach your team a trick", "Look at the ceiling fan and count its wings. It works.", [star(0.3, 17), cap(1.07, 17)])] },
  { biz: "diagnostics", icon: "heart", title: "A scan found something early", text: "She felt fine. Now she will stay fine.", options: [opt("Say nothing in public", "She tells everybody herself.", [star(0.45, 21)]), opt("Free checks for her street", "Two more people are glad they came.", [want(1.26, 15), star(0.2, 13)], { costs: 2.5 })] },
  { biz: "wellness", icon: "moon", title: "Your sleep story is too good", text: "Nobody knows how it ends. Not one person has stayed awake.", options: [opt("Offer a prize for the ending", "70,000 people try. All of them sleep well.", [want(1.35, 13)], { costs: 1.5 }), opt("Read the ending live, at noon", "They still fall asleep. It is a compliment.", [star(0.35, 21)])] },
  { biz: "wellness", icon: "person", title: "A boss books you for the whole team", text: "They are tired, he says. He mails them at midnight.", options: [opt("Talk to him first", "He sleeps now. So does everybody else.", [star(0.4, 21), hours(1)]), opt("Take the order", "Good money. You leave him a note about midnight.", [hours(3.3)])] },
  { biz: "fitness", icon: "trophy", title: "A grandmother beats the whole gym", text: "Two minutes in the plank. She was only waiting for her grandson.", options: [opt("Give her a class", "Tuesdays at eleven. There is a waiting list.", [want(1.32, 14), bills(1.08, 14)]), opt("Put her record on the wall", "Everybody trains harder now. Nobody gets close.", [star(0.3, 17), cap(1.07, 17)])] },
  { biz: "fitness", icon: "ball", title: "The neighbours complain about the pock", text: "Pickleball makes a noise. It makes it 3,000 times an evening.", options: [opt("Quiet balls, on you", "Now they come over and play.", [star(0.3, 17), want(1.13, 14)], { costs: 2 }), opt("Invite them to a match", "They win. They want a revenge anyway.", [want(1.29, 12)], { odds: 0.6, bad: "They lose. The complaint has two pages now.", else: [cap(0.8, 8)] })] },
  { biz: "events", icon: "mic", title: "The singer is stuck in traffic", text: "12,000 people, one empty stage, nine minutes.", options: [opt("Send a motorbike", "She arrives with a helmet on and keeps it on.", [want(1.29, 13)], { costs: 1.5 }), opt("Let the crowd sing", "They know every word. It gives you goosebumps.", [star(0.4, 21)], { odds: 0.65, bad: "They know the first two lines.", else: [star(-0.15, 8)] })] },
  { biz: "events", icon: "rain", title: "Rain on the open stage", text: "It was not in the forecast. It never is.", options: [opt("Hand out raincoats", "12,000 yellow dots, dancing.", [want(1.26, 12), star(0.2, 13)], { costs: 2.8 }), opt("Move the band into the crowd", "The best photo of the year.", [star(0.35, 19)])] },
  { biz: "events", icon: "trophy", title: "A grandmother leads the ranking", text: "She plays between lunch and tea. The esports teams are nervous.", options: [opt("Invite her to the final", "She brings her own cushion, and wins.", [want(1.32, 13)], { costs: 2.3 }), opt("Name a level after her", "She finishes it in four minutes.", [star(0.3, 17)])] },
  { biz: "events", icon: "hostel", title: "The whole hostel speaks no common language", text: "Nine countries, one kitchen, and somebody is burning the dal.", options: [opt("Cooking night, everybody one dish", "They are still friends in ten years.", [star(0.4, 21)], { costs: 1 }), opt("Put a guitar in the corner", "By midnight it is a concert. The street comes in.", [want(1.29, 13), bills(1.08, 13)])] },
];
