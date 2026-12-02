// Forgot password: email → 4-digit code → new password (same server steps as the app's FP1, FP2, ChangePassword2).
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { Button, Field } from '../ui'
import { AuthLayout } from './Login'
import { PASSWORD_RULE } from './Signup'

export default function Forgot() {
  const navigate = useNavigate()
  const [step, setStep] = useState('email')
  const [f, setF] = useState({ email: '', otp: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const run = (check, fn) => async (e) => {
    e.preventDefault()
    const errs = check()
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try { await fn() } catch (err) { setErrors({ form: err.message }) }
    setBusy(false)
  }

  const sendCode = run(() => (/^\S+@\S+\.\S+$/.test(f.email) ? {} : { email: 'Enter the email on your account' }), async () => {
    await api('/api/sendOtp', { method: 'POST', body: { email: f.email }, auth: false })
    setStep('code')
  })
  const verify = run(() => (/^\d{4}$/.test(f.otp) ? {} : { otp: 'Enter the 4-digit code' }), async () => {
    await api('/api/verifyOtp', { method: 'POST', body: { email: f.email, otp: f.otp }, auth: false })
    setStep('password')
  })
  const save = run(() => ({
    ...(PASSWORD_RULE.test(f.password) ? {} : { password: 'At least 8 characters with upper and lower case and a number' }),
    ...(f.password === f.confirm ? {} : { confirm: 'Passwords do not match' }),
  }), async () => {
    await api('/api/forgotPassword', { method: 'POST', body: { email: f.email, password: f.password, confirmPassword: f.confirm }, auth: false })
    navigate('/login', { replace: true })
  })

  const formError = errors.form && <p role="alert" className="text-sm text-alert">{errors.form}</p>
  return (
    <AuthLayout title="Reset your password" footer={<Link to="/login" className="text-go hover:underline">Back to log in</Link>}>
      {step === 'email' && (
        <form onSubmit={sendCode} noValidate className="space-y-4">
          <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={errors.email} />
          {formError}
          <Button type="submit" busy={busy} className="w-full">Send code</Button>
        </form>
      )}
      {step === 'code' && (
        <form onSubmit={verify} noValidate className="space-y-4">
          <p className="text-sm text-muted">Enter the code we sent to {f.email}</p>
          <Field id="otp" label="Code" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={f.otp} onChange={set('otp')} error={errors.otp} />
          {formError}
          <Button type="submit" busy={busy} className="w-full">Verify</Button>
        </form>
      )}
      {step === 'password' && (
        <form onSubmit={save} noValidate className="space-y-4">
          <Field id="password" label="New password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} error={errors.password} />
          <Field id="confirm" label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} />
          {formError}
          <Button type="submit" busy={busy} className="w-full">Save password</Button>
        </form>
      )}
    </AuthLayout>
  )
}
