import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from './useAuth'

/** Wraps pages that need a login. Not logged in? Go to the login page instead. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { credentials } = useAuth()
  if (!credentials) return <Navigate to="/" replace />
  return <>{children}</>
}
