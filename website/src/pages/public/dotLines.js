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

// The hello, one list of choices per step.
export const SCRIPTS = {
  first: [
    [
      ["Oh. A visitor. Hi, I'm Dot.", 'The full stop in startsy. Small, like every big idea once was.', WAVE],
      ["Hi. I'm Dot.", 'Technically a full stop. Emotionally, a founder.', WAVE],
      ["Oh good, a human. I'm Dot.", 'I live at the end of startsy. The rent is very low.', WAVE],
      ['Hello. Dot here.', 'Yes, the dot from the logo. I got bored and came out.', WAVE],
    ],
    [
      ["Let me guess. You've got a startup idea.", 'Everyone does. Your cousin has three.', SMUG],
      ['You have an idea. I can tell.', "It's in your eyes. Also in your notes app, 47 times.", SMUG],
      ['Big idea, no team?', 'Classic. Very 2 am of you.', IDEA],
      ['Another future unicorn. How exciting.', 'Said every LinkedIn post ever.', SMUG],
    ],
    [
      ["What you don't have is a team. That's what this place is for.", 'Find builders, follow founders, message them once you follow each other.', IDEA],
      ["Ideas are cheap. People who'll build them aren't.", 'Here you find them. Builders, founders, people who actually reply.', IDEA],
      ['Your co-founder should not be the roommate who "knows Python".', 'Find real builders here. Follow, get followed back, talk.', SLY],
    ],
    [
      ["Stuck? Ask anything. Anonymously, if you're shy.", 'Nobody will know it was you. Except me. I know everything.', SLY],
      ['Got a dumb question? Ask it anyway.', "Post it anonymously. I won't tell. I don't even have a mouth. Mostly.", SLY],
      ["Ask founders who've already been there.", 'Anonymously, so your current boss never finds out.', SLY],
    ],
    [
      ['Then run the whole thing from one HQ.', 'Team, tasks, reviews and a ship log. Less WhatsApp chaos, more shipping.', WIN],
      ['Got a team? Give them an HQ.', 'Tasks, reviews, a ship log. Your 14 WhatsApp groups can retire.', WIN],
      ['HQ is where "I\'ll do it tomorrow" gets a due date.', 'Tasks, team, reviews and a ship log, in one place.', WIN],
    ],
    [
      ["And it's free.", 'Unlike that agency quoting ₹2 lakh for a login page.', MAD],
      ['Cost? Zero.', 'Cheaper than your chai habit. Significantly.', THUMB],
      ['Free. Yes, really.', "I checked twice. I'm a dot, I have time.", THUMB],
    ],
    [
      ['Right. Join, or scroll around pretending to "just look".', 'I can tell either way.', BOSS],
      ['So. Join, or keep "just browsing"?', 'No pressure. Lots of judgement, but no pressure.', BOSS],
      ['Your move.', "Join now, or scroll and I'll follow you around. Your choice.", BOSS],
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
