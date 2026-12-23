import { useState, type ReactNode } from 'react'
import { api, type Credentials } from '../api/client'
import { AuthContext } from './useAuth'

/**
 * Holds who is logged in for the whole app.
 *
 * The credentials live only in memory: nothing goes to localStorage, so a page
 * refresh logs you out. That is deliberate. Storing a password in the browser is
 * a security risk; a real product would use a session cookie or a short-lived token.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [credentials, setCredentials] = useState<Credentials | null>(null)

  async function login(username: string, password: string) {
    const candidate = { username, password }
    await api.login(candidate) // throws on bad credentials, so we only store good ones
    setCredentials(candidate)
  }

  function logout() {
    setCredentials(null)
  }

  return <AuthContext.Provider value={{ credentials, login, logout }}>{children}</AuthContext.Provider>
}
