// /forgot: email -> 6-digit code + new password.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useStuck } from '../../lib/waiting'
import AuthFrame from '../../components/AuthFrame'
import { Field, FormError, useTitle } from '../../components/ui'

export default function Forgot() {
  useTitle('Reset your password')
  const navigate = useNavigate()
  const [stage, setStage] = useState('email')
  const [form, setForm] = useState({ email: '', code: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useStuck(busy)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const run = (fn) => async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try { await fn() } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const sendCode = run(async () => { await api('/auth/forgot', { method: 'POST', body: { email: form.email }, auth: false }); setStage('reset') })
  const reset = run(async () => {
    await api('/auth/reset', { method: 'POST', body: form, auth: false })
    navigate('/login', { replace: true, state: { reset: true } })
  })

  return (
    <AuthFrame title="Reset your password" intro={stage === 'email' ? "Enter your account's email and we'll send a 6-digit code." : `If ${form.email} has an account, a code is on its way. It works for 10 minutes.`}
      below={<Link to="/login" className="text-ink underline">Back to log in</Link>}>
      {stage === 'email' ? (
        <form onSubmit={sendCode} className="flex flex-col gap-4" noValidate>
          <Field label="Email" type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} />
          <FormError>{error}</FormError>
          <button className="btn btn-go h-12" disabled={busy || !form.email}>{busy ? 'Sending…' : 'Send code'}</button>
        </form>
      ) : (
        <form onSubmit={reset} className="flex flex-col gap-4" noValidate>
          <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, '') })} />
          <Field label="New password" type="password" autoComplete="new-password" hint="8+ characters with a letter and a number" value={form.password} onChange={set('password')} />
          <FormError>{error}</FormError>
          <button className="btn btn-go h-12" disabled={busy || form.code.length !== 6 || form.password.length < 8}>{busy ? 'Saving…' : 'Set new password'}</button>
          <button type="button" className="self-start text-sm text-muted hover:text-ink" onClick={() => { setStage('email'); setForm({ ...form, code: '' }) }}>Use a different email or resend</button>
        </form>
      )}
    </AuthFrame>
  )
}
