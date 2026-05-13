import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor — attach JWT ──────────────────────────
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('documind_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor — handle 401 ─────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('documind_token')
      localStorage.removeItem('documind_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default apiClient

// ── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => apiClient.post('/auth/register', data),
  login: (data) => apiClient.post('/auth/login', data),
  me: () => apiClient.get('/auth/me'),
}

// ── Files ─────────────────────────────────────────────────────
export const filesAPI = {
  upload: (file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded * 100) / e.total))
        }
      },
    })
  },
  list: () => apiClient.get('/files/'),
  getStatus: (id) => apiClient.get(`/files/${id}/status`),
  getTranscript: (id) => apiClient.get(`/files/${id}/transcript`),
  delete: (id) => apiClient.delete(`/files/${id}`),
  getDetails: (id) => apiClient.get(`/files/${id}`),
}

// ── Summary ───────────────────────────────────────────────────
export const summaryAPI = {
  generate: (fileId) => apiClient.post(`/summary/${fileId}`),
  get: (fileId) => apiClient.get(`/summary/${fileId}`),
}

// ── Search ────────────────────────────────────────────────────
export const searchAPI = {
  /**
   * @param {{ q: string, file_id?: string, file_type?: string, top_k?: number }} params
   */
  search: (params) => apiClient.get('/search/', { params }),
}

// ── Chat Conversations ────────────────────────────────────────
export const chatAPI = {
  listConversations: () => apiClient.get('/chat/conversations'),
  getConversation: (id) => apiClient.get(`/chat/conversations/${id}`),
  deleteConversation: (id) => apiClient.delete(`/chat/conversations/${id}`),

  /**
   * SSE streaming chat
   * @param {object} payload - { message, file_id?, conversation_id? }
   * @param {(chunk: object) => void} onChunk
   * @param {(error: object) => void} onError
   */
  stream: async (payload, onChunk, onError) => {
    const token = localStorage.getItem('documind_token')
    let response
    try {
      response = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      })
    } catch (err) {
      onError?.(err)
      return
    }

    if (!response.ok) {
      onError?.({ message: `Request failed: ${response.status}` })
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() // keep incomplete line

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              onChunk?.(data)
            } catch (_) {
              // ignore malformed JSON
            }
          }
        }
      }
    } catch (err) {
      onError?.(err)
    }
  },
}

// ── Timestamps ────────────────────────────────────────────────
export const timestampsAPI = {
  extract: (fileId) => apiClient.post(`/summary/${fileId}/timestamps`),
  get: (fileId) => apiClient.get(`/summary/${fileId}/timestamps`),
}
