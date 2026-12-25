// Talking to one person of the world: who they are, what happened between you, and up to five questions. What they say
// comes from the server, and what is worth remembering goes into the startup's notebook.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { NotebookPen } from 'lucide-react'
import { api } from '../../lib/api'
import { STATE, many } from '../../lib/world'
import { ErrorState, FormError, Spinner, useLoad } from '../ui'
import Face from './Face'
import Sheet from './Sheet'

const Mine = ({ children }) => <p className="ml-10 self-end rounded-xl rounded-br-sm bg-raised px-3 py-2 text-sm text-soft">{children}</p>
const Theirs = ({ children }) => <p className="mr-10 self-start rounded-xl rounded-bl-sm border border-line-strong px-3 py-2 text-sm text-ink">{children}</p>

export default function PersonSheet({ id, onClose, onTalked }) {
  const { loading, data, error, retry, set } = useLoad(`/world/people/${id}`)
  const [busy, setBusy] = useState('')
  const [fail, setFail] = useState('')
  const ask = async (q) => {
    setBusy(q.kind)
    setFail('')
    try {
      const d = await api(`/world/people/${id}/talk`, { method: 'POST', body: { kind: q.kind } })
      set(d)
      onTalked?.(id, d.state)
    } catch (e) { setFail(e.message) }
    setBusy('')
  }
  const p = data?.person
  const open = data?.questions.filter((q) => !q.done) || []
  return (
    <Sheet title={p ? p.name : 'Someone in town'} onClose={onClose}
      foot={p && (open.length > 0 ? (
        <div className="flex flex-col gap-2">
          {fail && <FormError>{fail}</FormError>}
          {open.map((q) => (
            <button key={q.kind} type="button" className="btn btn-quiet !h-auto !whitespace-normal !px-4 py-2 text-left !justify-start" disabled={Boolean(busy)} onClick={() => ask(q)}>
              {busy === q.kind ? <Spinner label="Asking" /> : q.text}
            </button>
          ))}
          <p className="text-[0.8125rem] text-muted">{data.started ? 'Talking is free.' : data.left > 0 ? `Talking is free. You can meet ${many(data.left, 'more person', 'more people')} today.` : 'You have met six people today. More tomorrow.'}</p>
        </div>
      ) : <p className="text-sm text-muted">You have asked {p.name} everything for now.</p>)}>
      {loading && !data ? <div className="grid place-items-center py-16"><Spinner /></div>
        : error ? <ErrorState error={error} onRetry={retry} />
          : (
            <>
              <div className="flex items-center gap-3">
                <Face who={p} state={data.state} size={54} />
                <div className="min-w-0">
                  <p className="text-ink">{p.age}, {p.work}, {p.place}</p>
                  <p className="text-sm text-muted">{[p.family, p.phone, `speaks ${p.language}`].filter(Boolean).join(' · ')}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-soft"><span aria-hidden="true" className={`size-2.5 shrink-0 ${STATE[data.state].dot}`} />{STATE[data.state].name}</p>
                </div>
              </div>
              {(p.life || p.employer) && (
                <p className="mt-3 text-sm text-soft">{p.life}{p.life && p.employer ? ' ' : ''}{p.employer && <>Works at <Link to={`/world/s/${p.employer.id}`} className="text-go hover:underline">{p.employer.name}</Link>.</>}</p>
              )}
              {data.history.length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                  {data.history.map((h, i) => <li key={i} className="flex justify-between gap-3"><span className="text-soft">{h.text}</span><span className="shrink-0 text-muted">{h.date}</span></li>)}
                </ul>
              )}
              <div className="mt-5 flex flex-col gap-2" aria-live="polite">
                <Theirs>{p.hello}.</Theirs>
                {data.talk.map((t) => (
                  <div key={t.kind} className="rise flex flex-col gap-2">
                    <Mine>{t.ask}</Mine>
                    <Theirs>{t.say}</Theirs>
                    {t.fact && (
                      <p className="flex items-start gap-1.5 text-[0.8125rem] text-muted">
                        <NotebookPen size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{t.fact}{t.kind === 'opinion' && <span className="text-soft">. Politeness, not proof: people often say yes and never buy.</span>}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {data.earlier.length > 0 && (
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer text-muted hover:text-ink">What you heard before</summary>
                  <ul className="mt-2 space-y-2">{data.earlier.map((e, i) => <li key={i} className="text-soft"><span className="text-muted">{e.date}: </span>{e.facts.map((f) => f.text || f).join('. ')}</li>)}</ul>
                </details>
              )}
            </>
          )}
    </Sheet>
  )
}
