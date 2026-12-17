// Everything Dot says on startsy.in (2026-12-17). The founder asked for an obviously witty, sarcastic Dot who feels new
// on every visit, so each moment has several lines and `pick` chooses one at random, never the one this browser saw
// last time. Each line is [what he says, a smaller second line, his pose] (poses: `lib/dot.js`, the founder's DOT.md).
// Rules for new lines: tease the situation (founder life, the page, Dot himself), never insult the visitor; no
// exclamation marks; keep each under ~90 characters so it fits on a phone.

const WAVE = { eyes: 'wink', mouth: 'tongue', blush: true, arms: 'wave' }
const SMUG = { eyes: 'sleepy', mouth: 'smirk' }
const IDEA = { eyes: 'star', mark: 'spark' }
const SLY = { eyes: 'wink', mouth: 'smirk' }
const WIN = { eyes: 'squint', mouth: 'grin', arms: 'up', mark: 'spark' }
const MAD = { eyes: 'angry', mark: 'anger' }
const BOSS = { eyes: 'determined', arms: 'hips' }
const DOWN = { eyes: 'n', look: -1, lookY: 1, mark: '!' }
const HUH = { eyes: 'n', mark: '?' }
const LOVE = { eyes: 'heart', blush: true, mark: 'heart' }
const OOH = { eyes: 'wide', mouth: 'o', mark: '!' }
const READ = { eyes: 'n', lookY: 1 }
const THUMB = { eyes: 'determined', arms: 'thumb' }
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
      ['Clicked. Noted. Loved.', 'Most visitors leave by now. You stayed. Respect.', HAPPY],
      ['That click made my day.', 'My day is mostly standing in a logo, but still.', HAPPY],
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
    ],
  ],
  back: [
    [
      ['Oh. You again.', 'Still "just looking"? Bold strategy.', SMUG],
      ['Welcome back.', "Your idea called. It's lonely.", WAVE],
      ['Back so soon?', "I knew you'd miss me.", SLY],
      ['Ah, the window shopper returns.', 'The window is free. So is the shop.', SMUG],
    ],
    [
      ['Joining takes a minute.', 'Your idea has been waiting longer than that.', BOSS],
      ['One email, one code, done.', 'Less effort than this visit.', BOSS],
      ['Every visit without joining, a dot loses a pixel.', 'Look at me. Think about it.', { eyes: 'sad', tear: true }],
    ],
  ],
  member: [
    [
      ["Oh, it's you. Welcome back.", '', WAVE],
      ["Look who's back.", "Did you ship yet? Don't answer that.", SLY],
      ['Hey, member.', 'Yes, I recognise you. I recognise everyone. It is a lot.', WAVE],
    ],
    [
      ['Why scroll this whole page again?', "You've seen it. I was there.", SMUG],
      ["You're signed in. Why are you here?", "This page is for strangers. You're family now. Annoying family.", SMUG],
      ['Re-reading the home page?', 'Founders will do anything to avoid actual work.', SMUG],
    ],
    [
      ['Just press Open startsy.', 'The big green button right under me. Hard to miss. Somehow people manage.', DOWN],
      ['Open startsy is right there.', 'Your team is waiting. Probably.', DOWN],
      ['Go on, press Open startsy.', "Your notifications aren't going to ignore themselves.", DOWN],
    ],
  ],
}

// The buttons on the hello's last step.
export const LAST = {
  first: { go: ['Join startsy', '/signup', 'intro_join'], stay: 'Just looking' },
  back: { go: ['Join startsy', '/signup', 'intro_join'], stay: 'Still just looking' },
  member: { go: ['Open startsy', '/home', 'intro_open'], stay: "Fine, I'll scroll" },
}

// Poked: one list per poke, getting crosser (the last list repeats).
export const POKES = [
  [['Ow.', "I'm a full stop, not a button.", OOH], ['Hey.', 'Personal space. I have about 100 pixels of it.', OOH], ['Excuse me?', 'Poking is not a feature.', OOH]],
  [['Still not a button.', '', SMUG], ['Nope. Still a dot.', '', SMUG], ['Poking me will not make you a founder.', 'Joining might.', SMUG]],
  [['You know the green things are the buttons, right?', '', HUH], ['Are you testing me?', 'I passed. You did not.', HUH]],
  [['This is harassment of a punctuation mark.', '', MAD], ['I will end this sentence. Permanently.', '', MAD], ['Do you poke your co-founder like this too?', '', MAD]],
  [['Fine. You win.', 'Happy now?', LOVE], ['Okay, I like you. A bit.', "Don't tell anyone.", LOVE]],
  [['Okay, you really like poking things.', 'Have you considered a career in QA testing?', { eyes: 'dizzy', sweat: true }], ['I see stars. Actually, pixels.', '', { eyes: 'dizzy', sweat: true }]],
]

export const SCROLLED = [
  ['Scrolling will not make me talk faster.', 'Tap anywhere instead. Or Skip, if you must.', { eyes: 'worried', sweat: true }],
  ['Hey. Eyes up here.', "The page isn't going anywhere. Neither am I.", { eyes: 'worried', sweat: true }],
  ['Patience. I am mid-sentence.', 'Which, for a full stop, is impressive.', { eyes: 'worried', sweat: true }],
]

export const ASLEEP = [
  ["I'll wait. I'm a dot. I have time.", '', { eyes: 'shut', mark: 'zz' }],
  ['Wake me when you decide.', '', { eyes: 'shut', mark: 'zz' }],
  ['Still thinking? Founders usually take longer. Fine.', '', { eyes: 'shut', mark: 'zz' }],
]

// The guide: what he says about each part of the page as he follows the visitor down it ("Just looking").
export const GUIDE = {
  start: {
    touch: [
      ['Fine. Swipe up. I will follow you.', "Don't worry, I won't talk the whole time. Probably.", BOSS],
      ['Okay, tourist. Swipe up.', "I'll be your guide. Tips appreciated.", WAVE],
      ['Go on, swipe up.', "I'll ride along. I'm small, I don't take much space.", WAVE],
    ],
    mouse: [
      ["Fine. Scroll. I'll follow you.", "Don't worry, I won't talk the whole time. Probably.", BOSS],
      ['Okay, tourist. Scroll down.', "I'll be your guide. Tips appreciated.", WAVE],
      ['Go on, scroll.', "I'll ride along. I'm small, I don't take much space.", WAVE],
    ],
  },
  top: [
    ['Going back up?', 'Lost something? Probably your motivation.', SMUG],
    ['Back to the start.', 'Bold. Most people only do this with their startup.', SMUG],
  ],
  connect: [
    ["This one's about finding people.", 'Follow them. If they follow back, you can message. Like Instagram, but with business plans.', IDEA],
    ['See Rohan? Rohan replies.', 'Be more like Rohan.', SLY],
    ['Builders hang out here.', "Real ones. Not 'I watched one YouTube course' ones. Mostly.", SLY],
  ],
  post: [
    ['Anonymous questions.', "For when 'how do I split equity with my best friend' feels awkward.", SLY],
    ['31 upvotes on a pricing question.', 'People care about money. Shocking.', OOH],
    ['Post your idea here.', 'Nobody will steal it. Doing it is the hard part. Trust me.', SMUG],
  ],
  hq: [
    ['HQ. The grown-up part.', 'Tasks, deadlines, a ship log. Scary. Useful.', BOSS],
    ['Look, a progress bar.', '5 of 8 shipped. Better than most startups.', WIN],
    ['The ship log is proof you did things.', 'Great for investors. And your mum.', THUMB],
  ],
  intro: [
    ['Do not read this.', 'Trust me. Just join.', BOSS],
    ["That's a lot of words.", 'Summary: join, find people, build stuff.', SMUG],
    ['Someone spent hours on this paragraph.', 'The buttons under it are more fun.', SMUG],
    ['You are reading the long bit. Respect.', 'The short version is the green button.', READ],
  ],
  preview: [
    ['Real posts. Real people.', 'Some of them even make sense.', READ],
    ["This is what's happening inside.", 'You could be asking. Or answering. Or lurking. Lurking is free too.', READ],
    ['Want to reply? You need an account.', "I don't make the rules. Actually I do. Join.", BOSS],
  ],
  articles: [
    ['Articles. Long reads.', 'For when you want to feel productive without being productive.', READ],
    ['Founders wrote these.', 'Some of them even finished.', SMUG],
  ],
  end: [
    ['You made it to the end.', 'Impressive. Now the buttons. Please.', WIN],
    ['End of the page.', 'Nothing left to scroll. Except your excuses.', SMUG],
    ['You read everything.', 'You are now "just looking" at a professional level.', SMUG],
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
const SAD = { eyes: 'sad', tear: true }
const WORRY = { eyes: 'worried', sweat: true }
export const BEHAVIOUR = {
  fast: [
    ['Whoa. Slow down.', 'It took weeks to make this page. Give it more than three seconds.', WORRY],
    ['Speed-reading, are we?', 'Scroll slower. At least pretend to read it once.', WORRY],
    ["This isn't a reel.", "You're allowed to stop and look. It's free.", SMUG],
    ['Easy on the scrolling.', "I have tiny legs. I can't keep up.", { eyes: 'dizzy', sweat: true }],
  ],
  lost: [
    ['Looking for something?', "The Join button. It's always the Join button.", HUH],
    ['Up, down, up, down.', "Can't decide? Classic founder.", SMUG],
    ['Lost? I work here. Ask me.', "Actually, don't. Just press Join.", HUH],
  ],
  idle: [
    ['Still there?', "Take your time. I'm not paid by the hour. I'm not paid at all.", HUH],
    ['Thinking it over?', "Good. Think fast though. Your competitor isn't sleeping.", HUH],
    ["You've gone quiet.", 'Did you start building? Without me?', SAD],
  ],
  wake: [
    ["Oh. You're back.", "I wasn't sleeping. I was resting my pixels.", OOH],
    ['Ah, there you are.', 'I definitely did not nap.', OOH],
  ],
  hoverJoin: [
    ["Go on. It doesn't bite.", 'I checked. Twice.', SLY],
    ['Your cursor is right there.', 'One click. Very small commitment.', SLY],
    ["That's the one.", 'I have a good feeling about this.', LOVE],
  ],
  hoverLogin: [
    ['Oh, a member.', "Why didn't you say so? Come in, come in.", WAVE],
    ['Logging in?', 'Welcome back. Wipe your feet.', WAVE],
  ],
  exit: [
    ['Leaving already?', "I didn't even get to show you the HQ.", SAD],
    ['Wait.', 'At least look at the cards on your way out.', SAD],
    ["Oh, you're going?", 'Fine. Your idea will still be here. Unbuilt.', SAD],
  ],
  tabBack: [
    ['Welcome back.', "I didn't touch anything. Mostly.", SLY],
    ['Oh, you were in another tab.', 'Comparing us with someone? Rude. Understandable.', SMUG],
    ['Back from your other 37 tabs?', 'Founder life.', SMUG],
  ],
  copy: [
    ['Copying our words?', 'Flattered. Credit the dot.', LOVE],
    ['Taking notes?', 'I like you already.', LOVE],
  ],
  rage: [
    ['Easy.', "Clicking harder doesn't make things faster. Ask any developer.", WORRY],
    ['Tap tap tap tap.', "Everything okay? Need a hug? I'm square, but I try.", WORRY],
  ],
  resize: [
    ['Stop resizing me.', 'I look good at every size. Trust me.', MAD],
    ['Making me smaller?', "Rude. I'm already a dot.", MAD],
  ],
  endFast: [
    ['That was quick.', 'Did you read anything? Be honest.', SMUG],
    ['Speedrun complete.', 'Now try the Join button. Also very fast.', WIN],
  ],
  endSlow: [
    ['You read all of it.', "I'm genuinely proud. Join, and I'll be prouder.", LOVE],
    ['A real reader.', 'Rare. We need people like you inside.', LOVE],
  ],
  skipped: [
    ['Skipped my speech. Rude.', "I'll be down here if you need me. You will.", SMUG],
    ['Fine. No speech.', "I'll just stand here and judge quietly.", SMUG],
    ['Skipped. Noted.', "I'll be in the corner. Managing things.", BOSS],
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
  linkedin: [['Oh, someone from LinkedIn.', 'Relax. Nobody here is "humbled to announce" anything.', WAVE], ['A LinkedIn visitor.', 'You can drop the corporate voice. We talk normally here.', WAVE]],
  instagram: [['From Instagram? Welcome.', "It's like reels, except here you build things.", WAVE], ['Came from Instagram.', 'Same scrolling, better outcome. Probably.', WAVE]],
  whatsapp: [['Someone sent you here on WhatsApp.', 'Good friend. Keep them.', WAVE], ['A WhatsApp forward that is actually useful.', 'A first, honestly.', WAVE]],
  google: [['You googled your way here.', 'Smart. I like a founder who looks things up.', WAVE]],
  x: [['From X? Brave.', 'Here people reply without starting a fight.', WAVE]],
  youtube: [['From YouTube? Welcome.', 'No ads here. Just me. Slightly worse.', WAVE]],
}
const NIGHT = [['Up at this hour?', 'Of course you are. Founder.', IDEA], ["It's past midnight.", 'The best ideas and the worst ones happen now. Let us find out which.', IDEA]]
const MORNING = [['Up early.', "Either a founder, or you haven't slept. Both count.", WAVE]]
const MEMBER_NIGHT = [['Working at this hour?', 'Respect. Open startsy. Your team is probably asleep.', IDEA]]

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
    ])
  }
  if (h < 5) return pick('night', NIGHT)
  if (h < 9) return pick('morning', MORNING)
  return null
}
