import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Tractor, Stethoscope, Store, Clock, RefreshCw, MessageSquare, Activity } from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../config/api";
import { Badge, ErrorState, LoadingState, EmptyState, PageHeader, StatCard, btnSecondary, card, thCls } from "../components/ui";
import { fmtDate, useAsync } from "../lib/utils";
import { BarChart } from "../components/Charts";

const RANGES = [7, 30, 90];
const USER_SERIES = [
  { key: "Farmer", label: "Farmers", color: "#2563eb" },
  { key: "Doctor", label: "Doctors", color: "#0d9488" },
  { key: "MedicalStore", label: "Stores", color: "#d97706" },
];
const CONS_SERIES = [
  { key: "count", label: "Requested", color: "#bfdbfe" },
  { key: "completed", label: "Completed", color: "#2563eb" },
];
const ORDER_SERIES = [{ key: "count", label: "Orders", color: "#2563eb" }];

function ChartCard({ title, children }) {
  return (
    <section className={`${card} p-5`} aria-label={title}>
      <h3 className="mb-3 text-base font-semibold text-gray-900">{title}</h3>
      {children}
    </section>
  );
}

function TopTable({ title, rows, valueLabel, valueOf, extra }) {
  return (
    <section className={card} aria-label={title}>
      <h3 className="border-b border-gray-200 p-5 text-base font-semibold text-gray-900">{title}</h3>
      {rows.length === 0 ? (
        <EmptyState>No completed activity yet.</EmptyState>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className={thCls}>Name</th>
              <th scope="col" className={thCls}>{valueLabel}</th>
              {extra && <th scope="col" className={thCls}>{extra.label}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.userId} className="border-b border-gray-100">
                <td className="px-4 py-3 font-medium text-gray-900">{r.name}</td>
                <td className="px-4 py-3 text-gray-700">{valueOf(r)}</td>
                {extra && <td className="px-4 py-3 text-gray-600">{extra.cell(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const hasData = (arr, keys) => (arr || []).some((d) => keys.some((k) => d[k] > 0));
const NoActivity = () => <p className="py-8 text-center text-sm text-gray-500">No activity in this period.</p>;

function AnalyticsBody({ a, navigate, stale }) {
  const t = a.totals || {};
  const u = t.users || {};
  const rate = a.consultationCompletionRate;
  return (
    <div className={stale ? "opacity-60 transition-opacity" : ""} aria-busy={stale}>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total users" value={u.total ?? 0} icon={Tractor} hint={`${u.Farmer || 0} farmers, ${u.Doctor || 0} doctors, ${u.MedicalStore || 0} stores`} />
        <StatCard title="Consultation completion" value={rate == null ? "N/A" : `${rate}%`} icon={Activity} tone="green" hint={rate == null ? "No accepted consultations yet" : `${t.consultations?.completed || 0} completed of ${t.consultations?.total || 0} requests`} />
        <StatCard title="Pending verifications" value={t.pendingVerifications ?? 0} icon={Clock} tone="amber" hint="Open the queue" onClick={() => navigate("/verifications")} />
        <StatCard title="Open messages" value={t.openQueries ?? 0} icon={MessageSquare} tone="amber" hint="Contact form, unresolved" onClick={() => navigate("/messages")} />
      </div>
      <div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard title={`New users per day (last ${a.range} days)`}>
          {hasData(a.usersByDay, ["Farmer", "Doctor", "MedicalStore"]) ? <BarChart data={a.usersByDay} series={USER_SERIES} title="New users per day by role" /> : <NoActivity />}
        </ChartCard>
        <ChartCard title="Consultations per day">
          {hasData(a.consultationsByDay, ["count"]) ? <BarChart data={a.consultationsByDay} series={CONS_SERIES} mode="overlay" title="Consultations requested and completed per day" /> : <NoActivity />}
        </ChartCard>
        <ChartCard title="Medicine orders per day">
          {hasData(a.ordersByDay, ["count"]) ? <BarChart data={a.ordersByDay} series={ORDER_SERIES} title="Medicine orders per day" /> : <NoActivity />}
        </ChartCard>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <TopTable title="Top doctors" rows={a.topDoctors || []} valueLabel="Completed" valueOf={(r) => r.completed} extra={{ label: "Rating", cell: (r) => (r.ratingAvg == null ? "-" : Number(r.ratingAvg).toFixed(1)) }} />
        <TopTable title="Top medical stores" rows={a.topStores || []} valueLabel="Completed orders" valueOf={(r) => r.completedOrders} />
      </div>
    </div>
  );
}

const verifTone = (s) => ({ pending: "amber", approved: "green", rejected: "red" }[String(s).toLowerCase()] || "gray");
const orderTone = (s) => ({ pending: "amber", approved: "blue", completed: "green", rejected: "red" }[s] || "gray");

const DashboardPage = () => {
  const navigate = useNavigate();
  const stats = useAsync(() => axios.get(`${API_BASE_URL}/api/admin/stats`).then((r) => r.data), []);
  const verifs = useAsync(
    () =>
      axios.get(`${API_BASE_URL}/api/admin/verification`).then((r) => {
        const list = Array.isArray(r.data) ? r.data : [];
        const pending = list.filter((v) => v.verificationStatus === "pending");
        return (pending.length ? pending : list).slice(0, 5);
      }),
    []
  );
  const orders = useAsync(
    () => axios.get(`${API_BASE_URL}/api/admin/orders/orders?limit=5&type=all`).then((r) => r.data?.data?.orders || []),
    []
  );

  const [range, setRange] = useState(30);
  const analytics = useAsync(() => axios.get(`${API_BASE_URL}/api/admin/analytics/overview?range=${range}`).then((r) => r.data), [range]);

  const reloadAll = () => {
    analytics.reload();
    stats.reload();
    verifs.reload();
    orders.reload();
  };

  const s = stats.data;
  const pending = s?.pendingVerifications;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Platform overview and items that need your attention."
        actions={
          <button type="button" onClick={reloadAll} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </button>
        }
      />

      {stats.error ? (
        <div className={`${card} mb-6`}>
          <ErrorState message={`Could not load statistics. ${stats.error}`} onRetry={stats.reload} />
        </div>
      ) : (
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.loading && !s ? (
            <div className={`${card} col-span-full`}>
              <LoadingState label="Loading statistics..." />
            </div>
          ) : (
            <>
              <StatCard title="Farmers" value={s?.totalFarmers} icon={Tractor} hint="Registered farmers" onClick={() => navigate("/users/farmers")} />
              <StatCard title="Doctors" value={s?.totalDoctors} icon={Stethoscope} hint="Registered doctors" onClick={() => navigate("/users/doctors")} />
              <StatCard title="Medical stores" value={s?.totalStores} icon={Store} hint="Registered stores" onClick={() => navigate("/users/stores")} />
              <StatCard
                title="Pending verifications"
                value={pending}
                icon={Clock}
                tone="amber"
                hint={pending > 0 ? "Awaiting your review" : "All caught up"}
                onClick={() => navigate("/verifications")}
              />
            </>
          )}
        </div>
      )}

      <section className="mb-6" aria-labelledby="analytics-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="analytics-h" className="text-lg font-semibold text-gray-900">Analytics</h2>
          <div role="group" aria-label="Date range" className="inline-flex overflow-hidden rounded-lg border border-gray-300 bg-white">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                aria-pressed={range === r}
                className={`px-3 py-1.5 text-sm font-medium ${range === r ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-50"}`}
              >
                {r} days
              </button>
            ))}
          </div>
        </div>
        {analytics.error && !analytics.data ? (
          <div className={card}>
            <ErrorState message={`Could not load analytics. ${analytics.error}`} onRetry={analytics.reload} />
          </div>
        ) : analytics.loading && !analytics.data ? (
          <div className={card}>
            <LoadingState label="Loading analytics..." />
          </div>
        ) : (
          <AnalyticsBody a={analytics.data} navigate={navigate} stale={analytics.loading} />
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className={card} aria-labelledby="recent-verif">
          <div className="flex items-center justify-between border-b border-gray-200 p-5">
            <h2 id="recent-verif" className="text-lg font-semibold text-gray-900">
              Recent verification requests
            </h2>
            <Link to="/verifications" className="text-sm font-medium text-blue-700 hover:text-blue-800">
              View all
            </Link>
          </div>
          {verifs.error ? (
            <ErrorState message={verifs.error} onRetry={verifs.reload} />
          ) : verifs.loading ? (
            <LoadingState />
          ) : verifs.data.length === 0 ? (
            <EmptyState>No verification requests yet.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className={thCls}>Name</th>
                    <th scope="col" className={thCls}>Role</th>
                    <th scope="col" className={thCls}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {verifs.data.map((v) => (
                    <tr key={v._id} className="border-b border-gray-100">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{v.fullName || v.storeName || v.user?.email || "N/A"}</div>
                        <div className="text-xs text-gray-500">{v.user?.email}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{v.user?.role}</td>
                      <td className="px-4 py-3">
                        <Badge tone={verifTone(v.verificationStatus)}>
                          {String(v.verificationStatus || "").replace(/^./, (c) => c.toUpperCase())}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={card} aria-labelledby="recent-orders">
          <div className="flex items-center justify-between border-b border-gray-200 p-5">
            <h2 id="recent-orders" className="text-lg font-semibold text-gray-900">
              Recent medicine orders
            </h2>
            <Link to="/orders" className="text-sm font-medium text-blue-700 hover:text-blue-800">
              View all
            </Link>
          </div>
          {orders.error ? (
            <ErrorState message={orders.error} onRetry={orders.reload} />
          ) : orders.loading ? (
            <LoadingState />
          ) : orders.data.length === 0 ? (
            <EmptyState>No orders yet.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className={thCls}>Medicine</th>
                    <th scope="col" className={thCls}>Status</th>
                    <th scope="col" className={thCls}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.data.slice(0, 5).map((o) => (
                    <tr key={o.id} className="border-b border-gray-100">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{o.medicineDetails?.name || "N/A"}</div>
                        <div className="text-xs text-gray-500 capitalize">{o.orderType}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize">
                          <Badge tone={orderTone(o.status)}>{o.status}</Badge>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{fmtDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
