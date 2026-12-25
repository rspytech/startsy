// startsy world on the entry page, right below the three cards: the whole game in one scroll. Dot meets one person, a town
// rises around them, his shop opens, people walk over (and one leaves), then the picture pulls back until the town is a
// single dot of an India made of people. It all follows the scroll, so it also plays backwards. Drawn by lib/world-art.js,
// only while it is on screen. With reduced motion it is one still picture.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScroll } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { india } from '../../lib/india'
import { SAMPLE, drawYou, fit, useBeat } from '../../lib/world'
import { drawIndia, drawTown } from '../../lib/world-art'
import Town from '../../components/world/Town'

const clamp = (v) => Math.min(1, Math.max(0, v))
const part = (p, a, b) => clamp((p - a) / (b - a)) // how much of the stretch from a to b has gone by
const out = (t) => 1 - (1 - t) ** 3
const inOut = (t) => t * t * (3 - 2 * t)
const between = ([a, b], [c, d], t) => [a + (c - a) * t, b + (d - b) * t]
const noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }

// What is said at each step of the story, from which point of the scroll on, and Dot's face there.
const STORY = [
  [0, 'It starts with one person who is missing something.', { eyes: 'n', look: -1, arms: 'wave' }],
  [0.14, '5,000 people live here. Each has a home, a budget and an opinion.', { eyes: 'wide', mouth: 'open', lookY: -1 }],
  [0.43, 'Ask what they miss. Build it, set a price and open your doors.', { eyes: 'happy', arms: 'up' }],
  [0.65, 'Some stay, some leave, and they tell you why.', { eyes: 'worried', look: 1 }],
  [0.76, 'Real founders and builders play here too. Meet them and team up.', { eyes: 'star' }],
]
const SAID = [ // what is said in the picture: who (a person's number, 0 = the place on the map), from, until, how much of it is left of them
  [1, -1, 0.37, 0.75, 'Lunch near my college is ₹120. I skip it.'],
  [40, 0.54, 0.65, 0.12, '₹60 and still hot? See you tomorrow.'],
  [44, 0.66, 0.75, 0.12, 'It came late twice. I found another place.'],
  [0, 0.9, 2, 0.5, 'You started here'],
]
const CAST = [ // who walks to the shop: [from, to, when]. All along the paths. The last one to come is the one who leaves.
  [[-1.2, -6.4], [-1.2, -2.8], 0.48], [[-6.3, -1.25], [-2.75, -1.25], 0.5], [[-1.26, -6.8], [-1.26, -3.25], 0.53], [[-6.7, -1.18], [-3.3, -1.18], 0.55], [[-1.24, -6.6], [-1.24, -4.2], 0.57],
]
const CROWD = Array.from({ length: 34 }, (_, i) => ({ id: 900 + i, kind: '' }))
const FIRST = [-2.05, -1.2]
const KOTA = { lat: 25.18, lon: 75.84 }
const [WIDE, H, OY] = [344, 308, 184] // the model of the town in its own pixels, and how low its crossing is
const FOCUS = [WIDE / 2 + 4, OY - 34] // Dot and the first person: where the camera starts
const CLOSE = 2.4 // how close it starts
const FAR = 26 // how far it pulls back at the end
const NAV = 57

function people(p) {
  const cast = CAST.map(([from, to, t], i) => {
    const walk = inOut(part(p, t, t + 0.09))
    if (i < CAST.length - 1 || p < 0.655) return { id: 40 + i, at: between(from, to, walk), kind: walk === 1 ? 'mine' : walk > 0 ? 'met' : '' }
    return { id: 40 + i, at: between(to, from, inOut(part(p, 0.67, 0.78)) * 0.7), kind: 'left' }
  })
  const first = { id: 1, at: FIRST, kind: p < 0.08 ? '' : p < 0.5 ? 'met' : 'mine' }
  return [first, ...cast, ...CROWD.map((c, i) => ({ ...c, kind: noise(i) < part(p, 0.44, 0.62) * 0.4 ? 'met' : '' }))]
}

// How far each thing is out of the ground: homes from the crossing outwards, then the shop.
const risen = (p) => {
  const t = part(p, 0.1, 0.42)
  return (far, o) => {
    if (o.is === 'you' || o.p?.id === 1) return 1
    if (o.shop?.mine) return out(part(p, 0.43, 0.49))
    const k = clamp(t * 2.75 - far * 0.26)
    return o.is === 'person' ? (k > 0.5 ? 1 : 0) : out(k)
  }
}

function Words({ step }) {
  const { status } = useAuth()
  return (
    <>
      <div className="min-h-[5.5rem] landscape:sm:min-h-[7.5rem] [@media(max-height:30rem)]:!min-h-20">
        {step === undefined ? (
          <p className="pb-7 font-roboto text-lg text-[#ccc]">5,000 people live here, each with a home, a budget and an opinion. Ask what they miss, build it, set a price and see who stays. Real founders and builders play in the same India.</p>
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

const Title = () => <h2 id="world" className="font-alata text-3xl leading-tight text-zinc-50 sm:text-4xl [@media(max-height:30rem)]:!text-2xl">Open a startup in a living copy of India</h2>

function Still({ sectionRef }) {
  return (
    <section ref={sectionRef} data-dot="world" aria-labelledby="world" className="mx-auto max-w-5xl items-center gap-10 px-4 py-20 sm:grid sm:grid-cols-[minmax(0,22rem)_1fr]">
      <div><Title /><div className="mt-5"><Words /></div></div>
      <Town town={SAMPLE} slab={7} cut={10.5} artHeight={H} oy={OY} className="max-sm:-mx-4 max-sm:mt-10" />
    </section>
  )
}

function Scene({ sectionRef }) {
  const section = useRef(null)
  const stage = useRef(null)
  const box = useRef(null) // the place the picture gets
  const film = useRef(null)
  const town = useRef(null)
  const map = useRef(null)
  const says = useRef([])
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const you = useMemo(() => document.createElement('canvas'), [])
  const dots = useMemo(() => india(1500).map((d) => ({ ...d, far: Math.hypot(d.lat - KOTA.lat, d.lon - KOTA.lon), luck: noise(d.i) })), [])
  const st = useRef({ tick: 1 })

  useEffect(() => {
    const s = st.current
    const measure = () => {
      if (!stage.current) return // the page was just left
      const a = stage.current.getBoundingClientRect()
      const b = box.current.getBoundingClientRect()
      const r = window.devicePixelRatio || 1
      const beside = b.left > a.width / 4 // the words are beside the picture, not above and below it
      const scale = fit(1.06 * Math.min(b.width / WIDE, beside ? (a.height - NAV) / 290 : b.height / 300), 2.5)
      const cx = b.left - a.left + b.width / 2
      const cy = beside ? NAV + (a.height - NAV) / 2 : b.top - a.top + b.height / 2
      const k = Math.min(b.width / 27.2, (beside ? a.height - NAV - 48 : b.height) / 29.2) // one degree of the map, when all of India shows
      Object.assign(s, { scale, cx, cy, k, lift: beside ? 12 : 34, w: a.width, h: a.height, r: Math.min(r, 2), last: '' })
      map.current.width = Math.round(a.width * s.r)
      map.current.height = Math.round(a.height * s.r)
      const snap = (v) => `${Math.round(v * r) / r}px`
      Object.assign(town.current.style, { width: `${WIDE * scale}px`, height: `${H * scale}px`, left: snap(cx - (WIDE * scale) / 2), top: snap(cy - (H * scale) / 2) })
      const top = b.top - a.top
      film.current.style.maskImage = beside
        ? `linear-gradient(to right, transparent ${Math.round(b.left - 110)}px, black ${Math.round(b.left + 10)}px)`
        : `linear-gradient(to bottom, transparent ${Math.round(top - 16)}px, black ${Math.round(top + 16)}px, black ${Math.round(top + b.height - 8)}px, transparent ${Math.round(top + b.height + 12)}px)`
      s.paint()
    }
    s.paint = () => {
      if (!s.w || !stage.current) return
      const p = scrollYProgress.get()
      const now = STORY.findLastIndex(([from]) => p >= from)
      setStep(now)
      const key = `${Math.round(p * 900)} ${s.tick}`
      if (key === s.last) return
      s.last = key
      // One camera move from start to end: close to the two of them, then the whole town, then all of India.
      const close = 1 - inOut(part(p, 0.03, 0.42))
      const away = inOut(part(p, 0.75, 0.91))
      const zoom = CLOSE ** close * FAR ** -away
      const px = s.scale * zoom
      const kx = ((KOTA.lon - 68.2) * 0.92 - 12.51) * s.k
      const ky = (36.2 - KOTA.lat - 14.6) * s.k
      const x = kx * away - (FOCUS[0] - WIDE / 2) * px * close
      const y = ky * away - (FOCUS[1] - H / 2) * px * close
      if (away < 0.9) {
        drawYou(you, '', { ...STORY[now][2], blink: s.tick % 9 === 0, t: s.tick / 8 })
        s.spots = drawTown(town.current, { seed: 12, shops: SAMPLE.shops, people: people(p), you, tick: s.tick + Math.round(p * 150), slab: 7, cut: 10.5, ox: WIDE / 2, oy: OY, rise: risen(p) }).people
      }
      town.current.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`
      town.current.style.opacity = 1 - part(away, 0.55, 0.85)
      map.current.style.opacity = part(away, 0.08, 0.4)
      if (away > 0.05) {
        const lit = part(p, 0.8, 0.96) * 18 // the light spreads from the shop: green = customers, white = met, hollow red = left
        const near = FAR ** (1 - away)
        const f = (near * s.k) / Math.min((s.w - 12) / 27.2, (s.h - 12) / 29.2) // drawIndia's own zoom 1 is India as big as the canvas
        drawIndia(map.current, dots, {
          scale: s.r, zoom: f, dx: (s.cx - s.w / 2 + kx * (away - near)) / f, dy: (s.cy - s.h / 2 + ky * (away - near)) / f,
          size: () => Math.max(1.4, s.k * 0.13) * Math.min(5, near ** 0.6),
          colour: (d) => (d.far > lit ? '#6b7171' : d.luck < 0.3 ? { c: '#00de62', top: 1 } : d.luck < 0.34 ? { c: '#f26d6d', top: 2, hollow: true } : d.luck < 0.72 ? '#f2f2f2' : '#6b7171'),
        })
      }
      SAID.forEach(([who, from, until, left], i) => {
        const el = says.current[i]
        const spot = who ? s.spots?.find(([id]) => id === who) : [0, WIDE / 2, H / 2]
        el.style.opacity = p >= from && p < until && spot ? 1 : 0
        if (!spot) return
        const at = [Math.round(s.cx + x + (spot[1] - WIDE / 2) * px), Math.round(s.cy + y + (spot[2] - H / 2) * px - (who ? 5 * px : 9))]
        const from0 = Math.max(12, Math.min(s.w - 12 - el.offsetWidth, Math.round(at[0] - left * el.offsetWidth)))
        el.style.transform = `translate(${from0}px, ${at[1] - s.lift - el.offsetHeight}px)`
        Object.assign(el.lastChild.style, { left: `${at[0] - from0}px`, height: `${s.lift}px` })
      })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(stage.current)
    ro.observe(box.current)
    let raf = 0
    const stop = scrollYProgress.on('change', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(s.paint) })
    return () => { ro.disconnect(); stop(); cancelAnimationFrame(raf) }
  }, [scrollYProgress, dots, you])
  useBeat(stage, () => { st.current.tick++; st.current.paint() })

  return (
    <section ref={(el) => { section.current = el; return sectionRef(el) }} data-dot="world" aria-labelledby="world" className="relative -mt-[19rem] h-[300svh] md:-mt-24">
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden">
        <div ref={film} aria-hidden="true" className="absolute inset-0">
          <canvas ref={map} className="absolute inset-0 size-full opacity-0" />
          <canvas ref={town} width={WIDE} height={H} className="absolute [image-rendering:pixelated]" />
        </div>
        <div className="relative mx-auto flex h-full max-w-5xl flex-col px-4 pb-6 pt-20 landscape:sm:grid landscape:sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] landscape:sm:items-center landscape:sm:gap-8 landscape:sm:pb-0 landscape:sm:pt-14 landscape:lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">{/* upright: words above and below the picture; else beside it */}
          <div className="contents landscape:sm:block">
            <Title />
            <div className="order-3 landscape:sm:mt-6"><Words step={step} /></div>
          </div>
          <div ref={box} role="img" aria-label="A small town in India, drawn from above. Dot, startsy's green mascot, opens a shop and people walk over to it." className="order-2 -mx-4 mt-3 min-h-0 flex-1 landscape:sm:mx-0 landscape:sm:mt-0 landscape:sm:h-full landscape:lg:-mr-24" />
        </div>
        {SAID.map(([who, , , , words], i) => (
          <div key={who} ref={(el) => { says.current[i] = el }} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 w-max max-w-[11.5rem] opacity-0 transition-opacity duration-200">
            <p className="rounded-xl border border-white/10 bg-[#1e2020] px-3 py-2 font-roboto text-sm leading-snug text-white">{words}</p>
            <span className="absolute top-full block w-px bg-white/50">{!who && <span className="absolute -left-2 top-full size-[17px] border-2 border-white" />}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function World({ still, sectionRef }) {
  return still ? <Still sectionRef={sectionRef} /> : <Scene sectionRef={sectionRef} />
}
