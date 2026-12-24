import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, type Credentials } from '../api/client'
import type { UserResponse } from '../api/types'
import { AuthContext } from './useAuth'

/**
 * Holds who is logged in for the whole app.
 *
 * The credentials live only in memory: nothing goes to localStorage, so a page
 * refresh logs you out. That is deliberate. Storing a password in the browser is
 * a security risk; a real product would use a session cookie or a short-lived token.
 *
 * The role shown in the UI only decides what to display. The API enforces the real rules.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [credentials, setCredentials] = useState<Credentials | null>(null)
  const [user, setUser] = useState<UserResponse | null>(null)
  const queryClient = useQueryClient()

  async function login(username: string, password: string) {
    const candidate = { username, password }
    const me = await api.login(candidate) // throws on bad credentials, so we only store good ones
    setCredentials(candidate)
    setUser(me)
  }

  function logout() {
    setCredentials(null)
    setUser(null)
    queryClient.clear() // don't leave the previous user's data in the cache
  }

  return <AuthContext.Provider value={{ credentials, user, login, logout }}>{children}</AuthContext.Provider>
}
