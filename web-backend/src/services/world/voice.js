// The words of the world's people, and the plain words for everything the engine calls by a short name. People only say
// what is true for them (the facts come from control.js `ask`), except that they are polite when asked "would you buy it?".
// An AI can take over the talking later (docs/WORLD.md, 3.8); these lines stay as the fallback.
import { PLACES } from "./config.js";
import { hash } from "./people.js";

export const rupees = (n) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;

// [what it is, how a person says it: "help me ...", what bothers them about it (two ways)]
const small = (x) => (/^(WhatsApp|Instagram|YouTube)/.test(x) ? x : x[0].toLowerCase() + x.slice(1)); // in the middle of a sentence
export const NEED = {
  food: ["Eat well", "eat well", "Food. By evening I'm too tired to cook, so I eat whatever is there.", "Eating well. It costs too much or it tastes of nothing."],
  time: ["Save time at home", "save time at home", "Time. The day is over before the housework is.", "The house takes my whole morning, every morning."],
  thrift: ["Spend less", "spend less", "Money goes faster than it comes. I count every rupee.", "Prices. I buy less than last year and pay the same."],
  earn: ["Earn more", "earn more", "Earning a bit more. This month was thin again.", "I work all day and it's never quite enough."],
  job: ["Get a better job", "get a better job", "Work. I've sent my papers everywhere and nobody calls.", "I want a job with a future, not just a salary."],
  learn: ["Learn and pass", "learn and pass", "Studying. I read the same page three times.", "I want to learn it properly, not just by heart."],
  child: ["A good start for the children", "give my children a good start", "The children. I want them to have it easier than me.", "My little one needs more than I have hours for."],
  health: ["Stay healthy", "stay healthy", "My health. I keep postponing the check-up.", "I don't sleep well, and my back tells me so."],
  elders: ["Look after parents", "look after my parents", "My parents. They say they're fine, and I don't believe them.", "Someone should look in on my mother when I'm away."],
  looks: ["Look good", "look good", "Honestly? I'd like to look good at the next wedding.", "I want to look like I made an effort without making one."],
  status: ["Be respected", "be respected", "I'd like people to take me seriously for once.", "My cousin bought a car. Now everybody asks about me."],
  move: ["Get around", "get around", "Getting from here to there. The bus comes when it wants.", "Half my day goes on the road."],
  home: ["A home that works", "get the house in order", "The house. When one thing is repaired, the next one breaks.", "The tap, the fan, the wall. Always something."],
  fun: ["Have fun", "have some fun", "I'm bored, if I'm honest. Every evening is the same.", "I want something to look forward to."],
  people: ["Be close to people", "stay close to people", "Everybody is busy. I miss sitting together.", "I know many people and talk to few."],
  faith: ["Faith and festivals", "do the festivals properly", "The festival is coming and I've prepared nothing.", "I want to do the prayers at home properly, and I never find the time."],
  safe: ["Feel safe", "feel safe", "Coming home late. I don't like that road.", "I want to stop looking over my shoulder."],
  calm: ["Worry less", "worry less", "My head doesn't stop, even at night.", "Too many small worries at the same time."],
  money: ["Save, borrow, insure", "save a little", "I'd like to save, and by the 20th nothing is left.", "If something happens tomorrow, we have no cushion."],
  paper: ["Get paperwork done", "get my paperwork done", "Forms. One office sends me to the next.", "I've been carrying the same papers around for a month."],
  shop: ["Run my business", "run my business", "The business. I do the selling, the buying and the books alone.", "Customers come, and the accounts wait until midnight."],
  farm: ["Grow and sell crops", "grow and sell my crop", "The field. The weather decides, and then the trader decides.", "Good crop, bad price. Every second year."],
  make: ["Make and share things", "make something of my own", "I'd love to make something with my own hands again.", "I make things and nobody sees them."],
  pets: ["Care for animals", "care for my animals", "The animals. The vet is far, and he comes when he likes.", "My animals eat before I do, and it still isn't easy."],
  green: ["Live cleaner", "live cleaner", "The dust and the plastic. I'd like to do something about it.", "I sort my waste, and then it all goes on one truck."],
};
export const JOB = { student: "student", farmer: "farmer", labourer: "daily-wage worker", business: "runs a small business", salaried: "has a salaried job", driver: "driver", professional: "professional", homemaker: "homemaker", retired: "retired", jobseeker: "looking for work" };
export const KIND = { M: "metro", C: "city", T: "town", V: "villages" };

// Ways to be heard: [name, where a person says they notice things, a second way to say it]
export const CHANNEL = {
  whatsapp: ["WhatsApp groups", "On WhatsApp. My family group knows everything first.", "Someone forwards it to me. That's how I hear of things."],
  instagram: ["Instagram adverts", "On Instagram, mostly at night.", "I scroll, I see it, I save it. That's how."],
  youtube: ["YouTube adverts", "On YouTube, before the video I wanted.", "I watch videos while I work. The adverts stick."],
  search: ["Search adverts", "I search when I need something, and take what's on top.", "I type my question in and see who answers."],
  creators: ["Local creators", "There's a creator from here whom I believe.", "If the people I follow use it, I look at it."],
  doors: ["Door to door", "When someone comes to the door and explains it.", "I listen if you come to me. I don't go looking."],
  stall: ["A stall on the street", "At a stall, when I can touch it and ask.", "On the street, on my way home. If it smells good, I stop."],
  shopkeepers: ["Shopkeepers who recommend you", "My shopkeeper tells me. He's never been wrong.", "I ask at the shop, and I take what he takes home."],
  pamphlets: ["Pamphlets", "A pamphlet in the newspaper, sometimes.", "I read what they push into my hand. Not always, but still."],
  radiotv: ["Radio and local TV", "On the radio. It runs all day here.", "The local channel, after the news."],
  campus: ["College campuses", "On campus. Everybody talks there.", "On the notice board by the canteen."],
  mandi: ["Wholesale markets", "At the wholesale market, early in the morning.", "Traders talk. I hear it at the market."],
  temple: ["Festivals and places of worship", "At the festival, when everybody comes together.", "Outside, after prayers. People stand and talk."],
};

export const channelName = (via) => small(CHANNEL[via][0]);

// Why people say no or leave: [in a few words, the move that answers it, what they say ...]
export const REASON = {
  no_need: ["Doesn't have this problem", "tell", "Nice, but I don't really have this problem.", "This is for someone else, I think.", "I can't think of a day I would have needed it.", "My friend might want it. I don't.", "I listened, and I felt nothing. Sorry.", "What would I do with it?"],
  no_rough: ["It isn't good enough yet", "build", "It isn't ready. I'll look again some day.", "Half of it didn't work when I tried.", "It felt like a first try.", "Good thought, but it isn't finished.", "I looked at it, and it wasn't well made.", "Call me when it works properly."],
  no_fine: ["Today's way is good enough", "build", "What I do now works well enough.", "We already manage. Why change?", "I have my own way, and it's fine.", "It would have to be much better than what I do today.", "Nothing is wrong with how we do it now.", "I'd be changing just to change."],
  no_weak: ["It helps too little", "build", "It helps a little. Not enough to pay for.", "I hoped it would do more.", "It solves the easy half of my problem.", "A small help for a big problem.", "Useful, maybe. Worth paying for? No.", "After a week I'd forget I had it."],
  no_rival: ["Happy with another one", "build", "I already use another one, and I'm happy.", "Tell me why it's better than mine.", "Someone else does this here already.", "I can only pay one of you.", "Mine knows me by now. Why would I switch?", "You're late. I picked one last month."],
  no_price: ["The price", "price", "Good, but too much for us each month.", "For that price I expect more.", "I counted twice. It doesn't fit this month.", "I want it. My purse doesn't.", "If it cost less, I'd think about it.", "I'd have to give up something else for that."],
  no_trust: ["Doesn't know you yet", "trust", "I don't know these people yet.", "Who has used it? Show me someone.", "And if something goes wrong, whom do I call?", "I've been promised things before.", "They're new. I'll wait and see.", "Let my neighbour try it first."],
  no_trouble: ["Too much effort", "easier", "Too many steps. I'll do it later.", "I don't have time to learn this.", "I gave up halfway.", "It should be as easy as calling someone.", "My day is full. This needs an hour I don't have.", "Someone would have to set it up for me."],
  no_strange: ["It still feels new", "explain", "I've never seen anyone do this.", "Let others try first.", "It's clever. It's also a bit odd.", "People here would ask me questions.", "I need to get used to the idea first.", "New things and I need some time together."],
  no_later: ["Not now", "tell", "Sounds good. Not this month.", "I keep meaning to try it.", "Remind me again next month.", "I'm almost convinced.", "Soon. There's too much going on at home.", "I told my sister I'd try it. I will."],
  no_unclear: ["Doesn't understand it", "explain", "I read it twice. What is it exactly?", "So what do I actually get?", "Say it in one line and I'll listen.", "I nodded, but I didn't understand.", "Too many words. What does it do?", "Is it a thing, or a service, or what?"],
  no_phone: ["No smartphone or online payment", "offline", "I don't have that kind of phone.", "I only pay in cash.", "My phone can call. That's all it can do.", "I don't put money into a phone.", "The smart one belongs to my nephew.", "Does it work without internet? No? Then no."],
  no_nothere: ["Not in their town", "place", "Come to {place} and I'll try it.", "Not in my town. As usual.", "I'd have to travel for it.", "Everything starts somewhere else.", "Open one in {place} first.", "Nobody brings these things to us."],
  no_notme: ["Not made for them", "tell", "This isn't meant for people like me.", "Wrong person, sorry.", "I'm not the one you're looking for.", "Nice, but it isn't made for me.", "I don't think you had me in mind.", "Ask someone else. I'm not your customer."],
  left_price: ["Too expensive to keep", "price", "I stopped. It was too much every month.", "Each month I looked at the bill a bit longer.", "Something had to go, and it was this.", "I liked it. I couldn't keep paying for it.", "It was fine until the money got tight.", "For what it costs, I used it too little."],
  left_raised: ["You raised the price", "price", "They raised the price, so I stopped.", "It was good at the old price.", "First they win you, then they raise the price.", "I didn't agree to the new price."],
  left_service: ["Poor service", "serve", "Late twice, and nobody picked up.", "Good thing, bad service.", "I called three times. Nobody called back.", "They forgot me for a whole week.", "I got tired of reminding them.", "The thing is fine. The people behind it aren't there."],
  left_promise: ["Not what was promised", "build", "It isn't what they promised.", "The advert was better than the thing.", "Big words, small thing.", "They said it would change my day. It didn't.", "I believed the advert. My mistake.", "Say less and do more, I'd tell them."],
  left_weak: ["It changed too little", "build", "I kept paying and nothing changed.", "It didn't solve it for me.", "A month later my problem was still there.", "It helped for a week, and then no more.", "I expected a little more from it.", "I paid for hope, mostly."],
  left_drift: ["Just stopped using it", "serve", "I just stopped using it.", "I forgot about it, to be honest.", "Life got busy and it slipped away.", "Nothing was wrong. I just stopped.", "One month I didn't pay, and I didn't miss it.", "I'd been meaning to use it more."],
  left_rival: ["Found a better one", "build", "I found a better one.", "My cousin's is better, so I switched.", "The other one does it better.", "I compared the two and moved.", "I went where my friends went.", "Someone else does the same, only nicer."],
  left_phone: ["No longer works for them", "offline", "It doesn't work for me any more.", "They stopped serving us.", "It changed, and now I can't use it."],
  left_nothere: ["No longer in their town", "place", "They stopped serving us.", "It doesn't work for me any more.", "They left {place}, and I stayed."],
  left_notme: ["No longer made for them", "tell", "It doesn't work for me any more.", "They stopped serving us.", "It turned into something else."],
  would: ["Nothing, really", "tell", "Nothing, really. I may well try it.", "You know what? I'm thinking about it.", "I like it. Give me a few days."],
};
const LOUD = { // said on the street
  love: ["I told my whole family about {it}.", "I don't know how we managed before {it}.", "{it} is the best money I spend.", "Try {it}. You'll thank me.", "My neighbour asked, so I told her about {it}.", "Something finally works here: {it}."],
  angry: ["Don't waste your money on {it}.", "Ask me about {it}. I'm still angry.", "{it} was a mistake. I say it to everyone.", "I warned my whole street about {it}.", "If you like waiting, try {it}.", "{it}? Never again."],
  hired: ["I got a job at {it}.", "First salary from {it} this week.", "{it} hired me. My mother cried.", "I work at {it} now. Ask me anything.", "After months of looking, {it} said yes.", "New job, new shirt. Thank you, {it}."],
  fired: ["{it} let me go.", "Looking for work again.", "{it} couldn't keep me. I understand, but still.", "No more work at {it}.", "Does anyone need a hand? {it} had to let me go.", "I liked it at {it}. Now I'm looking again."],
  wish: ["I wish someone would help me {need}.", "Why is it still so hard to {need}?", "I'd pay someone who helps me {need}.", "All I want is to {need}.", "Somebody should make it easier to {need}.", "One day I'll {need}. Not this month."],
};
const HELLO = { Hindi: "Namaste", Marathi: "Namaskar", Kannada: "Namaskara", Telugu: "Namaskaram", Tamil: "Vanakkam", Bengali: "Nomoshkar", Gujarati: "Kem cho", Malayalam: "Namaskaram", Assamese: "Nomoskar", Odia: "Namaskar", Punjabi: "Namaste" };
const YES = ["Yes, nice idea. I'd buy that.", "Sure, why not? Good luck with it.", "Very good. We need such things.", "Yes, yes. Tell me when it's ready.", "I'd buy it. My sister would too.", "Good that someone is doing this. I'd take it."], NO = ["I don't think so, to be honest.", "Not for me, I'm afraid.", "Hmm. I'd have to see it first.", "I wouldn't, sorry."];
const MATTERS = { "a lot": ["It matters a lot to me", "That's a big thing for me"], somewhat: ["It matters, somewhat", "It's on my mind now and then"], hardly: ["It hardly matters to me", "I rarely think about it"] };
const MANAGING = { well: ["and I manage well as it is", "and today's way works fine"], "so-so": ["and I manage, more or less", "and today's way is so-so"], badly: ["and I manage badly today", "and nothing I've tried works well"] };

const one = (list, ...key) => list[(hash(key.join("|")) >>> 0) % list.length]; // the same person says the same thing on the same day
const fill = (line, a, it, need) => line.replaceAll("{it}", it || "it").replaceAll("{place}", PLACES[a.p][0].replace(/^Rural /, "")).replaceAll("{need}", NEED[need]?.[1] || "");
const reasonOf = (why, raised) => REASON[why === "left_price" && raised ? "left_raised" : why] || REASON.no_later;

export const hello = (a) => HELLO[PLACES[a.p][5]];
export const because = (a, why, { day = 0, it, raised } = {}) => fill(one(reasonOf(why, raised).slice(2), a.id, why, day), a, it);
export const inShort = (why, raised) => reasonOf(why, raised)[0];
export const answerTo = (why) => REASON[why]?.[1] || "tell"; // the move that answers this reason

// One line of the street: { who, c, why, need } from live().
export const aloud = (x, a, it) => (LOUD[x.why] ? fill(one(LOUD[x.why], a.id, x.day, x.why), a, it, x.need) : because(a, x.why, { day: x.day, it }));

// What someone answers in a talk, and the fact for the founder's notebook. f = what control.js `ask` returned.
export function answer(a, kind, f, { day, it, raised }) {
  const life = a.life?.text.replace(/^(?=lost|started|just|got)/, "I ");
  if (kind === "life") return { say: `${NEED[f.need][2 + ((a.id + day) % 2)]}${life ? ` And ${life}.` : ""}`, fact: `Needs most: ${NEED[f.need][0].toLowerCase()}` };
  if (kind === "today") return { say: `To ${NEED[f.need][1]}? ${one(MATTERS[f.matters], a.id, day)}, ${one(MANAGING[f.managing], a.id, day + 1)}. I could spare about ${rupees(f.canSpare)} a month.`, fact: `${NEED[f.need][0]}: matters ${f.matters}, managed ${f.managing}, could spare ${rupees(f.canSpare)} a month` };
  if (kind === "where") return { say: CHANNEL[f.via][1 + (a.id % 2)], fact: `Notices new things through: ${channelName(f.via)}` };
  if (kind === "opinion") return { say: one(f.says === "yes" ? YES : NO, a.id, day), fact: f.says === "yes" ? "Said they would buy it" : "Said they would not buy it" };
  return { say: because(a, f.why, { day, it, raised }), fact: `Held back by: ${inShort(f.why, raised).toLowerCase()}` };
}
