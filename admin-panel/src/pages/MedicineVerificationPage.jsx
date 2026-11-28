import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Package, Building, CheckCircle, Clock, Eye, Trash2, RefreshCw } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import Modal from "../components/Modal";
import { useConfirm } from "../lib/confirm-context";
import { errMsg, fmtDate, norm, useAsync, useTable } from "../lib/utils";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SearchInput, SortTh, StatCard, btnPrimary, btnSecondary, card, thCls } from "../components/ui";

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "all", label: "All" },
];

const Detail = ({ label, children }) =>
  children ? (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-900">{children}</dd>
    </div>
  ) : null;

export default function AdminMedicineVerification() {
  const confirm = useConfirm();
  const { data, loading, error, reload, setData } = useAsync(
    () => axios.get(`${API_BASE_URL}/api/admin/communitymedicines`).then((r) => r.data?.data || []),
    []
  );
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const medicines = data || [];

  const t = useTable(medicines, {
    searchText: (m) => [m.medicineName, m.organizationName, m.manufacturer, m.category, m.storeDetails?.storeName].map(norm).join(" "),
    filterFn: (m, f) => (f === "pending" ? !m.verifiedByAdmin : f === "verified" ? !!m.verifiedByAdmin : true),
    sorters: {
      name: (m) => norm(m.medicineName),
      org: (m) => norm(m.organizationName),
      quantity: (m) => Number(m.quantity) || 0,
      date: (m) => new Date(m.createdAt).getTime() || 0,
    },
    defaultSort: { key: "date", dir: "desc" },
    defaultFilter: "pending",
  });
  const verify = async (m) => {
    setBusyId(m._id);
    try {
      await axios.patch(`${API_BASE_URL}/api/admin/communitymedicines/${m._id}/verify`);
      setData((prev) => (prev || []).map((x) => (x._id === m._id ? { ...x, verifiedByAdmin: true } : x)));
      setSelected(null);
      toast.success("Medicine verified");
    } catch (err) {
      toast.error(errMsg(err, "Failed to verify medicine"));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (m) => {
    const ok = await confirm({
      title: "Delete medicine?",
      message: `${m.medicineName} will be permanently deleted. This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setBusyId(m._id);
    try {
      await axios.delete(`${API_BASE_URL}/api/admin/communitymedicines/${m._id}`);
      setData((prev) => (prev || []).filter((x) => x._id !== m._id));
      setSelected(null);
      toast.success("Medicine deleted");
    } catch (err) {
      toast.error(errMsg(err, "Failed to delete medicine"));
    } finally {
      setBusyId(null);
    }
  };

  const status = (m) =>
    m.verifiedByAdmin ? (
      <Badge tone="green"><CheckCircle className="h-3.5 w-3.5" aria-hidden="true" /> Verified</Badge>
    ) : (
      <Badge tone="amber"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> Pending</Badge>
    );

  const pending = medicines.filter((m) => !m.verifiedByAdmin).length;
  const s = selected;

  return (
    <div>
      <PageHeader
        title="Medicine verifications"
        description="Review community medicine donations before they are shown to farmers."
        actions={
          <button type="button" onClick={reload} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Pending" value={data ? pending : "-"} icon={Clock} tone="amber" />
        <StatCard title="Verified" value={data ? medicines.length - pending : "-"} icon={CheckCircle} tone="green" />
        <StatCard title="Total" value={data ? medicines.length : "-"} icon={Package} />
        <StatCard title="Organizations" value={data ? new Set(medicines.map((m) => m.organizationName)).size : "-"} icon={Building} tone="gray" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="group" aria-label="Filter by status" className="inline-flex rounded-lg bg-gray-100 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={t.filter === tab.value}
              onClick={() => t.setFilter(tab.value)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium ${t.filter === tab.value ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <SearchInput value={t.query} onChange={t.setQuery} placeholder="Search medicine, organization or store" label="Search medicines" />
      </div>

      <div className={card}>
        {error ? (
          <ErrorState message={`Could not load medicines. ${error}`} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingState label="Loading medicines..." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Community medicines</caption>
                <thead className="bg-gray-50">
                  <tr>
                    <SortTh label="Medicine" sortKey="name" sort={t.sort} onSort={t.toggleSort} />
                    <SortTh label="Organization" sortKey="org" sort={t.sort} onSort={t.toggleSort} />
                    <SortTh label="Quantity" sortKey="quantity" sort={t.sort} onSort={t.toggleSort} />
                    <th scope="col" className={thCls}>Status</th>
                    <SortTh label="Submitted" sortKey="date" sort={t.sort} onSort={t.toggleSort} />
                    <th scope="col" className={thCls}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {t.pageRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-0">
                        <EmptyState>{t.filter === "pending" && !t.query ? "No medicines are waiting for verification." : "No medicines match your search or filter."}</EmptyState>
                      </td>
                    </tr>
                  )}
                  {t.pageRows.map((m) => (
                    <tr key={m._id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{m.medicineName}</div>
                        <div className="text-xs text-gray-500">{[m.manufacturer, m.category].filter(Boolean).join(" - ")}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-gray-900">{m.organizationName}</div>
                        <div className="text-xs text-gray-500">{m.storeDetails?.storeName || m.contactNumber}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-gray-900">{m.quantity} units</div>
                        {m.expiryDate && <div className="text-xs text-gray-500">Expires {fmtDate(m.expiryDate)}</div>}
                      </td>
                      <td className="px-4 py-3">{status(m)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(m.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setSelected(m)} aria-label={`View ${m.medicineName}`} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50">
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {!m.verifiedByAdmin && (
                            <button type="button" onClick={() => verify(m)} disabled={busyId === m._id} aria-label={`Verify ${m.medicineName}`} className="rounded-lg p-2 text-green-700 hover:bg-green-50">
                              <CheckCircle className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          <button type="button" onClick={() => remove(m)} disabled={busyId === m._id} aria-label={`Delete ${m.medicineName}`} className="rounded-lg p-2 text-red-700 hover:bg-red-50">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={t.page} pages={t.pages} total={t.total} pageSize={t.pageSize} onPage={t.setPage} />
          </>
        )}
      </div>

      <Modal open={!!s} onClose={() => setSelected(null)} size="md" title={s?.medicineName || "Medicine"} description={s ? `Submitted ${fmtDate(s.createdAt)}` : undefined}>
        {s && (
          <>
            <div className="mb-4">{status(s)}</div>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Detail label="Manufacturer">{s.manufacturer}</Detail>
              <Detail label="Category">{s.category}</Detail>
              <Detail label="Composition">{s.composition}</Detail>
              <Detail label="Batch number">{s.batchNumber}</Detail>
              <Detail label="Quantity">{s.quantity != null ? `${s.quantity} units` : ""}</Detail>
              <Detail label="Expiry date">{s.expiryDate ? fmtDate(s.expiryDate) : ""}</Detail>
              <Detail label="Distribution limit">{s.distributionLimit != null ? `${s.distributionLimit} per farmer` : ""}</Detail>
              <Detail label="Pricing">{s.isFree ? "Free" : "Paid service"}</Detail>
              <Detail label="Organization">{s.organizationName}</Detail>
              <Detail label="Contact person">{s.contactPerson}</Detail>
              <Detail label="Contact number">{s.contactNumber}</Detail>
              <Detail label="Email">{s.email}</Detail>
              <Detail label="Store">{s.storeDetails ? `${s.storeDetails.storeName} (${s.storeDetails.ownerName}), ${s.storeDetails.city}, ${s.storeDetails.state}` : ""}</Detail>
            </dl>
            {s.description && <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{s.description}</p>}
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-200 pt-4">
              <button type="button" onClick={() => remove(s)} className="rounded-lg border border-red-600 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">Delete</button>
              {!s.verifiedByAdmin && (
                <button type="button" onClick={() => verify(s)} disabled={busyId === s._id} className={btnPrimary}>Verify medicine</button>
              )}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
