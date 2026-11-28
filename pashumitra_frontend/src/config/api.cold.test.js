import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";

vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.dismiss = vi.fn();
  return { default: toast };
});

import toast from "react-hot-toast";
import {
  API_BASE_URL,
  installInterceptors,
  apiFetch,
  warmUpBackend,
  trackSlowRequest,
  SLOW_REQUEST_MS,
  WAKING_TOAST_ID,
  __resetWarmUpForTests,
} from "./api.js";

beforeEach(() => {
  vi.useFakeTimers();
  toast.mockClear();
  toast.dismiss.mockClear();
  __resetWarmUpForTests();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("warmUpBackend", () => {
  it("pings /api/health once per page load and swallows errors", async () => {
    const fetchMock = vi.fn(() => Promise.reject(new Error("offline")));
    vi.stubGlobal("fetch", fetchMock);
    warmUpBackend();
    warmUpBackend();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/health`);
    expect(fetchMock.mock.calls[0][1].keepalive).toBe(true);
    await Promise.resolve();
  });
});

describe("slow request notice", () => {
  it("shows no toast for fast requests", () => {
    const stop = trackSlowRequest("/api/x");
    vi.advanceTimersByTime(SLOW_REQUEST_MS - 1);
    stop();
    vi.advanceTimersByTime(10000);
    expect(toast).not.toHaveBeenCalled();
    expect(toast.dismiss).not.toHaveBeenCalled();
  });

  it("shows one persistent toast for concurrent slow requests and dismisses after the last", () => {
    const a = trackSlowRequest("/api/a");
    const b = trackSlowRequest("/api/b");
    vi.advanceTimersByTime(SLOW_REQUEST_MS);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast.mock.calls[0][1]).toMatchObject({ id: WAKING_TOAST_ID, duration: Infinity });
    a();
    expect(toast.dismiss).not.toHaveBeenCalled();
    b();
    expect(toast.dismiss).toHaveBeenCalledWith(WAKING_TOAST_ID);
  });

  it("ignores health pings", () => {
    trackSlowRequest("https://x.test/api/health");
    vi.advanceTimersByTime(SLOW_REQUEST_MS * 2);
    expect(toast).not.toHaveBeenCalled();
  });

  it("axios: toast appears when slow and is dismissed on success and on failure", async () => {
    let release;
    const client = installInterceptors(
      axios.create({
        baseURL: "http://x.test",
        adapter: (config) => new Promise((res, rej) => { release = (ok) => (ok ? res({ data: {}, status: 200, statusText: "OK", headers: {}, config }) : rej(new axios.AxiosError("boom", "ERR_NETWORK", config))); }),
      })
    );
    const p1 = client.get("/api/slow");
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS);
    expect(toast).toHaveBeenCalledTimes(1);
    release(true);
    await p1;
    expect(toast.dismiss).toHaveBeenCalledTimes(1);

    const p2 = client.get("/api/slow2");
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS);
    expect(toast).toHaveBeenCalledTimes(2);
    release(false);
    await expect(p2).rejects.toBeTruthy();
    expect(toast.dismiss).toHaveBeenCalledTimes(2);
  });

  it("apiFetch: toast when slow, dismissed on completion", async () => {
    let done;
    vi.stubGlobal("fetch", () => new Promise((res) => { done = () => res(new Response("{}", { status: 200 })); }));
    const p = apiFetch("/api/slow");
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS);
    expect(toast).toHaveBeenCalledTimes(1);
    done();
    await p;
    expect(toast.dismiss).toHaveBeenCalledWith(WAKING_TOAST_ID);
  });
});
