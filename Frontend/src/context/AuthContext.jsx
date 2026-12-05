/* oxlint-disable react/only-export-components */
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { api, errorMessage, isApiUnavailable } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const sessionChanged = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let retry

    async function checkSession() {
      if (sessionChanged.current) return
      try {
        const { data } = await api.get('/auth/me', { signal: controller.signal })
        if (controller.signal.aborted || sessionChanged.current) return
        setUser(data)
        setSessionError('')
      } catch (error) {
        if (controller.signal.aborted || sessionChanged.current) return
        const signedOut = error.response?.status === 401
        setSessionError(signedOut ? '' : errorMessage(error))
        if (isApiUnavailable(error)) retry = setTimeout(checkSession, 10_000)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    checkSession()
    const interceptor = api.interceptors.response.use(response => response, error => {
      if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) setUser(null)
      return Promise.reject(error)
    })
    return () => {
      controller.abort()
      clearTimeout(retry)
      api.interceptors.response.eject(interceptor)
    }
  }, [])

  async function signIn(mode, values) {
    const { data } = await api.post('/auth/' + mode, values)
    sessionChanged.current = true
    setUser(data)
    setSessionError('')
    return data
  }

  async function logout() {
    await api.post('/auth/logout')
    sessionChanged.current = true
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, sessionError, signIn, logout, setUser }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
