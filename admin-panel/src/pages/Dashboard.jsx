import { Link, useNavigate } from "react-router-dom";
import { Tractor, Stethoscope, Store, Clock, RefreshCw } from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../config/api";
import { Badge, ErrorState, LoadingState, EmptyState, PageHeader, StatCard, btnSecondary, card, thCls } from "../components/ui";
import { fmtDate, useAsync } from "../lib/utils";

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

  const reloadAll = () => {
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
