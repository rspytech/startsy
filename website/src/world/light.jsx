// startsy world: the parts that need none of the game's rules. The pages outside it (the front page, Home, profiles, the waiting place)
// show its pictures and its money with them and stay light: the rules are three times as big. Names and icons come from the server there.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Town, hashOf, modelOf, rising, roomFor } from './art/town'
import { num } from './format'
import './light.css'

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
// The S bill: a small banknote in the colour of money, or in the colour of the text on a button (light.css).
export const NOTE = '<rect x=".5" y=".5" width="21" height="13" rx="3.2"/><path d="M13.3 4.7c-.5-.7-1.3-1.1-2.3-1.1-1.3 0-2.2.7-2.2 1.7 0 2.3 4.6 1.1 4.6 3.5 0 1-1 1.7-2.4 1.7-1.1 0-2-.4-2.5-1.2"/><circle cx="4.1" cy="7" r="1"/><circle cx="17.9" cy="7" r="1"/>'
export const Bill = () => <svg viewBox="0 0 22 14" className="w-bill" role="img" aria-label="S bills" dangerouslySetInnerHTML={{ __html: NOTE }} />
export const Money = ({ n, plus = false, className = '' }) => <span className={`tnum whitespace-nowrap ${className}`}>{n < 0 ? '−' : plus && n > 0 ? '+' : ''}<Bill />{num(Math.abs(n))}</span>
// A text in which § stands for the picture of an S bill. Its numbers are marked: the 1 of the title font looks like a capital I, so in the game digits come from the reading font (world.css).
export const Say = ({ children }) => String(children).split(/(§|\d(?:[\d.,]*\d)?)/).map((part, i) => (part === '§' ? <Bill key={i} /> : i % 2 ? <span key={i} className="tnum">{part}</span> : part))

// ---- a pixel picture that lives -------------------------------------------------------------------------------------------------------------------------
// make(W, H) builds the stage once the size is known (it gets unit, the size of its pixels on the screen, and el, the element), draw(stage, g, t, dt) runs some 16 times a second while somebody can see it. One pixel of the picture is
// always a whole number of pixels of the screen, so nothing gets blurred. low: the picture is at least so many of its own pixels high. A stage that says it is hurrying is drawn as often as the
// screen can show it, and wake() draws it at once. fine: the stage gets every pixel of the screen, make(W, H, so many of them to a CSS pixel), and sees to its own size (art/city.js).
export function Scene({ make, draw, low = 150, fine = false, kind = '', label, onTap, children, className = '', style }) {
  const box = useRef(null), canvas = useRef(null), now = useRef({}), stage = useRef(null)
  useLayoutEffect(() => { now.current = { make, draw, onTap } })
  useEffect(() => {
    const el = box.current, c = canvas.current, g = c.getContext('2d')
    if (!g) return // a phone short of memory gives no canvas: the page goes on without the picture
    let timer = 0, next = 0, last = performance.now(), k = 1, seen = true
    const size = () => {
      const dpr = window.devicePixelRatio || 1, w = el.clientWidth * dpr, h = el.clientHeight * dpr
      if (!w || !h) return
      k = fine ? 1 : Math.max(1, Math.min(Math.floor(w / 210), Math.floor(h / low)))
      const W = Math.ceil(w / k), H = Math.ceil(h / k)
      if (stage.current && c.width === W && c.height === H) return
      c.width = W; c.height = H; c.style.width = `${(W * k) / dpr}px`; c.style.height = `${(H * k) / dpr}px`
      try { stage.current = Object.assign(now.current.make(W, H, dpr), { el, wake }, !fine && { unit: k / dpr }) } catch (e) { stage.current = null; console.error(e) }
      paint()
    }
    const wake = () => { next ||= requestAnimationFrame(paint) }
    const paint = () => { // a picture that fails must not take the page with it
      const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000), T = stage.current
      last = t; next = 0
      if (T) try { now.current.draw(T, g, t / 1000, still() ? 0 : dt); if (T.hurry && seen) wake() } catch (e) { console.error(e) }
    }
    const loop = () => { if (seen && !document.hidden) paint(); timer = setTimeout(loop, still() ? 1000 : 60) }
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    ro.observe(el); io.observe(el); size(); loop()
    return () => { clearTimeout(timer); cancelAnimationFrame(next); ro.disconnect(); io.disconnect(); stage.current = null }
  }, [low, fine])
  const press = (e) => { if (!now.current.onTap || !stage.current || e.button) return; const r = canvas.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; now.current.onTap(stage.current, x / stage.current.unit, y / stage.current.unit, x, y) }
  return (
    <div ref={box} className={`w-scene ${kind} ${className}`} style={style}>
      <canvas ref={canvas} role="img" aria-label={label} onPointerDown={press} style={{ cursor: onTap ? 'pointer' : undefined, touchAction: 'manipulation' }} />
      {children}
    </div>
  )
}
// The building on a piece of pavement, as a model that stands on the page. me: { tier, hue, icon, name }
export function Model({ me, city, height = 216, low = roomFor(me.tier), pay = false, className = '', hour = 13 }) {
  const n = useRef(0)
  return (
    <Scene key={`${me.icon}${me.hue}${city}${me.tier}`} low={low} className={className} style={{ height }} label={`${me.name}, drawn as a pixel model`}
      make={(W, H) => { const T = modelOf(me, city, W, H, hour); T.arrive(T.room + 1, [1, 1, 1, 1], true); return T }}
      draw={(T, g, t, dt) => {
        n.current += dt * (pay ? 1.6 : 0.5)
        if (n.current > 1) { n.current--; T.serve(1); if (pay) T.pay(2); T.arrive(1) }
        T.frame(g, t, dt, { staff: me.tier ? 2 : 0, happy: pay })
      }} />
  )
}
// A piece of town with your building at the crossing. now(t) says how far the houses have come out of the ground (up, 0 to 1) and how
// big the building is (tier); most: the biggest it gets here.
export function Piece({ me, city, high, most, now, label }) {
  return (
    <Scene key={`${city}${most}`} low={high} style={{ height: high }} label={label}
      make={(W, H) => {
        const T = new Town(W, H, { seed: hashOf(city), hour: new Date().getHours(), me: { ...me, tier: most }, slab: 7, cut: 10.5, oy: Math.max(184, roomFor(most) - 26) })
        if (still()) T.arrive(6, [1, 1, 1, 1], true)
        return T
      }}
      draw={(T, g, t, dt) => {
        const { up, tier } = still() ? { up: 1, tier: most } : now(t), k = Math.round(up * 28)
        T.rise = k < 28 ? rising(k / 28) : null
        T.set({ me: { ...me, tier, k } }) // another k: everything is drawn again, so much higher
        if (k > 14 && T.waiting.length < 3 + tier && Math.random() < dt * (0.7 + tier / 3)) T.arrive(1)
        if (Math.random() < dt * (0.35 + tier / 3) && T.serve(1)) T.pay(1 + (tier >> 1))
        T.frame(g, t, dt, { staff: tier ? 2 : 0 })
      }} />
  )
}
