// startsy world: the tour (founder, 2026-12-26: "for the first time users, make a mandatory guide to show people whats where"). A newcomer
// serves the first five people with nothing else on the screen, then the rest of it appears and Dot goes around once: one place lit up, one
// sentence, Next. The first time it can't be left; later it is in the menu, under Tips.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { first as firstOf } from './Crew'
import { DotFace } from './Pictures'
import { lower } from './format'
import { choose, sound } from './sound'
import { DUTIES } from './steps'
import { useWorld } from './store'
import { Btn, Icon } from './ui'

const stepsOf = ({ game: s, seat, crew }) => { // [the place, its name, what it is for]
  const own = seat < 0
  return [
    ['.w-money', own ? 'Your money' : `The money of ${s.name}`, 'Green: the company earns. Red: it loses money, and after eight hours below zero it is bankrupt. Tap here to see where it goes.'],
    ['.w-next', 'The next goal', own ? 'I always show you the next step here. Lost? Look at this line.' : 'You all work on the same goal. I always show the next step here.'],
    ['.w-dock', 'Five pages', own ? `People leave the line? Make more under ${BUSINESSES[s.biz].kind}. Places stay empty? Bring people with Marketing. Finance counts the money, Admin is your team.` : `You decide about ${lower(DUTIES[seat][0])}. Everywhere else you see what ${firstOf(crew[0])} and the others do.`],
    ['.w-tabs', 'Parts of a page', 'Your town, all the startups in India, who is ahead, and what you buy for yourself.'],
    ['[data-spot="to-friends"]', 'Friends', own ? 'Letters, friends and deals. Every friend you bring makes you both 5% better.' : 'Who plays right now, and your link for friends.'],
    ['.w-hud [aria-label="Menu"]', 'Menu', 'Settings, tips and this tour. A small i next to a word explains the word.'],
    ['[data-spot="serve"]', own && !s.stage && !s.done.length ? 'Back to work' : 'Serve', own && !s.stage && !s.done.length ? 'One tap, one customer. Ten of them, and you reach your first goal.' : 'One tap, one customer, whenever you like.'],
  ]
}
function beside([x, y, w, h]) { // where Dot speaks: under what is lit up, above it, or next to it when it is as high as the screen
  const { clientWidth: W, clientHeight: H } = document.documentElement, width = Math.min(340, W - 24), left = Math.max(12, Math.min(W - width - 12, x + w / 2 - width / 2))
  if (h > H / 2) return { width, left: x + w + 12, top: '50%', transform: 'translateY(-50%)' }
  return y + h / 2 < H / 2 ? { width, left, top: y + h + 12 } : { width, left, bottom: H - y + 12 }
}
export default function Guide({ must, onClose }) { // must: the first time
  const ref = useRef(null), W = useWorld(), navigate = useNavigate(), { pathname } = useLocation(), [n, setN] = useState(0), [at, setAt] = useState(null) // at: [x, y, width, height, corners] of what is lit up
  const steps = stepsOf(W), [spot, title, text] = steps[n], last = n === steps.length - 1
  const next = () => { sound(last ? 'claim' : 'open'); if (!last) return setN(n + 1); choose('guided', true); onClose() }
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); d.focus(); return () => d.close() }, [])
  useEffect(() => { if (pathname.replace(/\/$/, '') !== '/world') navigate('/world') }, [pathname, navigate])
  useLayoutEffect(() => { // looks again a few times a second: the page may still be on its way, or the phone is turned
    let was = '', found = false
    const look = () => {
      const el = document.querySelector(spot)
      if (el && !found) { found = true; el.scrollIntoView({ block: 'nearest' }) }
      const r = el?.getBoundingClientRect(), x = r && Math.max(3, r.left - 4), y = r && Math.max(3, r.top - 4), { clientWidth, clientHeight } = document.documentElement
      const now = r && [x, y, Math.min(clientWidth - 3, r.right + 4) - x, Math.min(clientHeight - 3, r.bottom + 4) - y, Math.max(12, Math.min(40, parseFloat(getComputedStyle(el).borderRadius) || 0))]
      if (String(now) !== was) { was = String(now); setAt(now || null) }
    }
    look()
    const t = setInterval(look, 200)
    return () => clearInterval(t)
  }, [spot])
  return (
    <dialog ref={ref} tabIndex={-1} className="w-guide" aria-label="What is where" onCancel={(e) => { e.preventDefault(); if (!must) onClose() }} onClose={() => { if (ref.current && !ref.current.open) ref.current.showModal() /* a second Esc closes it whatever we say */ }}>
      {at && <i className="w-hole" style={{ left: at[0], top: at[1], width: at[2], height: at[3], borderRadius: at[4] }} />}
      <div key={n} className="w-say" style={at ? beside(at) : { left: 12, right: 12, top: '40%' }}>
        <div className="flex items-start gap-3">
          <DotFace pose={{ eyes: last ? 'star' : 'happy', arms: last ? 'up' : 'L' }} size={2} />
          <div className="min-w-0 flex-1" aria-live="polite"><h2 className="font-display text-lg leading-tight">{title}</h2><p className="mt-1 text-sm text-soft">{text}</p></div>
          {!must && <button type="button" onClick={onClose} aria-label="Close" className="-m-2 grid size-10 shrink-0 place-items-center text-muted"><Icon name="close" size={18} /></button>}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3"><span className="tnum text-[0.8125rem] text-muted">{n + 1} of {steps.length}</span><Btn small snd="" onClick={next}>{last ? 'Start' : 'Next'}</Btn></div>
      </div>
    </dialog>
  )
}
