// Where the money of one sale goes: one bar, what you keep in green, and the same as a list.
import { rupees } from '../../lib/world'

const GREY = ['#8a8f8f', '#6f7575', '#5b6161', '#4a5050', '#3a3f3f', '#2f3434', '#262a2a']

export default function Sale({ sale, price }) {
  const keep = sale.at(-1)
  const costs = sale.slice(0, -1)
  return (
    <div>
      <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {costs.map((c, i) => <span key={c.id} style={{ width: `${(100 * c.amount) / Math.max(price, 1)}%`, background: GREY[Math.min(i, 6)] }} />)}
        {keep.amount > 0 && <span className="min-w-0.5 flex-1 bg-go" />}
      </div>
      <ul className="tnum mt-2 text-sm">
        {costs.map((c, i) => <li key={c.id} className="flex items-center gap-2 py-1 text-soft"><span aria-hidden="true" className="size-2.5 shrink-0" style={{ background: GREY[Math.min(i, 6)] }} />{c.name}<span className="ml-auto">{rupees(c.amount)}</span></li>)}
        <li className={`flex items-center gap-2 py-1 font-medium ${keep.amount > 0 ? 'text-ink' : 'text-alert'}`}><span aria-hidden="true" className={`size-2.5 shrink-0 ${keep.amount > 0 ? 'bg-go' : 'border-2 border-alert'}`} />{keep.amount >= 0 ? 'You keep' : 'You lose'}<span className="ml-auto">{rupees(Math.abs(keep.amount))}</span></li>
      </ul>
    </div>
  )
}
