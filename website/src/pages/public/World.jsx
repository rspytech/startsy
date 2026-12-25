// startsy world on the entry page, right below the three cards: the whole game in one scroll. A cart with people in line, a town that
// rises around it, a building that grows, rain and a festival, then the picture pulls back until the town is one dot on the map of
// India. It follows the scroll, so it also plays backwards; people and cars move by themselves while it is on screen. With reduced
// motion it is one still picture.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScroll } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { PLACE, drawDots, drawLife, project } from '../../world/art/india'
import { Town, rising } from '../../world/art/town'
import { Piece } from '../../world/light'

const clamp = (v) => Math.min(1, Math.max(0, v))
const part = (p, a, b) => clamp((p - a) / (b - a)) // how much of the stretch from a to b has gone by
const inOut = (t) => t * t * (3 - 2 * t)

const STORY = [ // what is said, from which point of the scroll on
  [0, 'Everybody starts with a cart and a few people in line.'],
  [0.14, 'Too many people for one cart? Hire. Nobody in line? Advertise.'],
  [0.34, 'Every sale has its costs. What is left over pays for the next floor.'],
  [0.54, 'Power cuts, floods and festivals come without asking. So do rivals.'],
  [0.76, 'Then the next city, and the next. Green dots are startups, white dots are their customers.'],
]
const SAID = [ // what is said in the picture: by whom (first in line, last in line, your town on the map), from, until, how much of it is left of them
  ['first', -1, 0.1, 0.06, 'Two chais, please.'],
  ['last', 0.11, 0.21, 0.2, 'This line is too long for me.'],
  ['home', 0.9, 2, 0.5, 'You started here'],
]
const GROWS = [0, 0.21, 0.3, 0.39, 0.47, 0.55] // from which point on it is a cart, a shop, a store, an office, a tower, a headquarters
const ME = { hue: 0, icon: 'chai', name: 'Your startup' }
const OTHERS = [{ id: 'a', tier: 2, hue: 3, icon: 'cab' }, { id: 'b', tier: 1, hue: 5, icon: 'paw' }]
const HOME = PLACE.nagpur // the middle of India
const NEXT = ['nagpur', 'hyderabad', 'indore', 'mumbai', 'bengaluru', 'jaipur', 'kolkata', 'delhi', 'kochi', 'guwahati']
const FROM_HOME = Object.values(PLACE).map((c) => [c, Math.hypot(c.lat - HOME.lat, (c.lon - HOME.lon) * 0.92)])
const [WIDE, H, OY] = [344, 316, 193] // the piece of town in its own pixels, and how low its crossing is
const FOCUS = [WIDE / 2 + 14, OY - 46] // the cart and the line: where the camera starts
const CLOSE = 2.4 // how close it starts
const FAR = 26 // how far it pulls back at the end
const NAV = 57
const LIFT = 34 // the string between a bubble and whoever says it

function Words({ step }) {
  const { status } = useAuth()
  return (
    <>
      <div className="min-h-[5.5rem] landscape:sm:min-h-[7.5rem] [@media(max-height:30rem)]:!min-h-20">
        {step === undefined ? (
          <p className="pb-7 font-roboto text-lg text-[#ccc]">Pick one of 25 businesses and one of 52 cities. Hire, advertise, raise money and deal with other founders, with the numbers a real startup has.</p>
        ) : (
          <>
            <p key={step} aria-hidden="true" className="animate-[dotline_260ms_ease-out_both] font-roboto text-lg leading-relaxed text-[#ccc] sm:text-xl">{STORY[step][1]}</p>
            <p className="sr-only">{STORY.map((s) => s[1]).join(' ')}</p>
          </>
        )}
      </div>
      <Link to={status === 'in' ? '/world' : '/signup?play=1'} data-cta="world_play"
        className="inline-flex w-full items-center justify-center gap-2 rounded-3xl bg-[#00de62] px-6 py-3 font-alata text-[#16181a] transition-colors hover:bg-[#00c457] sm:w-auto">
        Play startsy world <ArrowRight size={18} aria-hidden="true" />
      </Link>
      {status !== 'in' && <p className="mt-3 font-roboto text-sm text-zinc-400">First your profile, then Dot shows you around.</p>}
    </>
  )
}

const Title = () => <h2 id="world" className="font-alata text-3xl leading-tight text-zinc-50 sm:text-4xl [@media(max-height:30rem)]:!text-2xl">From one cart to all of India</h2>

function Still({ sectionRef }) {
  return (
    <section ref={sectionRef} data-dot="world" aria-labelledby="world" className="mx-auto max-w-5xl items-center gap-10 px-4 py-20 sm:grid sm:grid-cols-[minmax(0,22rem)_1fr]">
      <div><Title /><div className="mt-5"><Words /></div></div>
      <div className="max-sm:-mx-4 max-sm:mt-10"><Piece me={ME} city="pune" most={4} high={H + 8} label="A startup in a small town in India, drawn from above" /></div>
    </section>
  )
}

function Scene({ sectionRef }) {
  const section = useRef(null), stage = useRef(null), film = useRef(null), street = useRef(null), map = useRef(null), life = useRef(null)
  const box = useRef(null) // the place the picture gets
  const says = useRef([])
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })

  useEffect(() => {
    const T = new Town(WIDE, H, { seed: 12, slab: 7, cut: 10.5, oy: OY, others: OTHERS, hour: 10, me: { ...ME, tier: 0 }, rise: (far, o) => (o.mine ? 1 : 0) }), g = street.current.getContext('2d')
    T.arrive(6, [1, 1, 1, 1], true)
    let s = null, was = -1, last = 0, raf = 0, cross = null // cross: who will leave because the line is too long

    const measure = () => {
      if (!stage.current) return // the page was just left
      const a = stage.current.getBoundingClientRect(), b = box.current.getBoundingClientRect(), r = window.devicePixelRatio || 1
      const beside = b.left > a.width / 4 // the words are beside the picture, not above and below it
      const tall = beside ? a.height - NAV : b.height
      const scale = Math.max(1, Math.floor(Math.min(1.06 * (b.width / WIDE), tall / (H - 8), 2.5) * r + 0.02)) / r // whole pixels of the screen
      const cx = b.left - a.left + b.width / 2, cy = beside ? NAV + tall / 2 : b.top - a.top + b.height / 2
      const k = Math.min(b.width / 27.2, (beside ? tall - 48 : tall) / 29.2) // one degree of the map, when all of India shows
      s = { scale, cx, cy, k, w: a.width, h: a.height, r: Math.min(r, 2) }
      for (const c of [map.current, life.current]) { c.width = Math.round(a.width * s.r); c.height = Math.round(a.height * s.r) }
      const snap = (v) => `${Math.round(v * r) / r}px`
      Object.assign(street.current.style, { width: `${WIDE * scale}px`, height: `${H * scale}px`, left: snap(cx - (WIDE * scale) / 2), top: snap(cy - (H * scale) / 2) })
      const top = b.top - a.top
      film.current.style.maskImage = beside
        ? `linear-gradient(to right, transparent ${Math.round(b.left - 110)}px, black ${Math.round(b.left + 10)}px)`
        : `linear-gradient(to bottom, transparent ${Math.round(top - 16)}px, black ${Math.round(top + 16)}px, black ${Math.round(top + b.height - 8)}px, transparent ${Math.round(top + b.height + 12)}px)`
      was = -1
    }

    const paint = (now) => {
      raf = requestAnimationFrame(paint)
      const p = scrollYProgress.get(), dt = Math.min(0.25, (now - last) / 1000), beat = dt > 0.055
      if (!s || !street.current || document.hidden || (p === was && !beat)) return // no street: the page was just left
      // One camera move from start to end: close to the cart, then the whole town, then all of India.
      const close = 1 - inOut(part(p, 0.03, 0.42)), away = inOut(part(p, 0.75, 0.91))
      const zoom = CLOSE ** close * FAR ** -away, px = s.scale * zoom
      const kx = ((HOME.lon - 68.2) * 0.92 - 12.51) * s.k, ky = (36.2 - HOME.lat - 14.6) * s.k
      const x = kx * away - (FOCUS[0] - WIDE / 2) * px * close, y = ky * away - (FOCUS[1] - H / 2) * px * close
      const near = FAR ** (1 - away), f = (near * s.k) / Math.min((s.w - 12) / 27.2, (s.h - 12) / 29.2) // project's own zoom 1 is India as big as the canvas
      const at = project(s.w, s.h, { zoom: f, dx: (s.cx - s.w / 2 + kx * (away - near)) / f, dy: (s.cy - s.h / 2 + ky * (away - near)) / f, pad: 6 })
      const lit = part(p, 0.8, 0.96) * 19 // so far from home there are startups and customers, in degrees
      if (p !== was) {
        was = p
        setStep(STORY.findLastIndex(([from]) => p >= from))
        street.current.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`
        street.current.style.opacity = 1 - part(away, 0.55, 0.85)
        map.current.style.opacity = life.current.style.opacity = part(away, 0.08, 0.4)
        if (away > 0.05) drawDots(map.current.getContext('2d'), s.w, s.h, s.r, at, {
          zoom: f,
          mine: Object.fromEntries(FROM_HOME.map(([c, far]) => [c.id, clamp((lit - far) / 3) * 0.34])),
          cities: Object.fromEntries(FROM_HOME.filter(([, far]) => far < lit).map(([c]) => [c.id, { n: Math.ceil(c.size * 2), top: [0, 1, 2, 3, 4].map((i) => ({ value: 10 ** (6 + c.size * 1.6 - i * 0.6) })) }])),
        })
      }
      SAID.forEach(([who, from, until, left], i) => {
        const el = says.current[i], home = who === 'home', on = p >= from && p < until && (who !== 'last' || cross?.at === 'line')
        el.style.opacity = on ? 1 : 0
        if (!on) return
        const [a, b] = home ? [WIDE / 2, H / 2] : T.at(...(who === 'last' ? [cross.x, cross.y] : T.slot(0)), 16)
        const X = Math.round(s.cx + x + (a - WIDE / 2) * px), Y = Math.round(s.cy + y + (b - H / 2) * px - (home ? 30 : 0))
        const from0 = Math.max(12, Math.min(s.w - 12 - el.offsetWidth, Math.round(X - left * el.offsetWidth)))
        el.style.transform = `translate(${from0}px, ${Y - LIFT - el.offsetHeight}px)`
        el.lastChild.style.left = `${X - from0}px`
      })
      if (!beat) return
      last = now
      if (away > 0.05) drawLife(life.current.getContext('2d'), s.w, s.h, s.r, at, now / 1000, { cities: away > 0.8 ? NEXT.filter((id) => FROM_HOME.find(([c]) => c.id === id)[1] <= lit) : [] })
      if (away > 0.85) return
      const k = Math.round(part(p, 0.1, 0.42) * 28), up = rising(k / 28), tier = GROWS.findLastIndex((from) => p >= from)
      T.rise = k < 28 ? (far, o) => (o.mine ? 1 : up(far)) : null
      T.set({ me: { ...ME, tier, k }, hour: 10 + Math.round(part(p, 0.4, 0.64) * 40) / 4, festival: p > 0.66 })
      const line = tier ? 4 + tier : 7 // so many want to stand there
      if (T.waiting.length < line && Math.random() < dt * (0.9 + tier / 2 + (line - T.waiting.length) / 4)) T.arrive(1)
      if (Math.random() < dt * (tier ? 0.45 + tier / 3 : 0.22) && T.serve(1)) T.pay(1 + (tier >> 1))
      if (cross?.at !== 'line') { const l = T.walkers.filter((w) => w.at === 'line'); cross = !tier && p > 0.08 && l.length > 4 ? l.at(-1) : null; if (cross) cross.since = now } else if (now - cross.since > 2800) T.off(cross, 'cross')
      T.frame(g, now / 1000, dt, { staff: tier, rain: p > 0.54 && p < 0.64 })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(stage.current); ro.observe(box.current)
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(paint) })
    io.observe(stage.current)
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf) }
  }, [scrollYProgress])

  return (
    <section ref={(el) => { section.current = el; return sectionRef(el) }} data-dot="world" aria-labelledby="world" className="relative -mt-[19rem] h-[300svh] md:-mt-24">
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden">
        <div ref={film} aria-hidden="true" className="absolute inset-0">
          <canvas ref={map} className="absolute inset-0 size-full opacity-0" />
          <canvas ref={life} className="absolute inset-0 size-full opacity-0" />
          <canvas ref={street} width={WIDE} height={H} className="absolute [image-rendering:pixelated]" />
        </div>
        <div className="relative mx-auto flex h-full max-w-5xl flex-col px-4 pb-6 pt-20 landscape:sm:grid landscape:sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] landscape:sm:items-center landscape:sm:gap-8 landscape:sm:pb-0 landscape:sm:pt-14 landscape:lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">{/* upright: words above and below the picture; else beside it */}
          <div className="contents landscape:sm:block">
            <Title />
            <div className="order-3 landscape:sm:mt-6"><Words step={step} /></div>
          </div>
          <div ref={box} role="img" aria-label="A street in India, drawn from above. A cart grows into a headquarters while people stand in line. Then the picture pulls back to a map of India made of dots." className="order-2 -mx-4 mt-3 min-h-0 flex-1 landscape:sm:mx-0 landscape:sm:mt-0 landscape:sm:h-full landscape:lg:-mr-24" />
        </div>
        {SAID.map(([, , , , words], i) => (
          <div key={words} ref={(el) => { says.current[i] = el }} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 w-max max-w-[11.5rem] opacity-0 transition-opacity duration-200">
            <p className="rounded-xl border border-white/10 bg-[#1e2020] px-3 py-2 font-roboto text-sm leading-snug text-white">{words}</p>
            <span className="absolute top-full block w-px bg-white/50" style={{ height: LIFT }} />
          </div>
        ))}
      </div>
    </section>
  )
}

export default function World({ still, sectionRef }) {
  return still ? <Still sectionRef={sectionRef} /> : <Scene sectionRef={sectionRef} />
}
