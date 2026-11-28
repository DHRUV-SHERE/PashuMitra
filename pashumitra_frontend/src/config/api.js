import axios from "axios";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const LOGIN_PATH = "/login";
const AUTH_KEYS = ["token", "user", "userId"];
// Endpoints where a 401 means "bad credentials", not "session expired".
const PUBLIC_PATH_RE = /\/api\/users\/(login|signup|forgot|reset)|\/api\/(auth|password)|\/health/i;

export const getToken = () => {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
};

export const clearAuth = () => {
  try {
    AUTH_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
};

export const handleUnauthorized = (url = "") => {
  if (PUBLIC_PATH_RE.test(String(url))) return;
  if (typeof window === "undefined") return;
  const onPublicPage = window.location.pathname === LOGIN_PATH;
  clearAuth();
  if (!onPublicPage) window.location.assign(LOGIN_PATH);
};

export const attachAuth = (config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    if (typeof config.headers.set === "function") {
      if (!config.headers.has("Authorization"))
        config.headers.set("Authorization", `Bearer ${token}`);
    } else if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
};

// Registers token + 401 interceptors on an axios instance (idempotent per instance).
export const installInterceptors = (instance) => {
  if (instance.__pmInstalled) return instance;
  instance.__pmInstalled = true;
  instance.interceptors.request.use(attachAuth);
  instance.interceptors.response.use(
    (res) => res,
    (error) => {
      if (error?.response?.status === 401) {
        handleUnauthorized(error.config?.url);
      }
      return Promise.reject(error);
    }
  );
  return instance;
};

export const api = installInterceptors(axios.create({ baseURL: API_BASE_URL }));

// fetch wrapper: adds Bearer token; never sets Content-Type (caller decides, so FormData works).
export const apiFetch = async (path, options = {}) => {
  const url = /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) handleUnauthorized(url);
  return res;
};
