"use client";

import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  CalendarClock,
  Check,
  X,
  Truck,
  RefreshCw,
  ChevronRight,
  Inbox,
  PackageCheck,
} from "lucide-react";
import { API_BASE_URL, apiFetch } from "../../config/api";
import {
  PageContainer,
  PageHeader,
  Card,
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
  { label: "Schedule", to: "/medicalstore/Transport", icon: CalendarClock },
];

const actionBtn =
  "inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-lg text-sm font-medium text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

export default function StoreDashboard() {
  const navigate = useNavigate();
  const [storeData, setStoreData] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [incomingTransfers, setIncomingTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  const loadAll = useCallback(async (user) => {
    const storeId = user._id;
    setLoading(true);
    const errs = [];

    const jobs = [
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
      toast.error("Failed to reject request");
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
      toast.error("Failed to complete order");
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
    <PageContainer>
      <PageHeader
        title="Store dashboard"
        subtitle={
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
      <section aria-label="Summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          icon={ShoppingCart}
          tone="amber"
          label="New orders"
          value={loading ? "-" : pendingOrders.length}
          hint="Awaiting your action"
          onClick={() => navigate("/medicalstore/Requests")}
        />
        <StatCard
          icon={Package}
          tone="blue"
          label="Medicines in stock"
          value={loading ? "-" : medicines.filter((m) => m.quantity > 0).length}
          hint={`${medicines.length} listed in total`}
          onClick={() => navigate("/medicalstore/inventory")}
        />
        <StatCard
          icon={AlertTriangle}
          tone="red"
          label="Low / out of stock"
          value={loading ? "-" : lowStock.length + outOfStock.length}
          hint={`${lowStock.length} low, ${outOfStock.length} out`}
          onClick={() => navigate("/medicalstore/inventory")}
        />
        <StatCard
          icon={CheckCircle}
          tone="green"
          label="Completed orders"
          value={loading ? "-" : completedCount}
          onClick={() => navigate("/medicalstore/Requests")}
        />
        <StatCard
          icon={ArrowLeftRight}
          tone="blue"
          label="Incoming transfers"
          value={loading ? "-" : pendingTransfers}
          hint="Pending requests"
          onClick={() => navigate("/medicalstore/Transfer")}
        />
      </section>

      {/* Quick actions */}
      <section aria-label="Quick actions">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map(({ label, to, icon: Icon }) => (
            <Link
              key={label}
              to={to}
              className="flex items-center gap-3 min-h-[44px] bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm text-sm font-medium text-gray-700 hover:border-blue-300 hover:text-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Icon size={18} className="text-blue-600 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Orders needing action */}
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Orders needing action</h2>
            <Link
              to="/medicalstore/Requests"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              View all <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <LoadingState label="Loading orders..." />
          ) : actionQueue.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="You're all caught up"
              text="New and approved orders that need action will appear here."
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {actionQueue.map((request) => (
                <li
                  key={`${request.type}-${request.id}`}
                  className="py-4 flex flex-col lg:flex-row lg:items-center gap-3"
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
        </Card>

        {/* Low-stock alerts */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Stock alerts</h2>
            <Link
              to="/medicalstore/inventory"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              Inventory <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <LoadingState label="Loading stock..." />
          ) : alerts.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="Stock levels look healthy"
              text={`No medicine below ${LOW_STOCK_LIMIT} units.`}
            />
          ) : (
            <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
              {alerts.slice(0, 8).map((m) => (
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
        </Card>
      </div>

      {/* Recent orders */}
      <Card>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent orders</h2>
        {loading ? (
          <LoadingState label="Loading orders..." />
        ) : recentOrders.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No orders yet"
            text="Orders from farmers will show up here."
          />
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-200">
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
                    <td className="py-3 pr-4 font-medium text-gray-900">{o.medicine}</td>
                    <td className="py-3 pr-4 text-gray-600">{o.name}</td>
                    <td className="py-3 pr-4 text-gray-600">{o.quantity}</td>
                    <td className="py-3 pr-4 text-gray-600">{fmtDate(o.date)}</td>
                    <td className="py-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
