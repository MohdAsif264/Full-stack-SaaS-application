import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'

/**
 * useAuth — wrapper around Zustand auth store with navigation helpers
 */
export function useAuth() {
  const navigate = useNavigate()
  const {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    clearError,
  } = useAuthStore()

  const handleLogin = useCallback(
    async (credentials) => {
      const success = await login(credentials)
      if (success) navigate('/dashboard')
      return success
    },
    [login, navigate]
  )

  const handleRegister = useCallback(
    async (data) => {
      const success = await register(data)
      if (success) navigate('/dashboard')
      return success
    },
    [register, navigate]
  )

  const handleLogout = useCallback(() => {
    logout()
    navigate('/login')
  }, [logout, navigate])

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    clearError,
  }
}
