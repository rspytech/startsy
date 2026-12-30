// startsy world: the books in pictures. Where every S bill you take in goes, and the profit and loss statement line by line.
import { num } from './format'
import { Money, Why } from './ui'

// A row of the books is [revenue, COGS, salaries, rent, marketing, loan, CAPEX, other money, tax] (engine.js: BOOK).
export const hourOf = (r) => [r.rev, r.cogs, r.pay, r.rent, r.ads, r.fee, 0, 0, r.tax]
const COSTS = [[1, 'COGS', '#dcdfde', 'cogs'], [2, 'Salaries', '#b3b7b6', 'payroll'], [3, 'Rent and bills', '#8e9493', 'bills'], [4, 'Marketing', '#6f7675', 'cac'], [5, 'Loan', '#555c5b', 'emi'], [8, 'Company tax', '#434948', 'companytax']] // one ramp of greys: green is for what stays
const net = (b) => b[0] - b[1] - b[2] - b[3] - b[4] - b[5] - (b[8] || 0)

export function Split({ b, list = true }) { // one bar: the costs, then what stays. list: 'costs' leaves out the first and the last line
  const left = net(b), all = Math.max(b[0], b[0] - left) || 1, parts = COSTS.filter(([k]) => b[k] >= 0.5)
  return (
    <div>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`Of ${num(b[0])} S bills: ${parts.map(([k, name]) => `${name} ${num(b[k])}`).join(', ')}, ${left < 0 ? 'missing' : 'profit'} ${num(Math.abs(left))}`}>
        {parts.map(([k, name, colour]) => <span key={name} style={{ flex: `${b[k] / all} 0 3px`, background: colour }} />)}
        {left > 0 && <span style={{ flex: `${left / all} 0 3px`, background: 'var(--color-go)' }} />}
      </div>
      {list && <ul className="mt-2">
        {[['Revenue', 'revenue', '', num(b[0]), 'text-ink'], ...parts.map(([k, name, colour, term]) => [name, term, colour, `−${num(b[k])}`, 'text-soft']), ['Net profit', 'net', left < 0 ? 'var(--color-alert)' : 'var(--color-go)', `${left < 0 ? '−' : '+'}${num(Math.abs(left))}`, left < 0 ? 'text-alert' : 'text-go']].filter(([name]) => list !== 'costs' || (name !== 'Revenue' && name !== 'Net profit')).map(([name, term, colour, v, tone], i, all) => (
          <li key={name} className={`flex min-h-10 items-center justify-between gap-3 text-sm ${i === all.length - 1 && list !== 'costs' ? 'border-t border-line font-medium' : ''}`}><span className="flex items-center gap-2"><i className="size-2 shrink-0 rounded-full" style={{ background: colour }} />{name}<Why term={term} /></span><span className={`tnum ${tone}`}>{v}</span></li>
        ))}
      </ul>}
    </div>
  )
}
// The statement as an accountant writes it. The bars show how each cost takes its piece from what is left.
export function Statement({ b }) {
  const [rev, cogs, pay, rent, ads, fee, capex, more, tax = 0] = b, gross = rev - cogs, ebitda = gross - pay - rent - ads, end = ebitda - fee - tax, low = Math.min(0, end, ebitda), wide = Math.max(rev - low, 1)
  const row = (name, term, v, from, to, kind) => { // kind: sum, cost
    const sum = kind === 'sum'
    return (
      <li key={name} className={`flex items-center gap-2 py-1.5 ${sum ? 'border-t border-line font-medium' : 'text-[0.8125rem] text-soft'}`}>
        <span className={`w-[7.4rem] shrink-0 ${sum ? '' : 'pl-3'}`}>{name}{term && <Why term={term} />}</span>
        <span className="relative h-2.5 flex-1" aria-hidden="true"><i className="absolute inset-y-0 rounded-full" style={{ left: `${((Math.min(from, to) - low) / wide) * 100}%`, width: `${Math.max(0.8, (Math.abs(to - from) / wide) * 100)}%`, background: sum ? (v < 0 ? 'var(--color-alert)' : 'var(--color-go)') : '#7f8685' }} /></span>
        <span className={`tnum w-[5.4rem] shrink-0 text-right ${sum && name !== 'Revenue' ? (v < 0 ? 'text-alert' : 'text-go') : ''}`}>{sum ? (v < 0 ? '−' : '') : v >= 0.5 ? '−' : ''}{num(Math.abs(v))}</span>
      </li>
    )
  }
  return (
    <>
      <ul>
        {row('Revenue', 'revenue', rev, 0, rev, 'sum')}
        {row('COGS', 'cogs', cogs, gross, rev)}
        {row('Gross profit', 'gross', gross, 0, gross, 'sum')}
        {row('Salaries', 'payroll', pay, gross - pay, gross)}
        {row('Rent and bills', 'bills', rent, gross - pay - rent, gross - pay)}
        {row('Marketing', 'cac', ads, ebitda, ebitda + ads)}
        {row('EBITDA', 'ebitda', ebitda, 0, ebitda, 'sum')}
        {fee >= 0.5 && row('Loan', 'emi', fee, ebitda - fee, ebitda)}
        {tax >= 0.5 && row('Company tax', 'companytax', tax, end, ebitda - fee)}
        {row('Net profit', 'net', end, 0, end, 'sum')}
      </ul>
      {(capex >= 1 || Math.abs(more) >= 1) && <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-2.5 text-[0.8125rem] text-muted"><span>CAPEX<Why term="capex" /> <Money n={-capex} className="text-soft" /></span><span>Goals, gifts and funding <Money n={more} plus className="text-soft" /></span></p>}
    </>
  )
}
