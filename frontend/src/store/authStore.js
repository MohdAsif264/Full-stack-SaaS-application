import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authAPI } from '../api/client'

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true })
        try {
          const res = await authAPI.login({ email, password })
          const { access_token, user } = res.data
          localStorage.setItem('documind_token', access_token)
          set({ user, token: access_token, isAuthenticated: true, isLoading: false })
          return { success: true }
        } catch (err) {
          set({ isLoading: false })
          return { success: false, error: err.response?.data?.detail || 'Login failed' }
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true })
        try {
          const res = await authAPI.register({ name, email, password })
          const { access_token, user } = res.data
          localStorage.setItem('documind_token', access_token)
          set({ user, token: access_token, isAuthenticated: true, isLoading: false })
          return { success: true }
        } catch (err) {
          set({ isLoading: false })
          return { success: false, error: err.response?.data?.detail || 'Registration failed' }
        }
      },

      logout: () => {
        localStorage.removeItem('documind_token')
        set({ user: null, token: null, isAuthenticated: false })
      },

      refreshUser: async () => {
        try {
          const res = await authAPI.me()
          set({ user: res.data })
        } catch {
          get().logout()
        }
      },
    }),
    {
      name: 'documind_auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

export default useAuthStore
