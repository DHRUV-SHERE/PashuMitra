"use client";

import { useState, useEffect, useCallback, createElement } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import {
  ShoppingCart,
  Package,
  AlertTriangle,
  CheckCircle,
  ArrowLeftRight,
  Plus,
  Boxes,
  ClipboardList,
  HeartHandshake,
  BarChart3,
  Star,
  Clock,
  Check,
  X,
  Truck,
  RefreshCw,
  ChevronRight,
  Inbox,
  PackageCheck,
} from "lucide-react";
import { API_BASE_URL, apiFetch, api } from "../../config/api";
import { expiryStatus } from "../../components/MedicalStore/storeUtils";
import {
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
  LoadingState,
  EmptyState,
  ErrorState,
  primaryBtn,
  secondaryBtn,
} from "../../components/MedicalStore/StoreUI";

const LOW_STOCK_LIMIT = 10; // same threshold the Inventory page uses

const quickActions = [
  { label: "Add medicine", to: "/medicalstore/inventory", icon: Plus },
  { label: "Inventory", to: "/medicalstore/inventory", icon: Boxes },
  { label: "Orders", to: "/medicalstore/Requests", icon: ClipboardList },
  { label: "Community medicine bank", to: "/medicalstore/communityBank", icon: HeartHandshake },
  { label: "Transfers", to: "/medicalstore/Transfer", icon: ArrowLeftRight },
  { label: "Reports", to: "/medicalstore/reports", icon: BarChart3 },
];

const actionBtn =
  "inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium text-white transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1";

export default function StoreDashboard() {
  const [storeData, setStoreData] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [incomingTransfers, setIncomingTransfers] = useState([]);
  const [rating, setRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  const loadAll = useCallback(async (user) => {
    const storeId = user._id;
    setLoading(true);
    const errs = [];

    const jobs = [
      // Rating summary (non-critical: failure just hides the value)
      (async () => {
        try {
          const res = await api.get("/api/reviews/received", { params: { limit: 1 } });
          setRating(res.data?.summary || null);
        } catch (e) {
          console.error("Dashboard: rating fetch failed", e);
        }
      })(),
      // Store medicines (same endpoint as Inventory page)
      (async () => {
        try {
          const res = await apiFetch(`${API_BASE_URL}/api/medicines/store/${storeId}`);
          if (!res.ok) throw new Error("medicines");
          setMedicines(await res.json());
        } catch (e) {
          console.error("Dashboard: medicines fetch failed", e);
          errs.push("inventory");
        }
      })(),
      // Orders (same endpoints as Requests page)
      (async () => {
        try {
          const [community, regular] = await Promise.all([
            axios.get(`${API_BASE_URL}/api/community-medicine-orders/store/${storeId}`),
            axios.get(`${API_BASE_URL}/api/medicine-orders/store/${storeId}`),
          ]);
          const shape = (list, type) =>
            (list || []).map((order) => ({
              id: order._id,
              type,
              name:
                order.farmerName ||
                order.farmerDetails?.name ||
                order.farmerId?.fullName ||
                "Farmer",
              status: order.status,
              medicine: order.medicineName,
              quantity: `${order.quantityRequested} units`,
              date: order.requestDate || order.createdAt,
            }));
          setOrders([
            ...shape(community.data.data, "community"),
            ...shape(regular.data.data, "regular"),
          ]);
        } catch (e) {
          console.error("Dashboard: orders fetch failed", e);
          errs.push("orders");
        }
      })(),
      // Incoming transfers (same endpoints as Transfer page)
      (async () => {
        try {
          const [regIn, comIn] = await Promise.all([
            axios.get(`${API_BASE_URL}/api/medicine-orders/transfers/incoming/${storeId}`),
            axios.get(`${API_BASE_URL}/api/community-medicine-orders/transfers/incoming/${storeId}`),
          ]);
          setIncomingTransfers([...(regIn.data.data || []), ...(comIn.data.data || [])]);
        } catch (e) {
          console.error("Dashboard: transfers fetch failed", e);
          errs.push("transfers");
        }
      })(),
    ];

    await Promise.all(jobs);
    setErrors(errs);
    setLoading(false);
  }, []);

  useEffect(() => {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("user"));
    } catch {
      user = null;
    }
    if (user && user.role === "MedicalStore") {
      setStoreData(user);
      loadAll(user);
    } else {
      setLoading(false);
    }
  }, [loadAll]);

  const refresh = () => {
    if (storeData) loadAll(storeData);
  };

  // ---- Order actions: identical endpoints/payloads to the Requests page ----
  const handleAccept = async (request) => {
    try {
      const response =
        request.type === "community"
          ? await axios.patch(
              `${API_BASE_URL}/api/community-medicine-orders/${request.id}/approve`,
              { storeNotes: "Order approved successfully" }
            )
          : await axios.patch(
              `${API_BASE_URL}/api/medicine-orders/${request.id}/approve`,
              {
                storeNotes: "Order approved successfully",
                expectedDeliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
              }
            );
      if (response.data.success) {
        toast.success(
          request.type === "community"
            ? "Community medicine request approved!"
            : "Regular medicine request approved!"
        );
        refresh();
      }
    } catch (error) {
      console.error("Error approving request:", error);
      toast.error(error.response?.data?.message || "Failed to approve request");
    }
  };

  const handleReject = async (request) => {
    try {
      const url =
        request.type === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${request.id}/reject`
          : `${API_BASE_URL}/api/medicine-orders/${request.id}/reject`;
      const response = await axios.patch(url, { storeNotes: "Request rejected by store" });
      if (response.data.success) {
        toast.success(
          request.type === "community"
            ? "Community medicine request rejected!"
            : "Regular medicine request rejected!"
        );
        refresh();
      }
    } catch (error) {
      console.error("Error rejecting request:", error);
      toast.error(error.response?.data?.message || "Failed to reject request");
    }
  };

  const handleComplete = async (request) => {
    try {
      const endpoint =
        request.type === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${request.id}/complete`
          : `${API_BASE_URL}/api/medicine-orders/${request.id}/complete`;
      const response = await axios.patch(endpoint, {
        storeNotes: "Order completed successfully",
      });
      if (response.data.success) {
        toast.success("Order marked as completed!");
        refresh();
      }
    } catch (error) {
      console.error("Error completing order:", error);
      toast.error(error.response?.data?.message || "Failed to complete order");
    }
  };

  // ---- Derived numbers ----
  const isApproved = (s) => s === "approved" || s === "accepted";
  const pendingOrders = orders.filter((o) => o.status === "pending");
  const approvedOrders = orders.filter((o) => isApproved(o.status));
  const completedCount = orders.filter((o) => o.status === "completed").length;
  const actionQueue = [...pendingOrders, ...approvedOrders];
  const lowStock = medicines.filter((m) => m.quantity > 0 && m.quantity < LOW_STOCK_LIMIT);
  const outOfStock = medicines.filter((m) => m.quantity === 0);
  const alerts = [...outOfStock, ...lowStock];
  const expiring = medicines
    .map((m) => ({ m, st: expiryStatus(m.expiry) }))
    .filter((x) => x.st.key === "soon" || x.st.key === "expired")
    .sort((a, b) => a.st.days - b.st.days);
  const pendingTransfers = incomingTransfers.filter((t) => t.status === "transferred").length;
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const fmtDate = (d) => {
    const dt = new Date(d);
    return isNaN(dt) ? "" : dt.toLocaleDateString();
  };

  const storeName = storeData?.storeName || storeData?.fullName || "";

  return (
    <>
      <PageHeader
        title="Store dashboard"
        description={
          storeName
            ? `${storeName} - orders, stock and transfers at a glance`
            : "Orders, stock and transfers at a glance"
        }
        actions={
          <>
            <button type="button" onClick={refresh} className={secondaryBtn} disabled={loading}>
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Refresh
            </button>
            <Link to="/medicalstore/inventory" className={primaryBtn}>
              <Plus size={16} aria-hidden="true" />
              Add medicine
            </Link>
          </>
        }
      />

      {errors.length > 0 && (
        <ErrorState
          message={`Could not load: ${errors.join(", ")}. Figures below may be incomplete.`}
          onRetry={refresh}
        />
      )}

      {/* Summary cards */}
      <section aria-label="Summary" className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 mb-4">
        <StatCard
          icon={ShoppingCart}
          tone="amber"
          label="New orders"
          value={loading ? "-" : pendingOrders.length}
          hint="Awaiting your action"
          to="/medicalstore/Requests"
        />
        <StatCard
          icon={Package}
          tone="blue"
          label="Medicines in stock"
          value={loading ? "-" : medicines.filter((m) => m.quantity > 0).length}
          hint={`${medicines.length} listed in total`}
          to="/medicalstore/inventory"
        />
        <StatCard
          icon={AlertTriangle}
          tone="red"
          label="Low / out of stock"
          value={loading ? "-" : lowStock.length + outOfStock.length}
          hint={`${lowStock.length} low, ${outOfStock.length} out`}
          to="/medicalstore/inventory"
        />
        <StatCard
          icon={CheckCircle}
          tone="green"
          label="Completed orders"
          value={loading ? "-" : completedCount}
          to="/medicalstore/Requests"
        />
        <StatCard
          icon={ArrowLeftRight}
          tone="blue"
          label="Incoming transfers"
          value={loading ? "-" : pendingTransfers}
          hint="Pending requests"
          to="/medicalstore/Transfer"
        />
        <StatCard
          icon={Star}
          tone="amber"
          label="Rating"
          value={loading ? "-" : rating && rating.count > 0 ? Number(rating.avg).toFixed(1) : "\u2014"}
          hint={rating && rating.count > 0 ? `${rating.count} review${rating.count === 1 ? "" : "s"}` : "No reviews yet"}
          to="/medicalstore/Profile"
        />
      </section>

      {/* Quick actions */}
      <section aria-label="Quick actions" className="mb-4">
        <div className="flex flex-wrap gap-2">
          {quickActions.map(({ label, to, icon }) => (
            <Link
              key={label}
              to={to}
              className="inline-flex items-center gap-2 h-9 bg-white rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:border-blue-300 hover:text-blue-700 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {createElement(icon, { size: 16, className: "text-blue-600 shrink-0", "aria-hidden": "true" })}
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        {/* Orders needing action */}
        <Panel
          className="xl:col-span-2"
          title="Orders needing action"
          actions={
            <Link
              to="/medicalstore/Requests"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              View all <ChevronRight size={16} aria-hidden="true" />
            </Link>
          }
        >

          {loading ? (
            <LoadingState label="Loading orders..." />
          ) : actionQueue.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="You're all caught up"
              description="New and approved orders that need action will appear here."
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {actionQueue.map((request) => (
                <li
                  key={`${request.type}-${request.id}`}
                  className="py-3 flex flex-col lg:flex-row lg:items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-gray-900 truncate">{request.medicine}</p>
                      <StatusBadge status={request.status} />
                      <StatusBadge
                        tone={request.type === "community" ? "blue" : "gray"}
                        label={request.type === "community" ? "Community" : "Regular"}
                      />
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {request.name} - {request.quantity} - {fmtDate(request.date)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {request.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAccept(request)}
                          className={`${actionBtn} bg-green-600 hover:bg-green-700 focus-visible:ring-green-500`}
                        >
                          <Check size={16} aria-hidden="true" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(request)}
                          className={`${actionBtn} bg-red-600 hover:bg-red-700 focus-visible:ring-red-500`}
                        >
                          <X size={16} aria-hidden="true" />
                          Reject
                        </button>
                        {request.type === "regular" && (
                          <Link
                            to="/medicalstore/Requests"
                            className={`${actionBtn} bg-orange-600 hover:bg-orange-700 focus-visible:ring-orange-500`}
                          >
                            <Truck size={16} aria-hidden="true" />
                            Transfer
                          </Link>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleComplete(request)}
                        className={`${actionBtn} bg-purple-600 hover:bg-purple-700 focus-visible:ring-purple-500`}
                      >
                        <PackageCheck size={16} aria-hidden="true" />
                        Mark completed
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Low-stock alerts */}
        <Panel
          title="Inventory alerts"
          actions={
            <Link
              to="/medicalstore/inventory"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              Inventory <ChevronRight size={16} aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <LoadingState label="Loading stock..." />
          ) : alerts.length === 0 && expiring.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="Inventory looks healthy"
              description={`No medicine below ${LOW_STOCK_LIMIT} units or expiring within 30 days.`}
            />
          ) : (
            <ul className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {expiring.slice(0, 5).map(({ m, st }) => (
                <li key={`exp-${m._id}`} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{m.name}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock size={12} aria-hidden="true" />
                      {st.key === "expired" ? "Expired" : `Expires in ${st.days} day${st.days === 1 ? "" : "s"}`} ({m.expiry})
                    </p>
                  </div>
                  <StatusBadge tone={st.tone} label={st.key === "expired" ? "Expired" : "Expiring soon"} />
                </li>
              ))}
              {alerts.slice(0, 5).map((m) => (
                <li key={m._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{m.name}</p>
                    <p className="text-xs text-gray-500">{m.quantity} units left</p>
                  </div>
                  <StatusBadge
                    status={m.quantity === 0 ? "out of stock" : "low stock"}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recent orders */}
      <Panel title="Recent orders">
        {loading ? (
          <LoadingState label="Loading orders..." />
        ) : recentOrders.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No orders yet"
            description="Orders from farmers will show up here."
          />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:-mx-5 px-4 sm:px-5">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-200">
                  <th scope="col" className="py-2 pr-4 font-medium">Medicine</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Farmer</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Qty</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Date</th>
                  <th scope="col" className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={`${o.type}-${o.id}`} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 pr-4 font-medium text-gray-900">{o.medicine}</td>
                    <td className="py-2 pr-4 text-gray-600">{o.name}</td>
                    <td className="py-2 pr-4 text-gray-600">{o.quantity}</td>
                    <td className="py-2 pr-4 text-gray-600">{fmtDate(o.date)}</td>
                    <td className="py-2">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
