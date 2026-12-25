// "Try it first" (Admin -> World): the world lives 30 days ahead twice, with a change and without it, and the owner sees what
// would happen to every startup before anything is real. Then Apply, with the line everyone reads, or Leave it.
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { api } from '../../lib/api'
import { many, post, rupees } from '../../lib/world'
import { Field, FormError, Spinner } from '../ui'
import Sheet from './Sheet'

const SHOW = [['customers', 'Customers', (v) => v.toLocaleString('en-IN')], ['income', 'Sales in 30 days', rupees], ['cash', 'Money', rupees]]
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const names = (rows) => rows.map((r) => r.name).join(', ')

// Under a form with something to try: stays in sight while you move the sliders.
export function TryBar({ text, onBack, disabled }) {
  return (
    <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 mt-4 flex items-center gap-2 border-t border-line bg-night px-4 py-3 lg:bottom-0">
      <p className="min-w-0 flex-1 text-sm text-soft">{text}</p>
      {onBack && <button type="button" className="btn btn-quiet" onClick={onBack}>Put back</button>}
      <button className="btn btn-go" disabled={disabled}>Try it first</button>
    </div>
  )
}

export default function Trial({ change, onClose, onDone }) {
  const [run, setRun] = useState(null) // { day, days, result, error }
  const [line, setLine] = useState('')
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')

  useEffect(() => {
    let on = true
    const start = async () => { // one try at a time: if an earlier one is still running, wait for it
      for (;;) {
        try { return (await post('/admin/world/try', { change })).trying } catch (e) {
          const { trying } = await api('/admin/world/try')
          if (e.status !== 409 || !trying || trying.result || trying.error) throw e
          if (!on) return null
          await wait(1000)
        }
      }
    }
    start().then(async (t) => {
      if (on && t) setLine(t.line)
      while (on && t) {
        setRun(t)
        if (t.result || t.error) return
        await wait(700)
        t = (await api('/admin/world/try')).trying
      }
    }).catch((e) => on && setFail(e.message))
    return () => { on = false }
  }, [change])

  const apply = async () => {
    setBusy(true)
    setFail('')
    try { onDone(await post('/admin/world/apply', { change, line: line.trim() }), line.trim()) } catch (e) { setFail(e.message); setBusy(false) }
  }
  const rows = run?.result
  const differs = (k) => rows?.some((r) => Math.round(r[k][0]) !== Math.round(r[k][1]))
  const what = pick || ['customers', 'cash'].find(differs) || 'customers'
  const [, , say] = SHOW.find(([k]) => k === what)
  const better = rows?.filter((r) => r.customers[1] > r.customers[0]).length
  const worse = rows?.filter((r) => r.customers[1] < r.customers[0]).length
  const shut = rows?.filter((r) => r.closes[1] && !r.closes[0]) || []
  const saved = rows?.filter((r) => r.closes[0] && !r.closes[1]) || []
  return (
    <Sheet title="Try it first" onClose={onClose} foot={(
      <div className="space-y-2">
        <FormError>{fail || run?.error}</FormError>
        <div className="flex gap-2">
          <button type="button" className="btn btn-quiet flex-1" onClick={onClose}>Leave it</button>
          <button type="button" className="btn btn-go flex-1" disabled={!rows || busy || line.trim().length < 3} onClick={apply}>{busy ? <Spinner label="Applying" /> : 'Apply'}</button>
        </div>
      </div>
    )}>
      <div className="space-y-5">
        {!rows && !fail && !run?.error && (
          <div role="status">
            <p className="text-ink">The world is living 30 days ahead, twice: with your change and without it.</p>
            <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full origin-left rounded-full bg-go transition-transform duration-500" style={{ transform: `scaleX(${run ? run.day / run.days : 0})` }} /></div>
            <p className="tnum mt-1.5 text-sm text-muted">{run ? `Day ${run.day} of ${run.days}. Nothing is real yet.` : 'Starting'}</p>
          </div>
        )}
        {rows?.length === 0 && <p className="text-soft">No startup is open yet, so there is nothing to compare. The change itself works.</p>}
        {rows?.length > 0 && (
          <div>
            <p className="text-ink">{better || worse ? [better && `${many(better, 'startup')} would have more customers`, worse && `${better ? worse : many(worse, 'startup')} fewer`].filter(Boolean).join(', ') : `No startup would gain or lose a customer${differs('cash') ? ', but their money changes' : ''}`}.</p>
            {shut.length > 0 && <p className="mt-1 text-alert">{names(shut)} would run out of money and close.</p>}
            {saved.length > 0 && <p className="mt-1 text-go">{names(saved)} would stay open instead of closing.</p>}
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Compare">{SHOW.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={what === k} onClick={() => setPick(k)}>{l}</button>)}</div>
            <table className="tnum mt-3 w-full text-sm">
              <thead><tr className="border-b border-line text-muted"><th scope="col" className="py-2 text-left font-normal">In 30 days</th><th scope="col" className="py-2 pl-3 text-right font-normal">Without</th><th scope="col" className="py-2 pl-3 text-right font-normal">With</th></tr></thead>
              <tbody>
                {[...rows].sort((a, b) => Math.abs(b.customers[1] - b.customers[0]) - Math.abs(a.customers[1] - a.customers[0])).map((r) => {
                  const [a, b] = r[what]
                  const Way = b > a ? ArrowUp : ArrowDown
                  return (
                    <tr key={r.id} className="border-b border-line last:border-0">
                      <th scope="row" className="max-w-0 truncate py-2.5 text-left font-normal text-ink" style={{ width: '46%' }}>{r.name}</th>
                      <td className="py-2.5 pl-3 text-right text-muted">{r.closes[0] ? 'closed' : say(a)}</td>
                      <td className={`py-2.5 pl-3 text-right ${r.closes[1] ? 'text-alert' : b > a ? 'text-go' : b < a ? 'text-alert' : 'text-ink'}`}>{r.closes[1] ? 'closed' : <span className="inline-flex items-center gap-1">{b !== a && <Way size={14} aria-label={b > a ? 'more:' : 'less:'} />}{say(b)}</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-muted">Every startup is taken to keep doing what it does now.</p>
          </div>
        )}
        {(rows || run) && <Field label="What everyone will read in the news" as="textarea" rows={3} maxLength={160} className="[&_textarea]:field-sizing-content" value={line} onChange={(e) => setLine(e.target.value)} hint="You can reword it. A change is never silent." />}
      </div>
    </Sheet>
  )
}
