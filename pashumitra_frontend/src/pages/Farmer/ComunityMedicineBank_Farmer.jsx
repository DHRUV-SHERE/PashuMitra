"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import {
  Calendar,
  MapPin,
  User,
  Package,
  Building,
  Mail,
  Shield,
  Search,
  Plus,
  X,
  Clock,
  ShoppingCart,
  Phone,
  AlertCircle,
  Minus,
} from "lucide-react";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../config/api";
import { PageHeader, Panel, StatCard, EmptyState, Skeleton } from "../../components/Dashboard";

export default function CommunityMedicineBank() {
  const [activeTab, setActiveTab] = useState("available");
  const [storeData, setStoreData] = useState(null);
  const [farmerData, setFarmerData] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(null);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [quantityModal, setQuantityModal] = useState(false);
  const [requestQuantity, setRequestQuantity] = useState(1);
  const [farmerNotes, setFarmerNotes] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      if (user.role === "MedicalStore") {
        setStoreData(user);
        console.log("Store user data loaded:", user);
      } else if (user.role === "Farmer") {
        setFarmerData(user);
        console.log("Farmer user data loaded:", user);
      }
    }

    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${API_BASE_URL}/api/community-medicines?status=Available&verified=true`
      );
      setMedicines(res.data.data || []);
    } catch (err) {
      console.error("Error fetching medicines:", err);
      toast.error("Failed to load medicines");
    } finally {
      setLoading(false);
    }
  };

  const openQuantityModal = (medicine) => {
    if (!farmerData) {
      toast.error("Please login as a farmer to request medicines");
      return;
    }

    setSelectedMedicine(medicine);
    setRequestQuantity(1);
    setFarmerNotes("");
    setQuantityModal(true);
  };

  const closeQuantityModal = () => {
    setQuantityModal(false);
    setSelectedMedicine(null);
    setRequestQuantity(1);
    setFarmerNotes("");
  };

  const handleQuantityChange = (change) => {
    if (!selectedMedicine) return;

    const newQuantity = requestQuantity + change;
    
    // Validate against available quantity
    if (newQuantity < 1) return;
    if (newQuantity > selectedMedicine.quantity) {
      toast.error(`Cannot request more than available quantity (${selectedMedicine.quantity})`);
      return;
    }
    
    // Validate against distribution limit
    const distributionLimit = selectedMedicine.distributionLimit || 5;
    if (newQuantity > distributionLimit) {
      toast.error(`Maximum ${distributionLimit} units allowed per request`);
      return;
    }

    setRequestQuantity(newQuantity);
  };

  const handleRequestMedicine = async () => {
    if (!farmerData || !selectedMedicine) {
      toast.error("Please login as a farmer to request medicines");
      return;
    }

    try {
      setOrderLoading(selectedMedicine._id);

      console.log("Starting medicine request for:", selectedMedicine._id);

      // Extract store ID properly
      let storeId;
      if (selectedMedicine.storeId && selectedMedicine.storeId._id) {
        storeId = selectedMedicine.storeId._id;
      } else if (selectedMedicine.storeId && typeof selectedMedicine.storeId === "string") {
        storeId = selectedMedicine.storeId;
      } else {
        // If storeId is not properly populated, fetch fresh data
        const medicineResponse = await axios.get(
          `${API_BASE_URL}/api/community-medicines/${selectedMedicine._id}`
        );
        const freshMedicine = medicineResponse.data.data;
        storeId = freshMedicine.storeId;
      }

      if (!storeId) {
        toast.error("Cannot place order: Store information is missing.");
        return;
      }

      const orderData = {
        medicineId: selectedMedicine._id,
        medicineName: selectedMedicine.medicineName,
        farmerId: farmerData._id,
        farmerName: farmerData.name || farmerData.email,
        farmerContact: farmerData.phone || "Not provided",
        farmerLocation: farmerData.location || "Not specified",
        storeId: storeId,
        quantityRequested: requestQuantity,
        farmerNotes: farmerNotes || `Requesting ${requestQuantity} unit(s) of ${selectedMedicine.medicineName} from community bank`,
        organizationName: selectedMedicine.organizationName,
      };

      console.log("Sending order data:", orderData);

      const response = await axios.post(
        `${API_BASE_URL}/api/community-medicine-orders`,
        orderData
      );

      if (response.data.success) {
        toast.success(
          `Medicine request for ${requestQuantity} unit(s) sent successfully! The store will contact you soon.`
        );
        fetchMedicines(); // Refresh the list
        closeQuantityModal();
      } else {
        toast.error(response.data.message || "Failed to request medicine");
      }
    } catch (err) {
      console.error("Error requesting medicine:", err);
      const errorMessage =
        err.response?.data?.message || "Failed to request medicine";
      toast.error(errorMessage);
    } finally {
      setOrderLoading(null);
    }
  };

  const handleContactDonor = (medicine) => {
    if (medicine.contactNumber || medicine.contactPerson) {
      const phoneNumber = medicine.contactNumber || medicine.contactPerson;
      window.open(`tel:${phoneNumber}`, "_self");
    } else {
      toast.error("Contact information not available");
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      Available: { color: "bg-green-100 text-green-800", label: "Available" },
      Distributed: { color: "bg-gray-100 text-gray-800", label: "Distributed" },
      Expired: { color: "bg-red-100 text-red-800", label: "Expired" },
      "New/Unopened": {
        color: "bg-green-100 text-green-800",
        label: "New/Unopened",
      },
      Good: { color: "bg-blue-100 text-blue-800", label: "Good" },
      Fair: { color: "bg-yellow-100 text-yellow-800", label: "Fair" },
    };
    return statusConfig[status] || statusConfig["Available"];
  };

  const getDistributionLimitText = (medicine) => {
    const limit = medicine.distributionLimit || 5;
    return `Max ${limit} units per request`;
  };

  const q = search.trim().toLowerCase();
  const visibleMedicines = q
    ? medicines.filter((m) =>
        [m.medicineName || m.name, m.organizationName || m.donor, m.location]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      )
    : medicines;

  return (
    <div>
      {/* Quantity Modal */}
      <>
        {quantityModal && selectedMedicine && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <div
              className="bg-white rounded-xl max-w-md w-full p-5 max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-semibold text-gray-900">
                  Request Medicine
                </h3>
                <button
                  onClick={closeQuantityModal}
                  aria-label="Close"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">Medicine:</p>
                <p className="font-medium text-gray-900">
                  {selectedMedicine.medicineName}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Available: {selectedMedicine.quantity} units
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {getDistributionLimitText(selectedMedicine)}
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity Requested
                </label>
                <div className="flex items-center justify-between max-w-xs">
                  <button
                    onClick={() => handleQuantityChange(-1)}
                    disabled={requestQuantity <= 1}
                    className="w-11 h-11 rounded-full border border-gray-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-xl font-semibold mx-4 min-w-8 text-center">
                    {requestQuantity}
                  </span>
                  <button
                    onClick={() => handleQuantityChange(1)}
                    disabled={requestQuantity >= Math.min(selectedMedicine.quantity, selectedMedicine.distributionLimit || 5)}
                    className="w-11 h-11 rounded-full border border-gray-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={farmerNotes}
                  onChange={(e) => setFarmerNotes(e.target.value)}
                  placeholder="Any special requirements or notes for the store..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={closeQuantityModal}
                  className="flex-1 min-h-[44px] px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-150"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestMedicine}
                  disabled={orderLoading === selectedMedicine._id}
                  className="flex-1 min-h-[44px] bg-blue-600 text-white text-sm font-medium px-4 rounded-lg hover:bg-blue-700 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {orderLoading === selectedMedicine._id ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      Requesting...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      Request {requestQuantity} Unit{requestQuantity > 1 ? 's' : ''}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </>

      <PageHeader
        title="Community Medicine Bank"
        description="Access donated medicines from verified medical stores. Request medicines you need for free."
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine or organization"
              aria-label="Search community medicines"
              className="w-full min-h-[44px] pl-9 pr-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        }
      />

      {activeTab === "available" ? (
        <div key="available">
          {!loading && (
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-3 gap-4 mb-4">
              <StatCard icon={Package} tone="blue" label="Medicines available" value={medicines.length} />
              <StatCard
                icon={ShoppingCart}
                tone="green"
                label="Total units"
                value={medicines.reduce((sum, m) => sum + (Number(m.quantity) || 0), 0)}
              />
              <StatCard icon={Building} tone="amber" label="Showing" value={visibleMedicines.length} />
            </div>
          )}

          <div className="grid gap-4 xl:grid-cols-12 items-start">
            <div className="xl:col-span-9">
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading medicines">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-56 w-full rounded-xl" />
                  ))}
                </div>
              ) : visibleMedicines.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title={search ? "No matching medicines" : "No medicines available"}
                  description={
                    search
                      ? "Try a different search."
                      : "Check back later for available community medicines."
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                  {visibleMedicines.map((medicine) => {
                    const statusBadge = getStatusBadge(medicine.status || medicine.condition);

                    return (
                      <Panel key={medicine._id || medicine.id} className="flex flex-col">
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <h3 className="text-base font-semibold text-gray-900">
                            {medicine.medicineName || medicine.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${statusBadge.color}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>

                        <div className="space-y-1.5 mb-3 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Package className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
                            <span>Type: {medicine.medicineType || medicine.type}</span>
                          </div>
                          <div className="flex items-center">
                            <span className="font-medium">Quantity: {medicine.quantity} units</span>
                          </div>
                          {medicine.expiryDate && (
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
                              <span>Expires: {new Date(medicine.expiryDate).toLocaleDateString()}</span>
                            </div>
                          )}
                          <div className="flex items-center">
                            <User className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
                            <span>Organization: {medicine.organizationName || medicine.donor}</span>
                          </div>
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
                            <span>Location: {medicine.location}</span>
                          </div>
                          {medicine.storeId ? (
                            <div className="flex items-center">
                              <Building className="w-4 h-4 mr-2 shrink-0 text-purple-500" aria-hidden="true" />
                              <span className="break-all">Store: {medicine.storeId.email}</span>
                            </div>
                          ) : (
                            <div className="flex items-center text-yellow-700">
                              <span>Store information loading...</span>
                            </div>
                          )}
                          {medicine.distributionLimit && (
                            <div className="flex items-center text-blue-700">
                              <span>{getDistributionLimitText(medicine)}</span>
                            </div>
                          )}
                        </div>

                        {medicine.description && (
                          <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-600">{medicine.description}</p>
                          </div>
                        )}

                        {medicine.isFree && (
                          <div className="mb-3">
                            <span className="inline-block px-2 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                              Free Medicine
                            </span>
                          </div>
                        )}

                        <div className="flex gap-2 mt-auto">
                          <button
                            onClick={() => openQuantityModal(medicine)}
                            disabled={
                              orderLoading === (medicine._id || medicine.id) ||
                              (medicine.status && medicine.status !== "Available") ||
                              !farmerData
                            }
                            className="flex-1 min-h-[44px] bg-blue-600 text-white px-3 rounded-lg hover:bg-blue-700 transition-colors duration-150 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            {orderLoading === (medicine._id || medicine.id) ? (
                              <>
                                <Clock className="w-4 h-4 animate-spin" aria-hidden="true" />
                                Requesting...
                              </>
                            ) : (
                              <>
                                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                                {!farmerData ? "Login to Request" : "Request Medicine"}
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleContactDonor(medicine)}
                            className="min-h-[44px] px-3 border border-gray-300 bg-white text-gray-800 rounded-lg hover:bg-gray-50 transition-colors duration-150 text-sm font-medium flex items-center gap-2"
                          >
                            <Phone className="w-4 h-4" aria-hidden="true" />
                            Contact
                          </button>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
              )}
            </div>

            {/* How it works */}
            <Panel title="How it works" className="xl:col-span-3">
              <ol className="space-y-4">
                {[
                  { icon: Package, tint: "bg-blue-50 text-blue-600", title: "Browse medicines", text: "View available community-donated medicines from verified stores." },
                  { icon: ShoppingCart, tint: "bg-green-50 text-green-600", title: "Request medicine", text: "Choose quantity and send request for the medicine you need." },
                  { icon: Phone, tint: "bg-purple-50 text-purple-600", title: "Get medicine", text: "The store will contact you to arrange pickup." },
                ].map((step) => {
                  const StepIcon = step.icon;
                  return (
                    <li key={step.title} className="flex gap-3">
                      <span className={`h-9 w-9 shrink-0 rounded-lg flex items-center justify-center ${step.tint}`}>
                        <StepIcon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h4 className="text-sm font-medium text-gray-900">{step.title}</h4>
                        <p className="text-sm text-gray-600">{step.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          </div>
        </div>
      ) : (
        <div key="donate">
          <Panel title="Medicine donation" description="Only verified medical stores can donate medicines to the community bank.">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-yellow-800 text-sm">
                <strong>Medical Store Owners:</strong> Please login with your store account to donate medicines.
              </p>
            </div>
            <button
              onClick={() => setActiveTab("available")}
              className="bg-blue-600 text-white min-h-[44px] px-5 rounded-lg hover:bg-blue-700 transition-colors duration-150 text-sm font-medium"
            >
              Back to Available Medicines
            </button>
          </Panel>
        </div>
      )}
    </div>
  );
}
