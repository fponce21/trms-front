import type {
  CreateReimbursementRequest,
  RegisterRequest,
  Reimbursement,
  UserResponse,
} from './types'

/** Where the API lives. Override with VITE_API_URL in a .env.local file if needed. */
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

/** Username + password, kept only in memory (see AuthContext). */
export interface Credentials {
  username: string
  password: string
}

/** An HTTP error with the status code, so callers can tell 401 from 409 from 500. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function basicAuth({ username, password }: Credentials): string {
  return 'Basic ' + btoa(`${username}:${password}`)
}

/** One place that every call goes through: base URL, headers, auth and error handling. */
async function request<T>(path: string, options: RequestInit = {}, credentials?: Credentials): Promise<T> {
  const headers = new Headers(options.headers)
  // Tells Spring Security this is an app call, so a 401 doesn't pop up the browser's login box.
  headers.set('X-Requested-With', 'XMLHttpRequest')
  if (options.body) headers.set('Content-Type', 'application/json')
  if (credentials) headers.set('Authorization', basicAuth(credentials))

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json()
      if (typeof body?.error === 'string') message = body.error
    } catch {
      // body wasn't JSON; keep the generic message
    }
    throw new ApiError(response.status, message)
  }

  const type = response.headers.get('Content-Type') ?? ''
  return (type.includes('application/json') ? response.json() : response.text()) as Promise<T>
}

export const api = {
  register: (body: RegisterRequest) =>
    request<UserResponse>('/login/register', { method: 'POST', body: JSON.stringify(body) }),

  /** Checks the credentials. Resolves if they are valid, throws ApiError(401) if not. */
  login: (credentials: Credentials) => request<string>('/login', {}, credentials),

  listReimbursements: (credentials: Credentials) =>
    request<Reimbursement[]>('/reimbursements', {}, credentials),

  createReimbursement: (credentials: Credentials, body: CreateReimbursementRequest) =>
    request<Reimbursement>('/reimbursements', { method: 'POST', body: JSON.stringify(body) }, credentials),
}
