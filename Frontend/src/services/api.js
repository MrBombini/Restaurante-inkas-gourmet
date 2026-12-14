import axios from 'axios'

export const TOKEN_KEY = 'auth_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || '/api').trim(),
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
})

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginAttempt = error.config?.url?.includes('/auth/login')

    if (error.response?.status === 401 && !isLoginAttempt) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('user_data')
      localStorage.removeItem('current_shift')
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }

    return Promise.reject(error)
  }
)

export function extractApiError(err) {
  const errors = err?.response?.data?.errors
  const firstValidation = errors && Object.values(errors).flat()[0]
  return (
    firstValidation ||
    err?.response?.data?.message ||
    err?.message ||
    'Error en la solicitud'
  )
}

export default api
