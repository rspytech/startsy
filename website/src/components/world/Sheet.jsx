// A panel over the page: from the bottom on phones, in the middle from 640 px. Esc, the cross or a tap outside closes it.
import { useEffect, useRef } from 'react'
import { ArrowLeft, X } from 'lucide-react'

export default function Sheet({ title, label = title, onClose, onBack, children, foot }) {
  const ref = useRef(null)
  const inner = useRef(null)
  useEffect(() => {
    const d = ref.current
    const root = document.documentElement
    const from = document.activeElement
    const bar = window.innerWidth - root.clientWidth // the page behind stays where it is, scrollbar or not
    d.showModal()
    inner.current.focus({ preventScroll: true })
    root.style.overflow = 'hidden'
    if (bar) root.style.paddingRight = `${bar}px`
    return () => { d.close(); root.style.overflow = root.style.paddingRight = ''; from?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose() }} onPointerDown={(e) => { if (e.target === ref.current) onClose() }}
      className="sheet-in m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-2xl border border-line-strong bg-surface text-ink backdrop:bg-black/65 sm:m-auto sm:max-w-md sm:rounded-2xl">
      <div ref={inner} tabIndex={-1} className="flex max-h-[88dvh] flex-col outline-none">
        <div className="flex min-h-14 shrink-0 items-center gap-2 border-b border-line py-1.5 pl-4 pr-1.5">
          {onBack && <button type="button" onClick={onBack} aria-label="Back" className="-ml-3 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><ArrowLeft size={20} aria-hidden="true" /></button>}
          <h2 className="min-w-0 flex-1 truncate font-display text-lg">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><X size={20} aria-hidden="true" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
        {foot && <div className="shrink-0 border-t border-line px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{foot}</div>}
      </div>
    </dialog>
  )
}
