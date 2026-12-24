import type {
  CreateReimbursementRequest,
  Page,
  ProblemDetail,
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

/** An HTTP error carrying the API's Problem Details, so callers can react to the status and fields. */
export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetail

  constructor(status: number, problem: ProblemDetail) {
    super(problem.detail ?? `Request failed (${status})`)
    this.status = status
    this.problem = problem
  }

  /** Field-level validation messages from the API, e.g. { amount: "must be greater than 0" }. */
  get fieldErrors(): Record<string, string> {
    return this.problem.errors ?? {}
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
    let problem: ProblemDetail = {}
    try {
      problem = await response.json()
    } catch {
      // body wasn't JSON (e.g. a 401 from the security filter); the status is enough
    }
    throw new ApiError(response.status, problem)
  }

  const type = response.headers.get('Content-Type') ?? ''
  return (type.includes('json') ? response.json() : response.text()) as Promise<T>
}

export const api = {
  register: (body: RegisterRequest) =>
    request<UserResponse>('/login/register', { method: 'POST', body: JSON.stringify(body) }),

  /** Checks the credentials and returns who you are (with your role). Throws ApiError(401) if wrong. */
  login: (credentials: Credentials) => request<UserResponse>('/login', {}, credentials),

  listReimbursements: (credentials: Credentials, page: number, size: number) =>
    request<Page<Reimbursement>>(`/reimbursements?page=${page}&size=${size}`, {}, credentials),

  createReimbursement: (credentials: Credentials, body: CreateReimbursementRequest) =>
    request<Reimbursement>('/reimbursements', { method: 'POST', body: JSON.stringify(body) }, credentials),
}
