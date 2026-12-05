/* oxlint-disable react/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { api, errorMessage } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    let current = true
    api.get('/auth/me')
      .then(({ data }) => { if (current) setUser(data) })
      .catch(error => {
        if (current && error.response?.status !== 401) setSessionError(errorMessage(error))
      })
      .finally(() => { if (current) setLoading(false) })
    const interceptor = api.interceptors.response.use(response => response, error => {
      if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) setUser(null)
      return Promise.reject(error)
    })
    return () => {
      current = false
      api.interceptors.response.eject(interceptor)
    }
  }, [])

  async function signIn(mode, values) {
    const { data } = await api.post('/auth/' + mode, values)
    setUser(data)
    setSessionError('')
    return data
  }

  async function logout() {
    await api.post('/auth/logout')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, sessionError, signIn, logout, setUser }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
