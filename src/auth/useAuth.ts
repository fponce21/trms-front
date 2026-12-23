import { createContext, useContext } from 'react'
import type { Credentials } from '../api/client'

export interface AuthState {
  credentials: Credentials | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

/** Who is logged in, plus login/logout. Must be used inside <AuthProvider>. */
export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}
