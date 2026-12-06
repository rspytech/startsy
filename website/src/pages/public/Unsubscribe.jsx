// /unsubscribe?t=...: the link at the bottom of every notification email. Turns that kind of email off at
// once (no sign-in needed; the link itself says who and which kind) and points to the full email settings.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { Spinner, useTitle } from '../../components/ui'

export default function Unsubscribe() {
  useTitle('Unsubscribe')
  const [params] = useSearchParams()
  const [state, setState] = useState({ loading: true })
  useEffect(() => {
    const t = params.get('t') || ''
    api('/email/unsubscribe', { method: 'POST', body: { t }, auth: false })
      .then((d) => setState({ ok: true, message: d.message }), (e) => setState({ ok: false, message: e.message }))
  }, [params])
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      {state.loading ? <Spinner /> : (
        <>
          <h1 className="font-display text-3xl">{state.ok ? 'Unsubscribed' : "That didn't work"}</h1>
          <p className="mt-3 text-soft">{state.message}</p>
          <Link to="/settings#email" className="btn btn-quiet mt-6">Email settings</Link>
        </>
      )}
    </div>
  )
}
