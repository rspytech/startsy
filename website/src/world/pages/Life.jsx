// /world/life: what is the player's own (founder, 2026-12-27): the account the company pays out to, and what it buys: homes, cars, planes, boats, islands, and gifts
// for a city. All of it stands in the living cities (India.jsx) and stays when a company is over.
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { useLoad } from '../../components/ui'
import { TAKE, fortune, payable, purseOf, valueOf } from '../../../../web-backend/src/world/engine.js'
import { KINDS, LIFE, costOf, thing, wealth, weekly } from '../../../../web-backend/src/world/life.js'
import { TownScene } from '../Pictures'
import { Shown, Thing } from '../Things'
import { meOf } from '../art/picture'
import { num } from '../format'
import { nearby, pathOf, useMap } from '../map'
import { sound } from '../sound'
import { S, mine, play, useWorld } from '../store'
import { Btn, Icon, Money, Pick, Sheet, Why } from '../ui'

const PARTS = ['A tenth', 'A quarter', 'Half', 'All of it']
function Take({ s, onClose }) { // the company pays out to everybody who owns a part of it
  const { toast } = useOutletContext(), [k, setK] = useState(1), left = payable(s), sum = (i) => Math.floor(left * TAKE[i])
  const take = () => { const r = play('take', k); if (r) { sound('claim'); toast('bill', `§${num(r.mine)} is on your own account.`); onClose() } else sound('no') }
  if (sum(3) < 1) return <Sheet title="Take money out" onClose={onClose}><p className="text-soft">Eight hours of bills stay in the company. Everything above that can be yours.<Why term="dividend" /></p><Btn className="w-full" onClick={onClose}>Go on</Btn></Sheet>
  return (
    <Sheet title="Take money out" sub="Yours alone, whatever happens to the company" onClose={onClose}>
      <ul className="w-box w-list" role="radiogroup" aria-label="How much">{PARTS.map((name, i) => (
        <li key={name}><button type="button" role="radio" aria-checked={i === k} onClick={() => { sound('open'); setK(i) }} className="flex min-h-14 w-full items-center gap-3 px-3 text-left"><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{name}</span><span className="block text-[0.8125rem] text-muted"><Money n={sum(i)} />{s.own < 0.999 && <>, <Money n={Math.floor(sum(i) * s.own)} /> for you</>}</span></span>{i === k && <Icon name="tick" className="text-go" />}</button></li>
      ))}</ul>
      <p className="text-sm text-muted">{Object.keys(s.crew).length > 0 && 'Co-founders get their part too. '}Eight hours of bills stay in the company.<Why term="dividend" /></p>
      <Btn className="w-full" snd="" disabled={sum(k) < 1} data-cta="world_take" onClick={take}><span>Take <Money n={sum(k)} /></span></Btn>
    </Sheet>
  )
}
function Place() { // among the richest: members only
  const { data } = useLoad('/world/rich'), navigate = useNavigate()
  return data?.place ? <button type="button" className="text-right text-sm text-soft hover:text-go" onClick={() => { sound('open'); navigate('/world/ranks?of=rich') }}>Number {data.place}<span className="block text-[0.8125rem] text-muted">in India</span></button> : null
}
export default function Life() {
  const { game: s, day, seat, user } = useWorld(), map = useMap(), navigate = useNavigate(), [kind, setKind] = useState('wheels'), [take, setTake] = useState(false), [open, setOpen] = useState(null), me = mine(), purse = purseOf(me), things = me.things || [], week = thing(weekly(day))
  const worth = seat < 0 ? fortune(s) : purse + wealth(me) + (s.crew[seat] ? s.crew[seat][2] * valueOf(s) : 0), others = nearby(map, s.city, S.id)
  const look = (x) => { sound('open'); setOpen(x) }
  return (
    <>
      <TownScene others={others.map((c) => ({ ...meOf(c), id: c.id }))} onOther={(id) => navigate(pathOf(others.find((c) => c.id === id)))} />
      <main className="w-page">
        <section className="w-box space-y-3 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="text-sm text-soft">Your own money</h2><p className="truncate font-display text-3xl leading-tight"><Money n={purse} /></p><p className="text-[0.8125rem] text-muted">Net worth <Money n={worth} /><Why term="networth" /></p></div>
            {user && <Place />}
          </div>
          {seat < 0 ? <Btn tone="quiet" className="w-full" onClick={() => setTake(true)}>Take money out</Btn> : <p className="text-sm text-muted">Your founder decides when money is paid out.</p>}
        </section>
        <button type="button" className="w-box flex w-full items-center gap-3 px-3 py-2.5 text-left" onClick={() => look({ id: week.id })}>
          <Thing id={week.id} hue={s.hue} className="!h-14 !w-20 shrink-0" />
          <span className="min-w-0 flex-1"><span className="block text-[0.8125rem] text-muted">This week, until Sunday night</span><span className="block truncate font-display leading-tight">{week.name}</span><span className="tnum block text-sm"><Money n={costOf(week, day)} className="text-gold" /> <s className="text-muted"><Money n={week.price} /></s></span></span>
          <Icon name="right" size={18} className="text-muted" />
        </button>
        {things.length > 0 && <section className="w-box px-3 py-3"><h2 className="mb-2 font-display">Yours</h2><ul className="flex gap-2 overflow-x-auto">{things.map(([id, , hue], i) => <li key={i} className="shrink-0"><button type="button" aria-label={thing(id).name} className="block rounded-xl border border-line px-1.5 py-1" onClick={() => look({ id, at: i })}><Thing id={id} hue={hue} className="!h-12 !w-16" /></button></li>)}</ul></section>}
        <Pick label="Show" value={kind} onChange={setKind} options={Object.entries(KINDS)} className="w-full" />
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">{LIFE.filter((x) => x.kind === kind).map((x) => { const price = costOf(x, day); return (
          <li key={x.id} className="min-w-0"><button type="button" onClick={() => look({ id: x.id })} className={`w-box flex h-full w-full flex-col px-3 pb-2.5 pt-2 text-left ${price > purse ? 'opacity-60' : ''}`}><Thing id={x.id} hue={s.hue} className="h-20" /><span className="mt-1.5 block font-display leading-tight">{x.name}</span><Money n={price} className="mt-auto block pt-0.5 text-[0.8125rem] text-muted" /></button></li>
        ) })}</ul>
      </main>
      {take && <Take s={s} onClose={() => setTake(false)} />}
      {open && <Shown {...open} onClose={() => setOpen(null)} />}
    </>
  )
}
