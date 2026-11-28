import { useState } from "react";
import axios from "axios";
import { Eye, Clock, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import VerificationDetailsModal from "./VerificationDetailModel";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SearchInput, SortTh, StatCard, btnSecondary, card, inputCls, thCls } from "../components/ui";
import { fmtDate, norm, useAsync, useTable } from "../lib/utils";

const TONE = { pending: "amber", approved: "green", rejected: "red" };
const ICON = { pending: Clock, approved: CheckCircle, rejected: XCircle };
const FILTERS = [
  { value: "all", label: "All requests" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];
const nameOf = (v) => v.fullName || v.storeName || v.user?.email || "N/A";

const VerificationsPage = () => {
  const { data, loading, error, reload, setData } = useAsync(
    () => axios.get(`${API_BASE_URL}/api/admin/verification`).then((r) => (Array.isArray(r.data) ? r.data : [])),
    []
  );
  const [selected, setSelected] = useState(null);
  const list = data || [];

  const t = useTable(list, {
    searchText: (v) => [nameOf(v), v.user?.email, v.user?.phone, v.user?.role].map(norm).join(" "),
    filterFn: (v, f) => f === "all" || v.verificationStatus === f,
    sorters: {
      name: (v) => norm(nameOf(v)),
      role: (v) => norm(v.user?.role),
      submitted: (v) => new Date(v.createdAt).getTime() || 0,
      status: (v) => v.verificationStatus || "",
    },
    defaultSort: { key: "submitted", dir: "desc" },
  });

  const count = (s) => list.filter((v) => v.verificationStatus === s).length;

  return (
    <div>
      <PageHeader
        title="Verifications"
        description="Review and approve user verification requests."
        actions={
          <button type="button" onClick={reload} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Pending" value={loading && !data ? "-" : count("pending")} icon={Clock} tone="amber" />
        <StatCard title="Approved" value={loading && !data ? "-" : count("approved")} icon={CheckCircle} tone="green" />
        <StatCard title="Rejected" value={loading && !data ? "-" : count("rejected")} icon={XCircle} tone="gray" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={t.query} onChange={t.setQuery} placeholder="Search by name, email, phone or role" label="Search verifications" />
        <select aria-label="Filter by status" value={t.filter} onChange={(e) => t.setFilter(e.target.value)} className={`${inputCls} sm:w-44`}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      <div className={card}>
        {error ? (
          <ErrorState message={`Could not load verifications. ${error}`} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingState label="Loading verifications..." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Verification requests</caption>
                <thead className="bg-gray-50">
                  <tr>
                    <SortTh label="User" sortKey="name" sort={t.sort} onSort={t.toggleSort} />
                    <SortTh label="Role" sortKey="role" sort={t.sort} onSort={t.toggleSort} />
                    <th scope="col" className={thCls}>Phone</th>
                    <th scope="col" className={thCls}>Document</th>
                    <SortTh label="Submitted" sortKey="submitted" sort={t.sort} onSort={t.toggleSort} />
                    <SortTh label="Status" sortKey="status" sort={t.sort} onSort={t.toggleSort} />
                    <th scope="col" className={thCls}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {t.pageRows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-0">
                        <EmptyState>{list.length ? "No requests match your search or filter." : "No verification requests yet."}</EmptyState>
                      </td>
                    </tr>
                  )}
                  {t.pageRows.map((v) => {
                    const Icon = ICON[v.verificationStatus] || Clock;
                    return (
                      <tr key={v._id} className="border-b border-gray-100 transition-colors hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{nameOf(v)}</div>
                          <div className="text-xs text-gray-500">{v.user?.email}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{v.user?.role || "-"}</td>
                        <td className="px-4 py-3 text-gray-600">{v.user?.phone || "-"}</td>
                        <td className="px-4 py-3 text-gray-600">{v.verificationDocument ? "Attached" : "None"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(v.createdAt)}</td>
                        <td className="px-4 py-3">
                          <Badge tone={TONE[v.verificationStatus] || "gray"}>
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {String(v.verificationStatus || "unknown").replace(/^./, (c) => c.toUpperCase())}
                          </Badge>
                          {v.verificationStatus === "rejected" && (v.rejectionReason || v.reviewedAt) && (
                            <div className="mt-1 max-w-[16rem] text-xs text-gray-500">
                              {v.rejectionReason}{v.reviewedAt ? ` (${fmtDate(v.reviewedAt)})` : ""}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelected(v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                            aria-label={`Review ${nameOf(v)}`}
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" /> Review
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

      <VerificationDetailsModal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        verification={selected}
        onStatusChange={(updated) => {
          if (updated?._id) {
            setData((prev) => (prev || []).map((v) => (v._id === updated._id ? { ...v, ...updated, user: v.user } : v)));
          }
          reload();
        }}
      />
    </div>
  );
};

export default VerificationsPage;
