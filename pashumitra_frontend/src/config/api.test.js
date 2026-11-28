import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";
import {
  API_BASE_URL,
  getToken,
  clearAuth,
  handleUnauthorized,
  attachAuth,
  installInterceptors,
  apiFetch,
} from "./api.js";

let assign;
beforeEach(() => {
  assign = vi.fn();
  vi.stubGlobal("location", { pathname: "/farmer/dashboard", assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("token helpers", () => {
  it("getToken reads localStorage and returns null when empty", () => {
    expect(getToken()).toBeNull();
    localStorage.setItem("token", "abc");
    expect(getToken()).toBe("abc");
  });

  it("clearAuth removes token, user and userId only", () => {
    ["token", "user", "userId", "other"].forEach((k) => localStorage.setItem(k, "x"));
    clearAuth();
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("userId")).toBeNull();
    expect(localStorage.getItem("other")).toBe("x");
  });

  it("API_BASE_URL has no trailing slash", () => {
    expect(API_BASE_URL.endsWith("/")).toBe(false);
  });
});

describe("attachAuth", () => {
  it("adds a Bearer header when a token exists", () => {
    localStorage.setItem("token", "tok");
    const cfg = attachAuth({ headers: {} });
    expect(cfg.headers.Authorization).toBe("Bearer tok");
  });

  it("creates headers when missing, and does not touch requests without a token", () => {
    expect(attachAuth({}).headers).toBeUndefined();
    localStorage.setItem("token", "tok");
    expect(attachAuth({}).headers.Authorization).toBe("Bearer tok");
  });

  it("does not override an explicit Authorization header", () => {
    localStorage.setItem("token", "tok");
    const cfg = attachAuth({ headers: { Authorization: "Bearer other" } });
    expect(cfg.headers.Authorization).toBe("Bearer other");
  });

  it("works with AxiosHeaders (set/has API)", () => {
    localStorage.setItem("token", "tok");
    const headers = new axios.AxiosHeaders();
    const cfg = attachAuth({ headers });
    expect(cfg.headers.get("Authorization")).toBe("Bearer tok");
  });
});

describe("handleUnauthorized", () => {
  it("clears auth and redirects to /login", () => {
    localStorage.setItem("token", "t");
    handleUnauthorized("/api/consultations");
    expect(localStorage.getItem("token")).toBeNull();
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("ignores 401s from login/signup/password endpoints (bad credentials, not expiry)", () => {
    localStorage.setItem("token", "t");
    for (const url of ["/api/users/login", "/api/users/signup/farmer", "/api/users/forgot-password", "/api/users/reset-password", "/api/health"]) {
      handleUnauthorized(url);
    }
    expect(localStorage.getItem("token")).toBe("t");
    expect(assign).not.toHaveBeenCalled();
  });

  it("clears auth but does not redirect when already on /login", () => {
    vi.stubGlobal("location", { pathname: "/login", assign });
    localStorage.setItem("token", "t");
    handleUnauthorized("/api/posts");
    expect(localStorage.getItem("token")).toBeNull();
    expect(assign).not.toHaveBeenCalled();
  });
});

describe("installInterceptors (axios)", () => {
  const makeClient = (adapter) => installInterceptors(axios.create({ baseURL: "http://x.test", adapter }));

  it("injects the token into outgoing requests", async () => {
    localStorage.setItem("token", "jwt-1");
    let seen;
    const client = makeClient(async (config) => {
      seen = config.headers.get("Authorization");
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    });
    await client.get("/api/ping");
    expect(seen).toBe("Bearer jwt-1");
  });

  it("a 401 on a normal endpoint clears the session and redirects", async () => {
    localStorage.setItem("token", "expired");
    const client = makeClient(async (config) => {
      const err = new axios.AxiosError("nope", "ERR_BAD_REQUEST", config, null, { status: 401, data: {}, config, headers: {} });
      return Promise.reject(err);
    });
    await expect(client.get("/api/consultations")).rejects.toBeTruthy();
    expect(localStorage.getItem("token")).toBeNull();
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("a 401 from the login endpoint is passed through without clearing anything", async () => {
    localStorage.setItem("token", "keep");
    const client = makeClient(async (config) =>
      Promise.reject(new axios.AxiosError("bad creds", "ERR_BAD_REQUEST", config, null, { status: 401, data: {}, config, headers: {} }))
    );
    await expect(client.post("/api/users/login", {})).rejects.toBeTruthy();
    expect(localStorage.getItem("token")).toBe("keep");
    expect(assign).not.toHaveBeenCalled();
  });

  it("is idempotent per instance", () => {
    const client = makeClient(async (config) => ({ data: {}, status: 200, statusText: "OK", headers: {}, config }));
    const before = client.interceptors.request.handlers.length;
    installInterceptors(client);
    expect(client.interceptors.request.handlers.length).toBe(before);
  });
});

describe("apiFetch", () => {
  it("prefixes the base URL, adds Bearer, and handles 401", async () => {
    localStorage.setItem("token", "f-tok");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await apiFetch("/api/notifications");
    expect(res.status).toBe(401);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/notifications`);
    expect(opts.headers.get("Authorization")).toBe("Bearer f-tok");
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("leaves absolute URLs alone and does not force a Content-Type", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await apiFetch("https://example.com/x", { method: "POST", body: new FormData() });
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.com/x");
    expect(opts.headers.has("Content-Type")).toBe(false);
  });
});
