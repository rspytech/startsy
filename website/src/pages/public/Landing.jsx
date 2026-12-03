// startsy.in's entry page, in the old site's design: smooth "glide" scrolling, the Startsy image that opens out
// and zooms as you scroll, three pictures that float past at different speeds, then "Starting made easy." with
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
      <Link to="/" aria-label="Startsy home"><img src="/startsyLogo.svg" alt="" width={30} height={30} /></Link>
      <div className="flex items-center gap-4 font-roboto text-sm sm:gap-5">
        <a href={APK} className="hidden items-center gap-1 text-xs text-zinc-400 hover:text-white sm:flex">Download APK <ArrowRight size={14} aria-hidden="true" /></a>
        <Link to="/blog" className="text-zinc-300 hover:text-white">Blog</Link>
        {status === 'in' ? (
          <Link to="/home" className="rounded-3xl bg-[#00de62] px-4 py-1.5 font-alata text-[#16181a] hover:bg-[#00c457]">Open Startsy</Link>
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

// The Startsy image: starts as a small window in the middle, opens to full screen and settles as you scroll.
function CenterImage({ mobile }) {
  const { scrollY } = useScroll()
  const clip1 = useTransform(scrollY, [0, 1500], mobile ? [15, 0] : [25, 0])
  const clip2 = useTransform(scrollY, [0, 1500], mobile ? [85, 100] : [75, 100])
  const clipPath = useMotionTemplate`polygon(${clip1}% ${clip1}%, ${clip2}% ${clip1}%, ${clip2}% ${clip2}%, ${clip1}% ${clip2}%)`
  const backgroundSize = useTransform(scrollY, [0, SECTION_HEIGHT + 500], ['170%', '100%'])
  const opacity = useTransform(scrollY, [SECTION_HEIGHT, SECTION_HEIGHT + 500], [1, 0])
  return (
    <motion.div
      role="img"
      aria-label="Startsy"
      className="sticky top-0 h-screen w-full"
      style={{ clipPath, backgroundSize, opacity, backgroundImage: "url('/startsyBg.svg')", backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}
    />
  )
}

// A picture that drifts from `start` to `end` pixels as it passes, then shrinks and fades as it leaves.
function ParallaxImg({ src, alt, start, end, className }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: [`${start}px end`, `end ${end * -1}px`] })
  const opacity = useTransform(scrollYProgress, [0.75, 1], [1, 0])
  const scale = useTransform(scrollYProgress, [0.75, 1], [1, 0.85])
  const y = useTransform(scrollYProgress, [0, 1], [start, end])
  const transform = useMotionTemplate`translateY(${y}px) scale(${scale})`
  return <motion.img ref={ref} src={src} alt={alt} loading="lazy" decoding="async" className={className} style={{ transform, opacity }} />
}

function Hero() {
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768
  return (
    <div style={{ height: `calc(${SECTION_HEIGHT}px + 95vh)` }} className="relative w-full bg-[#16181a]">
      <CenterImage mobile={mobile} />
      <div className="mx-auto max-w-5xl px-4 pt-[200px]">
        <ParallaxImg src="/investor.webp" alt="" start={-200} end={200} className="w-2/3" />
        <ParallaxImg src="/founder.webp" alt="" start={200} end={-250} className="mx-auto w-2/3" />
        <ParallaxImg src="/jobSeeker.webp" alt="" start={0} end={-100} className="ml-auto w-2/3" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-b from-zinc-950/0 to-zinc-950" />
    </div>
  )
}

// For people who turn off motion: the same message without the scroll story.
function StillHero() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#16181a] px-6 pt-20">
      <img src="/startsyBg.svg" alt="Startsy" className="w-full max-w-xl" />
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
          Tired of endless startup events where you collect business cards you'll never look at? Or messaging people
          who never reply? <span className="font-semibold text-white">Welcome to Startsy</span>, where first-time
          founders and the builders who join them meet. Ask what you're stuck on, share what you're building, and find
          the people who will build it with you. No fluff, no overpriced coffee, just real opportunities.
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
          <h2 className="font-alata text-2xl text-zinc-50">Startsy on your phone</h2>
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
