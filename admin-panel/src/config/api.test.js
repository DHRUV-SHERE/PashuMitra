import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import toast from "react-hot-toast";
import axios, { apiFetch, API_BASE_URL, warmUpBackend, SLOW_MS } from "./api.js"; // importing registers the global axios interceptors

let replace;
beforeEach(() => {
  replace = vi.fn();
  vi.stubGlobal("location", { pathname: "/users", replace });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const ok = (config) => ({ data: {}, status: 200, statusText: "OK", headers: {}, config });
const unauthorized = (config) =>
  Promise.reject(new axios.AxiosError("unauthorized", "ERR_BAD_REQUEST", config, null, { status: 401, data: {}, config, headers: {} }));

describe("admin axios interceptors", () => {
  it("attaches the admin token", async () => {
    localStorage.setItem("adminToken", "adm");
    let auth;
    await axios.get("http://x.test/api/admin/stats", {
      adapter: async (config) => {
        auth = config.headers.Authorization;
        return ok(config);
      },
    });
    expect(auth).toBe("Bearer adm");
  });

  it("sends no Authorization header when logged out", async () => {
    let auth = "unset";
    await axios.get("http://x.test/api/health", {
      adapter: async (config) => {
        auth = config.headers.Authorization;
        return ok(config);
      },
    });
    expect(auth).toBeUndefined();
  });

  it("401 on a normal endpoint clears adminToken and redirects to /login", async () => {
    localStorage.setItem("adminToken", "expired");
    await expect(axios.get("http://x.test/api/admin/stats", { adapter: unauthorized })).rejects.toBeTruthy();
    expect(localStorage.getItem("adminToken")).toBeNull();
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("401 from the admin login endpoint (wrong password) does not log out or redirect", async () => {
    localStorage.setItem("adminToken", "keep");
    await expect(axios.post("http://x.test/api/admin/auth/login", {}, { adapter: unauthorized })).rejects.toBeTruthy();
    expect(localStorage.getItem("adminToken")).toBe("keep");
    expect(replace).not.toHaveBeenCalled();
  });

  it("does not redirect when already on /login", async () => {
    vi.stubGlobal("location", { pathname: "/login", replace });
    localStorage.setItem("adminToken", "x");
    await expect(axios.get("http://x.test/api/admin/stats", { adapter: unauthorized })).rejects.toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("apiFetch", () => {
  it("prefixes base URL, adds Bearer and handles 401", async () => {
    localStorage.setItem("adminToken", "f");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    await apiFetch("/api/admin/stats");
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/admin/stats`);
    expect(opts.headers.get("Authorization")).toBe("Bearer f");
    expect(replace).toHaveBeenCalledWith("/login");
  });
});

describe("cold-start UX", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(toast, "loading").mockReturnValue("server-waking");
    vi.spyOn(toast, "dismiss").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const delayed = (ms, fail) => (config) =>
    new Promise((resolve, reject) =>
      setTimeout(() => (fail ? reject(new axios.AxiosError("boom", "ERR_NETWORK", config)) : resolve(ok(config))), ms)
    );

  it("does not show the notice for fast requests", async () => {
    const p = axios.get("http://x.test/api/a", { adapter: delayed(100) });
    await vi.advanceTimersByTimeAsync(100);
    await p;
    await vi.advanceTimersByTimeAsync(SLOW_MS);
    expect(toast.loading).not.toHaveBeenCalled();
  });

  it("shows one persistent toast for concurrent slow requests and dismisses after the last", async () => {
    const p1 = axios.get("http://x.test/api/a", { adapter: delayed(6000) });
    const p2 = axios.get("http://x.test/api/b", { adapter: delayed(9000, true) }).catch(() => {});
    await vi.advanceTimersByTimeAsync(SLOW_MS + 10);
    expect(toast.loading).toHaveBeenCalledTimes(2);
    expect(toast.loading.mock.calls[0][1].id).toBe("server-waking");
    await vi.advanceTimersByTimeAsync(2000);
    await p1;
    expect(toast.dismiss).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3000);
    await p2;
    expect(toast.dismiss).toHaveBeenCalledWith("server-waking");
  });

  it("ignores health requests", async () => {
    const p = axios.get("http://x.test/api/health", { adapter: delayed(6000) });
    await vi.advanceTimersByTimeAsync(6000);
    await p;
    expect(toast.loading).not.toHaveBeenCalled();
  });

  it("apiFetch shows and dismisses the notice", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise((r) => setTimeout(() => r({ status: 200 }), 5000))));
    const p = apiFetch("/api/x");
    await vi.advanceTimersByTimeAsync(SLOW_MS + 10);
    expect(toast.loading).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    await p;
    expect(toast.dismiss).toHaveBeenCalledWith("server-waking");
  });

  it("warmUpBackend pings /api/health once and swallows errors", async () => {
    const f = vi.fn(() => Promise.reject(new Error("down")));
    vi.stubGlobal("fetch", f);
    warmUpBackend();
    warmUpBackend();
    await vi.advanceTimersByTimeAsync(0);
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/health`);
  });
});
