// A word for whoever has to wait: no internet, or the free server being slow. Where a page has nothing to show until the server
// answers, the waiting place (Waiting.jsx) opens by itself; everywhere else a small note offers it.
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { wake } from '../lib/api'
import { useHeld, useLate, wait } from '../lib/waiting'

export default function StatusBar() {
  const late = useLate()
  const held = useHeld()
  const want = late ? held : ''
  const { pathname } = useLocation()
  const [online, setOnline] = useState(navigator.onLine)
  const [Place, setPlace] = useState(null) // the waiting place, loaded the first time somebody waits
  const [open, setOpen] = useState(false)
  const [closed, setClosed] = useState(false) // closed by hand once: from then on it only opens when asked to
  const [note, setNote] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    wake()
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    addEventListener('online', on)
    addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])
  useEffect(() => { if (want) import('./Waiting').then((m) => setPlace(() => m.default), () => {}) }, [want])
  useEffect(() => {
    const t = setTimeout(() => setNote(Boolean(want)), want ? 1500 : 0)
    return () => clearTimeout(t)
  }, [want])
  useEffect(() => {
    if (want !== 'page' || !Place || open || closed) return
    const t = setTimeout(() => setOpen(true), wait.why === 'waking' ? 1500 : 6000)
    return () => clearTimeout(t)
  }, [want, Place, open, closed])
  useEffect(() => { // one answer often leads straight to the next question: only a quiet moment means that it is over
    const on = late || held
    const t = setTimeout(() => setReady(!on), on ? 0 : 500)
    return () => clearTimeout(t)
  }, [late, held])

  if (open)
    return <Place online={online} ready={ready} next={pathname.startsWith('/world') ? 'Open startsy world' : 'Go on'} onClose={() => { setOpen(false); if (!ready) setClosed(true) }} />
  if (!online)
    return (
      <div role="status" className="flex items-center justify-center gap-2 bg-raised px-4 py-2 text-sm text-soft">
        <WifiOff size={15} aria-hidden="true" /> You're offline. We'll reconnect when you're back.
      </div>
    )
  if (note && want) // over the page, so that nothing moves under a finger
    return (
      <div role="status" className="rise fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-line-strong bg-raised py-2 pl-4 pr-2 text-sm text-soft lg:bottom-6">
        <span className="flex-1 py-1">{wait.why === 'waking' ? 'startsy is waking up. The small free server of this pilot needs about a minute.' : 'Many people are here at once, so this takes a moment.'}</span>
        {Place && <button type="button" data-cta="wait_play" onClick={() => setOpen(true)} className="btn btn-quiet shrink-0">Play meanwhile</button>}
      </div>
    )
  return null
}
