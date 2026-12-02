// Create an account: same steps and rules as the app (Login2 → Signup1 → Signup2).
// Email, OTP and the profile follow in Onboarding.
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { track } from '../track'
import { Button, Field } from '../ui'
import { AuthLayout } from './Login'

export const ROLES = [
  { value: 'Founder', label: 'Founder', hint: 'Building a startup' },
  { value: 'Investor', label: 'Investor', hint: 'Backing early teams' },
  { value: 'Freelancer', label: 'Freelancer', hint: 'Offering your skills' },
  { value: 'CommunityMember', label: 'Community member', hint: 'Learning and connecting' },
]

// The app's rules (signup-1.js, signup2.js).
export const USERNAME_RULE = /^(?![._])[a-z0-9._]+(?<![._])$/
export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

export default function Signup() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('')
  const [form, setForm] = useState({ userName: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const userName = form.userName.trim()
    const next = {}
    if (!userName) next.userName = 'Choose a username'
    else if (!USERNAME_RULE.test(userName)) next.userName = "Use lowercase letters, numbers, '.' and '_', not at the start or end"
    if (!PASSWORD_RULE.test(form.password)) next.password = 'At least 8 characters with an uppercase letter, a lowercase letter and a number'
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await api('/api/checkusername', { method: 'POST', body: { username: userName }, auth: false }).catch((err) => {
        throw Object.assign(err, { field: 'userName' })
      })
      const data = await api('/api/register', { method: 'POST', body: { userName, password: form.password, role }, auth: false })
      track('signup_completed', { role })
      signIn(data)
      navigate('/onboarding', { replace: true })
    } catch (err) {
      setErrors({ [err.field || 'form']: err.message })
      setBusy(false)
    }
  }

  const footer = <>Already have an account? <Link to="/login" className="text-go hover:underline">Log in</Link></>

  if (!role) {
    return (
      <AuthLayout title="Join Startsy as" footer={footer}>
        <div className="grid gap-2">
          {ROLES.map((r) => (
            <button key={r.value} onClick={() => setRole(r.value)}
              className="rounded-xl border border-line-strong px-4 py-3 text-left transition-colors duration-150 hover:border-go hover:bg-raised">
              <span className="block font-medium text-ink">{r.label}</span>
              <span className="block text-[13px] text-muted">{r.hint}</span>
            </button>
          ))}
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Create your account" footer={footer}>
      <p className="-mt-3 mb-5 text-sm text-muted">
        Joining as {ROLES.find((r) => r.value === role).label}. <button onClick={() => setRole('')} className="text-go hover:underline">Change</button>
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="userName" label="Username" autoComplete="username" autoCapitalize="none" value={form.userName}
          onChange={(e) => setForm({ ...form, userName: e.target.value.toLowerCase() })} error={errors.userName} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')}
          error={errors.password} hint="8+ characters, upper and lower case, and a number" />
        <Field id="confirm" label="Confirm password" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        {errors.form && <p role="alert" className="text-sm text-alert">{errors.form}</p>}
        <Button type="submit" busy={busy} className="w-full">Create account</Button>
      </form>
    </AuthLayout>
  )
}
