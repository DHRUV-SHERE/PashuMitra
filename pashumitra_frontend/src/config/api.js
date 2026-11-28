import axios from "axios";
import toast from "react-hot-toast";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const LOGIN_PATH = "/login";
const AUTH_KEYS = ["token", "user", "userId"];
// Endpoints where a 401 means "bad credentials", not "session expired".
const PUBLIC_PATH_RE = /\/api\/users\/(login|signup|forgot|reset)|\/api\/(auth|password)|\/health/i;

// ---- Cold-start UX -------------------------------------------------------
export const SLOW_REQUEST_MS = 4000;
export const WAKING_TOAST_ID = "server-waking";
const WAKING_TEXT =
  "Waking up the server… the first request after a quiet period can take up to a minute.";
const HEALTH_RE = /\/health(\?|$|\/)/i;

let slowCount = 0;
let warmedUp = false;

/** Fire-and-forget ping so a sleeping backend starts waking. Once per page load. */
export const warmUpBackend = () => {
  if (warmedUp || typeof fetch !== "function") return;
  warmedUp = true;
  try {
    const p = fetch(`${API_BASE_URL}/api/health`, { method: "GET", mode: "no-cors", keepalive: true, credentials: "omit" });
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch {
    /* ignore */
  }
};
export const __resetWarmUpForTests = () => {
  warmedUp = false;
  slowCount = 0;
};

// Starts a 4s timer; returns a stop() that clears it / dismisses the notice. Health pings are ignored.
export const trackSlowRequest = (url = "") => {
  if (HEALTH_RE.test(String(url))) return () => {};
  let shown = false;
  let done = false;
  const timer = setTimeout(() => {
    if (done) return;
    shown = true;
    slowCount += 1;
    if (slowCount === 1) toast(WAKING_TEXT, { id: WAKING_TOAST_ID, duration: Infinity });
  }, SLOW_REQUEST_MS);
  return () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    if (shown) {
      slowCount = Math.max(0, slowCount - 1);
      if (slowCount === 0) toast.dismiss(WAKING_TOAST_ID);
    }
  };
};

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
  instance.interceptors.request.use((config) => {
    config.__pmStop = trackSlowRequest(`${config.baseURL || ""}${config.url || ""}`);
    return config;
  });
  instance.interceptors.response.use(
    (res) => {
      res.config?.__pmStop?.();
      return res;
    },
    (error) => {
      error?.config?.__pmStop?.();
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
  const stop = trackSlowRequest(url);
  try {
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) handleUnauthorized(url);
    return res;
  } finally {
    stop();
  }
};
