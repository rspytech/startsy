// /settings: edit your profile and photo, change password (by email code), log out.
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { Avatar, Field, FormError, Select, useTitle } from '../../components/ui'
import AppDownload from '../../components/AppDownload'

export default function Settings() {
  useTitle('Settings')
  const { user, setUser, signOut } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [f, setF] = useState({
    name: user.name, college: user.college, city: user.city, bio: user.bio, links: (user.links || []).join('\n'),
    role: user.roles.length === 1 ? user.roles[0] : '', // '' = both, from before 2026-12-25: they keep both until they pick one
    startupName: user.founder?.startupName || '', oneLiner: user.founder?.oneLiner || '', stage: user.founder?.stage || '',
    skills: (user.builder?.skills || []).join(', '), hoursPerWeek: user.builder?.hoursPerWeek || '', proofLink: user.builder?.proofLink || '', openToJoin: user.builder?.openToJoin ?? true,
  })
  const [msg, setMsg] = useState({ error: '', ok: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const has = (r) => (f.role ? f.role === r : user.roles.includes(r))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg({ error: '', ok: '' })
    try {
      const { user: saved } = await api('/me', {
        method: 'PATCH',
        body: {
          name: f.name.trim(), college: f.college.trim(), city: f.city.trim(), bio: f.bio.trim(), ...(f.role && { roles: [f.role] }),
          links: f.links.split(/\s+/).map((s) => s.trim()).filter(Boolean).slice(0, 5),
          founder: { startupName: f.startupName.trim(), oneLiner: f.oneLiner.trim(), stage: f.stage },
          builder: { skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12), hoursPerWeek: Number(f.hoursPerWeek) || 0, proofLink: f.proofLink.trim(), openToJoin: f.openToJoin },
        },
      })
      setUser(saved)
      setMsg({ error: '', ok: 'Saved.' })
    } catch (err) {
      setMsg({ error: err.message, ok: '' })
    } finally {
      setBusy(false)
    }
  }

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const form = new FormData()
    form.append('image', file)
    try {
      const { avatarUrl } = await api('/me/avatar', { method: 'POST', form })
      setUser({ ...user, avatarUrl })
    } catch (err) {
      setMsg({ error: err.message, ok: '' })
    }
  }

  return (
    <div className="px-4 pb-10">
      <h1 className="py-4 font-display text-2xl">Settings</h1>
      <form onSubmit={save} className="flex flex-col gap-4" noValidate>
        <div className="flex items-center gap-4">
          <Avatar user={user} size={64} />
          <button type="button" className="btn btn-quiet" onClick={() => fileRef.current?.click()}>Change photo</button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadAvatar} />
        </div>
        <Field label="Full name" value={f.name} onChange={set('name')} maxLength={60} />
        <p className="text-sm text-muted">Username: @{user.username} · Email: {user.email}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="College" value={f.college} onChange={set('college')} maxLength={100} />
          <Field label="City" value={f.city} onChange={set('city')} maxLength={60} />
        </div>
        <Field label="Bio" as="textarea" rows={3} value={f.bio} onChange={set('bio')} maxLength={500} />
        <Field label="Links (one per line, up to 5)" as="textarea" rows={2} value={f.links} onChange={set('links')} placeholder="https://linkedin.com/in/you" />
        <fieldset className="flex flex-col gap-3 border-t border-line pt-4">
          <legend className="mb-2 font-display text-lg">Founder or builder</legend>
          <label className="flex items-center gap-2 text-soft"><input type="radio" name="role" value="founder" className="size-4 accent-[#00de62]" checked={f.role === 'founder'} onChange={set('role')} />Founder: I'm building something</label>
          <label className="flex items-center gap-2 text-soft"><input type="radio" name="role" value="builder" className="size-4 accent-[#00de62]" checked={f.role === 'builder'} onChange={set('role')} />Builder: I want to join or help a startup</label>
          <p className="text-sm text-muted">{f.role ? 'Switch whenever you like. The levels of your other role wait for you.' : 'You have both today. Pick the one that fits you now.'}</p>
        </fieldset>
        {has('founder') && (
          <fieldset className="flex flex-col gap-4 border-t border-line pt-4">
            <legend className="mb-2 font-display text-lg">Your startup</legend>
            <Field label="Startup name" value={f.startupName} onChange={set('startupName')} maxLength={80} />
            <Field label="One line on what it does" value={f.oneLiner} onChange={set('oneLiner')} maxLength={140} />
            <div className="flex flex-col gap-1.5">
              <span aria-hidden="true" className="text-[0.8125rem] font-medium text-soft">Stage</span>
              <Select label="Stage" value={f.stage || ''} onChange={(v) => setF({ ...f, stage: v })}
                options={[{ value: '', label: 'Choose' }, { value: 'idea', label: 'Idea' }, { value: 'prototype', label: 'Prototype' }, { value: 'launched', label: 'Launched' }]} />
            </div>
          </fieldset>
        )}
        {has('builder') && (
          <fieldset className="flex flex-col gap-4 border-t border-line pt-4">
            <legend className="mb-2 font-display text-lg">What you bring</legend>
            <Field label="Skills" hint="Separate with commas" value={f.skills} onChange={set('skills')} />
            <Field label="Hours a week" type="number" min={0} max={80} value={f.hoursPerWeek} onChange={set('hoursPerWeek')} />
            <Field label="A link that shows your work" type="url" value={f.proofLink} onChange={set('proofLink')} />
            <label className="flex items-center gap-2 text-soft"><input type="checkbox" className="size-4 accent-[#00de62]" checked={f.openToJoin} onChange={set('openToJoin')} />Open to joining a team</label>
          </fieldset>
        )}
        <FormError>{msg.error}</FormError>
        <div className="flex items-center gap-3">
          <button className="btn btn-go" disabled={busy || !f.name.trim()}>{busy ? 'Saving…' : 'Save changes'}</button>
          {msg.ok && <span role="status" className="text-sm text-go">{msg.ok}</span>}
        </div>
      </form>
      <section className="mt-10 flex flex-col items-start gap-3 border-t border-line pt-6">
        <h2 className="font-display text-lg">Account</h2>
        <Link to="/feedback" className="text-soft underline">Report an issue or suggest something</Link>
        <Link to="/forgot" className="text-soft underline">Change password (we email you a code)</Link>
        <Link to="/privacy" className="text-soft underline">Privacy policy</Link>
        <AppDownload from="settings" className="btn btn-quiet mt-1 inline-flex items-center gap-2" />
        <p className="text-sm text-muted">To delete your account, email teamstartsy@gmail.com from {user.email}.</p>
        <button className="btn btn-danger mt-2" onClick={async () => { await signOut(); navigate('/', { replace: true }) }}>Log out</button>
      </section>
    </div>
  )
}
