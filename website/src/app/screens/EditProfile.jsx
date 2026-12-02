// Edit your profile (the app's EditInvestorInfo / Founder1→2 / Editcommunity), one endpoint per role.
// Lists we do not edit here (team, experience, portfolio, links) are sent back unchanged.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Button, ErrorState, Field, Skeleton } from '../ui'
import { RANGES, SECTORS, Select, STAGES } from './Onboarding'

const json = (v) => JSON.stringify(Array.isArray(v) ? v : [])

export default function EditProfile() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [p, setP] = useState(null)
  const [f, setF] = useState({})
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/api/getProfileDetailsForEditProfile').then(({ data }) => {
      const r = data.roleId || {}
      setP(r)
      setF({
        fullName: r.fullName || '', country: r.country || '', contactInfo: r.contactInfo || '', email: r.email || '',
        education: r.education || '', skills: r.skills || '', tagline: r.tagline || '',
        nameOfStartup: r.nameOfStartup || '', goal: r.goal || '', description: r.description || '',
        sector: r.hiddenInfo?.sector || '', stageOfStartup: r.hiddenInfo?.stageOfStartup || '', fundingStatus: String(r.hiddenInfo?.fundingStatus ?? ''),
        startupStage: r.startupStage || '', preferredSector: r.preferredSector || '', investmentRange: String(r.investmentRange ?? ''),
      })
    }, (e) => setError(e.message))
  }, [])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const role = user.role

  const save = async (e) => {
    e.preventDefault()
    if (!f.fullName.trim()) return setError('Name is required')
    setBusy(true)
    setError('')
    const fd = new FormData()
    const add = (keys) => keys.forEach((k) => fd.append(k, f[k] ?? ''))
    add(['fullName', 'country', 'contactInfo'])
    let path
    if (role === 'Founder') {
      add(['education', 'skills', 'email', 'nameOfStartup', 'goal', 'description', 'sector', 'fundingStatus', 'stageOfStartup'])
      fd.append('teamInfo', json(p.teamInfo))
      fd.append('previousWorkExperience', json(p.previousWorkExperience))
      fd.append('socialProof', json(p.hiddenInfo?.socialProof))
      path = '/founder/editFounderAccountProfileDetails'
    } else if (role === 'Investor') {
      add(['startupStage', 'preferredSector', 'investmentRange'])
      fd.append('previousExperience', json(p.previousExperience))
      path = '/investor/editInvestorAccountProfileDetails'
    } else {
      add(['tagline', 'skills', 'education'])
      fd.append('certification', json(p.certification))
      fd.append('portfolio', json(p.portfolio))
      fd.append('socialProof', json(p.hiddenInfo?.socialProof))
      path = '/communityMember/editCommunityMemberAccountProfileDetails'
    }
    if (photo) fd.append('profilePhoto', photo)
    try {
      await api(path, { method: 'POST', form: fd })
      navigate('/profile')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (error && !p) return <ErrorState message={error} />
  if (!p) return <div className="space-y-3 p-4"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
  return (
    <section className="p-4">
      <h1 className="mb-4 font-display text-2xl text-ink">Edit profile</h1>
      <form onSubmit={save} noValidate className="space-y-4">
        <Field id="fullName" label="Full name" value={f.fullName} onChange={set('fullName')} />
        <Field id="country" label="Country" value={f.country} onChange={set('country')} />
        <Field id="contactInfo" label="Phone" type="tel" value={f.contactInfo} onChange={set('contactInfo')} />
        {role === 'Founder' && (
          <>
            <Field id="nameOfStartup" label="Startup name" value={f.nameOfStartup} onChange={set('nameOfStartup')} />
            <Field id="goal" label="What it does" value={f.goal} onChange={set('goal')} />
            <Field id="description" label="More detail" value={f.description} onChange={set('description')} />
            <Select id="sector" label="Sector" options={SECTORS} value={f.sector} onChange={set('sector')} />
            <Select id="stageOfStartup" label="Stage" options={STAGES} value={f.stageOfStartup} onChange={set('stageOfStartup')} />
            <Select id="fundingStatus" label="Funding raised" options={RANGES} value={f.fundingStatus} onChange={set('fundingStatus')} />
          </>
        )}
        {role === 'Investor' && (
          <>
            <Select id="startupStage" label="Stage you invest in" options={STAGES} value={f.startupStage} onChange={set('startupStage')} />
            <Select id="preferredSector" label="Preferred sector" options={SECTORS} value={f.preferredSector} onChange={set('preferredSector')} />
            <Select id="investmentRange" label="Typical cheque" options={RANGES} value={f.investmentRange} onChange={set('investmentRange')} />
          </>
        )}
        {role !== 'Investor' && (
          <>
            {role !== 'Founder' && <Field id="tagline" label="Tagline" value={f.tagline} onChange={set('tagline')} />}
            <Field id="skills" label="Skills" value={f.skills} onChange={set('skills')} />
            <Field id="education" label="Education" value={f.education} onChange={set('education')} />
          </>
        )}
        <div>
          <label htmlFor="photo" className="mb-1.5 block text-[13px] font-medium text-soft">New profile photo (optional)</label>
          <input id="photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)}
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-raised file:px-3 file:py-2 file:text-ink" />
        </div>
        {error && <p role="alert" className="text-sm text-alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" busy={busy}>Save</Button>
          <Button type="button" variant="quiet" onClick={() => navigate('/profile')}>Cancel</Button>
        </div>
      </form>
    </section>
  )
}
