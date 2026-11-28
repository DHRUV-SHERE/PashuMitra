import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Download, FileText, BarChart3, Package, Users, IndianRupee, RefreshCw } from "lucide-react";
import { API_BASE_URL, apiFetch } from "../config/api";
import { Badge, EmptyState, ErrorState, Field, LoadingState, PageHeader, SearchInput, StatCard, btnSecondary, card, inputCls, thCls } from "../components/ui";
import { errMsg, fmtDate, norm } from "../lib/utils";

const API_BASE = `${API_BASE_URL}/api/admin/orders`;
const STATUS_TONE = { pending: "amber", approved: "blue", completed: "green", rejected: "red", cancelled: "gray", transferred: "gray" };

async function readJson(res) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body.message || `Request failed (${res.status})`);
  return body;
}

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({});
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ type: "all", status: "", startDate: "", endDate: "", page: 1, limit: 20 });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => v !== "" && params.set(k, v));
      const [list, st] = await Promise.all([
        apiFetch(`${API_BASE}/orders?${params}`).then(readJson),
        apiFetch(`${API_BASE}/stats`).then(readJson).catch(() => null),
      ]);
      setOrders(list.data.orders || []);
      setPagination(list.data.pagination || {});
      if (st) setStats(st.data || {});
    } catch (err) {
      setError(errMsg(err, "Could not load orders"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key, value) => setFilters((p) => ({ ...p, [key]: value, ...(key !== "page" && { page: 1 }) }));

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const params = new URLSearchParams({ type: filters.type, status: filters.status, startDate: filters.startDate, endDate: filters.endDate });
      const response = await apiFetch(`${API_BASE}/export/${format}?${params}`);
      if (!response.ok) throw new Error(`Export failed (${response.status})`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `medicine-orders-${new Date().toISOString().split("T")[0]}.${format === "excel" ? "xlsx" : "pdf"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    } catch (err) {
      toast.error(errMsg(err, "Export failed"));
    } finally {
      setExporting(null);
    }
  };

  const q = query.trim().toLowerCase();
  const visible = q
    ? orders.filter((o) =>
        [o.id, o.medicineDetails?.name, o.medicineDetails?.manufacturer, o.farmerName, o.farmerDetails?.email, o.farmerId?.email, o.storeDetails?.email, o.storeId?.email]
          .map(norm)
          .join(" ")
          .includes(q)
      )
    : orders;

  return (
    <div>
      <PageHeader
        title="Medicine orders"
        description="Monitor community and regular medicine orders."
        actions={
          <>
            <button type="button" onClick={load} className={btnSecondary}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={() => handleExport("pdf")} disabled={!!exporting} className={btnSecondary}>
              <FileText className="h-4 w-4" aria-hidden="true" /> {exporting === "pdf" ? "Exporting..." : "Export PDF"}
            </button>
            <button type="button" onClick={() => handleExport("excel")} disabled={!!exporting} className={btnSecondary}>
              <Download className="h-4 w-4" aria-hidden="true" /> {exporting === "excel" ? "Exporting..." : "Export Excel"}
            </button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total orders" value={stats.overall?.totalOrders ?? 0} icon={BarChart3} />
        <StatCard title="Community orders" value={stats.community?.total ?? 0} icon={Package} tone="green" />
        <StatCard title="Regular orders" value={stats.regular?.total ?? 0} icon={Users} />
        <StatCard title="Total revenue" value={`₹${stats.overall?.totalRevenue ?? 0}`} icon={IndianRupee} tone="green" />
      </div>

      <div className={`${card} mb-6 p-5`}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="f-type" label="Order type">
            <select id="f-type" value={filters.type} onChange={(e) => setFilter("type", e.target.value)} className={inputCls}>
              <option value="all">All orders</option>
              <option value="community">Community only</option>
              <option value="regular">Regular only</option>
            </select>
          </Field>
          <Field id="f-status" label="Status">
            <select id="f-status" value={filters.status} onChange={(e) => setFilter("status", e.target.value)} className={inputCls}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <Field id="f-start" label="Start date">
            <input id="f-start" type="date" value={filters.startDate} onChange={(e) => setFilter("startDate", e.target.value)} className={inputCls} />
          </Field>
          <Field id="f-end" label="End date">
            <input id="f-end" type="date" value={filters.endDate} onChange={(e) => setFilter("endDate", e.target.value)} className={inputCls} />
          </Field>
        </div>
      </div>

      <div className="mb-4">
        <SearchInput value={query} onChange={setQuery} placeholder="Search this page by medicine, farmer, store or order ID" label="Search orders" />
      </div>

      <div className={card}>
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : loading ? (
          <LoadingState label="Loading orders..." />
        ) : visible.length === 0 ? (
          <EmptyState>{orders.length ? "No orders on this page match your search." : "No orders match your filters."}</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Medicine orders</caption>
              <thead className="bg-gray-50">
                <tr>
                  {["Order ID", "Type", "Medicine", "Farmer", "Store", "Qty", "Price", "Status", "Date"].map((h) => (
                    <th key={h} scope="col" className={thCls}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3"><code className="font-mono text-xs text-gray-600" title={o.id}>{String(o.id).slice(-8)}</code></td>
                    <td className="px-4 py-3"><Badge tone={o.orderType === "community" ? "blue" : "gray"}>{o.orderType}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{o.medicineDetails?.name}</div>
                      <div className="text-xs text-gray-500">{o.medicineDetails?.manufacturer}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{o.farmerName || o.farmerDetails?.name || "-"}</div>
                      <div className="text-xs text-gray-500">{o.farmerDetails?.email || o.farmerId?.email}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{o.storeDetails?.email || o.storeId?.email || "-"}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{o.quantityRequested}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{o.medicineDetails?.price}</td>
                    <td className="px-4 py-3"><span className="capitalize"><Badge tone={STATUS_TONE[o.status] || "gray"}>{o.status}</Badge></span></td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!error && !loading && pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 border-t border-gray-200 px-4 py-3 text-sm text-gray-600">
            <button type="button" onClick={() => setFilter("page", pagination.currentPage - 1)} disabled={pagination.currentPage <= 1} className={btnSecondary}>Previous</button>
            <span>Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalOrders} orders)</span>
            <button type="button" onClick={() => setFilter("page", pagination.currentPage + 1)} disabled={pagination.currentPage >= pagination.totalPages} className={btnSecondary}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOrders;
