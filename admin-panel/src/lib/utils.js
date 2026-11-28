import { useEffect, useMemo, useState } from "react";

export const errMsg = (err, fallback = "Something went wrong") =>
  err?.response?.data?.message ||
  err?.response?.data?.error ||
  (err?.request && !err?.response ? "Cannot reach the server. Check your connection." : null) ||
  err?.message ||
  fallback;

export const fmtDate = (d) => {
  if (!d) return "-";
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? "-" : t.toLocaleDateString();
};

export const norm = (v) => String(v ?? "").toLowerCase();

export function downloadCsv(filename, columns, rows) {
  const esc = (v) => {
    let s = String(v ?? "");
    // neutralise spreadsheet formula injection
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [columns.map((c) => esc(c.label)).join(",")];
  rows.forEach((r) => lines.push(columns.map((c) => esc(c.value(r))).join(",")));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Loads data with loading / error / reload. `fn` is called on mount and on reload(). */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((err) => alive && setState((s) => ({ data: s.data, loading: false, error: errMsg(err) })));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return {
    ...state,
    reload: () => setTick((t) => t + 1),
    setData: (updater) =>
      setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater })),
  };
}

/** Client-side search + filter + sort + pagination. */
export function useTable(rows, { searchText, filterFn, sorters, defaultSort, defaultFilter = "all", pageSize = 15 }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(defaultFilter);
  const [sort, setSort] = useState(defaultSort || { key: null, dir: "asc" });
  const [page, setPage] = useState(1);

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = (rows || []).filter(
      (r) => (!q || searchText(r).toLowerCase().includes(q)) && (!filterFn || filterFn(r, filter))
    );
    const getter = sort.key && sorters?.[sort.key];
    if (getter) {
      out = [...out].sort((a, b) => {
        const x = getter(a),
          y = getter(b);
        const c =
          typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x ?? "").localeCompare(String(y ?? ""), undefined, { sensitivity: "base" });
        return sort.dir === "asc" ? c : -c;
      });
    }
    return out;
  }, [rows, query, filter, sort, searchText, filterFn, sorters]);

  const pages = Math.max(1, Math.ceil(processed.length / pageSize));
  const cur = Math.min(page, pages);
  const pageRows = processed.slice((cur - 1) * pageSize, cur * pageSize);

  return {
    query,
    setQuery: (v) => {
      setQuery(v);
      setPage(1);
    },
    filter,
    setFilter: (v) => {
      setFilter(v);
      setPage(1);
    },
    sort,
    toggleSort: (key) =>
      setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" })),
    page: cur,
    setPage,
    pages,
    pageSize,
    total: processed.length,
    processed,
    pageRows,
  };
}
