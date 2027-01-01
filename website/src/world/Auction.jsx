// The auction in Kolkata (web-backend/src/world/art.js): the one piece under the hammer now, who is in front, and one's own bid. Sight.jsx shows it where the others have their shop.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { pieceOf } from '../../../web-backend/src/world/art.js'
import { purseOf } from '../../../web-backend/src/world/engine.js'
import { Account } from './Crew'
import { real } from './format'
import { sound } from './sound'
import { S, mine as own } from './store'
import { venueArt } from './venues'
import { Bar, Btn, Icon, Money, Seg, Why } from './ui'

const STEPS = [[1, 'Lowest'], [1.15, '+15%'], [1.4, '+40%']]
export default function Auction({ V, x, act, toast }) {
  const [step, setStep] = useState(1), [busy, setBusy] = useState(false), [now, setNow] = useState(Date.now), lot = x.lot, p = lot && pieceOf(lot.id), purse = purseOf(own()), paid = lot?.paid || 0, can = purse + paid
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  if (!lot) return <p className="px-1 text-soft">Every piece has found somebody. The next auction comes when one is sold again.</p>
  const sum = Math.round(lot.least * step), left = Math.max(0, (lot.ends - now) / 1000), full = (x.mine?.list.length || 0) >= V.most
  const bid = async () => { setBusy(true); try { await act('bid', sum); sound('stage'); toast(V.icon, `You are in front for ${p.name}.`) } catch (e) { sound('no'); toast('close', e.message); act().catch(() => {}) } finally { setBusy(false) } }
  return (
    <section className="w-box shrink-0 overflow-hidden" aria-labelledby="lot">
      <div className="relative bg-night px-3 pt-2"><img src={venueArt(`it-${p.id}`)} alt="" className="mx-auto h-[min(44svh,20rem)] object-contain" /><p className="w-chip tnum absolute right-2 top-2 text-ink"><Icon name="clock" size={16} />{left ? real(left) : 'Counting'}</p></div>
      <div className="space-y-3 px-4 py-3.5">
        <div><h1 id="lot" className="font-display text-xl leading-tight">{p.name}</h1><p className="text-sm text-soft">{p.say}</p></div>
        <div className="flex items-end justify-between gap-3">
          <p className="min-w-0 text-[0.8125rem] text-muted">{lot.sum ? 'Highest bid' : 'Starts at'}<Money n={lot.sum || lot.least} className="block font-display text-xl text-ink" />{lot.mine ? <span className="text-go">You are in front</span> : lot.username ? <Link to={`/world/s/${lot.username}`} className="block truncate hover:text-go">@{lot.username}</Link> : lot.house ? 'A collector' : 'No bid yet'}</p>
          <p className="shrink-0 text-right text-[0.8125rem] text-muted"><span className="flex items-center justify-end">Worth<Why term="artworth" /></span><Money n={p.price} className="block text-sm text-ink" /></p>
        </div>
        {!S.user ? <Account>Bidding needs an account. It is free, and your startup comes along.</Account>
          : lot.mine ? <p className="text-sm text-muted">If you are outbid, your money comes back, at the latest when the hammer falls.</p>
          : full ? <p className="text-sm text-soft">You have {V.most} pieces. Sell one to bid again.</p>
          : can < lot.least ? <><Bar k={can / lot.least} /><p className="text-center text-sm text-soft"><Money n={lot.least - can} className="font-medium text-ink" /> more to go</p></>
          : <><Seg label="How much do you bid?" value={step} onChange={setStep} options={STEPS} className="w-full" /><Btn className="w-full" snd="" disabled={busy || !left || sum > can} data-cta="world_bid" onClick={bid}><span>Bid <Money n={sum} /></span></Btn><p className="text-sm text-muted">{paid ? <>You have paid <Money n={paid} /> already. Only the rest is taken.</> : <>Paid now from your own money. You have <Money n={purse} />.</>}</p></>}
      </div>
    </section>
  )
}
