import axios from "axios";
import toast from "react-hot-toast";
import { Download, RefreshCw } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import { useConfirm } from "../lib/confirm-context";
import { downloadCsv, errMsg, fmtDate, norm, useAsync, useTable } from "../lib/utils";
import {
  Badge, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SearchInput, SortTh, StatCard,
  btnDanger, btnSecondary, card, inputCls, thCls,
} from "./ui";

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "approved", label: "Verified" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "not_submitted", label: "Not submitted" },
];

const statusOf = (u) => (u.isVerified || u.verificationStatus === "approved" ? "approved" : u.verificationStatus || "not_submitted");
const STATUS_META = {
  approved: { tone: "green", label: "Verified" },
  pending: { tone: "amber", label: "Pending" },
  rejected: { tone: "red", label: "Rejected" },
  not_submitted: { tone: "gray", label: "Not submitted" },
};

/**
 * Shared list page for Farmers / Doctors / Stores.
 * cfg: { role, profileKey, title, singular, plural, description, nameOf(u), columns:[{label, cell(u,profile), csv(u,profile)}], searchExtra(u,profile) }
 */
export default function UserList({ cfg }) {
  const confirm = useConfirm();
  const { data, loading, error, reload, setData } = useAsync(
    () => axios.get(`${API_BASE_URL}/api/admin/users/${cfg.role}`).then((r) => (Array.isArray(r.data) ? r.data : [])),
    [cfg.role]
  );
  const users = data || [];
  const profileOf = (u) => u[cfg.profileKey] || {};

  const t = useTable(users, {
    searchText: (u) => [cfg.nameOf(u, profileOf(u)), u.email, u.phone, cfg.searchExtra(u, profileOf(u))].map(norm).join(" "),
    filterFn: (u, f) => f === "all" || statusOf(u) === f,
    sorters: {
      name: (u) => norm(cfg.nameOf(u, profileOf(u))),
      joined: (u) => new Date(u.createdAt).getTime() || 0,
      status: (u) => statusOf(u),
    },
    defaultSort: { key: "joined", dir: "desc" },
  });

  const verified = users.filter((u) => statusOf(u) === "approved").length;
  const pending = users.filter((u) => statusOf(u) === "pending").length;

  const handleDelete = async (u) => {
    const name = cfg.nameOf(u, profileOf(u));
    const ok = await confirm({
      title: `Delete ${cfg.singular}?`,
      message: `${name} and their profile and verification records will be permanently deleted. This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/admin/user/${u.id}`);
      setData((prev) => (prev || []).filter((x) => x.id !== u.id));
      toast.success(`${cfg.singular} deleted`);
    } catch (err) {
      toast.error(errMsg(err, `Failed to delete ${cfg.singular}`));
    }
  };

  const exportCsv = () => {
    const cols = [
      { label: "Name", value: (u) => cfg.nameOf(u, profileOf(u)) },
      { label: "Email", value: (u) => u.email },
      { label: "Phone", value: (u) => u.phone },
      ...cfg.columns.map((c) => ({ label: c.label, value: (u) => c.csv(u, profileOf(u)) })),
      { label: "Verification", value: (u) => STATUS_META[statusOf(u)]?.label },
      { label: "Joined", value: (u) => fmtDate(u.createdAt) },
    ];
    downloadCsv(`${cfg.plural.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`, cols, t.processed);
    toast.success(`Exported ${t.processed.length} ${cfg.plural.toLowerCase()}`);
  };

  const colCount = 4 + cfg.columns.length;

  return (
    <div>
      <PageHeader
        title={cfg.title}
        description={cfg.description}
        actions={
          <>
            <button type="button" onClick={reload} className={btnSecondary}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={exportCsv} disabled={!t.processed.length} className={btnSecondary}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
            </button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title={`Total ${cfg.plural.toLowerCase()}`} value={loading && !data ? "-" : users.length} tone="blue" />
        <StatCard title="Verified" value={loading && !data ? "-" : verified} tone="green" />
        <StatCard title="Pending verification" value={loading && !data ? "-" : pending} tone="amber" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={t.query} onChange={t.setQuery} placeholder={`Search by name, email, phone or ${cfg.searchHint}`} label={`Search ${cfg.plural.toLowerCase()}`} />
        <select aria-label="Filter by verification status" value={t.filter} onChange={(e) => t.setFilter(e.target.value)} className={`${inputCls} sm:w-48`}>
          {STATUS_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      <div className={card}>
        {error ? (
          <ErrorState message={`Could not load ${cfg.plural.toLowerCase()}. ${error}`} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingState label={`Loading ${cfg.plural.toLowerCase()}...`} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">{cfg.title}</caption>
                <thead className="bg-gray-50">
                  <tr>
                    <SortTh label="Name" sortKey="name" sort={t.sort} onSort={t.toggleSort} />
                    <th scope="col" className={thCls}>Contact</th>
                    {cfg.columns.map((c) => (
                      <th key={c.label} scope="col" className={thCls}>{c.label}</th>
                    ))}
                    <SortTh label="Verification" sortKey="status" sort={t.sort} onSort={t.toggleSort} />
                    <SortTh label="Joined" sortKey="joined" sort={t.sort} onSort={t.toggleSort} />
                    <th scope="col" className={thCls}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {t.pageRows.length === 0 && (
                    <tr>
                      <td colSpan={colCount} className="p-0">
                        <EmptyState>{users.length ? `No ${cfg.plural.toLowerCase()} match your search or filter.` : `No ${cfg.plural.toLowerCase()} yet.`}</EmptyState>
                      </td>
                    </tr>
                  )}
                  {t.pageRows.map((u) => {
                    const p = profileOf(u);
                    const meta = STATUS_META[statusOf(u)] || STATUS_META.not_submitted;
                    return (
                      <tr key={u.id} className="border-b border-gray-100 transition-colors hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{cfg.nameOf(u, p)}</div>
                          <div className="text-xs text-gray-500">{u.email}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{u.phone || "-"}</td>
                        {cfg.columns.map((c) => (
                          <td key={c.label} className="px-4 py-3 text-gray-600">{c.cell(u, p)}</td>
                        ))}
                        <td className="px-4 py-3"><Badge tone={meta.tone}>{meta.label}</Badge></td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(u.createdAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <button type="button" onClick={() => handleDelete(u)} className={btnDanger} aria-label={`Delete ${cfg.nameOf(u, p)}`}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={t.page} pages={t.pages} total={t.total} pageSize={t.pageSize} onPage={t.setPage} />
          </>
        )}
      </div>
    </div>
  );
}
