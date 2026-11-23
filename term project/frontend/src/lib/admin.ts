export function isAdmin(): boolean {
  try {
    const token = localStorage.getItem('token')
    if (!token) return false

    const payload = token.split('.')[1]
    if (!payload) return false

    const decoded = JSON.parse(atob(payload))

    return decoded.role === 'admin'
  } catch {
    return false
  }
}
