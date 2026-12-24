import { createContext, useContext } from 'react'
import type { Credentials } from '../api/client'
import type { UserResponse } from '../api/types'

export interface AuthState {
  credentials: Credentials | null
  /** Who is logged in, as the API reported it at login (includes the role). */
  user: UserResponse | null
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
