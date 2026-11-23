// This is the URL for the api then can do something like
// BASE_URL/api/articles
function resolveBaseUrl() {
  const configured = import.meta.env.VITE_API_URL?.trim()
  if (configured) {
    return configured
  }

  if (import.meta.env.DEV) {
    return 'http://localhost:8000'
  }

  if (typeof window !== 'undefined') {
    return window.location.origin
  }

  return ''
}

export const BASE_URL = resolveBaseUrl()

// get token
function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }
  return localStorage.getItem('token')
}

// hit api and specify type of request
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken()

  const res = await fetch(`${BASE_URL}${path}`, {
    // take everything and pass here
    ...options,
    headers: {
      // ensure formatting is good
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // Pass everything else in header too
      ...options.headers,
    },
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error ?? 'something went wrong')
  }

  return data as T
}
