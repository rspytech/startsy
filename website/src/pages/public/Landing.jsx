// startsy.in's entry page, in the old site's design: smooth "glide" scrolling, the big "startsy." word that opens out
// and zooms as you scroll, three cards that float past at different speeds, then "Starting made easy." with
// its moving focus frame and sections that rise into view. What changed is only where it leads: join as a
// Founder or a Builder, log in, read the Community's articles, or get the Android app.
// The animation libraries load with this page only, so the member pages stay light.
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ReactLenis } from 'lenis/react'
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Download } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useLoad, useTitle } from '../../components/ui'
import { Footer } from '../../components/Shell'
import { ArticleRow, ArticleSkeleton } from '../../components/ArticleList'
import TrueFocus from '../../components/TrueFocus'

const SECTION_HEIGHT = 1600 // how far you scroll while the big image opens out (same as the old site)
const APK = '/Startsy111.apk'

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
  return (
    <nav aria-label="Site" className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-3 text-white sm:px-6">
      <Link to="/" aria-label="startsy home"><img src="/startsyLogo.svg" alt="" width={30} height={30} /></Link>
      <div className="flex items-center gap-4 font-roboto text-sm sm:gap-5">
        <a href={APK} className="hidden items-center gap-1 text-xs text-zinc-400 hover:text-white sm:flex">Download APK <ArrowRight size={14} aria-hidden="true" /></a>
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

// The three cards that float past while the startsy image opens out. They used to be pictures; now they are drawn
// with colour alone (no files to download), in the same three looks: green marble, white, grey plastic wrap.
const CARDS = [
  {
    look: 'marble',
    ratio: 'aspect-[16/9]',
    start: -200, end: 200, place: '',
    text: <>Founders <em className="text-white">share</em> what they're building.</>,
  },
  {
    look: 'paper',
    ratio: 'aspect-[4/3]',
    start: 200, end: -250, place: 'mx-auto',
    text: <>Builders find a team <em className="text-[#00de62]">worth joining</em>.</>,
  },
  {
    look: 'plastic',
    ratio: 'aspect-[16/9]',
    start: 0, end: -100, place: 'ml-auto',
    text: <>Ask what you're stuck on. <em className="text-white">Anonymously</em>, if you like.</>,
  },
]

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
function ParallaxCard({ look, ratio, start, end, place, text }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: [`${start}px end`, `end ${end * -1}px`] })
  const opacity = useTransform(scrollYProgress, [0.75, 1], [1, 0])
  const scale = useTransform(scrollYProgress, [0.75, 1], [1, 0.85])
  const y = useTransform(scrollYProgress, [0, 1], [start, end])
  const transform = useMotionTemplate`translateY(${y}px) scale(${scale})`
  return (
    <motion.div ref={ref} style={{ transform, opacity, ...LOOKS[look] }}
      className={`@container flex w-2/3 items-center ${ratio} ${place}`}>
      <p className="max-w-[80%] pl-[13cqw] font-alata text-[6.6cqw] font-bold not-italic leading-[1.18] text-[#111] [&_em]:not-italic">
        {text}
      </p>
    </motion.div>
  )
}

function Hero() {
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768
  return (
    <div style={{ height: `calc(${SECTION_HEIGHT}px + 95vh)` }} className="relative w-full bg-[#16181a]">
      <CenterWord mobile={mobile} />
      <div className="mx-auto max-w-5xl px-4 pt-[200px]">
        {CARDS.map((c) => <ParallaxCard key={c.look} {...c} />)}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-b from-zinc-950/0 to-zinc-950" />
    </div>
  )
}

// For people who turn off motion: the same message without the scroll story.
function StillHero() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#16181a] px-6 pt-20">
      <Wordmark />
    </div>
  )
}

function Pill({ to, href, children, quiet = false }) {
  const look = quiet
    ? 'border border-zinc-600 text-white hover:border-[#00de62]'
    : 'bg-[#00de62] text-[#16181a] hover:bg-[#00c457]'
  const cls = `inline-flex items-center gap-2 rounded-3xl px-5 py-3 font-alata transition-colors ${look}`
  return href ? <a href={href} className={cls}>{children}</a> : <Link to={to} className={cls}>{children}</Link>
}

function Intro() {
  const { status } = useAuth()
  return (
    <section id="start" className="mx-auto -mt-40 max-w-5xl px-4 text-white md:mt-0">
      <Rise as="h1" className="mb-10 font-alata text-[2.6rem] font-black leading-tight text-zinc-50 sm:text-5xl">
        <TrueFocus sentence="Starting made easy." />
      </Rise>
      <Rise className="pb-9">
        <p className="max-w-3xl pt-6 font-roboto text-xl text-[#ccc]">
          A first startup rarely stalls on the idea. It stalls on finding the people to build it with.{' '}
          <span className="text-white">startsy is where India's first-time founders and builders find each other.</span>{' '}
          Share what you're building, ask what you're stuck on (anonymously if you like), then follow the people you
          rate and message them, or start a group and get to work.
        </p>
      </Rise>
      <Rise className="flex flex-wrap gap-3">
        {status === 'in' ? (
          <Pill to="/home">Open the Community <ArrowRight size={18} aria-hidden="true" /></Pill>
        ) : (
          <>
            <Pill to="/signup?role=founder">Join as a Founder <ArrowRight size={18} aria-hidden="true" /></Pill>
            <Pill to="/signup?role=builder" quiet>Join as a Builder</Pill>
          </>
        )}
      </Rise>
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

function GetTheApp() {
  return (
    <section className="mx-auto mt-28 max-w-5xl px-4 text-white">
      <Rise className="flex flex-col gap-5 border-t border-zinc-800 pt-12 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-alata text-2xl text-zinc-50">startsy on your phone</h2>
          <p className="mt-2 font-roboto text-[#ccc]">Android app (beta). Coming soon on iOS &amp; Play Store.</p>
        </div>
        <Pill href={APK} quiet><Download size={18} aria-hidden="true" /> Download APK</Pill>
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
        {still ? <StillHero /> : <Hero />}
        <Intro />
        <Articles />
        <GetTheApp />
      </main>
      <div className="mt-20"><Footer /></div>
    </div>
  )
  // lerp 0.05 = the old site's slow, glidey scroll. Skipped for people who turn off motion.
  return still ? page : <ReactLenis root options={{ lerp: 0.05 }}>{page}</ReactLenis>
}
