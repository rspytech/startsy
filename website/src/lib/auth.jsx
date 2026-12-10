// Who is signed in, for the whole site. status: 'loading' | 'in' | 'out'.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, onAuthLost, refresh, tokens } from './api'
import { setLiveWanted } from './live'
import { stopTrackingThisBrowser } from './track'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(tokens.hasRefresh ? 'loading' : 'out')

  const loadMe = useCallback(async () => {
    const { user } = await api('/me')
    if (user.isAdmin) stopTrackingThisBrowser() // the founder's own visits would skew Insights
    setUser(user)
    setStatus('in')
    return user
  }, [])

  useEffect(() => {
    if (!tokens.hasRefresh) return
    refresh()
      .then((ok) => (ok ? loadMe() : setStatus('out')))
      .catch(() => setStatus('out'))
  }, [loadMe])

  // Live chat updates run while someone is signed in.
  useEffect(() => { setLiveWanted(status === 'in') }, [status])

  useEffect(() => onAuthLost(() => { tokens.clear(); setUser(null); setStatus('out') }), [])

  const signIn = useCallback(async (session) => { tokens.set(session); return loadMe() }, [loadMe])
  const signOut = useCallback(async () => {
    const refreshToken = tokens.refreshToken()
    tokens.clear()
    setUser(null)
    setStatus('out')
    await api('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => {})
  }, [])

  const value = useMemo(() => ({ user, status, setUser, signIn, signOut, reload: loadMe }), [user, status, signIn, signOut, loadMe])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
