"use client";

import { useState, useEffect } from "react";
import {
  Clock,
  Package,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Phone,
  User,
  Truck,
  Search,
  RefreshCw,
  X,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../config/api";
import {
  PageHeader, Panel, StatCard, StatusBadge, EmptyState, LoadingState, SegmentedTabs,
  primaryBtn, secondaryBtn, rowBtn, inputCls,
} from "../../components/MedicalStore/StoreUI";

const filterTabs = [
  "All Transfers",
  "Incoming",
  "Outgoing",
  "Pending",
  "In Transit",
  "Completed",
];

export default function TransferManagement() {
  const [activeFilter, setActiveFilter] = useState("All Transfers");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storeData, setStoreData] = useState(null);

  useEffect(() => {
    // Get store data from localStorage
    const user = JSON.parse(localStorage.getItem("user"));
    if (user && user.role === "MedicalStore") {
      setStoreData(user);
      fetchTransfers(user._id);
    }
  }, []);

  // In your fetchTransfers function, update the API endpoints:
const fetchTransfers = async (storeId) => {
  try {
    setLoading(true);
    console.log("🔄 Fetching transfer requests...");

    // Fetch both incoming and outgoing transfers for BOTH regular and community orders
    const [regularIncoming, regularOutgoing, communityIncoming, communityOutgoing] = await Promise.all([
      // Regular medicine transfers
      axios.get(`${API_BASE_URL}/api/medicine-orders/transfers/incoming/${storeId}`),
      axios.get(`${API_BASE_URL}/api/medicine-orders/transfers/outgoing/${storeId}`),
      
      // Community medicine transfers  
      axios.get(`${API_BASE_URL}/api/community-medicine-orders/transfers/incoming/${storeId}`),
      axios.get(`${API_BASE_URL}/api/community-medicine-orders/transfers/outgoing/${storeId}`)
    ]);

    console.log("📦 Regular incoming:", regularIncoming.data);
    console.log("📤 Regular outgoing:", regularOutgoing.data);
    console.log("🏥 Community incoming:", communityIncoming.data);
    console.log("🚚 Community outgoing:", communityOutgoing.data);

    // Process regular medicine transfers
    const regularIncomingTransfers = regularIncoming.data.data?.map((transfer) => ({
      id: transfer._id,
      type: "incoming",
      from: transfer.storeId?.email || "Unknown Store",
      fromStoreId: transfer.storeId?._id,
      to: null,
      status: getTransferStatus(transfer),
      medicine: transfer.medicineName,
      quantity: `${transfer.quantityRequested} units`,
      distance: "Calculating...",
      requestDate: new Date(transfer.transferDate || transfer.createdAt).toLocaleDateString(),
      estimatedDelivery: transfer.expectedDeliveryDate 
        ? new Date(transfer.expectedDeliveryDate).toLocaleDateString() 
        : null,
      farmerDetails: transfer.farmerDetails,
      farmerContact: transfer.farmerContact,
      transferReason: transfer.transferredToStore?.transferReason,
      originalData: transfer,
      orderType: "regular"
    })) || [];

    const regularOutgoingTransfers = regularOutgoing.data.data?.map((transfer) => ({
      id: transfer._id,
      type: "outgoing", 
      from: null,
      to: transfer.transferredToStore?.storeName || "Unknown Store",
      toStoreId: transfer.transferredToStore?.storeId,
      status: getTransferStatus(transfer),
      medicine: transfer.medicineName,
      quantity: `${transfer.quantityRequested} units`,
      distance: "Calculating...",
      requestDate: new Date(transfer.transferDate || transfer.createdAt).toLocaleDateString(),
      estimatedDelivery: transfer.expectedDeliveryDate 
        ? new Date(transfer.expectedDeliveryDate).toLocaleDateString() 
        : null,
      farmerDetails: transfer.farmerDetails,
      farmerContact: transfer.farmerContact,
      transferReason: transfer.transferredToStore?.transferReason,
      originalData: transfer,
      orderType: "regular"
    })) || [];

    // Process community medicine transfers
    const communityIncomingTransfers = communityIncoming.data.data?.map((transfer) => ({
      id: transfer._id,
      type: "incoming",
      from: transfer.storeId?.email || "Unknown Store", 
      fromStoreId: transfer.storeId?._id,
      to: null,
      status: getTransferStatus(transfer),
      medicine: transfer.medicineName,
      quantity: `${transfer.quantityRequested} units`,
      distance: "Calculating...",
      requestDate: new Date(transfer.transferDate || transfer.createdAt).toLocaleDateString(),
      estimatedDelivery: null, // Community orders typically don't have delivery dates
      farmerDetails: transfer.farmerDetails,
      farmerContact: transfer.farmerContact,
      transferReason: transfer.transferredToStore?.transferReason,
      originalData: transfer,
      orderType: "community"
    })) || [];

    const communityOutgoingTransfers = communityOutgoing.data.data?.map((transfer) => ({
      id: transfer._id,
      type: "outgoing",
      from: null,
      to: transfer.transferredToStore?.storeName || "Unknown Store",
      toStoreId: transfer.transferredToStore?.storeId,
      status: getTransferStatus(transfer),
      medicine: transfer.medicineName,
      quantity: `${transfer.quantityRequested} units`,
      distance: "Calculating...",
      requestDate: new Date(transfer.transferDate || transfer.createdAt).toLocaleDateString(),
      estimatedDelivery: null,
      farmerDetails: transfer.farmerDetails,
      farmerContact: transfer.farmerContact,
      transferReason: transfer.transferredToStore?.transferReason,
      originalData: transfer,
      orderType: "community"
    })) || [];

    const allTransfers = [
      ...regularIncomingTransfers,
      ...regularOutgoingTransfers, 
      ...communityIncomingTransfers,
      ...communityOutgoingTransfers
    ];

    console.log("✅ All combined transfers:", allTransfers);
    setTransfers(allTransfers);

  } catch (error) {
    console.error("❌ Error fetching transfers:", error);
    
    // More detailed error logging
    if (error.response) {
      console.error("Error response:", error.response.data);
      console.error("Error status:", error.response.status);
    }
    
    toast.error("Failed to load transfer requests");
    // Fallback to mock data if API fails
    setTransfers(getMockTransfers());
  } finally {
    setLoading(false);
  }
};
  const getTransferStatus = (transfer) => {
    if (transfer.status === "transferred") return "pending";
    if (transfer.status === "approved" || transfer.status === "accepted")
      return "in-transit";
    if (transfer.status === "completed") return "completed";
    if (transfer.status === "rejected") return "rejected";
    return "pending";
  };

  const getMockTransfers = () => [
    {
      id: 1,
      type: "incoming",
      from: "City Medical Store",
      fromStoreId: "store1",
      to: null,
      status: "pending",
      medicine: "Paracetamol",
      quantity: "100 units",
      distance: "25 km",
      requestDate: new Date().toLocaleDateString(),
      estimatedDelivery: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ).toLocaleDateString(),
      farmerDetails: {
        name: "John Farmer",
        phone: "+1234567890",
        address: "123 Farm Road, Agricultural Zone",
      },
      transferReason: "Out of stock at original store",
      orderType: "regular",
    },
    {
      id: 2,
      type: "outgoing",
      from: null,
      to: "Rural Health Pharmacy",
      toStoreId: "store2",
      status: "in-transit",
      medicine: "Antibiotics",
      quantity: "50 units",
      distance: "18 km",
      requestDate: new Date().toLocaleDateString(),
      estimatedDelivery: new Date(
        Date.now() + 48 * 60 * 60 * 1000
      ).toLocaleDateString(),
      farmerDetails: {
        name: "Jane Farmer",
        phone: "+0987654321",
        address: "456 Rural Lane, Countryside",
      },
      transferReason: "Specialized medicine required",
      orderType: "community",
    },
  ];

  const handleApprove = async (transferId) => {
    try {
      console.log("✅ Approving transfer:", transferId);

      // Find the transfer to get its type
      const transfer = transfers.find((t) => t.id === transferId);
      if (!transfer) return;

      const endpoint =
        transfer.orderType === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${transferId}/accept-transfer`
          : `${API_BASE_URL}/api/medicine-orders/${transferId}/accept-transfer`;

      // Get current store data
      const user = JSON.parse(localStorage.getItem("user"));
      if (!user || user.role !== "MedicalStore") {
        toast.error("Store authentication required");
        return;
      }

      const response = await axios.patch(
        endpoint,
        {
          storeNotes: "Transfer accepted successfully",
        },
        {
          headers: {
            "store-id": user._id, // Send store ID in headers
          },
        }
      );

      if (response.data.success) {
        toast.success("Transfer accepted!");
        // Refresh transfers
        if (storeData) {
          fetchTransfers(storeData._id);
        }
      }
    } catch (error) {
      console.error("❌ Error approving transfer:", error);
      toast.error(error.response?.data?.message || "Failed to accept transfer");
    }
  };

  const handleReject = async (transferId) => {
    try {
      console.log("❌ Rejecting transfer:", transferId);

      const transfer = transfers.find((t) => t.id === transferId);
      if (!transfer) return;

      const endpoint =
        transfer.orderType === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${transferId}/reject-transfer`
          : `${API_BASE_URL}/api/medicine-orders/${transferId}/reject-transfer`;

      const response = await axios.patch(endpoint, {
        storeNotes: "Transfer rejected by store",
      });

      if (response.data.success) {
        toast.success("Transfer rejected!");
        if (storeData) {
          fetchTransfers(storeData._id);
        }
      }
    } catch (error) {
      console.error("❌ Error rejecting transfer:", error);
      toast.error(error.response?.data?.message || "Failed to reject transfer");
    }
  };

  const handleComplete = async (transferId) => {
    try {
      console.log("🏁 Completing transfer:", transferId);

      const transfer = transfers.find((t) => t.id === transferId);
      if (!transfer) return;

      const endpoint =
        transfer.orderType === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${transferId}/complete`
          : `${API_BASE_URL}/api/medicine-orders/${transferId}/complete`;

      const response = await axios.patch(endpoint, {
        storeNotes: "Transfer completed successfully",
      });

      if (response.data.success) {
        toast.success("Transfer completed!");
        if (storeData) {
          fetchTransfers(storeData._id);
        }
      }
    } catch (error) {
      console.error("❌ Error completing transfer:", error);
      toast.error(
        error.response?.data?.message || "Failed to complete transfer"
      );
    }
  };

  const filteredTransfers = transfers.filter((transfer) => {
    if (activeFilter === "All Transfers") return true;
    if (activeFilter === "Incoming") return transfer.type === "incoming";
    if (activeFilter === "Outgoing") return transfer.type === "outgoing";
    if (activeFilter === "Pending") return transfer.status === "pending";
    if (activeFilter === "In Transit") return transfer.status === "in-transit";
    if (activeFilter === "Completed") return transfer.status === "completed";
    return true;
  });

  // Calculate summary stats
  const pendingCount = transfers.filter((t) => t.status === "pending").length;
  const inTransitCount = transfers.filter(
    (t) => t.status === "in-transit"
  ).length;
  const completedCount = transfers.filter(
    (t) => t.status === "completed"
  ).length;
  const incomingCount = transfers.filter((t) => t.type === "incoming").length;
  const outgoingCount = transfers.filter((t) => t.type === "outgoing").length;

  const handleContactFarmer = (farmerContact, farmerName) => {
    if (farmerContact && farmerContact !== "Contact not available") {
      window.open(`tel:${farmerContact}`);
    } else {
      toast.error(`Contact information not available for ${farmerName}`);
    }
  };

  const statusToneOf = (status) =>
    ({ pending: "amber", "in-transit": "blue", completed: "green", rejected: "red" }[status] || "gray");
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

  const q = query.trim().toLowerCase();
  const visibleTransfers = filteredTransfers.filter(
    (t) =>
      !q ||
      [t.medicine, t.from, t.to, t.farmerDetails?.name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
  );

  const tabs = filterTabs.map((label) => ({ key: label, label }));

  const renderActions = (transfer) => (
    <div className="flex flex-wrap justify-end gap-1.5">
      {transfer.status === "pending" && transfer.type === "incoming" && (
        <>
          <button type="button" onClick={() => handleApprove(transfer.id)} className={`${rowBtn} text-green-700 border-green-200 hover:bg-green-50`}>
            <CheckCircle size={14} aria-hidden="true" />
            Accept
          </button>
          <button type="button" onClick={() => handleReject(transfer.id)} className={`${rowBtn} text-red-700 border-red-200 hover:bg-red-50`}>
            Reject
          </button>
        </>
      )}
      {transfer.status === "in-transit" && transfer.type === "incoming" && (
        <button type="button" onClick={() => handleComplete(transfer.id)} className={`${rowBtn} text-green-700 border-green-200 hover:bg-green-50`}>
          <CheckCircle size={14} aria-hidden="true" />
          Mark complete
        </button>
      )}
      <button type="button" onClick={() => setDetail(transfer)} className={rowBtn}>
        Details
      </button>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Transfers"
        description="Medicine transfer requests between stores, with their status."
        actions={
          <button type="button" onClick={() => storeData && fetchTransfers(storeData._id)} disabled={loading || !storeData} className={secondaryBtn}>
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <section aria-label="Transfer summary" className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4 mb-4">
        <StatCard icon={Truck} tone="blue" label="Total transfers" value={transfers.length} />
        <StatCard icon={ArrowLeft} tone="green" label="Incoming" value={incomingCount} />
        <StatCard icon={ArrowRight} tone="blue" label="Outgoing" value={outgoingCount} />
        <StatCard icon={Clock} tone="amber" label="Pending" value={pendingCount} />
        <StatCard icon={CheckCircle} tone="green" label="Completed" value={completedCount} hint={`${inTransitCount} in transit`} />
      </section>

      <Panel padded={false}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between px-4 py-3 border-b border-gray-200">
          <SegmentedTabs tabs={tabs} value={activeFilter} onChange={setActiveFilter} label="Transfer filter" />
          <div className="relative lg:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search medicine, store, farmer"
              aria-label="Search transfers"
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        {loading ? (
          <div className="p-4"><LoadingState label="Loading transfers" /></div>
        ) : visibleTransfers.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Truck}
              title="No transfers found"
              description={
                activeFilter !== "All Transfers" || q
                  ? "Try changing your filters to see more transfers."
                  : "No transfer requests available at the moment."
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <caption className="sr-only">Transfer requests</caption>
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="py-2 px-4 font-medium">Direction</th>
                    <th scope="col" className="py-2 px-4 font-medium">Medicine</th>
                    <th scope="col" className="py-2 px-4 font-medium">Qty</th>
                    <th scope="col" className="py-2 px-4 font-medium">Requested</th>
                    <th scope="col" className="py-2 px-4 font-medium">Status</th>
                    <th scope="col" className="py-2 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleTransfers.map((transfer) => (
                    <tr key={transfer.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          {transfer.type === "incoming" ? (
                            <ArrowLeft size={14} className="text-green-600 shrink-0" aria-label="Incoming" />
                          ) : (
                            <ArrowRight size={14} className="text-blue-600 shrink-0" aria-label="Outgoing" />
                          )}
                          <span className="font-medium text-gray-900">
                            {transfer.type === "incoming" ? `From ${transfer.from}` : `To ${transfer.to}`}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-4">
                        <span className="text-gray-900">{transfer.medicine}</span>{" "}
                        <StatusBadge tone={transfer.orderType === "community" ? "blue" : "gray"}>
                          {transfer.orderType === "community" ? "Community" : "Regular"}
                        </StatusBadge>
                      </td>
                      <td className="py-2 px-4 text-gray-600 tabular-nums">{transfer.quantity}</td>
                      <td className="py-2 px-4 text-gray-600">{transfer.requestDate}</td>
                      <td className="py-2 px-4">
                        <StatusBadge tone={statusToneOf(transfer.status)}>{cap(transfer.status)}</StatusBadge>
                      </td>
                      <td className="py-2 px-4">{renderActions(transfer)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="md:hidden divide-y divide-gray-100">
              {visibleTransfers.map((transfer) => (
                <li key={transfer.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {transfer.type === "incoming" ? `From ${transfer.from}` : `To ${transfer.to}`}
                      </p>
                      <p className="text-sm text-gray-600">{transfer.medicine} - {transfer.quantity}</p>
                      <p className="text-xs text-gray-500">{transfer.requestDate}</p>
                    </div>
                    <StatusBadge tone={statusToneOf(transfer.status)}>{cap(transfer.status)}</StatusBadge>
                  </div>
                  <div className="mt-3"><div className="[&>div]:justify-start">{renderActions(transfer)}</div></div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4" role="dialog" aria-modal="true" aria-label="Transfer details">
          <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-xl sm:rounded-xl shadow-xl">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-200">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900">
                  {detail.type === "incoming" ? `From ${detail.from}` : `To ${detail.to}`}
                </h2>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <StatusBadge tone={statusToneOf(detail.status)}>{cap(detail.status)}</StatusBadge>
                  <StatusBadge tone={detail.orderType === "community" ? "blue" : "gray"}>
                    {detail.orderType === "community" ? "Community" : "Regular"}
                  </StatusBadge>
                </div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" className="text-gray-400 hover:text-gray-600">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="px-5 py-4 space-y-4 text-sm text-gray-600">
              <dl className="grid grid-cols-2 gap-3">
                <div><dt className="text-xs text-gray-500">Medicine</dt><dd className="text-gray-900">{detail.medicine}</dd></div>
                <div><dt className="text-xs text-gray-500">Quantity</dt><dd className="text-gray-900">{detail.quantity}</dd></div>
                <div><dt className="text-xs text-gray-500">Request date</dt><dd className="text-gray-900">{detail.requestDate}</dd></div>
                {detail.estimatedDelivery && (
                  <div><dt className="text-xs text-gray-500">Est. delivery</dt><dd className="text-gray-900">{detail.estimatedDelivery}</dd></div>
                )}
              </dl>
              {detail.farmerDetails && (
                <div className="rounded-lg bg-gray-50 p-3 space-y-1">
                  <p className="flex items-center gap-2 font-medium text-gray-700">
                    <User size={16} aria-hidden="true" /> Farmer details
                  </p>
                  <p><strong>Name:</strong> {detail.farmerDetails.name || "Not specified"}</p>
                  <p><strong>Contact:</strong> {detail.farmerContact || "Not available"}</p>
                  {detail.farmerDetails.address && (
                    <p className="flex items-start gap-2">
                      <MapPin size={16} className="text-gray-400 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{detail.farmerDetails.address}</span>
                    </p>
                  )}
                </div>
              )}
              {detail.transferReason && (
                <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
                  <strong>Transfer reason:</strong> {detail.transferReason}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-200">
              {detail.farmerContact && (
                <button
                  type="button"
                  onClick={() => handleContactFarmer(detail.farmerContact, detail.farmerDetails?.name)}
                  className={secondaryBtn}
                >
                  <Phone size={16} aria-hidden="true" />
                  Contact farmer
                </button>
              )}
              <button type="button" onClick={() => setDetail(null)} className={primaryBtn}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
