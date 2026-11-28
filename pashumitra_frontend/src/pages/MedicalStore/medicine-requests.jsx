"use client";

import { useState, useEffect, useRef } from "react";
import {
  User,
  MapPin,
  Check,
  X,
  CheckCircle,
  XCircle,
  Package,
  DollarSign,
  Clock,
  Truck,
  Phone,
  Search,
  Filter,
  Star,
  Calendar,
  Clock as ClockIcon,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../config/api";
import {
  PageHeader, Panel, StatCard, StatusBadge, EmptyState, LoadingState, SegmentedTabs,
  primaryBtn, secondaryBtn, rowBtn, inputCls,
} from "../../components/MedicalStore/StoreUI";

const filterTabs = [
  "All",
  "Pending",
  "Approved",
  "Rejected",
  "Completed",
  "Transferred",
  "Cancelled",
];
const requestTypes = ["All", "Community Bank", "Regular Medicine"];

export default function MedicineRequests() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [activeType, setActiveType] = useState("All");
  const [communityRequests, setCommunityRequests] = useState([]);
  const [regularRequests, setRegularRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storeData, setStoreData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [detail, setDetail] = useState(null);
  const [transferModal, setTransferModal] = useState({
    open: false,
    order: null,
  });
  const [availableStores, setAvailableStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(false);

  const abortControllerRef = useRef(null);
  const hasFetchedStoresRef = useRef(false);

  useEffect(() => {
    // Get store data from localStorage
    const user = JSON.parse(localStorage.getItem("user"));
    if (user && user.role === "MedicalStore") {
      setStoreData(user);
      fetchAllRequests(user._id);
    }

    // Cleanup function
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const fetchAllRequests = async (storeId) => {
    try {
      setLoading(true);
      await Promise.all([
        fetchCommunityRequests(storeId),
        fetchRegularRequests(storeId),
      ]);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Failed to load medicine requests");
    } finally {
      setLoading(false);
    }
  };

  const fetchCommunityRequests = async (storeId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/community-medicine-orders/store/${storeId}`
      );

      console.log("🔍 Community Orders API Response:", response.data);

      const formattedRequests = response.data.data.map((order) => {
        console.log("📦 Processing Community Order:", order);

        // Extract contact information - check multiple sources
        const farmerContact =
          order.farmerContact ||
          order.farmerDetails?.phone ||
          order.farmerId?.phone ||
          "Contact not available";

        // Extract location - use the completeAddress from farmerDetails or build it
        let farmerLocation = "Location not specified";
        if (order.farmerDetails?.completeAddress) {
          farmerLocation = order.farmerDetails.completeAddress;
        } else if (order.farmerDetails) {
          // Build address from individual components
          farmerLocation = `${order.farmerDetails.address}${
            order.farmerDetails.village
              ? `, ${order.farmerDetails.village}`
              : ""
          }, ${order.farmerDetails.city}, ${order.farmerDetails.state} - ${
            order.farmerDetails.pincode
          }`;
        } else if (order.farmerLocation) {
          farmerLocation = order.farmerLocation;
        }

        // Extract name
        const farmerName =
          order.farmerName ||
          order.farmerDetails?.name ||
          order.farmerId?.fullName ||
          "Farmer";

        return {
          id: order._id,
          type: "community",
          name: farmerName,
          organization: order.organizationName || "Community Request",
          priority: getPriorityLevel(order),
          status: order.status,
          medicine: order.medicineName,
          quantity: `${order.quantityRequested} units`,
          price: order.isFree ? "FREE" : "Paid",
          date: new Date(
            order.requestDate || order.createdAt
          ).toLocaleDateString(),
          distance: farmerLocation,
          rejectionReason: order.storeNotes || null,
          originalData: order,
          farmerContact: farmerContact,
          farmerDetails: order.farmerDetails || null,
        };
      });

      console.log("✅ Formatted Community Requests:", formattedRequests);
      setCommunityRequests(formattedRequests);
    } catch (error) {
      console.error("❌ Error fetching community requests:", error);
      toast.error("Failed to load community medicine requests");
    }
  };

  const fetchRegularRequests = async (storeId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/medicine-orders/store/${storeId}`
      );

      const formattedRequests = response.data.data.map((order) => {
        // Extract location from farmerDetails or use fallback
        const farmerLocation =
          order.farmerDetails?.completeAddress ||
          order.farmerLocation ||
          order.farmerDetails?.address ||
          "Location not specified";

        // Extract contact information
        const farmerContact =
          order.farmerContact ||
          order.farmerDetails?.phone ||
          "Contact not available";

        return {
          id: order._id,
          type: "regular",
          name: order.farmerName || order.farmerDetails?.name || "Farmer",
          organization: "Regular Order",
          priority: getPriorityLevel(order),
          status: order.status,
          medicine: order.medicineName,
          quantity: `${order.quantityRequested} units`,
          price: `₹${order.totalPrice}`,
          date: new Date(
            order.requestDate || order.createdAt
          ).toLocaleDateString(),
          distance: farmerLocation,
          rejectionReason: order.storeNotes || null,
          originalData: order,
          animalDetails: {
            type: order.animalType,
            count: order.animalCount,
            weight: order.animalWeight,
            age: order.animalAge,
            symptoms: order.symptoms,
          },
          deliveryOption: order.deliveryOption,
          deliveryAddress: order.deliveryAddress,
          farmerContact: farmerContact,
        };
      });

      setRegularRequests(formattedRequests);
    } catch (error) {
      console.error("Error fetching regular requests:", error);
      toast.error("Failed to load regular medicine requests");
    }
  };

  // Updated function to fetch stores for transfer
  const fetchAvailableStores = async () => {
    // Cancel previous request if it exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    try {
      setStoresLoading(true);
      console.log("🔄 Starting to fetch available stores...");

      const response = await axios.get(
        `${API_BASE_URL}/api/store-transfer/available-stores`,
        {
          params: {
            currentStoreId: storeData._id,
          },
          signal: abortControllerRef.current.signal,
          timeout: 10000,
        }
      );

      if (response.data.success) {
        console.log(
          "✅ Stores fetched successfully:",
          response.data.data.length
        );
        setAvailableStores(response.data.data || []);
        hasFetchedStoresRef.current = true;
      } else {
        throw new Error(response.data.message || "Failed to fetch stores");
      }
    } catch (error) {
      if (axios.isCancel(error)) {
        console.log("🔄 Request canceled");
        return;
      }
      console.error("❌ Error fetching stores for transfer:", error);
      toast.error("Failed to load available stores for transfer");
      setAvailableStores([]);
    } finally {
      setStoresLoading(false);
      abortControllerRef.current = null;
    }
  };

  const getPriorityLevel = (order) => {
    // High priority for large quantities or urgent delivery
    if (order.quantityRequested > 50) return "high";
    if (order.deliveryOption === "delivery") return "medium";
    return "low";
  };

  const handleAcceptCommunity = async (requestId) => {
    try {
      const response = await axios.patch(
        `${API_BASE_URL}/api/community-medicine-orders/${requestId}/approve`,
        {
          storeNotes: "Order approved successfully",
        }
      );

      if (response.data.success) {
        toast.success("Community medicine request approved!");
        if (storeData) {
          fetchAllRequests(storeData._id);
        }
      }
    } catch (error) {
      console.error("Error approving community request:", error);
      toast.error(error.response?.data?.message || "Failed to approve request");
    }
  };

  const handleRejectCommunity = async (requestId) => {
    try {
      const response = await axios.patch(
        `${API_BASE_URL}/api/community-medicine-orders/${requestId}/reject`,
        {
          storeNotes: "Request rejected by store",
        }
      );

      if (response.data.success) {
        toast.success("Community medicine request rejected!");
        if (storeData) {
          fetchAllRequests(storeData._id);
        }
      }
    } catch (error) {
      console.error("Error rejecting community request:", error);
      toast.error(error.response?.data?.message || "Failed to reject request");
    }
  };

  const handleAcceptRegular = async (requestId, expectedDeliveryDate) => {
    try {
      const response = await axios.patch(
        `${API_BASE_URL}/api/medicine-orders/${requestId}/approve`,
        {
          storeNotes: "Order approved successfully",
          expectedDeliveryDate,
        }
      );

      if (response.data.success) {
        toast.success("Regular medicine request approved!");
        if (storeData) {
          fetchAllRequests(storeData._id);
        }
      }
    } catch (error) {
      console.error("Error approving regular request:", error);
      toast.error(error.response?.data?.message || "Failed to approve request");
    }
  };

  const handleRejectRegular = async (requestId) => {
    try {
      const response = await axios.patch(
        `${API_BASE_URL}/api/medicine-orders/${requestId}/reject`,
        {
          storeNotes: "Request rejected by store",
        }
      );

      if (response.data.success) {
        toast.success("Regular medicine request rejected!");
        if (storeData) {
          fetchAllRequests(storeData._id);
        }
      }
    } catch (error) {
      console.error("Error rejecting regular request:", error);
      toast.error(error.response?.data?.message || "Failed to reject request");
    }
  };

  const handleTransferOrder = async (
    requestId,
    targetStoreId,
    targetStoreName,
    transferReason
  ) => {
    try {
      console.log("🔄 Transferring order:", {
        requestId,
        targetStoreId,
        targetStoreName,
      });

      const endpoint =
        transferModal.order.type === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${requestId}/transfer`
          : `${API_BASE_URL}/api/medicine-orders/${requestId}/transfer`;

      const response = await axios.patch(endpoint, {
        targetStoreId,
        targetStoreName,
        transferReason,
      });

      if (response.data.success) {
        toast.success(`Order transferred to ${targetStoreName} successfully!`);
        setTransferModal({ open: false, order: null });

        // Refresh the requests list
        if (storeData) {
          fetchAllRequests(storeData._id);
        }
      }
    } catch (error) {
      console.error("❌ Error transferring order:", error);
      toast.error(error.response?.data?.message || "Failed to transfer order");
      throw error;
    }
  };

  const handleCompleteOrder = async (requestId, orderType) => {
    try {
      const endpoint =
        orderType === "community"
          ? `${API_BASE_URL}/api/community-medicine-orders/${requestId}/complete`
          : `${API_BASE_URL}/api/medicine-orders/${requestId}/complete`;

      const response = await axios.patch(endpoint, {
        storeNotes: "Order completed successfully",
      });

      if (response.data.success) {
        toast.success("Order marked as completed!");
        if (storeData) {
          fetchAllRequests(storeData._id);
        }
      }
    } catch (error) {
      console.error("Error completing order:", error);
      toast.error(error.response?.data?.message || "Failed to complete order");
    }
  };

  // Combine both types of requests
  const allRequests = [...communityRequests, ...regularRequests];

  const filteredRequests = allRequests.filter((request) => {
    // Filter by status - UPDATED FOR TRANSFERS
    const statusMatch =
      activeFilter === "All" ||
      (activeFilter === "Pending" && request.status === "pending") ||
      (activeFilter === "Approved" &&
        (request.status === "approved" || request.status === "accepted")) ||
      (activeFilter === "Rejected" && request.status === "rejected") ||
      (activeFilter === "Completed" && request.status === "completed") ||
      (activeFilter === "Transferred" && request.status === "transferred") ||
      (activeFilter === "Cancelled" && request.status === "cancelled");

    // Filter by type
    const typeMatch =
      activeType === "All" ||
      (activeType === "Community Bank" && request.type === "community") ||
      (activeType === "Regular Medicine" && request.type === "regular");

    return statusMatch && typeMatch;
  });

  const TransferModal = () => {
    const [selectedStore, setSelectedStore] = useState("");
    const [reason, setReason] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [transferring, setTransferring] = useState(false);
    const [distanceFilter, setDistanceFilter] = useState("50");
    const [specialtyFilter, setSpecialtyFilter] = useState("");

    // Fixed useEffect - using ref to track if we've already fetched
    useEffect(() => {
      if (
        transferModal.open &&
        storeData?._id &&
        !hasFetchedStoresRef.current
      ) {
        console.log("🔄 Fetching available stores...");
        fetchAvailableStores();
      }
    }, [transferModal.open, storeData?._id]);

    // Reset state when modal closes
    useEffect(() => {
      if (!transferModal.open) {
        setSelectedStore("");
        setReason("");
        setSearchTerm("");
        setDistanceFilter("50");
        setSpecialtyFilter("");
        // Don't reset the ref here - we want to keep track across modal openings
      }
    }, [transferModal.open]);

    const filteredStores = availableStores.filter(
      (store) =>
        store.storeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        store.specialization
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        store.city?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSubmit = async () => {
      if (!selectedStore || !reason.trim()) {
        toast.error("Please select a store and provide transfer reason");
        return;
      }

      setTransferring(true);
      try {
        const selectedStoreData = availableStores.find(
          (store) => store.id === selectedStore
        );

        if (!selectedStoreData) {
          toast.error("Selected store not found");
          return;
        }

        await handleTransferOrder(
          transferModal.order.id,
          selectedStoreData.id,
          selectedStoreData.storeName,
          reason.trim()
        );
      } catch (error) {
        console.error("Transfer error:", error);
      } finally {
        setTransferring(false);
      }
    };

    const handleStoreClick = (storeId) => {
      console.log("🟢 Store clicked, ID:", storeId);
      setSelectedStore(storeId);
    };

    const handleRefreshStores = () => {
      hasFetchedStoresRef.current = false;
      fetchAvailableStores();
    };

    return (
      <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 sm:p-4" role="dialog" aria-modal="true" aria-label="Transfer medicine order">
        <div className="bg-white rounded-t-xl sm:rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="border-b border-gray-200 px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  Transfer Medicine Order
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Select a store to transfer this order to
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefreshStores}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  disabled={storesLoading}
                >
                  {storesLoading ? "Refreshing..." : "Refresh Stores"}
                </button>
                <button
                  onClick={() => setTransferModal({ open: false, order: null })}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          {transferModal.order && (
            <div className="bg-blue-50 border-b border-blue-200 p-4">
              <h4 className="font-medium text-blue-800 mb-2">Order Details</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="font-medium text-blue-700">Medicine:</span>
                  <p className="text-blue-900">
                    {transferModal.order.medicine}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-blue-700">Quantity:</span>
                  <p className="text-blue-900">
                    {transferModal.order.quantity}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-blue-700">Farmer:</span>
                  <p className="text-blue-900">{transferModal.order.name}</p>
                </div>
                <div>
                  <span className="font-medium text-blue-700">Type:</span>
                  <p className="text-blue-900 capitalize">
                    {transferModal.order.type}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row">
            {/* Store List */}
            <div className="w-full md:w-1/2 md:border-r border-b md:border-b-0 border-gray-200 flex flex-col">
              <div className="p-4 border-b border-gray-200 space-y-3">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Search stores by name, specialty, or city..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-2">
                  <select
                    value={specialtyFilter}
                    onChange={(e) => setSpecialtyFilter(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Specialties</option>
                    <option value="General">General Veterinary Medicine</option>
                    <option value="Small Animal">Small Animal Medicine</option>
                    <option value="Large Animal">Large Animal Medicine</option>
                    <option value="Equine">Equine Medicine</option>
                  </select>

                  <select
                    value={distanceFilter}
                    onChange={(e) => setDistanceFilter(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="50">Any Distance</option>
                    <option value="10">Within 10 km</option>
                    <option value="20">Within 20 km</option>
                    <option value="30">Within 30 km</option>
                  </select>
                </div>

                <p className="text-sm text-gray-500">
                  {filteredStores.length} stores found
                  {specialtyFilter && ` • Specialty: ${specialtyFilter}`}
                  {distanceFilter !== "50" && ` • Within ${distanceFilter}km`}
                </p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {storesLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-3 text-gray-600">
                      Loading available stores...
                    </span>
                  </div>
                ) : availableStores.length === 0 ? (
                  <div className="text-center p-8 text-gray-500">
                    <Package size={48} className="mx-auto mb-3 text-gray-400" />
                    <p>No stores available for transfer</p>
                    <p className="text-sm mt-2">Please try again later</p>
                    <button
                      onClick={handleRefreshStores}
                      className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                ) : filteredStores.length === 0 ? (
                  <div className="text-center p-8 text-gray-500">
                    <Package size={48} className="mx-auto mb-3 text-gray-400" />
                    <p>No stores match your search</p>
                    <p className="text-sm">Try adjusting your search terms</p>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                    {filteredStores.map((store) => (
                      <div
                        key={store.id}
                        className={`border rounded-lg p-4 cursor-pointer transition-all ${
                          selectedStore === store.id
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
                            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                        onClick={() => handleStoreClick(store.id)}
                        style={{ userSelect: "none", WebkitUserSelect: "none" }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium text-gray-900">
                                {store.storeName}
                              </h4>
                              {selectedStore === store.id && (
                                <CheckCircle
                                  size={16}
                                  className="text-blue-600"
                                />
                              )}
                            </div>

                            <p className="text-sm text-gray-600 mb-2">
                              {store.specialization}
                            </p>

                            <div className="space-y-1 text-xs text-gray-500">
                              <div className="flex items-center gap-1">
                                <MapPin size={12} />
                                <span>
                                  {store.city}, {store.state}
                                </span>
                                <span className="text-orange-600 font-medium ml-1">
                                  • {store.distance ?? "—"}
                                </span>
                              </div>

                              <div className="flex items-center gap-1">
                                <Phone size={12} />
                                <span>{store.contact}</span>
                              </div>

                              {/* Store transfer statistics (null when the server has no data) */}
                              {(store.acceptanceRate != null || store.avgResponseTime != null) && (
                                <div className="flex items-center gap-2 mt-2 text-xs">
                                  {store.acceptanceRate != null && (
                                    <span className="text-green-600 font-medium bg-green-50 px-2 py-1 rounded">
                                      {store.acceptanceRate}% acceptance
                                    </span>
                                  )}
                                  {store.avgResponseTime != null && (
                                    <span className="text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                      {store.avgResponseTime}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Transfer Details */}
            <div className="w-full md:w-1/2 flex flex-col">
              <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">
                    Transfer Details
                  </h4>

                  {/* Selected Store Preview */}
                  {selectedStore ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center gap-2 text-green-800 mb-2">
                        <CheckCircle size={16} />
                        <span className="font-medium">Store Selected</span>
                      </div>
                      <p className="text-sm text-green-700">
                        This order will be transferred to{" "}
                        <strong>
                          {
                            availableStores.find((s) => s.id === selectedStore)
                              ?.storeName
                          }
                        </strong>
                        . They will receive all order details and can contact
                        the farmer directly.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center gap-2 text-yellow-800">
                        <Clock size={16} />
                        <span className="font-medium">Select a Store</span>
                      </div>
                      <p className="text-sm text-yellow-700 mt-1">
                        Please select a store from the list to proceed with the
                        transfer.
                      </p>
                    </div>
                  )}

                  {/* Transfer Reason */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Reason for Transfer *
                    </label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Explain why you are transferring this order (e.g., out of stock, specialized medicine required, location convenience, etc.)"
                      rows="6"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      This reason will be shared with the farmer and the
                      receiving store.
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="border-t border-gray-200 p-6 bg-gray-50">
                <div className="flex gap-3">
                  <button
                    onClick={() =>
                      setTransferModal({ open: false, order: null })
                    }
                    disabled={transferring}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!selectedStore || !reason.trim() || transferring}
                    className="flex-1 px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-orange-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
                  >
                    {transferring ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Transferring...
                      </>
                    ) : (
                      <>
                        <Truck size={18} />
                        Transfer Order
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const statusToneOf = (status) =>
    ({
      pending: "amber",
      approved: "green",
      accepted: "green",
      completed: "green",
      rejected: "red",
      transferred: "blue",
      cancelled: "gray",
    }[status] || "gray");
  const priorityToneOf = (p) => ({ high: "red", medium: "amber", low: "green" }[p] || "gray");
  const cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : "");

  const q = searchTerm.trim().toLowerCase();
  const visibleRequests = filteredRequests.filter(
    (r) =>
      !q ||
      [r.name, r.organization, r.medicine]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
  );

  const statusTabs = filterTabs.map((label) => ({ key: label, label }));
  const typeTabs = requestTypes.map((label) => ({ key: label, label }));

  const acceptRequest = (request) =>
    request.type === "community"
      ? handleAcceptCommunity(request.id)
      : handleAcceptRegular(request.id, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)); // 7 days from now
  const rejectRequest = (request) =>
    request.type === "community"
      ? handleRejectCommunity(request.id)
      : handleRejectRegular(request.id);
  const contactFarmer = (request) => {
    if (request.farmerContact && request.farmerContact !== "Contact not available") {
      window.open(`tel:${request.farmerContact}`);
    } else {
      toast.error("Contact information not available");
    }
  };

  const renderActions = (request) => (
    <div className="flex flex-wrap justify-end gap-1.5">
      {request.status === "pending" && (
        <>
          <button type="button" onClick={() => acceptRequest(request)} className={`${rowBtn} text-green-700 border-green-200 hover:bg-green-50`}>
            <Check size={14} aria-hidden="true" />
            Accept
          </button>
          <button type="button" onClick={() => rejectRequest(request)} className={`${rowBtn} text-red-700 border-red-200 hover:bg-red-50`}>
            <X size={14} aria-hidden="true" />
            Reject
          </button>
          {request.type === "regular" && (
            <button type="button" onClick={() => setTransferModal({ open: true, order: request })} className={rowBtn}>
              <Truck size={14} aria-hidden="true" />
              Transfer
            </button>
          )}
        </>
      )}
      {(request.status === "approved" || request.status === "accepted") && (
        <button type="button" onClick={() => handleCompleteOrder(request.id, request.type)} className={`${rowBtn} text-green-700 border-green-200 hover:bg-green-50`}>
          <CheckCircle size={14} aria-hidden="true" />
          Mark completed
        </button>
      )}
      <button type="button" onClick={() => setDetail(request)} className={rowBtn}>
        Details
      </button>
    </div>
  );

  const stat = (fn) => allRequests.filter(fn).length;

  return (
    <>
      {transferModal.open && <TransferModal />}

      <PageHeader
        title="Medicine requests"
        description="Review, approve and fulfil orders from farmers."
        actions={
          <button
            type="button"
            onClick={() => storeData && fetchAllRequests(storeData._id)}
            disabled={loading || !storeData}
            className={secondaryBtn}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <section aria-label="Request summary" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-4">
        <StatCard icon={ClipboardList} tone="blue" label="Total requests" value={allRequests.length} />
        <StatCard icon={Clock} tone="amber" label="Pending" value={stat((r) => r.status === "pending")} />
        <StatCard icon={DollarSign} tone="blue" label="Regular orders" value={stat((r) => r.type === "regular")} />
        <StatCard icon={Package} tone="green" label="Community orders" value={stat((r) => r.type === "community")} />
      </section>

      <Panel padded={false}>
        <div className="flex flex-col gap-3 px-4 py-3 border-b border-gray-200">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="overflow-x-auto">
              <SegmentedTabs tabs={statusTabs} value={activeFilter} onChange={setActiveFilter} label="Status" />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <div className="overflow-x-auto">
                <SegmentedTabs tabs={typeTabs} value={activeType} onChange={setActiveType} label="Order type" />
              </div>
              <div className="relative sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search farmer or medicine"
                  aria-label="Search requests"
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-4"><LoadingState label="Loading requests" /></div>
        ) : visibleRequests.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Package}
              title="No requests found"
              description={
                activeFilter !== "All" || activeType !== "All" || q
                  ? "Try changing your filters to see more requests."
                  : "No medicine requests available at the moment."
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <caption className="sr-only">Medicine requests</caption>
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="py-2 px-4 font-medium">Farmer</th>
                    <th scope="col" className="py-2 px-4 font-medium">Medicine</th>
                    <th scope="col" className="py-2 px-4 font-medium">Qty</th>
                    <th scope="col" className="py-2 px-4 font-medium">Price</th>
                    <th scope="col" className="py-2 px-4 font-medium">Status</th>
                    <th scope="col" className="py-2 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleRequests.map((request) => (
                    <tr key={`${request.type}-${request.id}`} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="py-2 px-4">
                        <div className="font-medium text-gray-900">{request.name}</div>
                        <div className="text-xs text-gray-500">{request.organization} {request.date}</div>
                      </td>
                      <td className="py-2 px-4">
                        <div className="text-gray-900">{request.medicine}</div>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          <StatusBadge tone={request.type === "community" ? "blue" : "gray"}>
                            {request.type === "community" ? "Community" : "Regular"}
                          </StatusBadge>
                          {request.priority && (
                            <StatusBadge tone={priorityToneOf(request.priority)}>{request.priority} priority</StatusBadge>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-4 text-gray-600 tabular-nums">{request.quantity}</td>
                      <td className={`py-2 px-4 ${request.price === "FREE" ? "text-green-700 font-medium" : "text-gray-900"}`}>{request.price}</td>
                      <td className="py-2 px-4">
                        <StatusBadge tone={statusToneOf(request.status)}>{cap(request.status)}</StatusBadge>
                      </td>
                      <td className="py-2 px-4">{renderActions(request)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="md:hidden divide-y divide-gray-100">
              {visibleRequests.map((request) => (
                <li key={`${request.type}-${request.id}`} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">{request.medicine}</p>
                      <p className="text-sm text-gray-600">{request.name} - {request.quantity}</p>
                      <p className="text-xs text-gray-500">{request.date}</p>
                    </div>
                    <StatusBadge tone={statusToneOf(request.status)}>{cap(request.status)}</StatusBadge>
                  </div>
                  <div className="mt-3 [&>div]:justify-start">{renderActions(request)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4" role="dialog" aria-modal="true" aria-label="Request details">
          <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-xl sm:rounded-xl shadow-xl">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-200">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900">{detail.medicine}</h2>
                <p className="text-sm text-gray-600">{detail.name}{detail.organization ? ` - ${detail.organization}` : ""}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <StatusBadge tone={statusToneOf(detail.status)}>{cap(detail.status)}</StatusBadge>
                  <StatusBadge tone={detail.type === "community" ? "blue" : "gray"}>
                    {detail.type === "community" ? "Community" : "Regular"}
                  </StatusBadge>
                  {detail.priority && <StatusBadge tone={priorityToneOf(detail.priority)}>{detail.priority} priority</StatusBadge>}
                </div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" className="text-gray-400 hover:text-gray-600">
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-3 text-sm text-gray-600">
              <dl className="grid grid-cols-3 gap-3">
                <div><dt className="text-xs text-gray-500">Quantity</dt><dd className="text-gray-900">{detail.quantity}</dd></div>
                <div><dt className="text-xs text-gray-500">Price</dt><dd className={detail.price === "FREE" ? "text-green-700 font-medium" : "text-gray-900"}>{detail.price}</dd></div>
                <div><dt className="text-xs text-gray-500">Date</dt><dd className="text-gray-900">{detail.date}</dd></div>
              </dl>

              <div className="flex items-start gap-2">
                <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span>{detail.distance}</span>
                  {detail.originalData?.farmerDetails && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      {detail.originalData.farmerDetails.village && `${detail.originalData.farmerDetails.village}, `}
                      {detail.originalData.farmerDetails.city} {detail.originalData.farmerDetails.state} {detail.originalData.farmerDetails.pincode}
                    </div>
                  )}
                  {!detail.originalData?.farmerDetails && detail.originalData?.farmerLocation && (
                    <div className="text-xs text-gray-500 mt-0.5">{detail.originalData.farmerLocation}</div>
                  )}
                </div>
              </div>

              {detail.type === "regular" && detail.animalDetails && (
                <div className="p-3 bg-gray-50 rounded-lg space-y-0.5">
                  <p className="font-medium text-gray-700">Animal details</p>
                  <div><strong>Type:</strong> {detail.animalDetails.type}</div>
                  <div><strong>Count:</strong> {detail.animalDetails.count} animals</div>
                  {detail.animalDetails.weight && <div><strong>Weight:</strong> {detail.animalDetails.weight} kg</div>}
                  {detail.animalDetails.age && <div><strong>Age:</strong> {detail.animalDetails.age}</div>}
                  {detail.animalDetails.symptoms && <div><strong>Symptoms:</strong> {detail.animalDetails.symptoms}</div>}
                </div>
              )}

              {detail.type === "regular" && detail.deliveryOption && (
                <div className="p-3 bg-gray-50 rounded-lg">
                  <strong>Delivery:</strong>{" "}
                  {detail.deliveryOption === "delivery" ? "Home Delivery" : "Store Pickup"}
                  {detail.deliveryAddress && ` - ${detail.deliveryAddress}`}
                </div>
              )}

              {detail.type === "community" && detail.originalData && (
                <div className="p-3 bg-gray-50 rounded-lg space-y-0.5">
                  <p className="font-medium text-gray-700">Community medicine</p>
                  <p>
                    {detail.originalData.isFree ? "Free Medicine" : "Paid Service"} - Requested on{" "}
                    {new Date(detail.originalData.requestDate).toLocaleDateString()}
                  </p>
                  {detail.originalData.farmerNotes && (
                    <p><strong>Farmer notes:</strong> {detail.originalData.farmerNotes}</p>
                  )}
                </div>
              )}

              {detail.status === "rejected" && detail.rejectionReason && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
                  <strong>Rejection reason:</strong> {detail.rejectionReason}
                </div>
              )}

              {detail.status === "transferred" && detail.originalData?.transferredToStore && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 space-y-0.5">
                  <p><strong>Transferred to:</strong> {detail.originalData.transferredToStore.storeName}</p>
                  {detail.originalData.transferredToStore.transferReason && (
                    <p><strong>Reason:</strong> {detail.originalData.transferredToStore.transferReason}</p>
                  )}
                  {detail.originalData.transferredToStore.transferDate && (
                    <p><strong>Transferred on:</strong> {new Date(detail.originalData.transferredToStore.transferDate).toLocaleDateString()}</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-200">
              {detail.status !== "pending" && (
                <button type="button" onClick={() => contactFarmer(detail)} className={secondaryBtn}>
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
