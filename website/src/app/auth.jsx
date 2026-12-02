// Who is logged in. Same login as the Android app (POST /api/authenticate).
import { createContext, useContext, useEffect, useState } from 'react'
import { api, onApiEvent, tokens, tokenUser } from './api'
import { track } from './track'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (tokens.access ? tokenUser() : null))

  useEffect(() => onApiEvent((e) => e.type === 'logout' && setUser(null)), [])

  const signIn = (data) => {
    tokens.set(data)
    const u = tokenUser()
    // Admin accounts go to the admin panel, which reads its own cookie (D6). The server checks the role.
    if (u?.role === 'Admin') {
      document.cookie = `admin=${encodeURIComponent(data.accessToken)}; path=/; max-age=86400; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
      location.href = '/admin/getUnverifiedInvetsor'
      return u
    }
    setUser(u)
    return u
  }

  const login = async (identifier, password) => {
    const data = await api('/api/authenticate', { method: 'POST', body: { identifier, password }, auth: false })
    track('login')
    return signIn(data)
  }

  const logout = () => {
    tokens.clear()
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, login, logout, signIn, setUser }}>{children}</AuthContext.Provider>
}
