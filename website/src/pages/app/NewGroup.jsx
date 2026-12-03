// /messages/new-group: name the group and pick people (from those you follow each other with).
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api } from '../../lib/api'
import ContactPicker from '../../components/ContactPicker'
import { Field, FormError, useTitle } from '../../components/ui'

export default function NewGroup() {
  useTitle('New group')
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [picked, setPicked] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = (u) => setPicked((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]))

  async function create(e) {
    e.preventDefault()
    if (!name.trim()) return setError('Give the group a name.')
    if (!picked.length) return setError('Pick at least one person.')
    setBusy(true)
    setError('')
    try {
      const { chat } = await api('/chats/groups', { method: 'POST', body: { name: name.trim(), usernames: picked } })
      navigate(`/messages/${chat.id}`, { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={create} aria-label="New group">
      <header className="flex items-center gap-2 border-b border-line px-2 py-3">
        <Link to="/messages" className="grid size-10 place-items-center rounded-lg text-muted hover:text-ink" aria-label="Back to messages"><ArrowLeft size={20} aria-hidden="true" /></Link>
        <h1 className="font-display text-xl">New group</h1>
      </header>
      <div className="space-y-3 px-4 pt-4">
        <Field label="Group name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="For example: Hackathon team" />
        <FormError>{error}</FormError>
      </div>
      <p className="px-4 pt-4 text-[0.8125rem] font-medium text-soft">People {picked.length > 0 && <span className="text-muted">({picked.length} picked)</span>}</p>
      <ContactPicker multiple selected={picked} onToggle={toggle} />
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] border-t border-line bg-night px-4 py-3 lg:bottom-0">
        <button className="btn btn-go w-full" disabled={busy}>Create group</button>
      </div>
    </form>
  )
}
