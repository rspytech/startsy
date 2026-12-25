// /login
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useStuck } from '../../lib/waiting'
import AuthFrame from '../../components/AuthFrame'
import { Field, FormError, useTitle } from '../../components/ui'

export default function Login() {
  useTitle('Log in')
  const { status, signIn } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || '/home'
  const join = from.startsWith('/world') ? '/signup?play=1' : '/signup' // on the way into startsy world
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useStuck(busy)
  if (status === 'in') return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const session = await api('/auth/login', { method: 'POST', body: form, auth: false })
      const user = await signIn(session)
      navigate(user.profileComplete ? from : join, { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthFrame title="Log in" intro="Welcome back." below={<>New to startsy? <Link to={join} className="text-ink underline">Create an account</Link></>}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Email" type="email" autoComplete="email" inputMode="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field label="Password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <FormError>{error}</FormError>
        <button className="btn btn-go mt-2 h-12" disabled={busy || !form.email || !form.password}>{busy ? 'Logging in…' : 'Log in'}</button>
        <Link to="/forgot" className="self-start text-sm text-muted hover:text-ink">Forgot your password?</Link>
      </form>
    </AuthFrame>
  )
}
