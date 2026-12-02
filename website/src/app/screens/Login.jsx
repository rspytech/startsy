import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Button, Field } from '../ui'

export function AuthLayout({ title, children, footer }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <a href="/" className="mb-8 flex items-center gap-2">
        <img src="/startsyLogo.svg" alt="" width={30} height={30} />
        <span className="font-display text-xl text-ink">Startsy</span>
      </a>
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h1 className="mb-6 font-display text-2xl text-ink">{title}</h1>
        {children}
      </div>
      {footer && <p className="mt-6 text-sm text-muted">{footer}</p>}
    </div>
  )
}

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || '/'
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.identifier.trim()) next.identifier = 'Enter your username or email'
    if (!form.password) next.password = 'Enter your password'
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await login(form.identifier.trim(), form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setErrors({ form: err.message })
      setBusy(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <AuthLayout
      title="Log in"
      footer={<>New to Startsy? <Link to="/signup" className="text-go hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="identifier" label="Username or email" autoComplete="username" value={form.identifier} onChange={set('identifier')} error={errors.identifier} />
        <Field id="password" label="Password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
        {errors.form && <p role="alert" className="text-sm text-alert">{errors.form}</p>}
        <Button type="submit" busy={busy} className="w-full">Log in</Button>
        <Link to="/forgot" className="block text-center text-sm text-muted hover:text-ink">Forgot password?</Link>
      </form>
    </AuthLayout>
  )
}
