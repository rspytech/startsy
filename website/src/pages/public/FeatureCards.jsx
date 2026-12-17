// The three cards on the entry page (2026-12-15): each says what a member gets, over a slice of the real app
// drawn with made-up people. They tell one small story: you meet a builder (Rohan), ask a hard question
// anonymously, then run the startup with him in HQ. The app slices are pictures only: `inert` keeps every
// button and link in them out of reach of taps, keyboards and screen readers (the headline says it in words).
import { useRef } from 'react'
import { motion, useMotionTemplate, useScroll, useTransform } from 'framer-motion'
import PostCard, { AuthorLine } from '../../components/PostCard'
import { FounderCard } from '../../components/HqCard'
import { ItemRow } from '../app/hq/parts'
import { Avatar } from '../../components/ui'
import { Markdown } from '../../lib/markdown'
import { roleLabel } from '../../lib/format'

const ago = (hours) => new Date(Date.now() - hours * 36e5).toISOString()
const inDays = (days) => new Date(Date.now() + days * 864e5).toISOString()

const ROHAN = { id: 'u2', username: 'rohan', name: 'Rohan Desai', roles: ['builder'], place: 'Pune', line: 'React Native developer. Shipped 3 apps.' }
const ANANYA = { id: 'u1', username: 'ananya', name: 'Ananya Iyer', roles: ['founder'], place: 'Bengaluru', line: 'Built and sold a tea brand. Now on my second.' }

// Same look as "People you may want to know" in the Community, then a message once you follow each other.
function ConnectSlice() {
  return (
    <>
      <ul className="flex gap-2 border-b border-line px-3 py-3 sm:gap-3 sm:px-4 sm:py-4">
        {[ANANYA, ROHAN].map((u) => (
          <li key={u.id} className="flex w-44 shrink-0 flex-col max-sm:w-auto max-sm:min-w-0 max-sm:flex-1 rounded-xl border border-line bg-surface p-3">
            <span className="flex flex-1 flex-col gap-2">
              <Avatar user={u} size={44} />
              <span className="truncate font-medium text-ink">{u.name}</span>
              <span className="truncate text-xs text-muted">{roleLabel(u.roles)} · {u.place}</span>
              <span className="line-clamp-2 text-sm text-soft max-lg:hidden">{u.line}</span>
            </span>
            <span className={`btn mt-3 !min-h-9 text-sm ${u === ROHAN ? 'btn-quiet' : 'btn-go'}`}>{u === ROHAN ? 'Following' : 'Follow'}</span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-2 px-4 py-3 sm:py-4">
        <li className="flex flex-col items-start">
          <span className="mb-0.5 ml-3 text-xs text-muted">{ROHAN.name}</span>
          <span className="max-w-[80%] rounded-2xl rounded-bl-md bg-raised px-3.5 py-2 text-ink">
            <span className="block">Saw your tiffin post. I build ordering apps. Want to team up?</span>
            <span className="mt-0.5 block text-right text-[0.6875rem] text-muted">7:42 pm</span>
          </span>
        </li>
        <li className="flex flex-col items-end">
          <span className="max-w-[80%] rounded-2xl rounded-br-md bg-go px-3.5 py-2 text-on-go">
            <span className="block">Yes. Thursday, 7 pm?</span>
            <span className="mt-0.5 block text-right text-[0.6875rem] text-on-go/70">7:45 pm</span>
          </span>
        </li>
      </ul>
    </>
  )
}

// A real Community post card (an anonymous question) and the first reply under it.
function PostSlice() {
  const question = {
    id: 'demo', type: 'question', anonymous: true, author: null, createdAt: ago(2), topic: 'Building',
    title: 'How did you price your first pilot?',
    body: "Two of us, no revenue yet. A hostel chain wants to try our tiffin service for a month and asked for a quote. Do I charge, or do it free?",
    upvoteCount: 31, viewerVoted: true, commentCount: 12, images: [], link: '', isMine: false, status: 'visible',
  }
  return (
    <>
      <PostCard post={question} />
      {[
        [ANANYA, 1, "Charge, even a little. A paid pilot shows they're serious, and the invoice becomes your first case study."],
        [{ id: 'u3', username: 'vikram', name: 'Vikram Nair', roles: ['founder'] }, 0.5, 'We ran ours free and regretted it. Even ₹10k makes them turn up to the check-ins.'],
      ].map(([author, hours, text]) => (
        <div key={author.id} className="border-b border-line px-4 py-3">
          <AuthorLine author={author} createdAt={ago(hours)} />
          <Markdown text={text} className="mt-2 break-words pl-[52px] text-soft" />
        </div>
      ))}
    </>
  )
}

// The real HQ card a team member sees, then this week's action items.
function HqSlice() {
  const card = {
    hq: { id: 'demo', name: 'TiffinRun', oneLiner: 'Lunch for Pune hostels', week: 6, goal: 'First 50 paid orders' },
    team: [
      { id: 't1', username: 'aarav', name: 'Aarav Shah' },
      { id: 't2', username: 'rohan', name: 'Rohan Desai' },
      { id: 't3', username: 'ishita', name: 'Ishita Rao' },
      { id: 't4', username: 'kabir', name: 'Kabir Singh' },
    ],
    stats: { weekShipped: 5, weekTotal: 8, open: 3, inReview: 2 }, viewer: 'member', shippedCount: 14,
  }
  const items = [
    { id: 'i1', title: 'UPI payments on the order page', priority: 'high', assignees: [{ name: 'Rohan Desai' }], dueAt: inDays(1), status: 'doing' },
    { id: 'i2', title: 'Menu photos from 12 home kitchens', assignees: [{ name: 'Ishita Rao' }], dueAt: inDays(3), status: 'in_review' },
    { id: 'i3', title: 'Hostel sign-up sheet', assignees: [{ name: 'Kabir Singh' }], status: 'shipped' },
  ]
  return (
    <>
      <div className="px-3 pb-3 [&>section]:mt-3"><FounderCard card={card} /></div>
      <ul className="border-t border-line">{items.map((it) => <ItemRow key={it.id} hqId="demo" item={it} />)}</ul>
    </>
  )
}

const FEATURES = [
  {
    key: 'connect', look: 'marble', label: 'Connect',
    title: <>Learn from founders. <em className="text-white">Find builders</em> for your first team.</>,
    sub: 'Follow the people you rate. Once they follow back, message them.',
    slice: <ConnectSlice />,
  },
  {
    key: 'post', look: 'paper', label: 'Post',
    title: <>Post your idea. Ask anything. <em className="underline decoration-[#00de62] decoration-[0.16em] underline-offset-[0.14em] [text-decoration-skip-ink:none]">Anonymously</em>, if you like.</>,
    sub: "Straight answers from founders who've been there.",
    slice: <PostSlice />,
  },
  {
    key: 'hq', look: 'plastic', label: 'HQ',
    title: <>Run your startup from <em className="text-white">one HQ</em>.</>,
    sub: 'Team, tasks, reviews and a ship log, all in one place.',
    slice: <HqSlice />,
  },
]

// What goes inside a card: the words, with the app slice rising from the bottom edge beside them (on every screen).
function FeatureBody({ f }) {
  return (
    <div className="flex h-full flex-row">
      <div className="w-[42%] shrink-0 self-center p-[5cqw] pr-[2cqw] text-[#111]">
        <p className="mb-2 hidden font-roboto text-sm font-medium text-[#111]/70 sm:block">{f.label}</p>
        <h2 className="font-alata text-[5.2cqw] leading-[1.15] text-[#111] sm:text-[4.4cqw] [&_em]:not-italic">{f.title}</h2>
        <p className="mt-3 hidden font-roboto text-base text-[#111]/80 sm:block">{f.sub}</p>
      </div>
      <div inert
        className="mr-[4cqw] mt-[5cqw] w-[54%] select-none overflow-hidden rounded-t-xl border border-b-0 border-white/10 bg-night text-left font-roboto text-ink shadow-[0_20px_50px_rgb(0_0_0/0.35)]">
        {/* phones: the same app slice drawn at about half size, so it looks like the laptop card */}
        <div className="max-sm:[zoom:0.55]">{f.slice}</div>
      </div>
    </div>
  )
}

// The three cards that float past while the startsy image opens out, in the old site's three looks (green marble,
// white, grey plastic wrap, drawn with colour alone). Since 2026-12-15 each one shows a feature with a slice of
// the real app (above). Same drift as before: start/end in pixels, placed left, middle, right.
const DRIFT = { connect: { start: -200, end: 200, place: '' }, post: { start: 200, end: -250, place: 'mx-auto' }, hq: { start: 0, end: -100, place: 'ml-auto' } }
const CARD = '@container w-[94%] overflow-hidden aspect-[4/3] max-sm:mb-16 sm:w-[82%] lg:w-2/3'

const LOOKS = {
  // light streaks and soft highlights over the old green, like the marble picture
  marble: {
    backgroundColor: '#00de62',
    backgroundImage: [
      'radial-gradient(60% 45% at 18% 22%, rgb(255 255 255 / 0.45), transparent 70%)',
      'radial-gradient(45% 40% at 85% 78%, rgb(255 255 255 / 0.35), transparent 70%)',
      'repeating-radial-gradient(140% 90% at 0% 100%, transparent 0 26px, rgb(255 255 255 / 0.22) 28px 31px, transparent 33px 52px)',
      'repeating-radial-gradient(120% 80% at 100% 0%, transparent 0 34px, rgb(0 90 40 / 0.16) 36px 38px, transparent 40px 70px)',
    ].join(','),
  },
  paper: { backgroundColor: '#ffffff' },
  // diagonal shine bands over grey, like the plastic-wrap picture
  plastic: {
    backgroundColor: '#8d8f91',
    backgroundImage: [
      'linear-gradient(118deg, transparent 8%, rgb(255 255 255 / 0.55) 12%, transparent 17%)',
      'linear-gradient(118deg, transparent 38%, rgb(255 255 255 / 0.35) 41%, transparent 46%)',
      'linear-gradient(150deg, transparent 58%, rgb(255 255 255 / 0.45) 62%, transparent 67%)',
      'linear-gradient(105deg, transparent 75%, rgb(0 0 0 / 0.18) 80%, transparent 88%)',
      'radial-gradient(80% 60% at 70% 30%, rgb(255 255 255 / 0.25), transparent 70%)',
    ].join(','),
  },
}

// A card that drifts from `start` to `end` pixels as it passes, then shrinks and fades as it leaves (old timings).
function ParallaxCard({ f }) {
  const { start, end, place } = DRIFT[f.key]
  // phone cards are tall, so the full drift would slide them over each other: a quarter of it there
  const k = typeof window !== 'undefined' && window.innerWidth < 640 ? 0.25 : 1
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: [`${start}px end`, `end ${end * -1}px`] })
  const opacity = useTransform(scrollYProgress, [0.75, 1], [1, 0])
  const scale = useTransform(scrollYProgress, [0.75, 1], [1, 0.85])
  const y = useTransform(scrollYProgress, [0, 1], [start * k, end * k])
  const transform = useMotionTemplate`translateY(${y}px) scale(${scale})`
  return (
    <motion.div ref={ref} data-dot={f.key} style={{ transform, opacity, ...LOOKS[f.look] }} className={`${CARD} ${place}`}>
      <FeatureBody f={f} />
    </motion.div>
  )
}

export function FloatingCards() {
  return FEATURES.map((f) => <ParallaxCard key={f.key} f={f} />)
}

// For people who turn off motion: the same cards, still.
export function StillCards() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      {FEATURES.map((f) => <div key={f.key} style={LOOKS[f.look]} className={`${CARD} ${DRIFT[f.key].place}`}><FeatureBody f={f} /></div>)}
    </div>
  )
}
