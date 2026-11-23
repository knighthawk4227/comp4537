import { apiFetch } from './api'

type User = {
  id: number
  username: string
  email: string
  role: string
}

type AuthResponse = {
  token: string
  user: User
}

export async function loginUser(
  identifier: string,
  password: string,
): Promise<AuthResponse> {
  // Avoid sending request to backend if missing info
  if (!identifier || !password) {
    throw new Error('All fields are required')
  }

  return apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  })
}

export async function signupUser(
  username: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  if (!username || !email || !password) {
    throw new Error('Field is missing')
  }

  return apiFetch<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    // Backend to turn back into json
    body: JSON.stringify({ username, email, password }),
  })
}
