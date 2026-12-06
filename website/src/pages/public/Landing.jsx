// startsy.in's entry page. Since the 2026-12-06 audit, the first screen says what startsy is and has the
// buttons (it used to show only the big logo, with the first "Join" 3+ screens down on a phone). The old
// site's look is kept below it: smooth "glide" scrolling, the big "startsy." word that opens out as you scroll,
// "Starting made easy." with its moving focus frame, and sections that rise into view. The three cards are now
// solid colours, stacked with no overlap. Then a real peek at the Community and the latest articles.
// The animation libraries load with this page only, so the member pages stay light.
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ReactLenis } from 'lenis/react'
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, MessageCircle, ArrowBigUp } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { timeAgo } from '../../lib/format'
import { useLoad, useTitle } from '../../components/ui'
import { Footer } from '../../components/Shell'
import { ArticleRow, ArticleSkeleton } from '../../components/ArticleList'
import TrueFocus from '../../components/TrueFocus'

const GREEN = '#1FD65C'

// Text that slides up and fades in the first time it scrolls into view (the old site's ease).
function Rise({ as = 'div', className, children, delay = 0 }) {
  const Tag = motion[as]
  return (
    <Tag initial={{ y: 32, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, margin: '-40px' }}
      transition={{ ease: 'easeOut', duration: 0.3, delay }} className={className}>
      {children}
    </Tag>
  )
}

function Nav() {
  const { status } = useAuth()
  return (
    <nav aria-label="Site" className="fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-[#16181a]/85 px-5 py-3 text-white backdrop-blur sm:px-6">
      <Link to="/" aria-label="startsy home"><img src="/startsyLogo.svg" alt="" width={30} height={30} /></Link>
      <div className="flex items-center gap-4 font-roboto text-sm sm:gap-5">
        <Link to="/blog" className="text-zinc-300 hover:text-white">Blog</Link>
        {status === 'in' ? (
          <Link to="/home" className="rounded-3xl bg-[#00de62] px-4 py-1.5 font-alata text-[#16181a] hover:bg-[#00c457]">Open startsy</Link>
        ) : (
          <>
            <Link to="/login" className="text-zinc-300 hover:text-white">Log in</Link>
            <Link to="/signup" className="rounded-3xl bg-[#00de62] px-4 py-1.5 font-alata text-[#16181a] hover:bg-[#00c457]">Join</Link>
          </>
        )}
      </div>
    </nav>
  )
}

function Pill({ to, children, quiet = false }) {
  const look = quiet
    ? 'border border-zinc-600 text-white hover:border-[#00de62]'
    : 'bg-[#00de62] text-[#16181a] hover:bg-[#00c457]'
  return <Link to={to} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-3xl px-5 py-3 font-alata transition-colors ${look}`}>{children}</Link>
}

function JoinButtons() {
  const { status } = useAuth()
  if (status === 'in') return <Pill to="/home">Open the Community <ArrowRight size={18} aria-hidden="true" /></Pill>
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Pill to="/signup?role=founder">Join as a Founder <ArrowRight size={18} aria-hidden="true" /></Pill>
        <Pill to="/signup?role=builder" quiet>Join as a Builder</Pill>
      </div>
      <p className="mt-4 font-roboto text-sm text-[#ccc]">
        Already a member? <Link to="/login" className="text-white underline underline-offset-4">Log in</Link>
      </p>
    </>
  )
}

// The first screen: the message and the buttons, visible without scrolling on a 375 px phone.
function FirstScreen() {
  return (
    <section className="flex min-h-[100svh] items-center bg-[#16181a] px-5 pb-10 pt-24 sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="max-w-3xl font-alata text-[2.5rem] leading-[1.08] text-zinc-50 sm:text-6xl">
          Find the people to build your startup with.
        </h1>
        <p className="mt-5 max-w-xl font-roboto text-lg text-[#ccc] sm:text-xl">
          startsy is where India's first-time founders meet the builders who join them. Share what you're building, ask what you're stuck on, and find your team.
        </p>
        <div className="mt-8"><JoinButtons /></div>
      </div>
    </section>
  )
}

// The big green "startsy." word from the old site: starts as a small window, opens to full screen and settles
// as you scroll through this section. Below the first screen now, so it never hides the message.
function WordmarkScroll() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768
  const clip1 = useTransform(scrollYProgress, [0.1, 0.55], mobile ? [15, 0] : [25, 0])
  const clip2 = useTransform(scrollYProgress, [0.1, 0.55], mobile ? [85, 100] : [75, 100])
  const clipPath = useMotionTemplate`polygon(${clip1}% ${clip1}%, ${clip2}% ${clip1}%, ${clip2}% ${clip2}%, ${clip1}% ${clip2}%)`
  const scale = useTransform(scrollYProgress, [0.1, 0.7], [1.7, 1])
  const opacity = useTransform(scrollYProgress, [0.75, 0.95], [1, 0])
  return (
    <div ref={ref} aria-hidden="true" className="relative h-[180vh] bg-[#16181a]">
      <motion.div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden" style={{ clipPath, opacity }}>
        <motion.p style={{ scale }} className="font-wordmark select-none text-[7.6vw] font-bold leading-none tracking-[-0.01em] text-[#04e065]">
          startsy.
        </motion.p>
      </motion.div>
    </div>
  )
}

// Three solid cards, same shape and shadow, stacked with 16 px gaps (no overlap, no pinning).
const CARDS = [
  {
    key: 'green',
    style: { backgroundColor: GREEN, color: '#0A0A0A' },
    text: <>Founders <span className="underline decoration-[3px] underline-offset-[6px]">share</span> what they're building.</>,
  },
  {
    key: 'white',
    style: { backgroundColor: '#FFFFFF', color: '#0A0A0A' },
    text: <>Builders find a team <span className="rounded-md px-1.5" style={{ backgroundColor: GREEN }}>worth joining</span>.</>,
  },
  {
    key: 'black',
    style: { backgroundColor: '#0A0A0A', color: '#FFFFFF', border: '1px solid rgb(31 214 92 / 0.2)' },
    text: <>Ask what you're stuck on. <span style={{ color: GREEN }}>Anonymously</span>, if you like.</>,
  },
]

function Cards() {
  return (
    <section aria-label="What you can do on startsy" className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-16 md:gap-6">
      {CARDS.map((c, i) => (
        <Rise key={c.key} delay={i * 0.05} className={`w-full md:w-2/3 ${i === 1 ? 'md:mx-auto' : i === 2 ? 'md:ml-auto' : ''}`}>
          <div style={c.style} className="flex min-h-40 items-center rounded-2xl px-7 py-9 shadow-[0_12px_32px_rgb(0_0_0_/_0.35)] sm:min-h-56 sm:px-12">
            <p className="max-w-md font-alata text-2xl leading-snug sm:text-4xl">{c.text}</p>
          </div>
        </Rise>
      ))}
    </section>
  )
}

function Intro() {
  return (
    <section id="start" className="mx-auto max-w-5xl px-4 pt-12 text-white">
      <Rise as="h2" className="mb-8 font-alata text-[2.6rem] font-black leading-tight text-zinc-50 sm:text-5xl">
        <TrueFocus sentence="Starting made easy." />
      </Rise>
      <Rise className="pb-9">
        <p className="max-w-3xl font-roboto text-xl text-[#ccc]">
          A first startup rarely stalls on the idea. It stalls on finding the people to build it with.{' '}
          <span className="text-white">startsy is where India's first-time founders and builders find each other.</span>{' '}
          Share what you're building, ask what you're stuck on (anonymously if you like), then follow the people you
          rate and message them, or start a group and get to work.
        </p>
      </Rise>
      <Rise><JoinButtons /></Rise>
    </section>
  )
}

const KIND = { post: 'Post', question: 'Question' }

// A real peek at the Community (no sign-in): the latest posts and questions, with only a first name and a role.
function CommunityPreview() {
  const preview = useLoad(() => api('/public/preview', { auth: false }), [])
  const posts = preview.data?.posts || []
  const joined = preview.data?.joinedThisWeek
  const joinedTotal = joined ? joined.founders + joined.builders : 0
  if (!preview.loading && !posts.length) return null
  return (
    <section aria-labelledby="happening" className="mx-auto mt-28 max-w-5xl px-4">
      <Rise className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="happening" className="font-alata text-3xl text-zinc-50">Happening on startsy</h2>
          {joinedTotal >= 5 && (
            <p className="mt-2 font-roboto text-[#ccc]">
              {joined.founders} {joined.founders === 1 ? 'founder' : 'founders'} and {joined.builders} {joined.builders === 1 ? 'builder' : 'builders'} joined this week.
            </p>
          )}
        </div>
      </Rise>
      <Rise className="mt-6">
        {preview.loading ? <ArticleSkeleton count={3} /> : (
          <ul className="divide-y divide-zinc-800 border-y border-zinc-800">
            {posts.map((p) => (
              <li key={p.id} className="py-5">
                <p className="font-roboto text-xs uppercase text-zinc-500">
                  <span className="text-[#00de62]">{KIND[p.type]}</span>
                  {' · '}{p.author ? `${p.author.firstName}, ${p.author.role}` : 'Anonymous'}
                  {' · '}{timeAgo(p.createdAt)}
                </p>
                <p className="mt-1.5 font-roboto text-lg text-zinc-100">{p.text}</p>
                <p className="mt-2 flex gap-4 font-roboto text-sm text-zinc-500">
                  <span className="inline-flex items-center gap-1"><ArrowBigUp size={16} aria-hidden="true" /> {p.upvoteCount}<span className="sr-only"> upvotes</span></span>
                  <span className="inline-flex items-center gap-1"><MessageCircle size={15} aria-hidden="true" /> {p.commentCount}<span className="sr-only"> comments</span></span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Rise>
      <Rise className="mt-6 font-roboto text-[#ccc]">
        <Link to="/signup" className="inline-flex items-center gap-1.5 text-[#00de62] hover:underline">Join to read and reply <ArrowRight size={16} aria-hidden="true" /></Link>
      </Rise>
    </section>
  )
}

function Articles() {
  const articles = useLoad(() => api('/articles?limit=3', { auth: false }), [])
  const posts = articles.data?.posts || []
  return (
    <section aria-labelledby="reading" className="mx-auto mt-28 max-w-5xl px-4">
      <Rise className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="reading" className="font-alata text-3xl text-zinc-50">From the Community</h2>
        <Link to="/blog" className="inline-flex items-center gap-1.5 font-roboto text-[#00de62] hover:underline">All articles <ArrowRight size={16} aria-hidden="true" /></Link>
      </Rise>
      <Rise className="mt-6">
        {articles.loading ? <ArticleSkeleton /> : posts.length ? (
          <ul>{posts.map((p) => <ArticleRow key={p.id} post={p} />)}</ul>
        ) : (
          <p className="border-t border-zinc-800 py-6 font-roboto text-[#ccc]">
            {articles.error ? 'Articles could not load right now.' : 'The first articles are being written. Join and write one.'}
          </p>
        )}
      </Rise>
    </section>
  )
}

export default function Landing() {
  useTitle(null)
  const still = useReducedMotion()
  const page = (
    <div className="bg-zinc-950">
      <Nav />
      <main id="main">
        <FirstScreen />
        {!still && <WordmarkScroll />}
        <Cards />
        <Intro />
        <CommunityPreview />
        <Articles />
      </main>
      <div className="mt-20"><Footer /></div>
    </div>
  )
  // lerp 0.05 = the old site's slow, glidey scroll. Skipped for people who turn off motion.
  return still ? page : <ReactLenis root options={{ lerp: 0.05 }}>{page}</ReactLenis>
}
