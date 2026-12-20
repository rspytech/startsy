// Small pieces shared by the HQ pages: status names, an action-item row, and a preview card for submitted links/files.
import { Link } from 'react-router-dom'
import { sized } from '../../../lib/format'
import { FileText, Link2 } from 'lucide-react'

export const STATUS = { todo: 'To do', doing: 'Doing', in_review: 'In review', shipped: 'Shipped' }
const PILL = { todo: 'border border-line-strong text-soft', doing: 'bg-white/10 text-ink', in_review: 'bg-[#F5B83D]/15 text-[#F5B83D]', shipped: 'bg-[#1FD65C]/15 text-[#1FD65C]' }

export const StatusPill = ({ status }) => <span className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-medium leading-none ${PILL[status]}`}>{STATUS[status]}</span>

const dayFmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export function dueLabel(item) {
  if (!item.dueAt || item.status === 'shipped') return ''
  const days = Math.ceil((new Date(item.dueAt) - Date.now()) / 864e5)
  if (days < 0) return `Overdue · ${dayFmt(item.dueAt)}`
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `Due ${dayFmt(item.dueAt)}`
}

export function ItemRow({ hqId, item }) {
  const due = dueLabel(item)
  const who = item.assignees.map((a) => a.name || a.username).join(', ') || 'Unassigned'
  return (
    <li>
      <Link to={`/hq/${hqId}/items/${item.id}`} className="flex items-start gap-3 border-b border-line px-4 py-3.5 hover:bg-surface">
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-ink [overflow-wrap:anywhere]">{item.priority === 'high' && <span className="mr-1.5 text-alert" title="High priority">●</span>}{item.title}</span>
          <span className="mt-0.5 block text-sm text-muted">{who}{due && <> · <span className={due.startsWith('Overdue') ? 'text-alert' : ''}>{due}</span></>}</span>
        </span>
        <StatusPill status={item.status} />
      </Link>
    </li>
  )
}

export function AttachmentCard({ a }) {
  const { title, image, meta } = a.preview || {}
  const Icon = a.provider === 'upload' && meta === 'PDF' ? FileText : Link2
  return (
    <a href={a.url} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-3 overflow-hidden rounded-xl border border-line-strong p-2.5 hover:bg-surface">
      {image
        ? <img {...sized(image, 48)} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg object-cover" />
        : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-surface text-soft"><Icon size={20} aria-hidden="true" /></span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink">{title || a.url}</span>
        <span className="block truncate text-xs text-muted">{meta || new URL(a.url).hostname}</span>
      </span>
    </a>
  )
}
