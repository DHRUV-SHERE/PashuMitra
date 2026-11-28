import axios from "axios"
import toast from "react-hot-toast"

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

/* ------------------------- Cold-start (sleeping backend) ------------------------ */
export const SLOW_MS = 4000
const WAKING_ID = "server-waking"
const WAKING_MSG = "Waking up the server… the first request after a quiet period can take up to a minute."

let slowCount = 0
const isHealthUrl = (url = "") => /\/api\/health(\?|$)/.test(url)

// Returns a stop() function. If the request is still pending after SLOW_MS the
// shared toast is shown; the counter keeps one toast for concurrent slow requests.
function watchSlow(url) {
  if (isHealthUrl(url)) return () => {}
  let shown = false
  let done = false
  const timer = setTimeout(() => {
    if (done) return
    shown = true
    slowCount += 1
    toast.loading(WAKING_MSG, { id: WAKING_ID, duration: Infinity })
  }, SLOW_MS)
  return () => {
    if (done) return
    done = true
    clearTimeout(timer)
    if (shown) {
      slowCount = Math.max(0, slowCount - 1)
      if (slowCount === 0) toast.dismiss(WAKING_ID)
    }
  }
}

let warmed = false
export function warmUpBackend() {
  if (warmed) return
  warmed = true
  try {
    fetch(`${API_BASE_URL}/api/health`, { cache: "no-store" }).catch(() => {})
  } catch {
    /* ignore */
  }
}

// Global axios: attach JWT and handle expiry
axios.interceptors.request.use((config) => {
  const token = getToken()
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  const stop = watchSlow(`${config.baseURL || ""}${config.url || ""}`)
  config.__stopSlow = stop
  return config
})

axios.interceptors.response.use(
  (res) => {
    res.config?.__stopSlow?.()
    return res
  },
  (error) => {
    error?.config?.__stopSlow?.()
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
  const stop = watchSlow(url)
  let res
  try {
    res = await fetch(url, { ...options, headers })
  } finally {
    stop()
  }
  if (res.status === 401 && !isLoginUrl(url)) handleUnauthorized()
  return res
}

export default axios
