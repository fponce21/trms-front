import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, api } from '../api/client'
import { useAuth } from '../auth/useAuth'

type Mode = 'login' | 'register'

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setNotice('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'login') {
        await login(username, password)
        navigate('/dashboard')
      } else {
        await api.register({ username, password, email })
        setMode('login')
        setPassword('')
        setNotice('Registration successful. Please log in.')
      }
    } catch (e) {
      setError(messageFor(e, mode))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="card">
      <h1>TRMS</h1>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'login'} onClick={() => switchMode('login')}>
          Login
        </button>
        <button role="tab" aria-selected={mode === 'register'} onClick={() => switchMode('register')}>
          Register
        </button>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            // Same rule as the API, but only for new passwords; older accounts may be shorter.
            minLength={mode === 'register' ? 8 : undefined}
            maxLength={72}
          />
        </label>
        {mode === 'register' && (
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
        )}
        <button type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}
        </button>
      </form>
    </main>
  )
}

function messageFor(e: unknown, mode: Mode): string {
  if (e instanceof ApiError) {
    if (mode === 'login' && e.status === 401) return 'Invalid username or password.'
    if (mode === 'register' && e.status === 409) return 'That username or email is already taken.'
    if (e.status === 400) {
      const fields = Object.entries(e.fieldErrors)
      return fields.length > 0
        ? fields.map(([field, message]) => `${field}: ${message}`).join('; ')
        : 'Please check the form: some fields are not valid.'
    }
  }
  return 'Something went wrong. Is the API running?'
}
