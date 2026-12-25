// startsy world: the small parts every page is made of. Money is always an S bill and a number, icons are one set of thin lines
// (icons.jsx), and every difficult word has a small i that explains it (founder, 2026-12-25; the words are in terms.js).
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { HUES } from './art/iso'
import { num } from './format'
import ICON from './icons'
import { sound } from './sound'
import { S, cashNow } from './store'
import { TERMS, nowOf } from './terms'

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const Icon = ({ name, size = 20, className = '', alt = '' }) => { const Line = ICON[name] || ICON.star; return <Line size={size} strokeWidth={size > 24 ? 1.5 : 1.75} className={`shrink-0 ${className}`} {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} /> }
// The S bill: a small banknote in the colour of money, or in the colour of the text on a button (world.css: .w-bill).
const NOTE = '<rect x=".5" y=".5" width="21" height="13" rx="3.2"/><path d="M13.3 4.7c-.5-.7-1.3-1.1-2.3-1.1-1.3 0-2.2.7-2.2 1.7 0 2.3 4.6 1.1 4.6 3.5 0 1-1 1.7-2.4 1.7-1.1 0-2-.4-2.5-1.2"/><circle cx="4.1" cy="7" r="1"/><circle cx="17.9" cy="7" r="1"/>'
export const Bill = () => <svg viewBox="0 0 22 14" className="w-bill" role="img" aria-label="S bills" dangerouslySetInnerHTML={{ __html: NOTE }} />
export const Money = ({ n, plus = false, className = '' }) => <span className={`tnum whitespace-nowrap ${className}`}>{n < 0 ? '−' : plus && n > 0 ? '+' : ''}<Bill />{num(Math.abs(n))}</span>
// A text in which § stands for the picture of an S bill.
export const Say = ({ children }) => String(children).split('§').flatMap((part, i) => (i ? [<Bill key={i} />, part] : [part]))
export const hueOf = (h) => ({ '--hue': (HUES[h] || HUES[0])[0], '--hue2': (HUES[h] || HUES[0])[1] })
export const Tile = ({ biz, icon, hue = 0, size = 44, dark = false }) => <span className={`w-tile ${dark ? 'dark' : ''}`} style={{ width: size, height: size, ...(dark ? {} : { '--tile': (HUES[hue] || HUES[0])[0] }) }}><Icon name={icon || BUSINESSES[biz].icon} size={Math.round(size / 2)} /></span>
export const Bar = ({ k, colour, thin = false, className = '' }) => <span className={`w-bar block ${thin ? 'thin' : ''} ${className}`} aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, k || 0))})`, '--bar': colour }} /></span>
const Five = ({ size, className = '' }) => <span className={`inline-flex gap-0.5 ${className}`}>{[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={size} className="fill-current" />)}</span>
export const Stars = ({ n, size = 16 }) => <span className="relative inline-flex" role="img" aria-label={`${n.toFixed(1)} of 5 stars`}><Five size={size} className="text-white/15" /><span className="absolute left-0 top-0 text-gold" style={{ clipPath: `inset(0 ${100 - Math.min(5, Math.max(0, n)) * 20}% 0 0)` }}><Five size={size} /></span></span>
export const Btn = ({ tone = '', small, className = '', snd = 'open', onClick, children, ...more }) => <button type="button" className={`w-btn ${tone} ${small ? 'small' : ''} ${className}`} onClick={(e) => { if (snd) sound(snd); onClick?.(e) }} {...more}>{children}</button>
export const Switch = ({ on, onChange, label }) => <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => { sound('open'); onChange(!on) }} className="w-switch"><i /></button>
export const Seg = ({ value, onChange, options, label, className = '' }) => <div className={`w-seg ${className}`} role="group" aria-label={label}>{options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => { sound('open'); onChange(v) }}>{text}</button>)}</div>
export const Card = ({ title, term, right, tone = '', spot, className = '', children }) => (
  <section className={`w-box px-3 py-3 ${tone} ${className}`} data-spot={spot}>
    {title && <header className="mb-2.5 flex items-center justify-between gap-3"><h2 className="font-display text-[1.0625rem] leading-tight">{title}{term && <Why term={term} />}</h2>{right}</header>}
    {children}
  </section>
)
export const Stat = ({ name, term, value, tone = '', spot, children }) => ( // one number with its name
  <div className="w-box px-3 py-2.5" data-spot={spot}><p className="text-[0.8125rem] leading-tight text-muted">{name}{term && <Why term={term} />}</p><p className={`tnum mt-1 font-display leading-tight ${String(value).length > 8 ? 'text-[0.9375rem]' : 'text-lg'} ${tone}`}><Say>{value}</Say></p>{children}</div>
)
export const Note = ({ text }) => <span className="mt-2.5 block whitespace-pre-line border-t border-line pt-2.5 text-ink">“{text}”<span className="mt-1 block text-[0.8125rem] text-muted">The startsy team</span></span> // what the fund has written about its answer
// Buying something: the button fills up while the money comes in.
export function Buy({ cost, onBuy, label, className = '', done = 'buy', spot, disabled = false }) {
  const k = cashNow() / cost, can = k >= 1 && !disabled
  return (
    <button type="button" data-spot={spot} className={`w-btn w-buy ${className}`} disabled={!can} onClick={() => { const r = onBuy(); sound(r ? (r.doubled || r.opened ? 'double' : done) : 'no') }}>
      {!can && <span className="fill" style={{ transform: `scaleX(${Math.min(1, Math.max(0, k))})` }} />}
      <small>{label}</small><Money n={cost} />
    </button>
  )
}

// ---- what a word means ----------------------------------------------------------------------------------------------------------------------
const Explain = createContext(() => {})
export const useExplain = () => useContext(Explain)
export function Why({ term, name, what }) { // the small i. term: a word of terms.js; or name and what: a product, a licence, a business
  const open = useExplain()
  return <>{'\u2060'}<button type="button" className="w-why" aria-label={`What is ${term ? TERMS[term][0] : name}?`} onClick={(e) => { e.stopPropagation(); e.preventDefault(); sound('open'); open(term || { name, what }) }}><Icon name="info" size={15} /></button></> // the sign in front keeps it on the line of the word it belongs to
}
export function Explains({ children, of = S.game }) { // children: a function that gets the way to explain a word; of: whose numbers it shows with it
  const [term, setTerm] = useState(null)
  const t = term && (term.what ? [term.name, term.what] : TERMS[term]), now = t && of && !of.over && nowOf(term, of)
  return (
    <Explain.Provider value={setTerm}>
      {children(setTerm)}
      {t && (
        <Sheet title={t[0]} onClose={() => setTerm(null)}>
          <p className="text-soft"><Say>{t[1]}</Say></p>
          {now && <div className="w-box on px-3 py-2.5"><p className="text-[0.8125rem] text-muted">Yours now</p><p className="font-display text-lg leading-snug"><Say>{now}</Say></p></div>}
          {t[3] && <div className="flex gap-2.5"><Icon name="up" size={20} className="mt-0.5 text-go" /><p className="text-soft"><Say>{t[3]}</Say></p></div>}
          <Btn onClick={() => setTerm(null)} className="w-full">Got it</Btn>
        </Sheet>
      )}
    </Explain.Provider>
  )
}

// ---- sheets --------------------------------------------------------------------------------------------------------------------------------------
export function Sheet({ title, onClose, picture, children, className = '', firm = false }) { // firm: only its own buttons close it
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className="w-sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); if (!firm) onClose?.() }} onClick={(e) => { if (e.target === ref.current && !firm) onClose?.() }}>
      <div className={className}>
        {picture}
        <div className="flex items-start justify-between gap-3 px-4 pb-1 pt-4">
          <h2 className="font-display text-xl leading-tight">{title}</h2>
          {!firm && <button type="button" onClick={onClose} aria-label="Close" className="-m-2 grid size-11 shrink-0 place-items-center"><Icon name="close" size={18} /></button>}
        </div>
        <div className="space-y-3.5 overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-1">{children}</div>
      </div>
    </dialog>
  )
}

// ---- the money on top, rolling between the seconds ----------------------------------------------------------------------------------------------------
const long = (v) => { // more digits than anywhere else, so that it always moves
  if (v < 1e7) return Math.floor(v).toLocaleString('en-IN')
  const [n, unit] = v < 1e12 ? [v / 1e7, 'Cr'] : [v / 1e12, 'L Cr']
  return `${n.toFixed(n < 10 ? 4 : n < 100 ? 3 : n < 1000 ? 2 : 1)} ${unit}`
}
export function Cash() {
  const ref = useRef(null)
  useEffect(() => {
    let was = ''
    const show = () => {
      const text = long(cashNow()), el = ref.current
      if (text === was || !el) return
      if (text.length !== was.length) el.replaceChildren(...[...text].map((c) => { const b = document.createElement(/\d/.test(c) ? 'b' : 'span'); b.textContent = c; return b }))
      else [...text].forEach((c, i) => { if (c !== was[i]) el.children[i].textContent = c })
      was = text
    }
    show()
    const t = setInterval(show, still() ? 1000 : 90)
    return () => clearInterval(t)
  }, [])
  return <span ref={ref} aria-hidden="true" />
}

// ---- a pixel picture that lives -------------------------------------------------------------------------------------------------------------------------
// make(W, H) builds the stage once the size is known (it gets unit, the size of its pixels on the screen, and el, the element), draw(stage, g, t, dt) runs some 16 times a second while somebody can see it. One pixel of the picture is
// always a whole number of pixels of the screen, so nothing gets blurred. low: the picture is at least so many of its own pixels high.
export function Scene({ make, draw, low = 150, kind = '', label, onTap, children, className = '', style }) {
  const box = useRef(null), canvas = useRef(null), now = useRef({}), stage = useRef(null)
  useLayoutEffect(() => { now.current = { make, draw, onTap } })
  useEffect(() => {
    const el = box.current, c = canvas.current, g = c.getContext('2d')
    let timer = 0, last = performance.now(), k = 1, seen = true
    const size = () => {
      const dpr = window.devicePixelRatio || 1, w = el.clientWidth * dpr, h = el.clientHeight * dpr
      if (!w || !h) return
      k = Math.max(1, Math.min(Math.floor(w / 210), Math.floor(h / low)))
      const W = Math.ceil(w / k), H = Math.ceil(h / k)
      if (stage.current && c.width === W && c.height === H) return
      c.width = W; c.height = H; c.style.width = `${(W * k) / dpr}px`; c.style.height = `${(H * k) / dpr}px`
      stage.current = Object.assign(now.current.make(W, H), { unit: k / dpr, el })
      paint()
    }
    const paint = () => { const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000); last = t; if (stage.current) try { now.current.draw(stage.current, g, t / 1000, still() ? 0 : dt) } catch (e) { console.error(e) } } // a picture that fails must not take the page with it
    const loop = () => { if (seen && !document.hidden) paint(); timer = setTimeout(loop, still() ? 1000 : 60) }
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    ro.observe(el); io.observe(el); size(); loop()
    return () => { clearTimeout(timer); ro.disconnect(); io.disconnect(); stage.current = null }
  }, [low])
  const press = (e) => { if (!now.current.onTap || !stage.current || e.button) return; const r = canvas.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; now.current.onTap(stage.current, x / stage.current.unit, y / stage.current.unit, x, y) }
  return (
    <div ref={box} className={`w-scene ${kind} ${className}`} style={style}>
      <canvas ref={canvas} role="img" aria-label={label} onPointerDown={press} style={{ cursor: onTap ? 'pointer' : undefined, touchAction: 'manipulation' }} />
      {children}
    </div>
  )
}
// A few words that rise and fade: what a tap brought. money: with an S bill in front.
export function float(box, x, y, text, money = true) {
  if (!box || box.querySelectorAll('.w-float').length > 14) return
  const el = document.createElement('span')
  if (money) el.innerHTML = `<svg viewBox="0 0 22 14" class="w-bill">${NOTE}</svg>`
  el.className = 'w-float'; el.style.left = `${x + (Math.random() - 0.5) * 26}px`; el.style.top = `${y - 12}px`
  el.append(text); box.append(el)
  setTimeout(() => el.remove(), 950)
}
// ---- showing the way: a gold ring around something on the page ---------------------------------------------------------------------------------------------
export function pointAt(spot, scroll = true) {
  const el = spot && document.querySelector(`[data-spot="${spot}"]`)
  document.querySelectorAll('.w-here').forEach((x) => { if (x !== el) x.classList.remove('w-here') })
  if (!el) return false
  if (scroll && !el.classList.contains('w-here')) el.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  el.classList.add('w-here')
  return true
}
