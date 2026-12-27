// /signup in 3 steps: 1) email, code, password  2) Founder or Builder  3) a short profile. Whoever pressed "Join as a Founder" has
// answered 2 already. Someone signed in with an unfinished profile lands here after step 1. Only what other members need is asked;
// the rest is in Settings.
// Whoever pressed Play (?play=1) comes the same way into startsy world: Dot goes along, the profile asks only for what other
// players need, and the last button opens the world.
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Hammer, Rocket } from 'lucide-react'
import { api } from '../../lib/api'
import { track } from '../../lib/track'
import { useAuth } from '../../lib/auth'
import { useStuck } from '../../lib/waiting'
import AuthFrame from '../../components/AuthFrame'
import { Says } from '../../components/Dot'
import { Field, FormError, Spinner, useTitle } from '../../components/ui'

const USERNAME = /^(?![._])[a-z0-9._]{3,24}(?<![._])$/

export default function Signup() {
  useTitle('Join startsy')
  const { status, user } = useAuth()
  const [params] = useSearchParams()
  const play = params.get('play') === '1'
  if (status === 'loading') return <div className="grid min-h-dvh place-items-center"><Spinner /></div>
  if (status === 'in' && user.profileComplete) return <Navigate to={play ? '/world' : '/home'} replace />
  return status === 'in' ? <ProfileSteps play={play} /> : <AccountStep play={play} />
}

// What Dot says to somebody on the way into startsy world.
const DOT = {
  email: [{ eyes: 'happy', arms: 'wave' }, 'Good choice. First an account, so your startup has an owner.'],
  code: [{ eyes: 'n', arms: 'hips', lookY: -1 }, 'The code is in your inbox by now. Promotions counts as an inbox too.'],
  password: [{ eyes: 'shut', mouth: 'smile' }, "Type away. I'm not looking."],
  role: [{ eyes: 'determined', arms: 'hips' }, 'On startsy you are one or the other. In the game everybody runs a startup.'],
  profile: [{ eyes: 'happy', arms: 'point' }, 'Nearly there. This is how other players find you.'],
}
const Guide = ({ at }) => <div className="-mt-4 mb-6"><Says pose={DOT[at][0]} line={DOT[at][1]} /></div>

const ROLE_NAME = { founder: 'Founder', builder: 'Builder' }
const other = (role) => (role === 'founder' ? 'builder' : 'founder')
const RESEND_WAIT = 30 // seconds; the server allows one code per 30 s per email

// Phones often reload the page after a look at the inbox: this tab remembers for as long as the code works where to go on.
const KEY = 'startsy.signup'
const waiting = () => { try { const w = JSON.parse(sessionStorage.getItem(KEY)); return w && Date.now() - w.at < 600_000 ? w.email : '' } catch { return '' } }
const remember = (email) => { try { email ? sessionStorage.setItem(KEY, JSON.stringify({ email, at: Date.now() })) : sessionStorage.removeItem(KEY) } catch { /* a private window */ } }

function AccountStep({ play }) {
  const { signIn } = useAuth()
  const [params] = useSearchParams()
  const role = ROLE_NAME[params.get('role')] ? params.get('role') : null
  const [stage, setStage] = useState(() => (waiting() ? 'code' : 'email'))
  const [wait, setWait] = useState(0) // seconds until "Send a new code" works again
  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])
  const [form, setForm] = useState(() => ({ email: waiting(), code: '', password: '' }))
  const [proof, setProof] = useState('')
  const [error, setError] = useState('')
  const [asked, setAsked] = useState(false) // a button was pressed too early: the field says what it needs
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  useStuck(busy)
  const run = (ready, fn) => async (e, code = form.code) => {
    e?.preventDefault()
    if (busy) return
    setError('')
    setAsked(!ready(code))
    if (!ready(code)) return
    setBusy(true)
    try { await fn(code) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const pwOk = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password)
  const send = run(() => /.+@.+\..+/.test(form.email), async () => {
    await api('/auth/start', { method: 'POST', body: { email: form.email }, auth: false })
    remember(form.email)
    setWait(RESEND_WAIT)
    setStage('code')
    track('signup', { step: 'code_sent' })
  })
  const verify = run((code) => code.length === 6, async (code) => {
    const d = await api('/auth/verify', { method: 'POST', body: { email: form.email, code }, auth: false })
    remember('')
    setProof(d.emailProof)
    setStage('password')
    track('signup', { step: 'code_ok' })
  })
  const create = run(() => pwOk, async () => {
    await signIn(await api('/auth/set-password', { method: 'POST', body: { emailProof: proof, password: form.password }, auth: false }))
    track('signup', { step: 'account' })
  })
  const typeCode = (e) => { // the last digit sends it
    const code = e.target.value.replace(/\D/g, '').slice(0, 6)
    setForm({ ...form, code })
    if (code.length === 6 && code !== form.code) verify(null, code)
  }

  const intro = { email: 'Start with your email. We send a 6-digit code to check it is yours.', code: `We sent a code to ${form.email}. It works for 10 minutes.`, password: 'Email confirmed. Choose a password.' }[stage]
  const title = play ? 'Your account' : role ? `Joining as a ${ROLE_NAME[role]}` : 'Create your account'
  return (
    <AuthFrame title={title} intro={<>
      {role && stage === 'email' && <span className="mb-2 block text-sm"><Link to={`/signup?role=${other(role)}`} replace className="text-ink underline">Join as a {ROLE_NAME[other(role)]} instead</Link></span>}
      {intro}
    </>} step={[1, role ? 2 : 3]} top={play && <Guide at={stage} />} below={<>Already a member? <Link to="/login" state={play ? { from: '/world' } : undefined} className="text-ink underline">Log in</Link>. By joining you accept the <Link to="/terms" className="underline">terms</Link> and <Link to="/privacy" className="underline">privacy policy</Link>.</>}>
      {stage === 'email' && (
        <form onSubmit={send} className="flex flex-col gap-4" noValidate>
          <Field label="Email" type="email" autoComplete="email" inputMode="email" autoFocus value={form.email} error={asked && 'Enter your email address.'} onChange={(e) => setForm({ ...form, email: e.target.value.trim() })} />
          <FormError>{error}</FormError>
          <button className="btn btn-go h-12" disabled={busy}>{busy ? 'Sending…' : 'Send code'}</button>
        </form>
      )}
      {stage === 'code' && (
        <form onSubmit={verify} className="flex flex-col gap-4" noValidate>
          <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={form.code} error={asked && 'Enter the 6 digits from the email.'} onChange={typeCode} />
          <FormError>{error}</FormError>
          <button className="btn btn-go h-12" disabled={busy}>{busy ? 'Checking…' : 'Confirm email'}</button>
          <p className="text-sm text-muted">Didn't get it? Check your spam or promotions folder. No code comes if this email already has an account: <Link to="/login" state={play ? { from: '/world' } : undefined} className="text-ink underline">log in</Link>.</p>
          <div className="flex gap-4 text-sm">
            <button type="button" className="tnum text-muted hover:text-ink disabled:opacity-60" onClick={send} disabled={busy || wait > 0}>
              {wait > 0 ? `Resend in ${wait}s` : 'Send a new code'}
            </button>
            <button type="button" className="text-muted hover:text-ink" onClick={() => { remember(''); setAsked(false); setError(''); setForm({ ...form, code: '' }); setStage('email') }}>Change email</button>
          </div>
        </form>
      )}
      {stage === 'password' && (
        <form onSubmit={create} className="flex flex-col gap-4" noValidate>
          <input type="email" autoComplete="username" value={form.email} readOnly hidden />
          <Field label="Password" type={show ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoFocus hint="8+ characters with a letter and a number" error={asked && !pwOk && 'It needs 8 or more characters, with a letter and a number.'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button type="button" className="self-start text-sm text-muted hover:text-ink" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>
          <FormError>{error}</FormError>
          <button className="btn btn-go h-12" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        </form>
      )}
    </AuthFrame>
  )
}

function RoleOption({ on, onClick, Icon, title, text }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className={`flex w-full items-start gap-4 rounded-xl border px-4 py-4 text-left transition-colors ${on ? 'border-go bg-surface' : 'border-line-strong hover:border-white/30'}`}>
      <Icon size={22} strokeWidth={1.75} className={on ? 'mt-0.5 text-go' : 'mt-0.5 text-muted'} aria-hidden="true" />
      <span className="flex-1">
        <span className="block font-display text-lg text-ink">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
      <span className={`mt-1 grid size-5 place-items-center rounded-full border ${on ? 'border-go bg-go text-on-go' : 'border-line-strong'}`} aria-hidden="true">{on && <Check size={13} strokeWidth={3} />}</span>
    </button>
  )
}

const suggest = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '.').slice(0, 20).replace(/^\.|\.$/g, '')

function ProfileSteps({ play }) {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initialRole = params.get('role')
  const [step, setStep] = useState(user.roles?.length || ROLE_NAME[initialRole] ? 3 : 2)
  const [role, setRole] = useState(user.roles?.[0] || (ROLE_NAME[initialRole] ? initialRole : ''))
  const [f, setF] = useState({ name: user.name || '', username: user.username || '', place: user.college || user.city || '', startupName: '', skills: '' })
  const [own, setOwn] = useState(!!user.username) // they typed a username themselves; until then it follows the name
  const [nameState, setNameState] = useState(null)
  const [error, setError] = useState('')
  const [asked, setAsked] = useState(false) // the last button was pressed: now every field says what it still needs
  const [busy, setBusy] = useState(false)
  useStuck(busy)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    const u = f.username
    if (!u) return setNameState(null)
    if (!USERNAME.test(u)) return setNameState('bad')
    setNameState('checking')
    const t = setTimeout(() => api(`/users/check-username?u=${encodeURIComponent(u)}`).then((d) => {
      if (d.available || own) return setNameState(d.available ? 'ok' : 'taken')
      setF((g) => (g.username === u ? { ...g, username: `${suggest(g.name)}${Math.floor(10 + Math.random() * 90)}` } : g)) // our idea is taken: the next one
    }).catch(() => setNameState(null)), 350)
    return () => clearTimeout(t)
  }, [f.username, own])

  const founder = role === 'founder'
  const builder = role === 'builder'
  const missing = { // what each field still needs. A username that could not be checked goes to the server, which has the last word
    name: !f.name.trim() && 'Enter your name.',
    username: !f.username ? 'Choose a username.' : { bad: '3 to 24 lowercase letters, numbers, . or _', taken: 'That username is taken.' }[nameState],
    place: !f.place.trim() && 'Enter your college or your city.',
    ...(founder && !play && { startupName: !f.startupName.trim() && 'Enter a name. You can change it later.' }),
    ...(builder && !play && { skills: !f.skills.trim() && 'Enter at least one skill.' }),
  }
  const need = (k) => (asked && missing[k]) || ''

  const finish = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    setError('')
    setAsked(true)
    if (Object.values(missing).some(Boolean)) return setTimeout(() => form.querySelector('[aria-invalid="true"]')?.focus()) // once the fields are marked
    setBusy(true)
    try {
      const body = { name: f.name.trim(), username: f.username, roles: [role], college: f.place.trim() }
      if (founder) body.founder = { startupName: f.startupName.trim() }
      if (builder) body.builder = { skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12), openToJoin: true }
      const { user: saved } = await api('/me', { method: 'PATCH', body })
      setUser(saved)
      track('signup', { step: 'profile' })
      navigate(play ? '/world' : '/home?welcome=1', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (step === 2)
    return (
      <AuthFrame title={play ? 'Founder or builder?' : 'What brings you here?'} intro={play ? 'This is who you are on startsy. You can switch later in Settings.' : 'Pick one. You can switch later in Settings.'} step={[2, 3]} top={play && <Guide at="role" />}>
        <div className="flex flex-col gap-3" role="radiogroup" aria-label="Your role">
          <RoleOption on={founder} onClick={() => setRole('founder')} Icon={Rocket} title="Founder" text="I'm building something." />
          <RoleOption on={builder} onClick={() => setRole('builder')} Icon={Hammer} title="Builder" text="I want to join or help a startup." />
        </div>
        <button className="btn btn-go mt-6 h-12 w-full" disabled={!role} onClick={() => setStep(3)}>Continue</button>
      </AuthFrame>
    )

  return (
    <AuthFrame title="Your profile" intro={play ? 'Just the basics. The rest can wait in Settings.' : `Joining as a ${ROLE_NAME[role]}. The rest can wait in Settings.`} step={ROLE_NAME[initialRole] ? [2, 2] : [3, 3]} top={play && <Guide at="profile" />}>
      <form onSubmit={finish} className="flex flex-col gap-4" noValidate>
        <Field label="Full name" autoComplete="name" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, ...(!own && { username: suggest(e.target.value) }) })} error={need('name')} maxLength={60} />
        <Field label="Username" autoCapitalize="none" autoComplete="username" value={f.username} onChange={(e) => { setOwn(!!e.target.value); setF({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, '') }) }}
          hint={{ checking: 'Checking…', ok: 'Available.' }[nameState] || 'startsy.in/u/your-username'} error={(f.username && missing.username) || need('username')} maxLength={24} />
        <Field label="College or city" value={f.place} onChange={set('place')} error={need('place')} maxLength={100} placeholder="e.g. VJTI Mumbai" />
        {founder && !play && <Field label="Startup name" value={f.startupName} onChange={set('startupName')} error={need('startupName')} maxLength={80} hint="A working name is fine" />}
        {builder && <Field label={`What are you good at?${play ? ' (optional)' : ''}`} value={f.skills} onChange={set('skills')} error={need('skills')} placeholder="React, Figma, sales" hint="Founders see it when they look for a team" />}
        <FormError>{error}</FormError>
        <button className="btn btn-go mt-2 h-12" disabled={busy}>{busy ? 'Saving…' : play ? 'Next, my startup' : 'Finish and enter startsy'}</button>
        <button type="button" className="self-start text-sm text-muted hover:text-ink" onClick={() => { setRole(other(role)); setAsked(false) }}>Join as a {ROLE_NAME[other(role)]} instead</button>
      </form>
    </AuthFrame>
  )
}
