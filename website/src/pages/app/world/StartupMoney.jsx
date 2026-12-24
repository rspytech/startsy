// The money of one startup: what is in the bank, where one sale goes, what it buys and from whom, loans, the startsy fund,
// who owns it, every rupee in and out, and closing it.
import { useState } from 'react'
import { amounts, inWords, lasts, many, post, rupees } from '../../../lib/world'
import { Field, FormError, Spinner } from '../../../components/ui'
import Sale from '../../../components/world/Sale'
import Sheet from '../../../components/world/Sheet'
import { Range, RowLink, Section, Trend } from '../../../components/world/parts'

const Rows = ({ rows, className = '' }) => <dl className={`text-sm ${className}`}>{rows.map(([l, v]) => <div key={l} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><dt className="text-muted">{l}</dt><dd className="tnum text-right text-ink">{v}</dd></div>)}</dl>

// One decision with a form: runs it, shows what went wrong, closes when done.
export function Ask({ title, onClose, run, label, busyLabel = 'Saving', disabled, danger, children }) {
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const go = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFail('')
    try { await run(); onClose() } catch (err) { setFail(err.message); setBusy(false) }
  }
  return (
    <Sheet title={title} onClose={onClose} foot={label && <div className="space-y-2"><FormError>{fail}</FormError><button form="ask" className={`btn w-full ${danger ? 'btn-danger' : 'btn-go'}`} disabled={busy || disabled}>{busy ? <Spinner label={busyLabel} /> : label}</button></div>}>
      <form id="ask" onSubmit={go} className="space-y-5">{children}</form>
    </Sheet>
  )
}

export function PriceSheet({ s, act, onClose }) {
  const f = s.full
  const [price, setPrice] = useState(s.price)
  const more = price - s.price
  if (f.priceWait) return <Ask title="Change the price" onClose={onClose}><p className="text-soft">You changed it a few days ago. People need time to get used to {rupees(s.price)}. You can change it again on {f.priceWait}.</p></Ask>
  return (
    <Ask title="Change the price" onClose={onClose} run={() => act('price', { price })} label={more ? `Change to ${rupees(price)}` : 'Move the slider'} disabled={!more}>
      <Range label="New price" value={price} say={rupees} min={f.priceRange[0]} max={f.priceRange[1]} step={f.priceRange[1] - f.priceRange[0] > 400 ? 10 : 1} onChange={setPrice} ends={[rupees(f.priceRange[0]), `usual for this ${rupees(f.usual)}`, rupees(f.priceRange[1])]} />
      <p className="min-h-12 text-soft">{more > 0 ? `${rupees(more)} more from every sale. Some customers leave when a price goes up.` : more < 0 ? `${rupees(-more)} less from every sale. More people can afford it.` : `You keep ${rupees(f.sale.at(-1).amount)} of every ${rupees(s.price)} now.`}</p>
    </Ask>
  )
}

// What is inside a week of buying and selling. The goods are what is left over, so the parts always add up.
const inside = ({ amount, parts: p }) => {
  if (!p?.income && !p?.trade) return ''
  const [sales, trade, bills, loan] = [p.income, p.trade, p.fixed, p.loan].map((x) => Math.round(x || 0))
  const all = [['sales', sales], ['sold to startups', trade], ['goods and deliveries', amount - sales - trade + bills + loan], ['rent and bills', -bills], ['the bank', -loan]]
  return `: ${all.filter(([, n]) => n).map(([what, n]) => `${what} ${rupees(n).replace('−', '−\u2060')}`).join(', ')}` // the joiner keeps the minus beside its number
}

export default function Money({ s, act, open, reload }) {
  const f = s.full
  const [sheet, setSheet] = useState(null)
  const [all, setAll] = useState(false)
  const close = () => setSheet(null)
  const mine = s.isFounder
  const special = f.supplies.filter((x) => x.from || x.price !== 100 || x.sellers.length)
  const usual = f.supplies.filter((x) => !special.includes(x)).map((x) => x.name.toLowerCase())
  const crew = f.shares.total - f.shares.founder - f.shares.fund
  const room = s.gives && s.gives.room - s.gives.buyers.length
  const pct = (n) => `${Math.round((1000 * n) / f.shares.total) / 10}%`
  const link = 'min-h-8 shrink-0 text-sm text-go hover:underline'
  return (
    <>
      <Section title="In the bank">
        <div className="px-4">
          <p className="tnum mt-1 font-display text-3xl">{rupees(f.cash)}</p>
          <p className={`text-sm ${f.daysLeft != null && f.daysLeft < 45 ? 'text-alert' : 'text-muted'}`}>{f.daysLeft == null ? 'You earn at least as much as you spend.' : `At this pace it lasts ${lasts(f.daysLeft)}. When it is gone, the startup closes.`}</p>
          <Rows className="mt-3" rows={[['Free to spend', rupees(f.free)], ...(f.promised ? [['Promised for work under way', rupees(f.promised)]] : []), ['Sales in the last 30 days', rupees(f.sales30)], ['What the company is worth, about', inWords(f.estimate)]]} />
        </div>
        {f.past.length > 1 && <Trend rows={f.past} only={['cash', 'income']} />}
      </Section>

      <Section title="One sale" right={mine && <button type="button" className={link} onClick={() => open({ what: 'price' })}>Change the price</button>}>
        <div className="mt-3 px-4"><Sale sale={f.sale} price={s.price} /></div>
      </Section>

      <Section title="What you need to work">
        <ul className="mt-1">
          {special.map((x) => (
            <li key={x.id}>
              <RowLink onClick={() => setSheet({ what: 'supply', id: x.id })} title={x.name}>
                {x.from ? `From ${x.from.name}, at ${x.from.trade}% of the usual price` : x.price === 100 ? 'At the usual price' : `${Math.abs(x.price - 100)}% ${x.price > 100 ? 'dearer' : 'cheaper'} than usual`}{!x.from && x.sellers.length > 0 ? ` · ${many(x.sellers.length, 'startup')} can supply it` : ''}
              </RowLink>
            </li>
          ))}
        </ul>
        {usual.length > 0 && <p className="px-4 pt-1 text-sm text-muted">At the usual price: {usual.join(', ')}.</p>}
        {s.gives && (
          <div className="mx-4 mt-2 rounded-xl border border-line-strong px-3 py-3 text-sm">
            <p className="flex items-baseline justify-between gap-3 text-ink">You sell {s.gives.name.toLowerCase()} to other startups{mine && <button type="button" className={link} onClick={() => setSheet({ what: 'trade' })}>{s.gives.trade}% of the usual</button>}</p>
            <p className="mt-0.5 text-muted">{s.gives.buyers.length ? `They buy from you: ${s.gives.buyers.map((b) => b.name).join(', ')}.` : 'Nobody buys from you yet. Founders find you on their Money page.'} {room > 0 ? `Room for ${room}${s.gives.buyers.length ? ' more' : ''}.` : 'No room for more until you grow.'}</p>
          </div>
        )}
      </Section>

      <Section title="The bank">
        <div className="px-4">
          <p className="mt-1 text-sm text-soft">{f.bank.left ? `You owe ${rupees(f.bank.left)} and pay back ${rupees(f.bank.daily)} a day.` : 'You owe nothing.'} {f.bank.open ? f.bank.most ? `It would lend you ${inWords(f.bank.most)} at ${f.bank.rate}% a year.` : "It won't lend you more at the moment." : 'The bank is closed at the moment.'}</p>
          {mine && (
            <div className="mt-3 flex gap-2">
              {f.bank.open && f.bank.most >= 10000 && <button type="button" className="btn btn-quiet flex-1" onClick={() => setSheet({ what: 'loan' })}>Take a loan</button>}
              {f.bank.left > 0 && <button type="button" className="btn btn-quiet flex-1" onClick={() => setSheet({ what: 'back' })}>Pay it back</button>}
            </div>
          )}
        </div>
      </Section>

      <Section title="Who owns it">
        <div className="px-4">
          <div aria-hidden="true" className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full"><span className="bg-go" style={{ width: pct(f.shares.founder) }} />{crew > 0 && <span className="bg-ink" style={{ width: pct(crew) }} />}<span className="flex-1 bg-[#5b6161]" /></div>
          <Rows className="mt-1" rows={[[mine ? 'You' : s.founder.name, pct(f.shares.founder)], ...(crew > 0 ? [['The team', pct(crew)]] : []), ['startsy', pct(f.shares.fund)]]} />
          {f.later && <p className="mt-2 text-sm text-soft">startsy pays another {rupees(f.later.amount)} when you reach {many(f.later.customers, 'customer')} by {f.later.by}.</p>}
          {mine && <button type="button" className="btn btn-quiet mt-3 w-full" onClick={() => setSheet({ what: 'fund' })}>Ask startsy for money</button>}
        </div>
      </Section>

      <Section title="In and out">
        <ul className="mt-2 px-4 text-sm">
          {(all ? f.money : f.money.slice(0, 6)).map((l) => (
            <li key={l.id} className="flex items-baseline justify-between gap-3 border-b border-line py-2 last:border-0">
              <span className="min-w-0"><span className="block text-soft">{l.text}</span><span className="tnum block text-xs text-muted">{l.date}{inside(l)}</span></span>
              <span className={`tnum shrink-0 ${l.amount > 0 ? 'text-go' : 'text-ink'}`}>{l.amount > 0 ? '+' : ''}{rupees(l.amount)}</span>
            </li>
          ))}
        </ul>
        {f.money.length > 6 && !all && <button type="button" onClick={() => setAll(true)} className="mt-1 min-h-11 px-4 text-sm text-muted hover:text-ink">Show more</button>}
      </Section>
      {mine && <div className="px-4 pt-4 text-center"><button type="button" className="min-h-11 text-sm text-muted hover:text-alert" onClick={() => setSheet({ what: 'close' })}>Close {s.name}</button></div>}

      {sheet?.what === 'supply' && <Supply s={s} x={f.supplies.find((y) => y.id === sheet.id)} reload={reload} onClose={close} />}
      {sheet?.what === 'trade' && <Trade s={s} act={act} onClose={close} />}
      {sheet?.what === 'loan' && <Loan f={f} act={act} onClose={close} />}
      {sheet?.what === 'back' && <Back f={f} act={act} onClose={close} />}
      {sheet?.what === 'fund' && <Fund s={s} act={act} onClose={close} />}
      {sheet?.what === 'close' && <Close s={s} act={act} onClose={close} />}
    </>
  )
}

function Supply({ s, x, reload, onClose }) {
  const [asked, setAsked] = useState('')
  const [fail, setFail] = useState('')
  const deal = async (sellerId) => {
    setFail('')
    try { await post('/world/supply', { buyerId: s.id, sellerId, basic: x.id }); setAsked(sellerId) } catch (e) { setFail(e.message) }
  }
  const end = async () => { await post('/world/supply/end', { buyerId: s.id, basic: x.id }); reload() }
  if (x.from) return <Ask title={x.name} onClose={onClose} run={end} label={s.isFounder ? `Stop buying from ${x.from.name}` : ''} danger><p className="text-soft">You buy it from {x.from.name} at {x.from.trade}% of the usual price. If you stop, you buy it like everybody else again.</p></Ask>
  return (
    <Sheet title={x.name} onClose={onClose}>
      <p className="text-soft">{x.price === 100 ? 'You pay the usual price, like everybody else.' : `It is ${Math.abs(x.price - 100)}% ${x.price > 100 ? 'dearer' : 'cheaper'} than usual, for everybody.`} {x.sellers.length ? 'These startups can supply you instead. Their founder has to agree, and their service becomes yours.' : 'No startup supplies it here yet.'}</p>
      <div className="mt-3"><FormError>{fail}</FormError></div>
      <ul className="-mx-4 mt-2">
        {x.sellers.map((y) => (
          <li key={y.id} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1"><span className="block truncate text-ink">{y.name}</span><span className="block text-sm text-muted">{y.trade}% of the usual price · service: {y.service.toLowerCase()}</span></span>
            {s.isFounder && <button type="button" className="btn btn-quiet !min-h-10 !px-4" disabled={asked === y.id} onClick={() => deal(y.id)}>{asked === y.id ? 'Asked' : 'Ask'}</button>}
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

function Trade({ s, act, onClose }) {
  const [percent, setPercent] = useState(s.gives.trade)
  return <Ask title="What other startups pay you" onClose={onClose} run={() => act('trade', { percent })} label={`Set to ${percent}%`} disabled={percent === s.gives.trade}><Range label="Of the usual price" value={percent} say={(v) => `${v}%`} min={60} max={140} step={5} onChange={setPercent} ends={['60%', 'usual 100%', '140%']} /><p className="text-soft">{percent < 100 ? 'Cheaper than everybody else. More founders will ask you.' : percent > 100 ? 'Dearer than usual. Your service has to be worth it.' : 'The same as everywhere.'}</p></Ask>
}

function Loan({ f, act, onClose }) {
  const steps = amounts(10000, f.bank.most)
  const [take, setTake] = useState(steps[Math.floor(steps.length / 2)])
  return <Ask title="Take a loan" onClose={onClose} run={() => act('loan', { take })} label={`Borrow ${rupees(take)}`}><Range label="How much?" value={take} say={rupees} steps={steps} onChange={setTake} /><p className="text-soft">You pay {f.bank.rate}% a year for it, and pay it back a little every day, whether people buy or not. The more you sell, the more the bank lends.</p></Ask>
}

function Back({ f, act, onClose }) {
  const most = Math.min(f.bank.left, f.free)
  const [payBack, setPay] = useState(most)
  if (most < 1) return <Ask title="Pay it back" onClose={onClose}><p className="text-soft">There is no money to spare at the moment.</p></Ask>
  return <Ask title="Pay it back" onClose={onClose} run={() => act('loan', { payBack })} label={`Pay ${rupees(payBack)}`}><Range label="How much?" value={payBack} say={rupees} steps={[...amounts(1000, most), most]} onChange={setPay} /><p className="text-soft">You owe {rupees(f.bank.left)}. Paying early saves the interest.</p></Ask>
}

function Fund({ s, act, onClose }) {
  const [amount, setAmount] = useState(100000)
  const [shares, setShares] = useState(5)
  const [text, setText] = useState('')
  const worth = Math.round((amount * 100) / shares)
  return (
    <Ask title="Ask startsy for money" onClose={onClose} run={() => act('fund', { amount, shares, text })} label="Send the request" busyLabel="Sending">
      <Range label="How much?" value={amount} say={rupees} steps={[...amounts(10000, 5000000)]} onChange={setAmount} />
      <Range label="For which part of the company?" value={shares} say={(v) => `${v}%`} min={1} max={49} onChange={setShares} />
      <p className="text-soft">That says {s.name} is worth {inWords(worth)}. By its numbers it is worth about {inWords(s.full.estimate)}.</p>
      <Field label="What is the money for?" as="textarea" rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} hint="A person at startsy reads it. Without an answer it closes after three days. It is game money." />
    </Ask>
  )
}

function Close({ s, act, onClose }) {
  const [lastPay, setLastPay] = useState(true)
  const crew = s.full.team.length > 0
  return (
    <Ask title={`Close ${s.name}?`} onClose={onClose} run={() => act('close', { lastPay: crew && lastPay })} label="Close it for good" busyLabel="Closing" danger>
      <p className="text-soft">{s.customers ? `Your ${many(s.customers, 'customer')} lose${s.customers === 1 ? 's' : ''} it, work` : 'Work'} under way stops, and the money that is left is gone. This can't be undone. You see in five lines what happened, and can open a new startup in seven days.</p>
      {crew && <label className="flex cursor-pointer items-start gap-3 text-soft"><input type="checkbox" checked={lastPay} onChange={(e) => setLastPay(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-go" />Pay the team one more month first</label>}
    </Ask>
  )
}
