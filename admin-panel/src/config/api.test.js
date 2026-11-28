import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios, { apiFetch, API_BASE_URL } from "./api.js"; // importing registers the global axios interceptors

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
