import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { loginRequest } from '../api/authApi.js'
import { getMyAccount } from '../api/userApi.js'

function normalizeUser(raw) {
  if (!raw) return null
  const name = raw.name || raw.fullName || ''
  return {
    id: String(raw.id || raw._id || ''),
    name,
    fullName: raw.fullName || name,
    email: raw.email || raw.loginEmail || '',
    role: raw.role || '',
    avatar: raw.avatar || '',
    tutorId: raw.role === 'tutor' ? (raw.tutorId ? String(raw.tutorId) : null) : null,
  }
}

/** @type {import('react').Context<{user: {id:string,name:string,fullName?:string,email?:string,role:string,tutorId:string|null,avatar?:string}|null, token:string|null, login:(email:string,password:string)=>Promise<{id:string,name:string,role:string,tutorId:string|null}>, setSession:(nextToken:string,rawUser:object)=>object, logout:()=>void, updateUser:(partial:object)=>void}|null>} */
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return normalizeUser(JSON.parse(localStorage.getItem('user') || 'null'))
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('token'))

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('role')
    localStorage.removeItem('userId')
    localStorage.removeItem('userName')
    localStorage.removeItem('userEmail')
    setUser(null)
    setToken(null)
  }, [])

  const setSession = useCallback((nextToken, rawUser) => {
    const normalized = normalizeUser(rawUser)
    if (nextToken) {
      localStorage.setItem('token', nextToken)
      setToken(nextToken)
    }
    if (normalized) {
      localStorage.setItem('user', JSON.stringify(normalized))
      localStorage.setItem('role', normalized.role)
      localStorage.setItem('userId', normalized.id)
      localStorage.setItem('userName', normalized.fullName || normalized.name)
      localStorage.setItem('userEmail', normalized.email || '')
      setUser(normalized)
    }
    return normalized
  }, [])

  useEffect(() => {
    const unauthorized = () => logout()
    window.addEventListener('auth:unauthorized', unauthorized)
    return () => window.removeEventListener('auth:unauthorized', unauthorized)
  }, [logout])

  useEffect(() => {
    if (!token || user) return
    let active = true
    getMyAccount()
      .then(profile => {
        if (active && profile) setSession(token, profile)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [token, user, setSession])

  const login = useCallback(async (email, password) => {
    const result = await loginRequest({ email, password })
    return setSession(result.token, result.user)
  }, [setSession])

  const updateUser = useCallback(partial => {
    setUser(current => {
      if (!current) return current
      const next = normalizeUser({ ...current, ...partial })
      localStorage.setItem('user', JSON.stringify(next))
      return next
    })
  }, [])

  const value = useMemo(
    () => ({ user, token, login, setSession, logout, updateUser }),
    [user, token, login, setSession, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth phải được dùng trong AuthProvider')
  return value
}
