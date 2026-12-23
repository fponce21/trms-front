// Shapes of the JSON the trms API sends and receives. Keep these in sync with the backend DTOs.

export interface RegisterRequest {
  username: string
  password: string
  email: string
}

export interface UserResponse {
  id: number
  username: string
  email: string
  role: string
}

export interface CreateReimbursementRequest {
  amount: number
  description: string
}

export interface Reimbursement {
  id: number
  userId: number
  amount: number
  description: string
  status: string
}
