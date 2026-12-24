// Shapes of the JSON the trms API sends and receives. Keep these in sync with the backend DTOs.

export type Role = 'EMPLOYEE' | 'MANAGER'
export type ReimbursementStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface RegisterRequest {
  username: string
  password: string
  email: string
}

export interface UserResponse {
  id: number
  username: string
  email: string
  role: Role
}

export interface CreateReimbursementRequest {
  amount: number
  description: string
}

export interface Reimbursement {
  id: number
  userId: number
  username: string
  amount: number
  description: string
  status: ReimbursementStatus
  createdAt: string // ISO-8601 instant, e.g. "2026-12-22T10:00:00Z"
}

/** One page of results (backend: PageResponse). `page` starts at 0. */
export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** The API's error body: RFC 9457 Problem Details, plus our optional extras. */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  errors?: Record<string, string> // field -> message, on validation errors
  errorId?: string // on 500s, to match the server log
}
