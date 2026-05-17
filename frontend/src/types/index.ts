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

// === Blog types ===

export type CoverType = 'none' | 'image' | 'canvas' | 'miniapp'

export interface BlogPostListItem {
  id: number
  slug: string
  title: string
  subtitle: string | null
  cover_type: CoverType
  cover_value: string | null
  cover_title: string | null
  excerpt: string | null
  category: string
  tags: string[] | null
  is_published: boolean
  published_at: string | null
  updated_at: string | null
}

export interface BlogPostResponse {
  id: number
  slug: string
  title: string
  subtitle: string | null
  content: string
  cover_type: CoverType
  cover_value: string | null
  cover_title: string | null
  excerpt: string | null
  category: string
  tags: string[] | null
  is_published: boolean
  published_at: string | null
  meta: Record<string, string> | null
  version: number
  created_at: string
  updated_at: string | null
}

export interface BlogPostRendered {
  id: number
  slug: string
  title: string
  subtitle: string | null
  html: string
  cover_type: CoverType
  cover_value: string | null
  cover_title: string | null
  excerpt: string | null
  category: string
  tags: string[] | null
  meta: Record<string, string> | null
  published_at: string | null
  created_at: string
  updated_at: string | null
}

export interface BlogPostCreate {
  slug: string
  title: string
  subtitle?: string | null
  content: string
  cover_type?: CoverType
  cover_value?: string | null
  cover_title?: string | null
  excerpt?: string | null
  category?: string
  tags?: string[] | null
  is_published?: boolean
  meta?: Record<string, string> | null
}

export interface BlogPostUpdate {
  slug?: string
  title?: string
  subtitle?: string | null
  content?: string
  cover_type?: CoverType
  cover_value?: string | null
  cover_title?: string | null
  excerpt?: string | null
  category?: string
  tags?: string[] | null
  is_published?: boolean
  meta?: Record<string, string> | null
}

export interface BlogTagList {
  tags: string[]
}