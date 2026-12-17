// Everything Dot says on startsy.in (2026-12-17). The founder asked for an obviously witty, sarcastic Dot with his
// own personality, about 300 lines in all, who draws people in and never pushes them away. Each moment has several
// lines and `pick` chooses one at random, never the one this browser saw last time. Each line is [what he says,
// a smaller second line, his pose] (poses: `lib/dot.js`, the founder's DOT.md).
// Rules for new lines: he teases himself, founder life and the situation, never the visitor; every line should leave
// them smiling and feeling welcome; no exclamation marks; keep each under ~90 characters so it fits on a phone.

const WAVE = { eyes: 'wink', mouth: 'tongue', blush: true, arms: 'wave' }
const SMUG = { eyes: 'sleepy', mouth: 'smirk' }
const IDEA = { eyes: 'star', mark: 'spark' }
const SLY = { eyes: 'wink', mouth: 'smirk' }
const WIN = { eyes: 'squint', mouth: 'grin', arms: 'up', mark: 'spark' }
const BOSS = { eyes: 'determined', arms: 'hips' }
const DOWN = { eyes: 'n', look: -1, lookY: 1, mark: '!' }
const HUH = { eyes: 'n', mark: '?' }
const LOVE = { eyes: 'heart', blush: true, mark: 'heart' }
const OOH = { eyes: 'wide', mouth: 'o', mark: '!' }
const READ = { eyes: 'n', lookY: 1 }
const THUMB = { eyes: 'determined', arms: 'thumb' }
const SAD = { eyes: 'sad', tear: true }
const WORRY = { eyes: 'worried', sweat: true }
const DIZZY = { eyes: 'dizzy', sweat: true }
const SLEEP = { eyes: 'shut', mark: 'zz' }
const HAPPY = { eyes: 'happy', mouth: 'grin', blush: true, arms: 'up', mark: 'heart' }
// dancing: DotIntro moves his arms and bounces him to the beat while a pose has `dance`
const DANCE = { eyes: 'star', mouth: 'grin', blush: true, mark: 'spark', dance: true }

// The hello, one list of choices per step.
export const SCRIPTS = {
  // The founder (2026-12-17): three steps. 1) something new about startsy, witty, 50+ choices so it is rarely the
  // same; 2) a happier Dot, pleased the visitor clicked; 3) the happiest Dot, dancing, with Join / Just looking.
  first: [
    [
      ["Hi, I'm Dot. Here's a thing about startsy.", 'You can only message people who follow you back. No cold-DM spam. You are welcome.', IDEA],
      ["Hi, I'm Dot. Fun fact.", 'You can ask questions anonymously here. Even the dumb ones. Especially the dumb ones.', SLY],
      ["Hi, I'm Dot. Did you know?", 'startsy is free. I checked twice. I am a dot, I have time.', THUMB],
      ["Hi, I'm Dot. Quick tip.", 'Builders and founders sign up here. Your future co-founder might be scrolling right now.', IDEA],
      ["Hi, I'm Dot. Something new.", 'Your startup gets its own HQ: tasks, team, reviews, a ship log. WhatsApp groups can retire.', WIN],
      ["Hi, I'm Dot. Little secret.", 'HQ has a Ship log. Proof you did things. Show it to investors. Or your mum.', SLY],
      ["Hi, I'm Dot. Insider info.", 'In HQ the founder presses "Ship it" or "Request changes". Like a boss. Because you are one.', BOSS],
      ["Hi, I'm Dot. Here's one.", 'HQ writes you a 7-day report on demand. Finally, a report you did not have to write.', IDEA],
      ["Hi, I'm Dot. Did you know?", 'Your HQ team can be up to 15 people. Bigger than most startups. Smaller than your family WhatsApp.', SMUG],
      ["Hi, I'm Dot. Fact of the day.", 'Invite your team to HQ with one link. No forms. No "please fill this Google Sheet".', THUMB],
      ["Hi, I'm Dot. Here's a thing.", 'Every HQ comes with its own team chat. Remove someone from the team and they leave the chat. Clean.', SLY],
      ["Hi, I'm Dot. Fun fact.", 'Paste a link in HQ and it shows a proper preview card. Fancy, I know.', OOH],
      ["Hi, I'm Dot. Quick one.", 'Hand in work in HQ with text, links, photos or PDFs. "I sent it on WhatsApp" is over.', BOSS],
      ["Hi, I'm Dot. Something new.", 'Every HQ task gets a due date. "I\'ll do it tomorrow" now has a deadline.', BOSS],
      ["Hi, I'm Dot. Did you know?", 'Tasks go To do, Doing, In review, Shipped. Most startups skip straight to "Doing" forever.', SMUG],
      ["Hi, I'm Dot. Here's one.", 'Group chats here hold up to 50 people. Enough for a team. Not enough for a wedding.', SMUG],
      ["Hi, I'm Dot. Fact.", 'Chat here is instant. Messages arrive while you are still regretting sending them.', SLY],
      ["Hi, I'm Dot. Small thing.", 'You can delete your own messages. Typos, second thoughts, 3 am ideas. Gone.', SLY],
      ["Hi, I'm Dot. Good to know.", 'Someone being weird? Block them. It removes the follows both ways. Peace restored.', BOSS],
      ["Hi, I'm Dot. Here's a thing.", 'Three reports and a post hides itself until a human checks it. The internet, but polite.', IDEA],
      ["Hi, I'm Dot. Did you know?", 'You can sign up as a Founder, a Builder, or both. Indecisive is also a role. Unofficially.', SLY],
      ["Hi, I'm Dot. Fun fact.", 'Signing up is an email and a 6-digit code. Less effort than ordering chai.', THUMB],
      ["Hi, I'm Dot. New here?", 'Newcomers\' intros get a "Waiting for a reply" spot, so you are not left on read.', LOVE],
      ["Hi, I'm Dot. Here's one.", 'Your first post can be an intro. We even give you endings. "I\'m here to find a co-founder."', IDEA],
      ["Hi, I'm Dot. Something new.", 'After your third post we suggest people you may want to know. Networking, without the awkward samosa.', SLY],
      ["Hi, I'm Dot. Fact of the day.", 'Posts can be questions, articles or plain posts. Rants are posts. We checked.', SMUG],
      ["Hi, I'm Dot. Did you know?", 'Upvote the posts you like. It is free and it makes someone\'s day. Cheaper than coffee.', LOVE],
      ["Hi, I'm Dot. Quick tip.", 'Comments have replies. One level. Enough for a debate, not enough for a war.', SLY],
      ["Hi, I'm Dot. Here's a thing.", 'The Following filter shows only people you follow. The rest of the internet can wait.', IDEA],
      ["Hi, I'm Dot. Fun fact.", 'Posts have topics, so equity questions do not get lost under memes. Mostly.', SMUG],
      ["Hi, I'm Dot. Something new.", 'Add up to 4 photos to a post and crop them right here. Square, portrait, wide. Very Instagram.', OOH],
      ["Hi, I'm Dot. Did you know?", 'Founders write long reads here. Real lessons, fewer "10 habits of billionaires".', READ],
      ["Hi, I'm Dot. Insider info.", 'Pinned posts sit at the top of the feed. The good stuff, first. No algorithm drama.', IDEA],
      ["Hi, I'm Dot. Here's one.", 'Your profile shows what you are building. "Building at…" beats "Open to work" any day.', BOSS],
      ["Hi, I'm Dot. Good to know.", 'Builders can join up to 3 startup teams. Commitment issues, but organised.', SLY],
      ["Hi, I'm Dot. Fact.", 'startsy has an Android app too. Same account, same people, smaller screen.', THUMB],
      ["Hi, I'm Dot. Fun fact.", 'Notifications tell you who followed, commented or replied. Your ego, served fresh.', SMUG],
      ["Hi, I'm Dot. Here's a thing.", 'You choose which emails we send. All, some, or none. Your inbox, your rules.', THUMB],
      ["Hi, I'm Dot. Did you know?", 'Nobody here sells you a course. Rare on the internet. Treasure it.', SMUG],
      ["Hi, I'm Dot. Quick one.", 'Follow someone, they follow back, now you can talk. Like Instagram, but with business plans.', SLY],
      ["Hi, I'm Dot. Something new.", 'Made for India\'s first-time founders. Second-timers welcome. They just act humble.', IDEA],
      ["Hi, I'm Dot. Here's one.", 'Ask "how do I split equity" anonymously. Your best friend never has to know. Yet.', SLY],
      ["Hi, I'm Dot. Fact of the day.", 'Your team sees the tasks, you see the progress bar. Everyone sees who shipped.', WIN],
      ["Hi, I'm Dot. Did you know?", 'You can follow people without them following you. Admiring from a distance is allowed.', LOVE],
      ["Hi, I'm Dot. Good to know.", 'A group owner who leaves hands the group to its longest member. Succession planning, done.', BOSS],
      ["Hi, I'm Dot. Fun fact.", 'There is no premium plan. There is no "unlock". There is just startsy.', THUMB],
      ["Hi, I'm Dot. Here's a thing.", 'Builders here want real projects. Not "equity only, vision unlimited". Probably.', SMUG],
      ["Hi, I'm Dot. Insider info.", 'Your photo gets cropped before upload, so no more half a forehead on your profile.', OOH],
      ["Hi, I'm Dot. Something new.", 'Report a weird message and a human reads it. Not a bot. Well, me sometimes.', SLY],
      ["Hi, I'm Dot. Quick tip.", 'Hiring a builder? Post what you need. People here actually reply.', IDEA],
      ["Hi, I'm Dot. Here's one.", 'I live in the logo. The full stop. Small, like every big idea once was.', WAVE],
      ["Hi, I'm Dot. Fun fact.", 'Your startup idea is safe here. Nobody steals ideas. Doing them is the hard part.', SMUG],
      ["Hi, I'm Dot. Fact.", 'The whole site is dark mode. Built for 2 am founders. Your eyes say thanks.', IDEA],
    ],
    [
      ['Oh. You clicked.', 'You actually clicked. Most people just stare at me.', HAPPY],
      ['You clicked. I am delighted.', 'Curiosity. The first sign of a founder.', HAPPY],
      ['Ooh, a clicker.', 'I like you already. Do not let it go to your head.', HAPPY],
      ['You pressed it. On purpose.', "That's more commitment than most co-founders show.", HAPPY],
      ['Another click. Look at you.', 'Engaged, curious, decisive. Basically investor-ready.', HAPPY],
      ['You want more? Really?', 'Nobody ever wants more of me. I might cry. Happy tears.', { ...HAPPY, tear: true }],
      ['Clicked. Noted. Loved.', 'You stayed for part two. We are basically friends now.', HAPPY],
      ['That click made my day.', 'My day is mostly standing in a logo, but still.', HAPPY],
      ['A click. For me?', "I'd blush, but I'm already green.", HAPPY],
      ['You kept going.', 'That is the whole secret of startups, by the way. You are a natural.', HAPPY],
      ['Yes. More of me.', 'Excellent taste. You will clearly build something good.', HAPPY],
      ['You clicked faster than most founders reply to email.', 'I am impressed. Genuinely.', HAPPY],
    ],
    [
      ['This calls for a dance.', 'Join startsy and I dance every day. Okay, I dance anyway.', DANCE],
      ["I'm so happy I'm dancing.", "Don't look. Okay, look. Then press Join.", DANCE],
      ['Victory dance.', "You haven't joined yet. I'm just very optimistic.", DANCE],
      ['Look at me go.', 'This is what shipping your first feature feels like.', DANCE],
      ['Dance break.', 'Four pixels of rhythm. Join, and I add a fifth.', DANCE],
      ['I only dance for future founders.', 'So. Join, or "just look" at my moves?', DANCE],
      ['My happy dance.', 'Usually saved for funding news. You get it free.', DANCE],
      ['Party in the logo.', 'Everyone is invited. The door is the green button.', DANCE],
      ['Okay, full dance mode.', 'Every new member gets this. It never gets old. I asked myself.', DANCE],
      ['You unlocked the dance.', "There's no badge for it. Just me, wiggling.", DANCE],
      ['Dancing like my startup just got its first user.', 'Want to be that user? The green button.', DANCE],
      ['Pixel party.', 'Join and I teach you the moves. There are four. I made them up.', DANCE],
    ],
  ],
  back: [
    [
      ['Oh, you came back.', 'I was hoping you would. I saved you a pixel.', WAVE],
      ['Welcome back.', 'Your idea has missed you. So have I, a little.', WAVE],
      ['Back so soon?', 'I knew you would miss me. Everyone does, eventually.', SLY],
      ['Hello again, regular.', 'Next time I am getting you a chair.', WAVE],
      ['You again. My favourite.', 'Do not tell the other visitors.', LOVE],
      ['Look who is back.', 'The good ones always come back.', SLY],
      ['Oh hi. Again.', 'At this point we should get matching hoodies.', SLY],
      ['Welcome back to the shop.', 'Same great startsy, same small manager.', WAVE],
      ['You returned.', 'A second look. Investors call that due diligence.', SMUG],
      ['Ah, the thinker is back.', 'Thinking is good. Joining is better. Both are free.', IDEA],
      ['Back for more?', 'The shelves are fully stocked. With people.', WAVE],
      ['Hey, I remember you.', 'I remember everyone. It is my only skill. Well, that and dancing.', WAVE],
    ],
    [
      ['Joining takes a minute.', 'Your idea has been waiting longer than that.', BOSS],
      ['One email, one code, done.', 'Less effort than this visit, honestly.', THUMB],
      ['Fancy joining this time?', 'No pressure. I will dance either way. Better if you join.', SLY],
      ['Join and say hi in the feed.', 'Founders here reply to intros. Sometimes within minutes.', IDEA],
      ['Your seat is still free.', 'I have been keeping it warm. Pixels run hot.', LOVE],
      ['Maybe today is the day.', 'Fun fact: every startup started on a "maybe today".', IDEA],
      ['You keep coming back. That means something.', 'Probably that you should join. I am not a doctor though.', SLY],
      ['Ready when you are.', 'Join startsy, or keep browsing. I will be here either way.', THUMB],
      ['Somebody here is looking for exactly you.', 'They just do not know your name yet. Join and fix that.', IDEA],
      ['The first post is the scariest one.', 'After that it is just fun. Dot promise.', LOVE],
    ],
  ],
  member: [
    [
      ["Oh, it's you. Welcome back.", 'The regulars always get a wave.', WAVE],
      ["Look who's back.", 'Did you ship yet? Kidding. Mostly.', SLY],
      ['Hey, member.', 'Yes, I recognise you. I recognise everyone. It is a lot.', WAVE],
      ['A member. In my shop.', 'Act natural. Nobody will notice the VIP.', SLY],
      ['Welcome back, builder of things.', 'Or founder of things. Either way, things.', WAVE],
      ['Oh good, a familiar face.', 'Strangers are nice, but you are nicer.', LOVE],
      ['Hello again, insider.', 'You know the secret handshake. It is the Open startsy button.', SLY],
      ['The member has arrived.', 'Please hold your applause. Actually, go ahead.', WIN],
      ['You are signed in.', 'Which makes you family. The good kind.', LOVE],
      ['Back on the home page?', 'Feeling nostalgic? It is a nice page. I helped.', SLY],
    ],
    [
      ['Why scroll this whole page again?', "You've seen it. I was there. It was lovely.", SMUG],
      ['This page is for new people.', "You're past that. You're family now.", SLY],
      ['Re-reading the home page?', 'Founders will do anything to avoid their to-do list. I get it.', SMUG],
      ['You already know the tour.', 'You could probably give it. Better than me? No. Close.', SLY],
      ['Nothing new down here.', 'All the action is inside. Your feed, your chats, your HQ.', IDEA],
      ['Scrolling the landing page as a member.', 'Like window-shopping in a shop you already own a key to.', SMUG],
      ['Your people are inside.', 'Messages, posts, maybe a new follower. Who knows.', IDEA],
      ['I could do the whole speech again.', "But you'd rather be inside. I respect that.", SLY],
    ],
    [
      ['Just press Open startsy.', 'The big green button right under me.', DOWN],
      ['Open startsy is right there.', 'Your team might be waiting. Probably with questions.', DOWN],
      ['Go on, press Open startsy.', "Your notifications aren't going to read themselves.", DOWN],
      ['Green button. Under me.', 'The fastest way back to your people.', DOWN],
      ['Shortcut, just for you.', 'Open startsy. Skip the tour. Members get perks.', DOWN],
      ['One click to the good stuff.', 'Open startsy. I will hold the door.', DOWN],
      ['Your feed missed you.', 'Open startsy and go say something smart.', DOWN],
      ['Off you go.', 'Open startsy. I will be here, guarding the logo.', DOWN],
    ],
  ],
}

// The buttons on the hello's last step.
export const LAST = {
  first: { go: ['Join startsy', '/signup', 'intro_join'], stay: 'Just looking' },
  back: { go: ['Join startsy', '/signup', 'intro_join'], stay: 'Still just looking' },
  member: { go: ['Open startsy', '/home', 'intro_open'], stay: "Fine, I'll scroll" },
}

// Poked: one list per poke, getting sillier and fonder (the last list repeats).
export const POKES = [
  [
    ['Oh. Hello.', "That tickles. I'm a full stop, not a button.", OOH],
    ['Hey.', 'Personal space. I have about 100 pixels of it.', OOH],
    ['Boop.', 'You booped the logo. That is a first.', OOH],
    ['Ooh, a poke.', 'Is this how founders say hi now? I like it.', OOH],
  ],
  [
    ['Still not a button.', 'But I appreciate the enthusiasm.', SMUG],
    ['Nope. Still a dot.', 'Very persistent of you. Great founder trait.', SLY],
    ['Poking me will not make you a founder.', 'Joining might. Just saying.', SLY],
    ['Again? Okay.', 'You are very good at clicking things. Startups need that.', SMUG],
  ],
  [
    ['You know the green things are the buttons, right?', 'I am more of a decorative manager.', HUH],
    ['Are you testing me?', 'I passed. Obviously.', HUH],
    ['Is this a feature request?', '"More pokes." Noted. Sent to the team. The team is me.', HUH],
    ['Interesting technique.', 'Most people try the buttons first. You do you.', HUH],
  ],
  [
    ['Okay, I am getting dizzy.', 'Worth it though. Keep going, I guess.', DIZZY],
    ['This is a lot of attention.', 'I am not used to being popular. Pixel blush.', { eyes: 'worried', blush: true }],
    ['Do you poke your co-founder like this too?', 'Lucky co-founder.', SLY],
    ['I have been poked more today than in my whole career.', 'My career started this week, but still.', WORRY],
  ],
  [
    ['Fine. You win.', 'Happy now? I am, weirdly.', LOVE],
    ['Okay, I like you. A bit.', "Don't tell anyone.", LOVE],
    ['We are friends now.', 'That is how it works. I do not make the rules. Actually I do.', LOVE],
    ['You have poked your way into my heart.', 'It is one pixel big. You are in it.', LOVE],
  ],
  [
    ['Okay, you really like poking things.', 'Have you considered a career in testing apps?', DIZZY],
    ['I see stars. Actually, pixels.', 'Pretty ones, though.', DIZZY],
    ['Record broken.', 'Most pokes ever. You should put that on your profile.', DIZZY],
    ['I give up. You are the champion.', 'Now imagine that energy on a startup. Scary.', DIZZY],
  ],
]

export const SCROLLED = [
  ['Scrolling will not make me talk faster.', 'Tap anywhere instead. Or Skip, if you must.', WORRY],
  ['Hey. Eyes up here.', "The page isn't going anywhere. Neither am I.", WORRY],
  ['Patience. I am mid-sentence.', 'Which, for a full stop, is impressive.', WORRY],
  ['Ooh, eager.', 'I like it. Tap to move on, the page is waiting under me.', OOH],
  ['Wait for me.', 'I have tiny legs. Tap and I will hurry.', WORRY],
  ['The page is on pause.', 'Just for a moment. Tap to keep going, or Skip.', WORRY],
]

export const ASLEEP = [
  ["I'll wait. I'm a dot. I have time.", '', SLEEP],
  ['Wake me when you decide.', '', SLEEP],
  ['Taking a power nap.', 'Like every founder at 4 pm.', SLEEP],
  ['Zzz.', 'Dreaming of your first post.', SLEEP],
  ['Resting my pixels.', 'Tap me awake whenever you like.', SLEEP],
  ['Just closing my eyes for a second.', 'Totally not sleeping. Tap if you need me.', SLEEP],
]

// The guide: what he says about each part of the page as he follows the visitor down it ("Just looking").
export const GUIDE = {
  start: {
    touch: [
      ['Okay, swipe up. I will come with you.', "Don't worry, I won't talk the whole time. Probably.", BOSS],
      ['Tour time. Swipe up.', "I'll be your guide. Tips appreciated. Joining counts as a tip.", WAVE],
      ['Go on, swipe up.', "I'll ride along. I'm small, I don't take much space.", WAVE],
      ['Swipe and I follow.', 'Like a very small, very green tour guide.', WAVE],
      ['Let us walk the shop together.', 'Swipe up. I know where everything is.', BOSS],
    ],
    mouse: [
      ['Okay, scroll. I will come with you.', "Don't worry, I won't talk the whole time. Probably.", BOSS],
      ['Tour time. Scroll down.', "I'll be your guide. Tips appreciated. Joining counts as a tip.", WAVE],
      ['Go on, scroll.', "I'll ride along. I'm small, I don't take much space.", WAVE],
      ['Scroll and I follow.', 'Like a very small, very green tour guide.', WAVE],
      ['Let us walk the shop together.', 'Scroll down. I know where everything is.', BOSS],
    ],
  },
  top: [
    ['Back to the top.', 'A second look. I respect a careful founder.', SLY],
    ['Going back up?', 'The big green word is worth another look. I am biased.', SMUG],
    ['The top again.', 'Most people only restart like this with their startup.', SMUG],
    ['Starting over?', 'Fresh starts are very on brand here.', IDEA],
  ],
  connect: [
    ["This one's about finding people.", 'Follow them. If they follow back, you can message. Simple.', IDEA],
    ['See Rohan? Rohan replies.', 'Be more like Rohan.', SLY],
    ['Builders hang out here.', 'Coders, designers, marketers. People who make things.', SLY],
    ['This is where co-founders meet.', 'Like a matrimony site, but the dowry is equity.', SLY],
    ['Need a developer? Look here.', 'They are looking for founders too. It is mutual.', IDEA],
    ['Your future team is in this card.', 'Probably. I cannot see the future. I can see pixels.', IDEA],
  ],
  post: [
    ['Anonymous questions.', "For when 'how do I split equity with my best friend' feels awkward.", SLY],
    ['31 upvotes on a pricing question.', 'People care about money. Shocking.', OOH],
    ['Post your idea here.', 'Nobody will steal it. Doing it is the hard part.', SMUG],
    ['Ask anything here.', 'Someone has been there before. They will tell you. Kindly.', IDEA],
    ['Your first post can be a hello.', 'People reply to intros. It feels nice. I checked.', LOVE],
    ['This is the feed.', 'Questions, wins, lessons. Fewer motivational quotes. You are welcome.', SMUG],
  ],
  hq: [
    ['HQ. The grown-up part.', 'Tasks, deadlines, a ship log. Scary. Useful.', BOSS],
    ['Look, a progress bar.', '5 of 8 shipped. Better than most startups.', WIN],
    ['The ship log is proof you did things.', 'Great for investors. And your mum.', THUMB],
    ['Your startup, organised.', 'One place instead of fourteen WhatsApp groups.', WIN],
    ['Tasks with due dates.', 'Deadlines, but friendly ones. Mostly.', BOSS],
    ['Ship it.', 'Best button in the whole app. Pressing it feels amazing.', WIN],
  ],
  intro: [
    ['Do not read this.', 'Trust me. Just join.', BOSS],
    ["That's a lot of words.", 'Summary: join, find people, build stuff.', SMUG],
    ['Someone spent hours on this paragraph.', 'The buttons under it are more fun, though.', SLY],
    ['You are reading the long bit. Respect.', 'The short version is the green button.', READ],
    ['The story of startsy.', 'Spoiler: it ends with you joining.', SLY],
    ['A whole paragraph.', 'Reading it makes you 2% more founder. Joining makes it 100.', READ],
  ],
  preview: [
    ['Real posts. Real people.', 'Some of them even make sense.', READ],
    ["This is what's happening inside.", 'Asking, answering, cheering. Lurking is allowed too.', READ],
    ['Want to reply? You need an account.', "I don't make the rules. Actually I do. Join.", BOSS],
    ['People actually answer here.', 'Rare on the internet. We are quite proud of it.', LOVE],
    ['A sneak peek of the feed.', 'Inside there is more. And it changes every day.', IDEA],
  ],
  articles: [
    ['Articles. Long reads.', 'For when you want to feel productive while sitting down.', READ],
    ['Founders wrote these.', 'Lessons learned the hard way, so you get them the easy way.', READ],
    ['Good reads ahead.', 'Grab chai. I will wait.', READ],
    ['Tap one.', 'Even I read them. I have a lot of free time.', SLY],
  ],
  end: [
    ['You made it to the end.', 'Impressive. Now the buttons. Please.', WIN],
    ['End of the page.', 'Nothing left to scroll. The fun part is inside.', SMUG],
    ['You read everything.', 'You are now "just looking" at a professional level.', SMUG],
    ['That is the whole shop.', 'Thanks for walking around with me. The door is the green button.', LOVE],
    ['The end. Or the start.', 'Depends on which button you press.', IDEA],
  ],
}

// One line from a list, never the one this browser got last time for the same `key`.
export function pick(key, list) {
  let last = {}
  try { last = JSON.parse(localStorage.getItem('startsy.dot') || '{}') } catch { /* fresh start */ }
  let i = Math.floor(Math.random() * list.length)
  if (list.length > 1 && i === last[key]) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
  try { localStorage.setItem('startsy.dot', JSON.stringify({ ...last, [key]: i })) } catch { /* private mode */ }
  return list[i]
}

// ---------- Dot as the shop manager (2026-12-17) ----------
// The founder: "the website is my store; Dot manages the store and greets the customer", reacting to what each
// visitor actually does. DotGuide watches for these and says one (with a pause between remarks, so he never chatters).
export const BEHAVIOUR = {
  fast: [
    ['Whoa. Slow down.', 'Some good stuff is whizzing past. Give it a second.', WORRY],
    ['Speed-reading, are we?', 'Scroll a bit slower. The cards are nicer up close.', WORRY],
    ["This isn't a reel.", "You're allowed to stop and look. It's free.", SMUG],
    ['Easy on the scrolling.', "I have tiny legs. I can't keep up.", DIZZY],
    ['Zoom.', 'Founder speed. I like it. But the cards are worth a pause.', OOH],
    ['Where are we going so fast?', 'Wait for me. I am the tour guide.', WORRY],
  ],
  lost: [
    ['Looking for something?', "The Join button. It's always the Join button.", HUH],
    ['Up, down, up, down.', "Can't decide? Classic founder. Very normal.", SMUG],
    ['Lost? I work here.', 'People up top, posts in the middle, HQ below. Join is everywhere.', HUH],
    ['Need a map?', 'You are here. The good stuff is behind the green button.', HUH],
    ['Doing laps?', 'Good exercise. The Join button is on every lap.', SLY],
  ],
  idle: [
    ['Still there?', "Take your time. I'm not paid by the hour. I'm not paid at all.", HUH],
    ['Thinking it over?', 'Good. Thinking is how every startup starts.', IDEA],
    ["You've gone quiet.", 'Did you start building? Without me?', HUH],
    ['Taking a moment?', 'Big decisions deserve one. So do small dots.', HUH],
    ['I will just wait here.', 'Looking cute. Professionally.', SLY],
    ['Daydreaming about your startup?', 'Same. I mean mine. I mean yours.', IDEA],
  ],
  wake: [
    ["Oh. You're back.", "I wasn't sleeping. I was resting my pixels.", OOH],
    ['Ah, there you are.', 'I definitely did not nap.', OOH],
    ['Hm? Yes. Awake.', 'Fully alert. Very managerial.', OOH],
    ['Welcome back.', 'I kept the shop open for you.', WAVE],
  ],
  hoverJoin: [
    ["Go on. It doesn't bite.", 'I checked. Twice.', SLY],
    ['Your cursor is right there.', 'One click. Very small commitment.', SLY],
    ["That's the one.", 'I have a good feeling about this.', LOVE],
    ['Ooh, so close.', 'I am holding my breath. I do not breathe, but still.', OOH],
    ['Good choice.', 'Best button on the page. I would know, I live here.', LOVE],
    ['Press it, press it.', 'I will do the dance. The good one.', WIN],
  ],
  hoverLogin: [
    ['Oh, a member.', "Why didn't you say so? Come in, come in.", WAVE],
    ['Logging in?', 'Welcome back. Wipe your feet.', WAVE],
    ['Ah, one of ours.', 'The door is always open for you.', WAVE],
    ['Back to work?', 'Your feed has been busy. I peeked.', SLY],
  ],
  exit: [
    ['Leaving already?', "I didn't even get to show you the HQ.", SAD],
    ['Wait.', 'At least look at the cards on your way out.', SAD],
    ["Oh, you're going?", 'Come back soon. I will keep your spot warm.', SAD],
    ['Before you go.', 'Joining takes a minute. Then you come back as family.', HUH],
    ['See you soon?', 'I will be right here. Guarding the logo.', WAVE],
  ],
  tabBack: [
    ['Welcome back.', "I didn't touch anything. Mostly.", SLY],
    ['Oh, you were in another tab.', 'Comparing us with someone? Understandable. We win though.', SMUG],
    ['Back from your other 37 tabs?', 'Founder life.', SMUG],
    ['There you are.', 'I kept everything exactly where you left it.', WAVE],
    ['Missed me?', 'I missed you. It was quiet here.', LOVE],
  ],
  copy: [
    ['Copying our words?', 'Flattered. Credit the dot.', LOVE],
    ['Taking notes?', 'I like you already.', LOVE],
    ['Saving that for later?', 'Smart. Or join, and it is always here.', SLY],
    ['Ooh, a quote.', 'Put my name on it. Dot, startsy, 2026.', LOVE],
  ],
  rage: [
    ['Easy.', "Clicking harder doesn't make things faster. Ask any developer.", WORRY],
    ['Tap tap tap tap.', "Everything okay? Need a hug? I'm square, but I try.", WORRY],
    ['Lots of clicks.', 'If something is stuck, it is not you. Probably the internet.', WORRY],
    ['Whoa, drummer.', 'Nice rhythm. Want to dance instead?', OOH],
  ],
  resize: [
    ['Ooh, a new size.', 'I look good at every size. Trust me.', SLY],
    ['Making me smaller?', "I'm already a dot. There's not much left.", HUH],
    ['Stretching the window?', 'I stretch too. Mostly my pixels.', SLY],
    ['Rearranging the shop?', 'Go ahead. Everything fits. I checked.', THUMB],
  ],
  endFast: [
    ['That was quick.', 'Speed tour complete. The Join button is just as fast.', WIN],
    ['Speedrun complete.', 'Now try the Join button. Also very fast.', WIN],
    ['Already at the bottom?', 'Efficient. Founders like you get things done.', THUMB],
    ['New record.', 'Shortest tour ever. I am a little proud, honestly.', WIN],
  ],
  endSlow: [
    ['You read all of it.', "I'm genuinely proud. Join, and I'll be prouder.", LOVE],
    ['A real reader.', 'Rare. We need people like you inside.', LOVE],
    ['Every single word.', 'You are thorough. Builders will love you.', LOVE],
    ['That was a proper visit.', 'Thank you for taking your time. Most people do not.', LOVE],
  ],
  skipped: [
    ['Skipped my speech.', "Fair. I'll be down here if you need me.", SLY],
    ['Fine. No speech.', "I'll just stand here and look helpful.", SMUG],
    ['Skipped. Noted.', "I'll be in the corner. Managing things.", BOSS],
    ['Straight to business.', 'I like that. I will be in the corner.', THUMB],
    ['No speech? No problem.', 'I am also good at standing quietly. Very good.', SLY],
    ['Okay, you drive.', 'I will follow along and keep my comments short. Ish.', WAVE],
  ],
}

// Where this visitor came from (a ?utm_source= tag, else the site that sent them).
function source() {
  try {
    const tag = new URLSearchParams(window.location.search).get('utm_source') || ''
    const ref = document.referrer ? new URL(document.referrer).hostname : ''
    const s = `${tag} ${ref}`.toLowerCase()
    for (const [k, words] of [['linkedin', ['linkedin', 'lnkd']], ['instagram', ['instagram', 'ig']], ['whatsapp', ['whatsapp', 'wa.me']], ['google', ['google']], ['x', ['twitter', 't.co', 'x.com']], ['youtube', ['youtube', 'youtu.be']]]) {
      if (words.some((w) => s.split(/[\s.]/).includes(w) || s.includes(w + '.'))) return k
    }
  } catch { /* no source */ }
  return null
}
const FROM = {
  linkedin: [
    ['Oh, someone from LinkedIn.', 'Relax. Nobody here is "humbled to announce" anything.', WAVE],
    ['A LinkedIn visitor.', 'You can drop the corporate voice. We talk normally here.', WAVE],
    ['From LinkedIn. Welcome.', 'Here you can share a win without "thrilled to share". Try it.', WAVE],
  ],
  instagram: [
    ['From Instagram? Welcome.', "It's like reels, except here you build things.", WAVE],
    ['Came from Instagram.', 'Same scrolling, better outcome. Probably.', WAVE],
    ['Hi, Instagram friend.', 'No filters here. Well, one. The Following filter.', WAVE],
  ],
  whatsapp: [
    ['Someone sent you here on WhatsApp.', 'Good friend. Keep them.', WAVE],
    ['A WhatsApp forward that is actually useful.', 'A first, honestly.', WAVE],
  ],
  google: [
    ['You googled your way here.', 'Smart. I like a founder who looks things up.', WAVE],
    ['Google sent you. Good search.', 'You found the right place. I would say that, but it is true.', WAVE],
  ],
  x: [
    ['From X? Welcome.', 'Here people reply without starting a fight.', WAVE],
    ['Hello, X visitor.', 'Calmer here. The loudest thing is me.', WAVE],
  ],
  youtube: [
    ['From YouTube? Welcome.', 'No ads here. Just me. Slightly cuter.', WAVE],
    ['A YouTube visitor.', 'Think of me as the one interruption you will actually enjoy.', WAVE],
  ],
}
const NIGHT = [
  ['Up at this hour?', 'Of course you are. Founder.', IDEA],
  ["It's past midnight.", 'The best ideas happen now. Let us find yours.', IDEA],
  ['Late night?', 'The best ideas show up after midnight. So do I.', IDEA],
  ['Still awake?', 'Me too. Logos never sleep.', IDEA],
]
const MORNING = [
  ['Up early.', "Either a founder, or you haven't slept. Both count.", WAVE],
  ['Good morning.', 'Early founder gets the co-founder. That is the saying, right?', WAVE],
  ['Morning.', 'Coffee in one hand, startsy in the other. Perfect.', WAVE],
]
const MEMBER_NIGHT = [
  ['Working at this hour?', 'Respect. Open startsy. Your team is probably asleep.', IDEA],
  ['Night shift?', 'Your team chat is quiet. Perfect time to plan.', IDEA],
  ["Late, isn't it?", 'Open startsy, do one thing, then sleep. Deal?', IDEA],
]

// The first thing he says, fitted to this visitor: where they came from, how often they have been here, the time.
// null keeps the usual first line.
export function opener(kind, visits) {
  if (kind === 'first') return null // the first step is always something new about startsy (founder)
  const h = new Date().getHours()
  if (kind === 'member') return h < 5 ? pick('member-night', MEMBER_NIGHT) : null
  const from = source()
  if (from) return pick(`from-${from}`, FROM[from])
  if (kind === 'back' && visits >= 3) {
    return pick('visits', [
      [`Visit number ${visits}.`, 'At this point you live here. Might as well join.', SMUG],
      [`This is visit ${visits}.`, "I'm starting to think you like it here.", SLY],
      [`Visit ${visits}.`, 'You are basically a regular. Regulars get the dance.', LOVE],
      [`Visit number ${visits}. Welcome back.`, 'I keep count because I care. And because I am nosy.', SLY],
    ])
  }
  if (h < 5) return pick('night', NIGHT)
  if (h < 9) return pick('morning', MORNING)
  return null
}
