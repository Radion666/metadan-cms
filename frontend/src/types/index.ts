export interface User {
  id: number
  email: string
  username: string
  role: 'admin' | 'user' | 'engineer'
  is_active: boolean
  created_at: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  username: string
  password: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
}

export interface ActivityLog {
  id: number
  user_id: number | null
  action: string
  details: string | null
  ip_address: string | null
  created_at: string
}

export interface Stats {
  total_users: number
  active_users: number
  total_activity_logs: number
}
