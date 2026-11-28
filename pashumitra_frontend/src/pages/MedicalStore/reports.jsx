import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { BarChart3, CheckCircle, XCircle, IndianRupee, Percent, ShoppingCart, Download, RefreshCw, Users } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import {
  PageHeader, Panel, StatCard, StatusBadge, EmptyState, LoadingState, ErrorState, SegmentedTabs,
  secondaryBtn,
} from "../../components/MedicalStore/StoreUI";
import { downloadCsv } from "../../components/MedicalStore/storeUtils";

const RANGES = [
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
];
const DAY = 86400000;
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const pad2 = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const monthKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
const statusToneOf = (s) => ({ completed: "green", approved: "green", accepted: "green", pending: "amber", rejected: "red", cancelled: "gray", transferred: "blue" }[s] || "gray");

function normalize(list, type) {
  return (list || []).map((o) => {
    const date = new Date(o.requestDate || o.createdAt);
    const fid = o.farmerId && typeof o.farmerId === "object" ? o.farmerId._id : o.farmerId;
    return {
      id: o._id,
      type,
      status: o.status || "unknown",
      medicine: o.medicineName || o.medicineId?.name || "Unknown",
      quantity: Number(o.quantityRequested) || 0,
      price: type === "regular" ? Number(o.totalPrice) || 0 : 0,
      date: isNaN(date) ? null : date,
      farmerKey: String(fid || o.farmerName || o.farmerDetails?.name || "unknown"),
      farmerName: o.farmerName || o.farmerDetails?.name || o.farmerId?.fullName || "Farmer",
      farmerPhone: o.farmerContact || o.farmerDetails?.phone || "",
    };
  });
}

function BarChart({ data, label, format = (v) => v, height = 160 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 600;
  const pad = { l: 8, r: 8, t: 8, b: 22 };
  const bw = (w - pad.l - pad.r) / Math.max(1, data.length);
  const labelEvery = Math.ceil(data.length / 8);
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-auto" role="img" aria-label={label}>
        <line x1={pad.l} x2={w - pad.r} y1={height - pad.b} y2={height - pad.b} stroke="#e5e7eb" />
        {data.map((d, i) => {
          const h = ((height - pad.t - pad.b) * d.value) / max;
          const x = pad.l + i * bw;
          return (
            <g key={d.key}>
              <rect x={x + bw * 0.12} y={height - pad.b - h} width={bw * 0.76} height={Math.max(h, d.value > 0 ? 1 : 0)} rx="2" fill="#2563eb">
                <title>{`${d.label}: ${format(d.value)}`}</title>
              </rect>
              {i % labelEvery === 0 && (
                <text x={x + bw / 2} y={height - 6} textAnchor="middle" fontSize="10" fill="#6b7280">{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}

export default function Reports() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState("30");
  const [view, setView] = useState("overview");

  const load = useCallback(async () => {
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user")); } catch { user = null; }
    const storeId = user?._id || localStorage.getItem("userId");
    if (!storeId) { setLoading(false); setError("Could not identify your store. Please sign in again."); return; }
    setLoading(true);
    setError("");
    try {
      const [community, regular] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/community-medicine-orders/store/${storeId}`),
        axios.get(`${API_BASE_URL}/api/medicine-orders/store/${storeId}`),
      ]);
      setOrders([...normalize(community.data.data, "community"), ...normalize(regular.data.data, "regular")]);
    } catch (err) {
      const msg = err.response?.data?.message || "Could not load orders.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const report = useMemo(() => {
    const days = Number(range);
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (days - 1));
    const limit = end.getTime() + DAY;
    const inRange = orders.filter((o) => o.date && o.date >= start && o.date.getTime() <= limit);
    const count = (s) => inRange.filter((o) => o.status === s).length;
    const completed = count("completed");
    const cancelledRejected = count("cancelled") + count("rejected");
    const revenue = inRange.filter((o) => o.status === "completed").reduce((a, o) => a + o.price, 0);
    const decided = completed + cancelledRejected;

    const perDay = [];
    const monthMap = new Map();
    for (let i = 0; i < days; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      perDay.push({ key: dayKey(d), label: `${d.getDate()}/${d.getMonth() + 1}`, value: 0 });
      const mk = monthKey(d);
      if (!monthMap.has(mk)) monthMap.set(mk, { key: mk, label: d.toLocaleDateString(undefined, { month: "short", year: "2-digit" }), value: 0 });
    }
    const idx = new Map(perDay.map((p, i) => [p.key, i]));
    inRange.forEach((o) => {
      const i = idx.get(dayKey(o.date));
      if (i !== undefined) perDay[i].value += 1;
      if (o.status === "completed") {
        const m = monthMap.get(monthKey(o.date));
        if (m) m.value += o.price;
      }
    });

    const medMap = new Map();
    const statusMap = new Map();
    const custMap = new Map();
    inRange.forEach((o) => {
      const e = medMap.get(o.medicine) || { name: o.medicine, quantity: 0 };
      e.quantity += o.quantity;
      medMap.set(o.medicine, e);
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
      const c = custMap.get(o.farmerKey) || { name: o.farmerName, phone: o.farmerPhone, orders: 0, spend: 0, last: null };
      c.orders += 1;
      if (o.status === "completed") c.spend += o.price;
      if (!c.last || o.date > c.last) c.last = o.date;
      if (!c.phone && o.farmerPhone) c.phone = o.farmerPhone;
      custMap.set(o.farmerKey, c);
    });

    return {
      inRange, total: inRange.length, completed, cancelledRejected, revenue,
      rate: decided > 0 ? Math.round((completed / decided) * 100) : null,
      perDay,
      months: [...monthMap.values()],
      topMeds: [...medMap.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 10),
      statuses: [...statusMap.entries()].sort((a, b) => b[1] - a[1]),
      customers: [...custMap.values()].sort((a, b) => b.orders - a.orders || b.spend - a.spend),
    };
  }, [orders, range]);

  const exportOrders = () => {
    const rows = [["Date", "Type", "Medicine", "Quantity", "Farmer", "Phone", "Status", "Total price (INR)"]];
    report.inRange
      .slice()
      .sort((a, b) => b.date - a.date)
      .forEach((o) => rows.push([dayKey(o.date), o.type, o.medicine, o.quantity, o.farmerName, o.farmerPhone, o.status, o.type === "regular" ? o.price : ""]));
    downloadCsv(`orders-last-${range}-days.csv`, rows);
  };

  const exportCustomers = () => {
    const rows = [["Farmer", "Phone", "Orders", "Completed spend (INR)", "Last order"]];
    report.customers.forEach((c) => rows.push([c.name, c.phone, c.orders, c.spend, c.last ? dayKey(c.last) : ""]));
    downloadCsv(`customers-last-${range}-days.csv`, rows);
  };

  const maxStatus = Math.max(1, ...report.statuses.map(([, n]) => n));
  const maxMed = Math.max(1, ...report.topMeds.map((m) => m.quantity));

  return (
    <>
      <PageHeader
        title="Reports"
        description="Sales and order analytics for your store, computed from your orders."
        actions={
          <>
            <button type="button" onClick={load} disabled={loading} className={secondaryBtn}>
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={view === "customers" ? exportCustomers : exportOrders} disabled={loading || report.total === 0} className={secondaryBtn}>
              <Download size={16} aria-hidden="true" />
              {view === "customers" ? "Export customers CSV" : "Export orders CSV"}
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs tabs={[{ key: "overview", label: "Overview" }, { key: "customers", label: "Customers" }]} value={view} onChange={setView} label="Report view" />
        <SegmentedTabs tabs={RANGES} value={range} onChange={setRange} label="Date range" />
      </div>

      {loading ? (
        <Panel><LoadingState label="Loading report" /></Panel>
      ) : view === "overview" ? (
        <>
          <section aria-label="Key figures" className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4 mb-4">
            <StatCard icon={ShoppingCart} tone="blue" label="Orders" value={report.total} hint={`Last ${range} days`} />
            <StatCard icon={CheckCircle} tone="green" label="Completed" value={report.completed} />
            <StatCard icon={XCircle} tone="red" label="Cancelled / rejected" value={report.cancelledRejected} />
            <StatCard icon={IndianRupee} tone="green" label="Revenue (completed)" value={inr(report.revenue)} hint="Completed regular orders" />
            <StatCard icon={Percent} tone="amber" label="Completion rate" value={report.rate === null ? "—" : `${report.rate}%`} hint="Completed of decided orders" />
          </section>

          {report.total === 0 ? (
            <EmptyState icon={BarChart3} title="No orders in this period" description="Try a longer date range." />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <Panel title="Orders per day" className="xl:col-span-2">
                <BarChart data={report.perDay} label="Orders per day" />
              </Panel>
              <Panel title="Revenue by month" description="Sum of totalPrice for completed regular orders">
                <BarChart data={report.months} label="Revenue by month" format={inr} />
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                  {report.months.map((m) => <li key={m.key}>{m.label}: <span className="font-medium text-gray-900">{inr(m.value)}</span></li>)}
                </ul>
              </Panel>
              <Panel title="Status breakdown">
                <ul className="space-y-2">
                  {report.statuses.map(([s, n]) => (
                    <li key={s} className="flex items-center gap-3 text-sm">
                      <span className="w-28 shrink-0"><StatusBadge tone={statusToneOf(s)}>{s}</StatusBadge></span>
                      <span className="flex-1 h-2 rounded bg-gray-100"><span className="block h-2 rounded bg-blue-600" style={{ width: `${(n / maxStatus) * 100}%` }} /></span>
                      <span className="w-8 text-right tabular-nums text-gray-900">{n}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Top medicines by quantity" className="xl:col-span-2">
                <ol className="space-y-2">
                  {report.topMeds.map((m, i) => (
                    <li key={m.name} className="flex items-center gap-3 text-sm">
                      <span className="w-5 text-gray-500 tabular-nums">{i + 1}</span>
                      <span className="w-40 sm:w-56 truncate text-gray-900">{m.name}</span>
                      <span className="flex-1 h-2 rounded bg-gray-100"><span className="block h-2 rounded bg-blue-600" style={{ width: `${(m.quantity / maxMed) * 100}%` }} /></span>
                      <span className="w-24 text-right tabular-nums text-gray-700">{m.quantity} units</span>
                    </li>
                  ))}
                </ol>
              </Panel>
            </div>
          )}
        </>
      ) : report.customers.length === 0 ? (
        <EmptyState icon={Users} title="No customers in this period" description="Farmers who order from you will be ranked here." />
      ) : (
        <Panel padded={false} title="Farmers ranked by orders" description={`Orders placed in the last ${range} days. Spend counts completed regular orders.`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm text-left">
              <caption className="sr-only">Customers ranked by order count</caption>
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th scope="col" className="py-2 px-4 font-medium">#</th>
                  <th scope="col" className="py-2 px-4 font-medium">Farmer</th>
                  <th scope="col" className="py-2 px-4 font-medium text-right">Orders</th>
                  <th scope="col" className="py-2 px-4 font-medium text-right">Spend</th>
                  <th scope="col" className="py-2 px-4 font-medium">Last order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.customers.map((c, i) => (
                  <tr key={`${c.name}-${i}`}>
                    <td className="py-2 px-4 text-gray-500 tabular-nums">{i + 1}</td>
                    <td className="py-2 px-4">
                      <div className="font-medium text-gray-900">{c.name}</div>
                      {c.phone && <div className="text-xs text-gray-500">{c.phone}</div>}
                    </td>
                    <td className="py-2 px-4 text-right tabular-nums">{c.orders}</td>
                    <td className="py-2 px-4 text-right tabular-nums">{inr(c.spend)}</td>
                    <td className="py-2 px-4 text-gray-600">{c.last ? c.last.toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
