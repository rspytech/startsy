// After sign-up: verify email, create the profile, then the founder or investor details.
// Server path (same as the app): /api/communityMemberInfo creates the profile; founders and investors then
// fill it via /api/founderInfo or /api/investorInfo with that profile's id (generalModelId).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, tokens, tokenUser } from '../api'
import { useAuth } from '../auth'
import { track } from '../track'
import { Button, Field } from '../ui'
import { AuthLayout } from './Login'

export const STAGES = ['Ideation Stage', 'Pre-Seed Stage', 'Seed Stage', 'Early Stage (Series A)', 'Growth Stage (Series B and Beyond)', 'Expansion/Late Stage']
export const SECTORS = ['AI', 'SaaS', 'FinTech', 'EdTech', 'HealthTech', 'AgriTech', 'D2C', 'B2B', 'Marketplaces', 'Logistics', 'FoodTech', 'Cleantech', 'Gaming', 'Media', 'Cybersecurity', 'Biotech', 'EVs', 'Non-profits']
const INVESTOR_TYPES = ['Angel Investor', 'Venture Capitalist', 'Family Offices', 'Institutional Investor', 'New Investor']
export const RANGES = [['0', 'Not yet / up to ₹10 lakh'], ['1000000', '₹10 lakh'], ['2000000', '₹20 lakh'], ['5000000', '₹50 lakh'], ['10000000', '₹1 crore+']]

export function Select({ id, label, options, value, onChange, error }) {
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-1.5 block text-[13px] font-medium text-soft">{label}</span>
      <select id={id} value={value} onChange={onChange} aria-invalid={!!error}
        className="w-full rounded-lg border border-line-strong bg-night px-3 py-2.5 text-[15px] text-ink outline-none focus:border-go aria-[invalid=true]:border-alert">
        <option value="">Choose…</option>
        {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}
      </select>
      {error && <span className="mt-1.5 block text-[13px] text-alert">{error}</span>}
    </label>
  )
}

const required = (form, keys) => Object.fromEntries(keys.filter((k) => !String(form[k] ?? '').trim()).map((k) => [k, 'Required']))

export default function Onboarding() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const isFounder = user?.role === 'Founder', isInvestor = user?.role === 'Investor'
  const [step, setStep] = useState('email') // email → code → profile → role → done
  const [form, setForm] = useState({ email: '', otp: '', fullName: '', country: 'India', age: '', gender: '', contactInfo: '', tagline: '', skills: '', education: '' })
  const [photo, setPhoto] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const run = async (fn) => {
    setBusy(true)
    setErrors({})
    try { await fn() } catch (err) { setErrors({ form: err.message }) }
    setBusy(false)
  }

  const useNewToken = (d) => {
    if (d.newToken) tokens.set({ accessToken: d.newToken })
    setUser(tokenUser())
  }

  const sendCode = (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErrors({ email: 'Enter a valid email' })
    run(async () => {
      await api('/api/checkemail', { method: 'POST', body: { email: form.email }, auth: false })
      await api('/api/sendOtp', { method: 'POST', body: { email: form.email }, auth: false })
      setStep('code')
    })
  }

  const verify = (e) => {
    e.preventDefault()
    if (!/^\d{4}$/.test(form.otp)) return setErrors({ otp: 'Enter the 4-digit code' })
    run(async () => {
      await api('/api/verifyOtp', { method: 'POST', body: { email: form.email, otp: form.otp }, auth: false })
      setStep('profile')
    })
  }

  const saveProfile = (e) => {
    e.preventDefault()
    const errs = required(form, ['fullName', 'age', 'gender', 'contactInfo'])
    if ((isFounder || isInvestor) && !photo) errs.photo = 'Founders and investors need a profile photo'
    if (Object.keys(errs).length) return setErrors(errs)
    run(async () => {
      const fd = new FormData()
      for (const k of ['fullName', 'email', 'country', 'age', 'gender', 'contactInfo', 'tagline', 'skills', 'education']) fd.append(k, form[k])
      fd.append('certification', '[]')
      fd.append('portfolio', '[]')
      fd.append('socialProof', '[]')
      if (photo) fd.append('profilePhoto', photo)
      const d = await api('/api/communityMemberInfo', { method: 'POST', form: fd })
      track('profile_completed', { role: user.role })
      if (isFounder || isInvestor) {
        tokens.set({ accessToken: d.newToken })
        setStep('role')
      } else {
        useNewToken(d)
        navigate('/', { replace: true })
      }
    })
  }

  const saveRole = (e) => {
    e.preventDefault()
    const keys = isFounder ? ['nameOfStartup', 'goal', 'sector', 'stageOfStartup', 'fundingStatus'] : ['investorType', 'startupStage', 'preferredSector', 'investmentRange', 'linkedInUrl', 'panCard']
    const errs = required(form, keys)
    if (isInvestor && form.panCard && !/^[A-Z]{5}\d{4}[A-Z]$/.test(form.panCard)) errs.panCard = 'Enter a valid PAN, e.g. ABCDE1234F'
    if (Object.keys(errs).length) return setErrors(errs)
    run(async () => {
      const { data } = await api('/api/getProfiledetailForSwitch')
      const fd = new FormData()
      for (const k of ['fullName', 'country', 'age', 'gender', 'contactInfo', 'education', 'skills']) fd.append(k, form[k])
      fd.append('generalModelId', data._id)
      fd.append('profilePhoto', photo)
      if (isFounder) {
        for (const k of ['nameOfStartup', 'goal', 'description', 'sector', 'stageOfStartup', 'fundingStatus']) fd.append(k, form[k] ?? '')
        fd.append('teamInfo', '[]')
        fd.append('previousWorkExperience', '[]')
        fd.append('socialProof', '[]')
      } else {
        for (const k of ['investorType', 'startupStage', 'preferredSector', 'investmentRange', 'linkedInUrl', 'websiteUrl', 'domainEmail', 'panCard']) fd.append(k, form[k] ?? '')
        fd.append('previousExperience', '[]')
      }
      const d = await api(isFounder ? '/api/founderInfo' : '/api/investorInfo', { method: 'POST', form: fd })
      useNewToken(d)
      navigate('/', { replace: true })
    })
  }

  const formError = errors.form && <p role="alert" className="text-sm text-alert">{errors.form}</p>

  if (step === 'email' || step === 'code') {
    return (
      <AuthLayout title="Verify your email">
        {step === 'email' ? (
          <form onSubmit={sendCode} noValidate className="space-y-4">
            <Field id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
            {formError}
            <Button type="submit" busy={busy} className="w-full">Send code</Button>
          </form>
        ) : (
          <form onSubmit={verify} noValidate className="space-y-4">
            <p className="text-sm text-muted">We sent a 4-digit code to {form.email}. <button type="button" onClick={() => setStep('email')} className="text-go hover:underline">Change</button></p>
            <Field id="otp" label="Code" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={form.otp} onChange={set('otp')} error={errors.otp} />
            {formError}
            <Button type="submit" busy={busy} className="w-full">Verify</Button>
          </form>
        )}
      </AuthLayout>
    )
  }

  if (step === 'profile') {
    return (
      <AuthLayout title="Your profile">
        <form onSubmit={saveProfile} noValidate className="space-y-4">
          <Field id="fullName" label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
          <div className="grid grid-cols-2 gap-3">
            <Field id="age" label="Age" inputMode="numeric" value={form.age} onChange={set('age')} error={errors.age} />
            <Select id="gender" label="Gender" options={['Male', 'Female', 'Other']} value={form.gender} onChange={set('gender')} error={errors.gender} />
          </div>
          <Field id="contactInfo" label="Phone" type="tel" autoComplete="tel" value={form.contactInfo} onChange={set('contactInfo')} error={errors.contactInfo} />
          <Field id="country" label="Country" autoComplete="country-name" value={form.country} onChange={set('country')} />
          <Field id="tagline" label="Tagline" value={form.tagline} onChange={set('tagline')} hint="One line about you" />
          <Field id="skills" label="Skills" value={form.skills} onChange={set('skills')} />
          <Field id="education" label="Education" value={form.education} onChange={set('education')} />
          <label className="block" htmlFor="photo">
            <span className="mb-1.5 block text-[13px] font-medium text-soft">Profile photo{isFounder || isInvestor ? '' : ' (optional)'}</span>
            <input id="photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-raised file:px-3 file:py-2 file:text-ink" />
            {errors.photo && <span className="mt-1.5 block text-[13px] text-alert">{errors.photo}</span>}
          </label>
          {formError}
          <Button type="submit" busy={busy} className="w-full">{isFounder || isInvestor ? 'Continue' : 'Finish'}</Button>
        </form>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={isFounder ? 'Your startup' : 'How you invest'}>
      <form onSubmit={saveRole} noValidate className="space-y-4">
        {isFounder ? (
          <>
            <Field id="nameOfStartup" label="Startup name" value={form.nameOfStartup || ''} onChange={set('nameOfStartup')} error={errors.nameOfStartup} />
            <Field id="goal" label="What it does" value={form.goal || ''} onChange={set('goal')} error={errors.goal} />
            <Field id="description" label="More detail (optional)" value={form.description || ''} onChange={set('description')} />
            <Select id="sector" label="Sector" options={SECTORS} value={form.sector || ''} onChange={set('sector')} error={errors.sector} />
            <Select id="stageOfStartup" label="Stage" options={STAGES} value={form.stageOfStartup || ''} onChange={set('stageOfStartup')} error={errors.stageOfStartup} />
            <Select id="fundingStatus" label="Funding raised" options={RANGES} value={form.fundingStatus || ''} onChange={set('fundingStatus')} error={errors.fundingStatus} />
          </>
        ) : (
          <>
            <Select id="investorType" label="Investor type" options={INVESTOR_TYPES} value={form.investorType || ''} onChange={set('investorType')} error={errors.investorType} />
            <Select id="startupStage" label="Stage you invest in" options={STAGES} value={form.startupStage || ''} onChange={set('startupStage')} error={errors.startupStage} />
            <Select id="preferredSector" label="Preferred sector" options={SECTORS} value={form.preferredSector || ''} onChange={set('preferredSector')} error={errors.preferredSector} />
            <Select id="investmentRange" label="Typical cheque" options={RANGES} value={form.investmentRange || ''} onChange={set('investmentRange')} error={errors.investmentRange} />
            <Field id="linkedInUrl" label="LinkedIn URL" type="url" value={form.linkedInUrl || ''} onChange={set('linkedInUrl')} error={errors.linkedInUrl} />
            <Field id="websiteUrl" label="Website (optional)" type="url" value={form.websiteUrl || ''} onChange={set('websiteUrl')} />
            <Field id="domainEmail" label="Work email (optional)" type="email" value={form.domainEmail || ''} onChange={set('domainEmail')} />
            <Field id="panCard" label="PAN" autoCapitalize="characters" value={form.panCard || ''} onChange={(e) => setForm({ ...form, panCard: e.target.value.toUpperCase() })}
              error={errors.panCard} hint="Stored encrypted. Used only to verify you." />
          </>
        )}
        {formError}
        <Button type="submit" busy={busy} className="w-full">Finish</Button>
        {isInvestor && <p className="text-[13px] text-muted">Investor accounts are reviewed by our team within 24 hours</p>}
      </form>
    </AuthLayout>
  )
}
