import axios from "axios"

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "")

const TOKEN_KEY = "adminToken"
const LOGIN_PATH = "/login"

const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

const handleUnauthorized = () => {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
  if (window.location.pathname !== LOGIN_PATH) {
    window.location.replace(LOGIN_PATH)
  }
}

const isLoginUrl = (url = "") => /\/api\/admin\/auth\/login(\?|$)/.test(url)

// Global axios: attach JWT and handle expiry
axios.interceptors.request.use((config) => {
  const token = getToken()
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axios.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error?.response?.status === 401 && !isLoginUrl(error.config?.url)) {
      handleUnauthorized()
    }
    return Promise.reject(error)
  }
)

// fetch wrapper with the same behaviour
export async function apiFetch(path, options = {}) {
  const url = /^https?:\/\//.test(path) ? path : `${API_BASE_URL}${path}`
  const headers = new Headers(options.headers || {})
  const token = getToken()
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`)
  }
  const res = await fetch(url, { ...options, headers })
  if (res.status === 401 && !isLoginUrl(url)) handleUnauthorized()
  return res
}

export default axios
