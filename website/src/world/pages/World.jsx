// /world: your street. Serve people by hand, see at a glance whether too many or too few want to buy, and take the best next step.
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { BUSINESSES } from '../../../../web-backend/src/world/businesses.js'
import { RUSH, advice, calm, scales, working } from '../../../../web-backend/src/world/engine.js'
import { TownScene, serve } from '../Pictures'
import { meOf } from '../art/picture'
import { lower, num } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { doing } from '../steps'
import { S, can, play, tapWorth, useWorld } from '../store'
import { Bar, Btn, Buy, Fold, Icon, Item, Money, Say, Sheet, Why } from '../ui'

const Side = ({ icon, name, term, n, k, colour, more }) => ( // one side of the scales
  <div className="flex items-center gap-3">
    <Icon name={icon} size={22} className="text-muted" />
    <div className="min-w-0 flex-1">
      <p className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span>{name}<Why term={term} /></span><span className="tnum text-soft">{num(n)} an hour</span></p>
      <Bar k={k} colour={colour} />
      {more && <p className="mt-1.5 text-[0.8125rem] text-muted">{more}</p>}
    </div>
  </div>
)
const VERDICT = { // [in two words, what it means, what helps, where that is]
  capacity: ['Too busy', 'More people come than you can serve.', 'Serve more', (i) => ({ page: 'product', spot: `line-${i}` })],
  demand: ['Too quiet', 'Your team stands around. More people must hear of you.', 'Get more people', () => ({ page: 'marketing' })],
  '': ['In balance', 'Both sides fit. Now make both of them bigger.'],
}
const TONE = { capacity: '#f26d6d', demand: '#f0bf45', '': '#00de62' }
const Scales = ({ busy, kind }) => ( // too quiet on the left, too busy on the right; in the green middle both sides fit
  <span className="relative block h-2 rounded-full bg-white/10" aria-hidden="true">
    <i className="absolute inset-y-0 left-[40%] w-1/5 bg-go/40" />
    <i className="absolute inset-x-2 -top-1 transition-transform duration-200" style={{ transform: `translateX(${Math.round(busy * 100)}%)` }}><b className="block size-4 -translate-x-1/2 rounded-full" style={{ background: TONE[kind] }} /></i>
  </span>
)
function Balance({ s, onClose }) { // the two sides, in an average hour
  const { show } = useOutletContext(), r = calm(s), { cap, i, kind } = scales(r), top = Math.max(cap, r.want) || 1, [title, text, label, to] = VERDICT[kind]
  return (
    <Sheet title={title} sub={text} onClose={onClose}>
      <Side icon="people" name="Want to buy" term="demand" n={r.want} k={r.want / top} colour="#ffffff" />
      <Side icon="box" name="You can serve" term="capacity" n={cap} k={cap / top} more={kind === 'capacity' && `Most missed: ${lower(BUSINESSES[s.biz].lines[i].name)}`} />
      {label && s.stage > 0 && <Btn className="w-full" onClick={() => { onClose(); show(to(i)) }}>{label}</Btn>}
    </Sheet>
  )
}
function Step({ s, a }) { // one thing that pays off
  const { show } = useOutletContext(), d = doing(s, a.do), look = d.choose || d.page === 'india'
  return <Item icon={d.icon} hue={s.hue} name={d.name} sub={<><Say>{d.more}</Say>{working(s) && <>, <Money n={a.gain} plus className="text-go" /> an hour</>}</>} onOpen={() => show(d)} right={look ? <Btn tone="quiet" small className="shrink-0" onClick={() => show(d)}>Look</Btn> : <Buy name={d.name} cost={a.cost} onBuy={() => play(...a.do)} />} />
}

export default function World() {
  const s = useWorld().game, map = useMap(), navigate = useNavigate(), [more, setMore] = useState(false), B = BUSINESSES[s.biz], [worth, somebody] = tapWorth(s), hot = working(s), rest = s.coolUntil - s.t, now = scales(calm(s))
  const others = nearby(map, s.city, S.id), first = !s.stage && !s.done.length, steps = first ? [] : advice(s, Math.max(s.cash, 40) + Math.max(0, calm(s).net) * 6).filter((a) => can(...a.do)).slice(0, 5)
  const press = (e) => { if (e.type === 'pointerdown' ? e.button === 0 : e.detail === 0) serve() } // at once, not when the finger is lifted
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">
        {(hot || steps.length > 0) && (
          <section className="w-box" data-spot="moves" aria-label="Right now">
            {hot && <button type="button" onClick={() => setMore(true)} className="block w-full px-3.5 pb-4 pt-2.5 text-left"><span className="mb-2.5 flex items-center justify-between gap-3"><span className="font-display text-[1.0625rem] leading-tight">{VERDICT[now.kind][0]}</span><Icon name="open" size={16} className="text-muted" /></span><Scales {...now} /></button>}
            {steps.length > 0 && <ul className={`w-list ${hot ? 'border-t border-line' : ''}`}><Step s={s} a={steps[0]} /></ul>}
          </section>
        )}
        {steps.length > 1 && <Fold name="More ideas"><ul className="-mb-3.5 -mt-1">{steps.slice(1).map((a) => <Step key={a.do.join()} s={s} a={a} />)}</ul></Fold>}
        <div className="w-foot">
          <button type="button" data-spot="serve" className="w-btn w-serve" onPointerDown={press} onClick={press} aria-label={`${B.serve}: ${num(worth)} S bills`}>
            <Icon name={B.lines[0].icon} size={26} />
            <span className="text-left leading-tight">{somebody ? B.serve : 'Nobody in line yet'}{hot && <small className="block font-sans text-[0.75rem] opacity-80">{rest > RUSH.rest ? 'Rush hour, all ×2' : rest > 0 ? `Again in ${rest} s` : 'Tap fast for a rush hour'}</small>}</span>
            {somebody && <Money n={worth} plus />}
            {hot && <span className="absolute inset-x-0 bottom-0 h-1.5 bg-night/20" aria-hidden="true"><i className="block h-full origin-left bg-night/70 transition-transform duration-300" style={{ transform: `scaleX(${rest > RUSH.rest ? (rest - RUSH.rest) / RUSH.lasts : rest > 0 ? 0 : s.heat / RUSH.need})` }} /></span>}
          </button>
        </div>
      </main>
      {more && <Balance s={s} onClose={() => setMore(false)} />}
    </>
  )
}
