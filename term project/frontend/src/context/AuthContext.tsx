import { createContext, useContext, useState, useEffect } from 'react'
import { apiFetch } from '#/lib/api'

type User = {
  id: number
  username: string
  email: string
  bio: string
  role: string
}

type AuthContextType = {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (token: string, user: User) => void
  logout: () => void
  updateUser: (user: User) => void
}

const AuthContext = createContext<AuthContextType | null>(null)

// Check user token and return the token if it is still valid
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if there is a local token saved
    const savedToken = localStorage.getItem('token')
    if (!savedToken) {
      // no one is logged in
      setIsLoading(false)
      return
    }

    // Connect to /api/me return to logged in user
    apiFetch<User>('/api/me')
      .then((user) => {
        setToken(savedToken)
        setUser(user)
      })
      // token is expired remove it so it can be reassigned
      .catch(() => {
        localStorage.removeItem('token')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  // use built in methods to set token and user when logged in
  function login(token: string, user: User) {
    localStorage.setItem('token', token)
    setToken(token)
    setUser(user)
  }

  function logout() {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  function updateUser(user: User) {
    setUser(user)
  }

  // makes auth data available should wrap whole app in this.
  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// allows other things to call and not have to do useContext everytime
// gets back user, token, login, logout
export function useAuth() {
  const ctx = useContext(AuthContext)

  if (!ctx) {
    throw new Error(`useAuth must be inside Auth Provider`)
  }
  return ctx
}
