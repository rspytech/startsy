// Pick people you can message (everyone you follow who follows you back), with a search box.
// multiple: checkboxes (for groups); otherwise each person is a button (for a new one-to-one chat).
import { useState } from 'react'
import { Check } from 'lucide-react'
import { api } from '../lib/api'
import { roleLabel } from '../lib/format'
import { Avatar, Empty, ErrorState, Spinner, useLoad } from './ui'

export default function ContactPicker({ multiple = false, selected = [], onToggle, onPick, exclude = [], busy = false }) {
  const { data, error, loading, retry } = useLoad(() => api('/me/contacts'), [])
  const [q, setQ] = useState('')
  if (loading) return <div className="grid place-items-center py-10"><Spinner /></div>
  if (error) return <ErrorState error={error} onRetry={retry} />
  const all = data.users.filter((u) => !exclude.includes(u.username))
  if (!all.length)
    return <Empty title="No one to add yet">You can message people who follow you back. Follow members from their profiles; once they follow you too, they show up here.</Empty>
  const needle = q.trim().toLowerCase()
  const shown = needle ? all.filter((u) => `${u.name} ${u.username}`.toLowerCase().includes(needle)) : all
  return (
    <div>
      <div className="px-4 py-3">
        <input className="field" type="search" placeholder="Search people you follow each other with" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ul aria-label="People">
        {shown.map((u) => {
          const on = selected.includes(u.username)
          const inner = (
            <>
              <Avatar user={u} size={40} />
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate text-ink">{u.name || u.username}</span>
                <span className="block truncate text-sm text-muted">@{u.username}{roleLabel(u.roles) && ` · ${roleLabel(u.roles)}`}</span>
              </span>
            </>
          )
          return (
            <li key={u.id}>
              {multiple ? (
                <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-surface">
                  {inner}
                  <input type="checkbox" className="peer sr-only" checked={on} onChange={() => onToggle(u.username)} aria-label={`Add ${u.name || u.username}`} />
                  <span aria-hidden="true" className={`grid size-6 place-items-center rounded-full border peer-focus-visible:ring-2 peer-focus-visible:ring-go ${on ? 'border-go bg-go text-on-go' : 'border-line-strong'}`}>{on && <Check size={15} />}</span>
                </label>
              ) : (
                <button type="button" disabled={busy} onClick={() => onPick(u)} className="flex w-full items-center gap-3 px-4 py-2.5 hover:bg-surface disabled:opacity-50">{inner}</button>
              )}
            </li>
          )
        })}
        {!shown.length && <li className="px-4 py-6 text-center text-muted">No one matches "{q}".</li>}
      </ul>
    </div>
  )
}
