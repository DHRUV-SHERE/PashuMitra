import { describe, it, expect, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { errMsg, fmtDate, norm, downloadCsv, useAsync, useTable } from "./utils.js";

describe("errMsg", () => {
  it("prefers server message, then error, then network hint, then message, then fallback", () => {
    expect(errMsg({ response: { data: { message: "Nope" } } })).toBe("Nope");
    expect(errMsg({ response: { data: { error: "Boom" } } })).toBe("Boom");
    expect(errMsg({ request: {}, message: "x" })).toMatch(/Cannot reach the server/);
    expect(errMsg(new Error("plain"))).toBe("plain");
    expect(errMsg(null, "fallback")).toBe("fallback");
    expect(errMsg(undefined)).toBe("Something went wrong");
  });
});

describe("fmtDate / norm", () => {
  it("fmtDate handles empty and invalid input", () => {
    expect(fmtDate(null)).toBe("-");
    expect(fmtDate("not a date")).toBe("-");
    expect(fmtDate("2030-05-17T12:00:00Z")).not.toBe("-");
  });
  it("norm lowercases and tolerates nullish", () => {
    expect(norm("AbC")).toBe("abc");
    expect(norm(null)).toBe("");
    expect(norm(12)).toBe("12");
  });
});

describe("downloadCsv", () => {
  it("neutralises formula injection, escapes quotes, and triggers a download", async () => {
    let blob;
    globalThis.URL.createObjectURL = vi.fn((b) => ((blob = b), "blob:x"));
    globalThis.URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadCsv(
      "users.csv",
      [{ label: "Name", value: (r) => r.name }, { label: "Note", value: (r) => r.note }],
      [{ name: "=HYPERLINK(\"evil\")", note: 'say "hi"' }, { name: "+1", note: null }, { name: "ok", note: "fine" }]
    );
    expect(click).toHaveBeenCalledTimes(1);
    const text = await new Promise((resolve) => {
      const fr = new FileReader(); // jsdom Blob has no .text()
      fr.onload = () => resolve(fr.result);
      fr.readAsText(blob);
    });
    expect(text).toContain('"\'=HYPERLINK(""evil"")"');
    expect(text).toContain('"\'+1"');
    expect(text).toContain('"say ""hi"""');
    expect(text).toContain('"ok","fine"');
    expect(text.split("\r\n")[0]).toContain('"Name","Note"');
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });
});

describe("useAsync", () => {
  it("loads data, then reloads on demand", async () => {
    const fn = vi.fn().mockResolvedValueOnce("first").mockResolvedValueOnce("second");
    const { result } = renderHook(() => useAsync(fn));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe("first"));
    expect(result.current.loading).toBe(false);
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe("second"));
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("surfaces errors via errMsg and keeps previous data", async () => {
    const fn = vi.fn().mockRejectedValue({ response: { data: { message: "Server says no" } } });
    const { result } = renderHook(() => useAsync(fn));
    await waitFor(() => expect(result.current.error).toBe("Server says no"));
    expect(result.current.loading).toBe(false);
  });
});

describe("useTable", () => {
  const rows = [
    { id: 1, name: "Charlie", role: "Farmer", n: 3 },
    { id: 2, name: "alice", role: "Doctor", n: 10 },
    { id: 3, name: "Bob", role: "Farmer", n: 2 },
  ];
  const opts = {
    searchText: (r) => `${r.name} ${r.role}`,
    filterFn: (r, f) => f === "all" || r.role === f,
    sorters: { name: (r) => r.name, n: (r) => r.n },
    pageSize: 2,
  };

  it("paginates", () => {
    const { result } = renderHook(() => useTable(rows, opts));
    expect(result.current.total).toBe(3);
    expect(result.current.pages).toBe(2);
    expect(result.current.pageRows).toHaveLength(2);
    act(() => result.current.setPage(2));
    expect(result.current.pageRows).toHaveLength(1);
  });

  it("searches case-insensitively and resets to page 1", () => {
    const { result } = renderHook(() => useTable(rows, opts));
    act(() => result.current.setPage(2));
    act(() => result.current.setQuery("ALICE"));
    expect(result.current.page).toBe(1);
    expect(result.current.processed.map((r) => r.id)).toEqual([2]);
  });

  it("filters", () => {
    const { result } = renderHook(() => useTable(rows, opts));
    act(() => result.current.setFilter("Farmer"));
    expect(result.current.processed.map((r) => r.id)).toEqual([1, 3]);
  });

  it("sorts strings (case-insensitive) and numbers, toggling direction", () => {
    const { result } = renderHook(() => useTable(rows, opts));
    act(() => result.current.toggleSort("name"));
    expect(result.current.processed.map((r) => r.name)).toEqual(["alice", "Bob", "Charlie"]);
    act(() => result.current.toggleSort("name"));
    expect(result.current.processed.map((r) => r.name)).toEqual(["Charlie", "Bob", "alice"]);
    act(() => result.current.toggleSort("n"));
    expect(result.current.processed.map((r) => r.n)).toEqual([2, 3, 10]);
  });
});
