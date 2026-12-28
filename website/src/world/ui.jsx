// startsy world: the small parts every page is made of. Money is always an S bill and a number, icons are one set of thin lines
// (icons.jsx), and every difficult word has a small i that explains it (founder, 2026-12-25; the words are in terms.js).
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/ui'
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { HUES } from './art/iso'
import ICON from './icons'
import { Bill, Money, NOTE, Say, Scene, still } from './light'
import { change, effect, good, helps } from './effects'
import { num } from './format'
import { sound } from './sound'
import { S, can, cashNow, whose } from './store'
import { TERMS, nowOf } from './terms'

export { Bill, Money, Say, Scene, still }
export const Icon = ({ name, size = 20, className = '', alt = '' }) => { const Line = ICON[name] || ICON.star; return <Line size={size} strokeWidth={size > 24 ? 1.5 : 1.75} className={`shrink-0 ${className}`} {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} /> }
export const hueOf = (h) => ({ '--hue': (HUES[h] || HUES[0])[0], '--hue2': (HUES[h] || HUES[0])[1] })
export const Tile = ({ biz, icon, hue = 0, size = 44, dark = false }) => <span className={`w-tile ${dark ? 'dark' : ''}`} style={{ width: size, height: size, ...(dark ? {} : { '--tile': (HUES[hue] || HUES[0])[0] }) }}><Icon name={icon || BUSINESSES[biz].icon} size={Math.round(size / 2)} /></span>
export const Bar = ({ k, colour, thin = false, className = '' }) => <span className={`w-bar block ${thin ? 'thin' : ''} ${className}`} aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, k || 0))})`, '--bar': colour }} /></span>
const Five = ({ size, className = '' }) => <span className={`inline-flex gap-0.5 ${className}`}>{[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={size} className="fill-current" />)}</span>
export const Stars = ({ n, size = 16 }) => <span className="relative inline-flex" role="img" aria-label={`${n.toFixed(1)} of 5 stars`}><Five size={size} className="text-white/15" /><span className="absolute left-0 top-0 text-gold" style={{ clipPath: `inset(0 ${100 - Math.min(5, Math.max(0, n)) * 20}% 0 0)` }}><Five size={size} /></span></span>
// does: the move behind the button. In a startup that several people run it rests for whoever doesn't decide about that.
export const Btn = ({ tone = '', small, className = '', snd = 'open', onClick, does, disabled, children, ...more }) => <button type="button" className={`w-btn ${tone} ${small ? 'small' : ''} ${className}`} disabled={disabled || (!!does && !can(does))} onClick={(e) => { if (snd) sound(snd); onClick?.(e) }} {...more}>{children}</button>
export const Switch = ({ on, onChange, label }) => <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => { sound('open'); onChange(!on) }} className="w-switch"><i /></button>
const COLOURS = ['Green', 'Yellow', 'Red', 'Sky blue', 'White', 'Orange', 'Pink', 'Leaf green']
export const Hues = ({ value, onChange }) => <fieldset><legend className="mb-1.5 text-sm text-soft">Its colour</legend><div className="-mx-1 grid max-w-sm grid-cols-8">{HUES.map(([c], i) => <label key={c} className="grid aspect-square cursor-pointer place-items-center rounded-full border border-transparent transition-colors has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-go"><input type="radio" name="hue" checked={value === i} onChange={() => { sound('open'); onChange(i) }} aria-label={COLOURS[i]} className="sr-only" /><i className="size-7 rounded-full" style={{ background: c }} /></label>)}</div></fieldset>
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
export const Figures = ({ list }) => ( // three or four numbers side by side: [name, value, term, tone]
  <dl className="w-figures w-box grid auto-cols-fr grid-flow-col divide-x divide-line py-2.5">{list.map(([name, value, term, tone = '']) => <div key={name} className="min-w-0 px-2.5"><dt className="whitespace-nowrap text-[0.8125rem] leading-tight text-muted">{name}{term && <Why term={term} />}</dt><dd className={`tnum mt-1 whitespace-nowrap font-display leading-6 ${String(value).length > 9 ? 'text-[0.9375rem]' : 'text-lg'} ${tone}`}><Say>{value}</Say></dd></div>)}</dl>
)
export const Note = ({ text, from = 'The startsy team' }) => <span className="mt-2.5 block whitespace-pre-line border-t border-line pt-2.5 text-ink">“{text}”<span className="mt-1 block text-[0.8125rem] text-muted">{from}</span></span> // what the fund has written about its answer
export const Tag = ({ good = true, children }) => <span className={`w-tag ${good ? '' : 'bad'}`}><span><Say>{children}</Say></span></span> // what something brings, or takes
export const Does = ({ list, s }) => <span className="flex flex-wrap gap-1.5">{(list || []).map((d) => [effect(d, s), good(d)]).filter(([t]) => t).map(([t, ok]) => <Tag key={t} good={ok}>{t}</Tag>)}</span> // of a surprise, a letter, a deal
export const Hits = ({ list, fee = 0 }) => <span className="flex flex-wrap gap-1.5">{list.map((h, i) => <Tag key={i} good={helps(h)}>{change(...h)}</Tag>)}{fee !== 0 && <Tag good={fee > 0}>{`${fee > 0 ? '+' : '−'}§${num(Math.abs(fee))} in all`}</Tag>}</span> // of an issue, a calamity, a deal. fee: over its whole time
export const Level = ({ k, colour }) => ( // a point between two ends, 0 to 1; in the green middle both sides are right
  <span className="relative block h-2 overflow-x-clip rounded-full bg-white/10" aria-hidden="true">
    <i className="absolute inset-y-0 left-[40%] w-1/5 bg-go/40" />
    <i className="absolute inset-x-2 -top-1 transition-transform duration-200" style={{ transform: `translateX(${Math.round(k * 100)}%)` }}><b className="block size-4 -translate-x-1/2 rounded-full" style={{ background: colour }} /></i>
  </span>
)
// A part of a page that one department decides about (does: one of its moves). Everybody else who runs this startup can look at the prices there, not pay them.
const Mine = createContext(true)
export const Decides = ({ does }) => { const p = whose(does); return <p className="flex min-h-8 items-center gap-2.5 px-1 text-sm text-soft"><Avatar user={p} size={24} /><span className="min-w-0 truncate">{p.name || p.username} decides here</span></p> }
export const Part = ({ does, children }) => { const mine = can(does); return <Mine.Provider value={mine}>{!mine && <Decides does={does} />}{children}</Mine.Provider> }
// Buying something: the button fills up while the money comes in. best: the one step that helps the most is green, all others are quiet. name: what is bought, for whoever only hears the page.
export function Buy({ name, cost, onBuy, label, className = '', done = 'buy', spot, disabled = false, best = false }) {
  const mine = useContext(Mine), k = cashNow() / cost, ok = k >= 1 && !disabled && mine
  return (
    <button type="button" data-spot={spot} className={`w-btn w-buy ${best && ok ? '' : 'quiet'} ${className}`} aria-label={`${name}: ${num(cost)} S bills`} disabled={!ok} onClick={() => { const r = onBuy(); sound(r ? (r.doubled || r.opened ? 'double' : done) : 'no') }}>
      {!ok && mine && <span className="fill" style={{ transform: `scaleX(${Math.min(1, Math.max(0, k))})` }} />}
      {label && <small>{label}</small>}<Money n={cost} />
    </button>
  )
}
// One line of a list: a picture, a name, one number, and on the right the one button. A tap on the line opens the rest (onOpen), or leads to it (to).
export function Item({ icon, pic, hue, dark, name, sub, right, spot, onOpen, to, state, cta }) {
  const In = to ? Link : onOpen ? 'button' : 'div', more = to || onOpen ? { onClick: () => { sound('open'); onOpen?.() }, 'data-cta': cta, ...(to ? { to, state } : { type: 'button' }) } : {}
  return (
    <li className="w-item" data-spot={spot}>
      <In {...more} className="flex min-w-0 flex-1 items-center gap-3 self-stretch text-left">
        {pic || <Tile icon={icon} hue={hue} dark={dark} />}
        <span className="min-w-0 flex-1"><span className={`-mb-[3px] line-clamp-2 pb-[3px] font-display text-base leading-tight ${dark ? 'text-soft' : ''}`}>{typeof name === 'string' ? <Say>{name}</Say> : name}</span>{sub && <span className="tnum mt-0.5 block text-[0.8125rem] leading-snug text-muted">{typeof sub === 'string' ? <Say>{sub}</Say> : sub}</span>}</span>
      </In>
      {right}
    </li>
  )
}
export const Fold = ({ name, right, bare, children, ...more }) => ( // what not everybody needs: one line until somebody opens it. bare: inside a card
  <details className={`w-fold ${bare ? 'border-t border-line' : 'w-box'}`} {...more}><summary><span className="min-w-0 flex-1">{name}</span>{right !== undefined && <span className="tnum text-sm text-muted">{right}</span>}<Icon name="open" size={18} className="text-muted" /></summary><div className="px-3.5 pb-3.5">{children}</div></details>
)
const flat = (options) => options.flatMap(([v, name, note]) => (Array.isArray(name) ? flat(name) : [[v, name, note]]))
export function Pick({ label, value, onChange, options, className = '' }) { // one of many, as a sheet. options: [value, name, what stands on the right], or [heading, options]
  const [open, setOpen] = useState(false), list = useRef(null), now = flat(options).find(([v]) => String(v) === String(value))
  useEffect(() => { const el = open && list.current.querySelector('[aria-current]'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }) } }, [open])
  const take = (v) => { setOpen(false); if (String(v) !== String(value)) onChange(String(v)) }
  const row = ([v, name, note]) => (Array.isArray(name) ? <li key={v}><h3 className="pb-1 pt-4 text-[0.8125rem] text-muted">{v}</h3><ul>{name.map(row)}</ul></li> : (
    <li key={v}><button type="button" className="w-option" aria-current={String(v) === String(value) || undefined} onClick={() => take(v)}><span className="min-w-0 flex-1">{name}</span>{note && <span className="tnum shrink-0 text-[0.8125rem] text-muted">{note}</span>}{String(v) === String(value) && <Icon name="tick" size={18} className="text-go" />}</button></li>
  ))
  return (
    <span className={`inline-flex min-w-0 ${className}`}>
      <button type="button" className="w-pick" aria-haspopup="dialog" aria-label={now ? `${label}: ${now[1]}` : label} onClick={() => { sound('open'); setOpen(true) }}><span className="min-w-0 flex-1 truncate">{now ? now[1] : label}</span><Icon name="open" size={16} className="text-muted" /></button>
      {open && <Sheet title={label} onClose={() => setOpen(false)}><ul ref={list} className="-mt-1">{options.map(row)}</ul></Sheet>}
    </span>
  )
}

// ---- what a word means ----------------------------------------------------------------------------------------------------------------------
const Explain = createContext(() => {})
export const useExplain = () => useContext(Explain)
export function Why({ term, name, what }) { // the small i. term: a word of terms.js; or name and what: a product, a licence, a business
  const open = useExplain()
  return <span className="whitespace-nowrap">{'\u2060'}<button type="button" className="w-why" aria-label={`What is ${term ? TERMS[term][0] : name}?`} onClick={(e) => { e.stopPropagation(); e.preventDefault(); sound('open'); open(term || { name, what }) }}><Icon name="info" size={15} /></button></span> // never alone on a line: the sign in front holds on to the last word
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
export function Sheet({ title, icon, sub, onClose, picture, children, className = '', firm = false }) { // icon: a tile beside the title; firm: only its own buttons close it
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); d.focus(); return () => d.close() }, []) // the window itself, or its first button gets a green ring
  return (
    <dialog ref={ref} tabIndex={-1} className="w-sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); if (!firm) onClose?.() }} onClick={(e) => { if (e.target === ref.current && !firm) onClose?.() }}>
      <div className={className}>
        {picture}
        <div className={`flex justify-between gap-3.5 px-4 pb-1 pt-4 ${icon ? 'items-center' : 'items-start'}`}>
          {icon}
          <div className="min-w-0 flex-1"><h2 className="font-display text-xl leading-tight"><Say>{title}</Say></h2>{sub && <p className="mt-0.5 text-[0.8125rem] text-muted"><Say>{sub}</Say></p>}</div>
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
  return `${n < 1000 ? n.toFixed(n < 10 ? 4 : n < 100 ? 3 : 2) : n.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${unit}`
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
  el.closest('details:not([open])')?.setAttribute('open', '') // behind a line that is still closed
  if (scroll && !el.classList.contains('w-here')) el.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  el.classList.add('w-here')
  return true
}
