// The first screen of startsy world: make your player. Your name and roles come from your profile; you pick how Dot looks,
// where you live and what you want to do first. Then the tour starts. `back`: somebody who pressed Accept or Take it without
// a player; they go back there first, and the tour waits.
import { useEffect, useState } from 'react'
import { api } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { LOOKS } from '../../../lib/world'
import { Dot } from '../../../components/Dot'
import RoleTag from '../../../components/RoleTag'
import { FormError, Select, Spinner } from '../../../components/ui'
import { Small } from '../../../components/world/parts'

const PATHS = [
  ['found', 'Open a startup', 'You get ₹5,00,000 of game money and ten people to ask first.'],
  ['join', 'Join a team', 'Founders pay builders for work, and give shares.'],
  ['look', 'Look around first', 'Walk through towns and talk to people.'],
]
const HAPPY = { eyes: 'happy', mouth: 'grin', arms: 'wave' }
const PLAIN = { eyes: 'n' }

export default function PlayerCard({ data, back, onDone }) {
  const { user } = useAuth()
  const from = `${user.city || ''} ${user.college || ''}`.replace(/bangalore/i, 'Bengaluru') // "VJTI Mumbai" lives in Mumbai
  const [home, setHome] = useState(() => (data.places.find((p) => p.kind !== 'V' && new RegExp(`\\b${p.name}\\b`, 'i').test(from)) || data.places.find((p) => p.name === 'Kota')).id)
  const [path, setPath] = useState(user.roles?.includes('founder') ? 'found' : 'join')
  const [look, setLook] = useState('')
  const [pose, setPose] = useState(HAPPY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { const t = setTimeout(() => setPose(PLAIN), 1600); return () => clearTimeout(t) }, [look, pose])
  const go = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { player } = await api('/world/player', { method: 'POST', body: { home, path, look } })
      onDone(player)
    } catch (err) { setError(err.message); setBusy(false) }
  }
  const town = data.places.find((p) => p.id === home)
  return (
    <form onSubmit={go} className="px-4 pb-4 pt-6">
      <h1 className="font-display text-2xl">Make your player</h1>
      <p className="mt-1 text-muted">{back ? 'You need one to play along. Then you are back where you were.' : 'In startsy world Dot is you. 5,000 people live there, and they decide what works.'}</p>

      <div className="mt-5 flex flex-col items-center rounded-xl border border-line-strong bg-surface px-4 pb-4 pt-5">
        <div className="-ml-9 -mt-8"><Dot pose={pose} look={look} size={6} /></div>{/* Dot stands a little right of the middle of his picture */}
        <p className="mt-2 font-medium text-ink">{user.name}</p>
        <p className="text-sm text-muted"><RoleTag user={user} />, {town.name}</p>
        <fieldset className="mt-4 w-full">
          <legend className="sr-only">How Dot looks</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {LOOKS.map(([id, name]) => (
              <label key={id} className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-line-strong py-2 text-center text-xs text-muted transition-colors hover:border-white/30 has-checked:border-ink has-checked:bg-raised has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-go">
                <input type="radio" name="look" className="sr-only" checked={look === id} onChange={() => { setLook(id); setPose(HAPPY) }} />
                <span className="-ml-2 -mt-1"><Dot pose={PLAIN} look={id} size={1.5} /></span>
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-5">
        <p className="mb-1.5 text-[0.8125rem] font-medium text-soft">Where you live</p>
        <Select label="Where you live" value={home} onChange={setHome} options={data.places.map((p) => ({ value: p.id, label: p.name }))} />
      </div>

      <fieldset className="mt-5">
        <legend className="mb-1.5 text-[0.8125rem] font-medium text-soft">What do you want to do first?</legend>
        <div className="flex flex-col gap-2">
          {PATHS.map(([id, name, line]) => (
            <label key={id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line-strong px-3 py-3 transition-colors hover:border-white/30 has-checked:border-go has-focus-visible:outline-2 has-focus-visible:outline-go">
              <input type="radio" name="path" checked={path === id} onChange={() => setPath(id)} className="mt-1 size-4 shrink-0 accent-go" />
              <span><span className="block text-ink">{name}</span><span className="block text-sm text-muted">{line}</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 space-y-3">
        <FormError>{error}</FormError>
        <button className="btn btn-go w-full" disabled={busy} data-cta="world_player">{busy ? <Spinner label={back ? 'Saving' : 'Entering'} /> : back ? 'Done, go back' : `Enter ${town.name}`}</button>
      </div>
      <Small />
    </form>
  )
}
