// startsy.in's entry page, in the old site's design: smooth "glide" scrolling, the big "startsy." word that opens out
// and zooms as you scroll, three cards that float past at different speeds, then "Starting made easy." with
// its moving focus frame and sections that rise into view. What changed is only where it leads: join as a
// Founder or a Builder, log in, see what is happening in the Community, or read its articles. Since 2026-12-21 also
// "Download the Android app" (AppDownload.jsx), once an APK is set in Admin -> App.
// The animation libraries load with this page only, so the member pages stay light.
// Conversion (2026-12-10): the top bar turns solid once you scroll, a Join bar follows on phones, preview posts
// open, and the page ends with a way to join. Each Join button and section is counted for admin Insights.
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ReactLenis } from 'lenis/react'
import { motion, useInView, useMotionTemplate, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ArrowBigUp, MessageCircle } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { timeAgo } from '../../lib/format'
import { seenRef } from '../../lib/track'
import { useLoad, useTitle } from '../../components/ui'
import { Footer } from '../../components/Shell'
import { ArticleRow, ArticleSkeleton } from '../../components/ArticleList'
import TrueFocus from '../../components/TrueFocus'
import { FloatingCards, StillCards } from './FeatureCards'
import DotIntro, { introKind } from './DotIntro'
import DotGuide from './DotGuide'
import Game from './Game'
import AppDownload from '../../components/AppDownload'

const SECTION_HEIGHT = 1600 // how far you scroll while the big image opens out (same as the old site)
const seen = { join: seenRef('join_buttons'), preview: seenRef('preview'), articles: seenRef('articles'), end: seenRef('page_end') }

// True once the page has scrolled past `y` pixels.
function useScrolledPast(y) {
  const { scrollY } = useScroll()
  const [past, setPast] = useState(false)
  useMotionValueEvent(scrollY, 'change', (v) => setPast(v > y))
  return past
}

// Text that slides up and fades in the first time it scrolls into view (the old site's 0.75 s ease).
function Rise({ as = 'div', className, children, delay = 0 }) {
  const Tag = motion[as]
  return (
    <Tag initial={{ y: 48, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, margin: '-60px' }}
      transition={{ ease: 'easeInOut', duration: 0.75, delay }} className={className}>
      {children}
    </Tag>
  )
}

function Nav() {
  const { status } = useAuth()
  const solid = useScrolledPast(40) // over the page text the bar needs its own background, or links sit on top of words
  return (
    <nav aria-label="Site" className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b px-5 py-3 text-white transition-colors duration-200 sm:px-6 ${solid ? 'border-zinc-800 bg-[#16181a]' : 'border-transparent'}`}>
      <Link to="/" aria-label="startsy home"><img src="/startsyLogo.svg" alt="" width={30} height={30} /></Link>
      <div className="flex items-center gap-4 font-roboto text-sm sm:gap-5">
        <Link to="/blog" className="text-zinc-300 hover:text-white">Blog</Link>
        {status === 'in' ? (
          <Link to="/home" className="rounded-3xl bg-[#00de62] px-4 py-1.5 font-alata text-[#16181a] hover:bg-[#00c457]">Open startsy</Link>
        ) : (
          <>
            <Link to="/login" data-cta="nav_login" className="text-zinc-300 hover:text-white">Log in</Link>
            <Link to="/signup" data-cta="nav_join" className="rounded-3xl bg-[#00de62] px-4 py-1.5 font-alata text-[#16181a] hover:bg-[#00c457]">Join</Link>
          </>
        )}
      </div>
    </nav>
  )
}

// The big green "startsy." word: starts as a small window in the middle, opens to full screen and settles as you
// scroll (the old site did this with a picture; now it is real text, so there is nothing to download).
function CenterWord({ mobile }) {
  const { scrollY } = useScroll()
  const clip1 = useTransform(scrollY, [0, 1500], mobile ? [15, 0] : [25, 0])
  const clip2 = useTransform(scrollY, [0, 1500], mobile ? [85, 100] : [75, 100])
  const clipPath = useMotionTemplate`polygon(${clip1}% ${clip1}%, ${clip2}% ${clip1}%, ${clip2}% ${clip2}%, ${clip1}% ${clip2}%)`
  const scale = useTransform(scrollY, [0, SECTION_HEIGHT + 500], [1.7, 1])
  const opacity = useTransform(scrollY, [SECTION_HEIGHT, SECTION_HEIGHT + 500], [1, 0])
  return (
    <motion.div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden" style={{ clipPath, opacity }}>
      <Wordmark style={{ scale }} />
    </motion.div>
  )
}

function Wordmark({ style }) {
  return (
    <motion.p style={style} className="font-wordmark select-none text-[7.6vw] font-bold leading-none tracking-[-0.01em] text-[#04e065]">
      startsy.
    </motion.p>
  )
}

function Hero() {
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768
  return (
    <div style={{ minHeight: `calc(${SECTION_HEIGHT}px + 95vh + ${mobile ? 420 : 240}px)` }} className="relative w-full bg-[#16181a]">
      <CenterWord mobile={mobile} />
      <div className="mx-auto max-w-5xl px-4 pt-[200px] max-sm:pb-[320px]">
        <FloatingCards />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-b from-zinc-950/0 to-zinc-950" />
    </div>
  )
}

// For people who turn off motion: the same message and cards without the scroll story.
function StillHero() {
  return (
    <div className="bg-[#16181a] px-4 pb-24 pt-20">
      <div className="flex min-h-[50vh] items-center justify-center"><Wordmark /></div>
      <StillCards />
    </div>
  )
}

function Pill({ to, children, quiet = false, cta }) {
  const look = quiet
    ? 'border border-zinc-600 text-white hover:border-[#00de62]'
    : 'bg-[#00de62] text-[#16181a] hover:bg-[#00c457]'
  const cls = `inline-flex items-center gap-2 rounded-3xl px-5 py-3 font-alata transition-colors ${look}`
  return <Link to={to} data-cta={cta} className={cls}>{children}</Link>
}

// The Android app button, in the look of the quiet pill.
const APP_PILL = 'inline-flex items-center gap-2 rounded-3xl border border-zinc-600 px-5 py-3 font-alata text-white transition-colors hover:border-[#00de62]'

function Intro({ buttonsRef }) {
  const { status } = useAuth()
  return (
    <section id="start" data-dot="intro" className="mx-auto mt-28 max-w-5xl px-4 text-white">
      <Rise as="h1" className="mb-10 font-alata text-[2.6rem] font-black leading-tight text-zinc-50 sm:text-5xl">
        <TrueFocus sentence="Starting made easy." />
      </Rise>
      <Rise className="pb-9">
        <p className="max-w-3xl pt-6 font-roboto text-xl text-[#ccc]">
          A great startup community shouldn't be hard to get into, or depend on who you know.{' '}
          <span className="text-go">startsy is India's most accessible startup community,</span>{' '}
          where first-time founders and builders find each other and get to work.
        </p>
      </Rise>
      <div ref={(el) => { buttonsRef.current = el; return seen.join(el) }}>
        <Rise className="flex flex-wrap gap-3">
          {status === 'in' ? (
            <Pill to="/home">Open the Community <ArrowRight size={18} aria-hidden="true" /></Pill>
          ) : (
            <>
              <Pill to="/signup?role=founder" cta="intro_founder">Join as a Founder <ArrowRight size={18} aria-hidden="true" /></Pill>
              <Pill to="/signup?role=builder" cta="intro_builder" quiet>Join as a Builder</Pill>
            </>
          )}
          <AppDownload from="intro" className={APP_PILL} />
        </Rise>
      </div>
      {status !== 'in' && (
        <Rise className="pt-4 font-roboto text-sm text-[#ccc]" delay={0.1}>
          <p>Building and helping others build? Pick both. Already a member? <Link to="/login" className="text-white underline underline-offset-4">Log in</Link></p>
        </Rise>
      )}
    </section>
  )
}

function Articles() {
  const articles = useLoad(() => api('/articles?limit=3', { auth: false }), [])
  const posts = articles.data?.posts || []
  return (
    <section ref={seen.articles} data-dot="articles" aria-labelledby="reading" className="mx-auto mt-28 max-w-5xl px-4">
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

const KIND = { post: 'Post', question: 'Question' }

// A real peek at the Community (no sign-in): the latest posts and questions, with only a first name and a role.
function CommunityPreview() {
  const { status } = useAuth()
  const member = status === 'in'
  const preview = useLoad(() => api('/public/preview', { auth: false }), [])
  const posts = preview.data?.posts || []
  const joined = preview.data?.joinedThisWeek
  const joinedTotal = joined ? joined.founders + joined.builders : 0
  if (!preview.loading && !posts.length) return null
  return (
    <section ref={seen.preview} data-dot="preview" aria-labelledby="happening" className="mx-auto mt-28 max-w-5xl px-4">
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
              <li key={p.id}>
                <Link to={member ? `/post/${p.id}` : '/signup'} data-cta="preview_post" className="group -mx-3 block rounded-xl px-3 py-5 transition-colors duration-150 hover:bg-zinc-900">
                  <p className="font-roboto text-sm text-zinc-400">
                    <span className="text-[#00de62]">{KIND[p.type]}</span>
                    {' · '}{p.author ? `${p.author.firstName}, ${p.author.role}` : 'Anonymous'}
                    {' · '}{timeAgo(p.createdAt)}
                  </p>
                  <p className="mt-1.5 font-roboto text-lg text-zinc-100">{p.text}</p>
                  <p className="mt-2 flex items-center gap-4 font-roboto text-sm text-zinc-400">
                    <span className="inline-flex items-center gap-1"><ArrowBigUp size={16} aria-hidden="true" /> {p.upvoteCount}<span className="sr-only"> upvotes</span></span>
                    <span className="inline-flex items-center gap-1"><MessageCircle size={15} aria-hidden="true" /> {p.commentCount}<span className="sr-only"> comments</span></span>
                    <span className="ml-auto text-zinc-300 group-hover:text-white">{member ? 'Open' : p.type === 'question' ? 'Join to answer' : 'Join to reply'}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Rise>
      <Rise className="mt-8">
        {member
          ? <Pill to="/home">Open the Community <ArrowRight size={18} aria-hidden="true" /></Pill>
          : <Pill to="/signup" cta="preview_join">Join to read and reply <ArrowRight size={18} aria-hidden="true" /></Pill>}
      </Rise>
    </section>
  )
}

// The end of the page: one last, plain way in for people who read everything.
function End({ endRef }) {
  const { status } = useAuth()
  if (status === 'in') return null
  return (
    <section ref={(el) => { endRef.current = el; return seen.end(el) }} data-dot="end" aria-labelledby="end" className="mx-auto mt-28 max-w-5xl px-4">
      <Rise className="border-t border-zinc-800 pt-14">
        <h2 id="end" className="font-alata text-3xl text-zinc-50 sm:text-4xl">Find the people to build it with</h2>
        <p className="mt-3 max-w-2xl font-roboto text-lg text-[#ccc]">
          Join with your email: a 6-digit code, a password and a short profile. Then post your intro, follow the people
          you rate, and message them once you follow each other.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Pill to="/signup?role=founder" cta="end_founder">Join as a Founder <ArrowRight size={18} aria-hidden="true" /></Pill>
          <Pill to="/signup?role=builder" cta="end_builder" quiet>Join as a Builder</Pill>
          <AppDownload from="end" className={APP_PILL} />
        </div>
      </Rise>
    </section>
  )
}

// Phones only: once the big word has opened, a Join bar stays at the bottom, except while the page's own Join
// buttons are on screen. The first screen is left exactly as it was.
function PhoneJoinBar({ buttonsRef, endRef, gameRef }) {
  const { status } = useAuth()
  const past = useScrolledPast(500)
  const buttonsShown = useInView(buttonsRef)
  const endShown = useInView(endRef)
  const gameShown = useInView(gameRef, { margin: '-35% 0px -35% 0px' }) // it would cover the answers
  if (status === 'in') return null
  const show = past && !buttonsShown && !endShown && !gameShown
  return (
    <div aria-hidden={!show} inert={!show}
      className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-zinc-800 bg-[#16181a] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 transition-transform duration-200 ease-out motion-reduce:transition-none sm:hidden ${show ? 'translate-y-0' : 'translate-y-full'}`}>
      <Link to="/login" data-cta="sticky_login" className="px-1 py-2 font-roboto text-sm text-zinc-300">Log in</Link>
      <Link to="/signup" data-cta="sticky_join" className="flex flex-1 items-center justify-center gap-2 rounded-3xl bg-[#00de62] px-5 py-3 font-alata text-[#16181a] active:bg-[#00c457]">
        Join startsy <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </div>
  )
}

export default function Landing() {
  useTitle(null)
  const still = useReducedMotion()
  const buttonsRef = useRef(null)
  const endRef = useRef(null)
  const gameRef = useRef(null)
  const [intro, setIntro] = useState(introKind) // Dot's hello: which one, or none (DotIntro.jsx)
  const [guide, setGuide] = useState(null) // after "Just looking", Dot follows the visitor down the page (DotGuide.jsx)
  const page = (
    <div className="bg-zinc-950 [overflow-anchor:none]">{/* else the page jumps when the game grows or shrinks */}
      <Nav />
      <main id="main">
        {still ? <StillHero /> : <Hero />}
        <div className="-mt-40 md:mt-0"><Game sectionRef={gameRef} /></div>
        <Intro buttonsRef={buttonsRef} />
        <CommunityPreview />
        <Articles />
        <End endRef={endRef} />
      </main>
      <div className="mt-20 pb-20 sm:pb-0"><Footer /></div>
      <PhoneJoinBar buttonsRef={buttonsRef} endRef={endRef} gameRef={gameRef} />
      {intro && <DotIntro kind={intro} onDone={(then) => { setIntro(null); setGuide(then) }} />}
      {guide && <DotGuide from={guide} onClose={() => setGuide(null)} />}
    </div>
  )
  // lerp 0.05 = the old site's slow, glidey scroll. Skipped for people who turn off motion.
  return still ? page : <ReactLenis root options={{ lerp: 0.05 }}>{page}</ReactLenis>
}
