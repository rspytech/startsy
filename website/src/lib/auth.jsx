// Who is signed in, for the whole site. status: 'loading' | 'in' | 'out'.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, onAuthLost, onSent, refresh, tokens } from './api'
import { changed, forgetAll } from './seen'
import { setLiveWanted } from './live'
import { stopTrackingThisBrowser } from './track'
import { watch } from './waiting'

onSent(changed)

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(tokens.hasRefresh ? 'loading' : 'out')

  const enter = useCallback((user) => {
    if (user.isAdmin) stopTrackingThisBrowser() // the founder's own visits would skew Insights
    setUser(user)
    setStatus('in')
    return user
  }, [])
  const loadMe = useCallback(async () => enter((await api('/me')).user), [enter])

  // Back on startsy: still signed in? While the server can't say, we go on asking (the waiting place is on screen meanwhile).
  useEffect(() => {
    if (!tokens.hasRefresh) return
    const done = watch()
    const ask = () => refresh()
      .then((ok) => (!ok ? setStatus('out') : tokens.user ? enter(tokens.user) : loadMe()))
      .catch(() => new Promise((r) => setTimeout(r, 3000)).then(ask))
    ask().then(() => done(true))
  }, [enter, loadMe])

  // Live chat updates run while someone is signed in.
  useEffect(() => { setLiveWanted(status === 'in') }, [status])

  useEffect(() => onAuthLost(() => { tokens.clear(); forgetAll(); setUser(null); setStatus('out') }), [])

  const signIn = useCallback(async (session) => { forgetAll(); tokens.set(session); return tokens.user ? enter(tokens.user) : loadMe() }, [enter, loadMe])
  const signOut = useCallback(async () => {
    const refreshToken = tokens.refreshToken()
    tokens.clear()
    forgetAll()
    setUser(null)
    setStatus('out')
    await api('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => {})
  }, [])

  const value = useMemo(() => ({ user, status, setUser, signIn, signOut, reload: loadMe }), [user, status, signIn, signOut, loadMe])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
