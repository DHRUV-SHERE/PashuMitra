"use client";

import { useState, useEffect } from "react";
import {
  Search,
  ChevronDown,
  Plus,
  Minus,
  X,
  Clock,
  Eye,
  MapPin,
  Store,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL, apiFetch } from "../../config/api";
import { PageHeader, Panel, EmptyState, StarRating, StatusBadge } from "../../components/Dashboard";

export default function MedicineSearch() {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchBy, setSearchBy] = useState("Medicine Name");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [medicines, setMedicines] = useState([]);
  const [farmerData, setFarmerData] = useState(null);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [orderModal, setOrderModal] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [selectedStore, setSelectedStore] = useState("all");
  const [nearbyStores, setNearbyStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(false);

  const navigate = useNavigate();

  // Order form state
  const [orderForm, setOrderForm] = useState({
    quantity: 1,
    animalType: "",
    animalCount: 1,
    animalWeight: "",
    animalAge: "",
    symptoms: "",
    deliveryOption: "pickup",
    deliveryAddress: "",
    farmerNotes: "",
  });

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user && user.role === "Farmer") {
      setFarmerData(user);
    }
    fetchMedicines();
    fetchNearbyStores();
  }, []);

  const fetchMedicines = async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/medicines/available`);
      const data = await res.json();
      console.log("Fetched medicines:", data);
      setMedicines(data);
    } catch (err) {
      console.error("Error fetching medicines:", err);
      toast.error("Failed to load medicines");
    }
  };

  const fetchNearbyStores = async () => {
    try {
      setStoresLoading(true);
      const res = await apiFetch(`${API_BASE_URL}/api/stores`);
      const data = await res.json();
      console.log("Fetched stores:", data);
      setNearbyStores(data);
    } catch (err) {
      console.error("Error fetching stores:", err);
      toast.error("Failed to load nearby stores");
    } finally {
      setStoresLoading(false);
    }
  };

  const openOrderModal = (medicine) => {
    if (!farmerData) {
      toast.error("Please login as a farmer to order medicines");
      return;
    }
    setSelectedMedicine(medicine);
    setOrderForm({
      quantity: 1,
      animalType: "",
      animalCount: 1,
      animalWeight: "",
      animalAge: "",
      symptoms: "",
      deliveryOption: "pickup",
      deliveryAddress: "",
      farmerNotes: "",
    });
    setOrderModal(true);
  };

  const openDetailModal = (medicine) => {
    setSelectedMedicine(medicine);
    setDetailModal(true);
  };

  const closeModals = () => {
    setOrderModal(false);
    setDetailModal(false);
    setSelectedMedicine(null);
  };

  const handleOrderSubmit = async () => {
    if (!farmerData || !selectedMedicine) return;

    // Validate form
    if (!orderForm.animalType || !orderForm.animalCount) {
      toast.error("Please fill in animal type and count");
      return;
    }

    if (orderForm.quantity > selectedMedicine.quantity) {
      toast.error(
        `Cannot order more than available quantity (${selectedMedicine.quantity})`
      );
      return;
    }

    try {
      setOrderLoading(true);

      const orderData = {
        medicineId: selectedMedicine._id,
        storeId: selectedMedicine.storeId,
        farmerId: farmerData._id,
        farmerName: farmerData.name || farmerData.email,
        farmerContact: farmerData.phone || "Not provided",
        farmerLocation: farmerData.location || "Not specified",
        animalType: orderForm.animalType,
        animalCount: orderForm.animalCount,
        animalWeight: orderForm.animalWeight,
        animalAge: orderForm.animalAge,
        symptoms: orderForm.symptoms,
        quantityRequested: orderForm.quantity,
        deliveryOption: orderForm.deliveryOption,
        deliveryAddress: orderForm.deliveryAddress,
        farmerNotes: orderForm.farmerNotes,
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/medicine-orders`,
        orderData
      );

      if (response.data.success) {
        toast.success(
          "Medicine order placed successfully! The store will contact you soon."
        );
        closeModals();
        fetchMedicines(); // Refresh medicine list
      }
    } catch (error) {
      console.error("Error placing order:", error);
      toast.error(error.response?.data?.message || "Failed to place order");
    } finally {
      setOrderLoading(false);
    }
  };

  const searchOptions = ["Medicine Name", "Category", "Manufacturer"];

  const filteredMedicines = medicines.filter((medicine) => {
    if (!searchTerm) {
      return selectedStore === "all"
        ? true
        : medicine.storeId === selectedStore;
    }

    let matchesSearch = false;
    switch (searchBy) {
      case "Medicine Name":
        matchesSearch = medicine.name
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
        break;
      case "Category":
        matchesSearch = medicine.category
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
        break;
      case "Manufacturer":
        matchesSearch = medicine.manufacturer
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
        break;
      default:
        matchesSearch = medicine.name
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
    }

    const matchesStore =
      selectedStore === "all" ? true : medicine.storeId === selectedStore;

    return matchesSearch && matchesStore;
  });

  const storeById = (id) => nearbyStores.find((s) => String(s.id) === String(id));
  const storeMeta = (s) =>
    [
      s.rating != null && s.ratingCount > 0 ? `${Number(s.rating).toFixed(1)} stars (${s.ratingCount})` : null,
      s.distance || null,
    ]
      .filter(Boolean)
      .join(", ");

  const navigateToStores = () => {
    navigate("/farmer/nearbystore");
  };

  return (
    <div>
      {/* Order Modal */}
      <>
        {orderModal && selectedMedicine && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <div
              className="bg-white rounded-lg max-w-2xl w-full max-h-[90dvh] overflow-y-auto"
            >
              <div className="p-4 sm:p-5 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-semibold text-gray-900">
                    Order Medicine
                  </h3>
                  <button
                    onClick={closeModals}
                    aria-label="Close"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                {/* Medicine Info */}
                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                  <h4 className="font-semibold text-gray-900 mb-2">
                    {selectedMedicine.name}
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>Price: ₹{selectedMedicine.price}</div>
                    <div>Available: {selectedMedicine.quantity} units</div>
                    <div>Manufacturer: {selectedMedicine.manufacturer}</div>
                    <div>
                      Store: {selectedMedicine.storeName || "Store Information"}
                    </div>
                  </div>
                </div>

                {/* Order Form */}
                <div className="space-y-4">
                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity Required
                    </label>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() =>
                          setOrderForm((prev) => ({
                            ...prev,
                            quantity: Math.max(1, prev.quantity - 1),
                          }))
                        }
                        className="w-11 h-11 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50" aria-label="Adjust quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-lg font-semibold min-w-8 text-center">
                        {orderForm.quantity}
                      </span>
                      <button
                        onClick={() =>
                          setOrderForm((prev) => ({
                            ...prev,
                            quantity: Math.min(
                              selectedMedicine.quantity,
                              prev.quantity + 1
                            ),
                          }))
                        }
                        className="w-11 h-11 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50" aria-label="Adjust quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <div className="ml-4 text-sm text-gray-600">
                        Total: ₹{selectedMedicine.price * orderForm.quantity}
                      </div>
                    </div>
                  </div>

                  {/* Animal Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Animal Type *
                      </label>
                      <select
                        value={orderForm.animalType}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            animalType: e.target.value,
                          }))
                        }
                        className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="">Select Animal Type</option>
                        <option value="Cattle">Cattle</option>
                        <option value="Poultry">Poultry</option>
                        <option value="Sheep">Sheep</option>
                        <option value="Goat">Goat</option>
                        <option value="Pig">Pig</option>
                        <option value="Horse">Horse</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Number of Animals *
                      </label>
                      <input
                        type="number"
                        value={orderForm.animalCount}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            animalCount: parseInt(e.target.value) || 1,
                          }))
                        }
                        min="1"
                        className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Average Weight (kg)
                      </label>
                      <input
                        type="number"
                        value={orderForm.animalWeight}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            animalWeight: e.target.value,
                          }))
                        }
                        placeholder="Optional"
                        className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Animal Age
                      </label>
                      <input
                        type="text"
                        value={orderForm.animalAge}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            animalAge: e.target.value,
                          }))
                        }
                        placeholder="e.g., 2 years, 6 months"
                        className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* Symptoms */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Symptoms or Condition
                    </label>
                    <textarea
                      value={orderForm.symptoms}
                      onChange={(e) =>
                        setOrderForm((prev) => ({
                          ...prev,
                          symptoms: e.target.value,
                        }))
                      }
                      placeholder="Describe the symptoms or condition of your animals..."
                      rows="3"
                      className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Delivery Options */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Delivery Option
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center min-h-[44px]">
                        <input
                          type="radio"
                          value="pickup"
                          checked={orderForm.deliveryOption === "pickup"}
                          onChange={(e) =>
                            setOrderForm((prev) => ({
                              ...prev,
                              deliveryOption: e.target.value,
                            }))
                          }
                          className="mr-2"
                        />
                        Store Pickup
                      </label>
                      <label className="flex items-center min-h-[44px]">
                        <input
                          type="radio"
                          value="delivery"
                          checked={orderForm.deliveryOption === "delivery"}
                          onChange={(e) =>
                            setOrderForm((prev) => ({
                              ...prev,
                              deliveryOption: e.target.value,
                            }))
                          }
                          className="mr-2"
                        />
                        Home Delivery
                      </label>
                    </div>
                  </div>

                  {orderForm.deliveryOption === "delivery" && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Delivery Address
                      </label>
                      <textarea
                        value={orderForm.deliveryAddress}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            deliveryAddress: e.target.value,
                          }))
                        }
                        placeholder="Enter your complete delivery address..."
                        rows="2"
                        className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}

                  {/* Additional Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Additional Notes
                    </label>
                    <textarea
                      value={orderForm.farmerNotes}
                      onChange={(e) =>
                        setOrderForm((prev) => ({
                          ...prev,
                          farmerNotes: e.target.value,
                        }))
                      }
                      placeholder="Any additional information for the store..."
                      rows="2"
                      className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-gray-200 bg-gray-50">
                <div className="flex gap-3">
                  <button
                    onClick={closeModals}
                    className="flex-1 min-h-[44px] px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-150"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleOrderSubmit}
                    disabled={
                      orderLoading ||
                      !orderForm.animalType ||
                      !orderForm.animalCount
                    }
                    className="flex-1 min-h-[44px] bg-blue-600 text-white text-sm font-medium px-4 rounded-lg hover:bg-blue-700 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {orderLoading ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        Placing Order...
                      </>
                    ) : (
                      `Place Order - ₹${
                        selectedMedicine.price * orderForm.quantity
                      }`
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>

      {/* Details Modal */}
      <>
        {detailModal && selectedMedicine && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <div
              className="bg-white rounded-lg max-w-2xl w-full max-h-[90dvh] overflow-y-auto"
            >
              <div className="p-4 sm:p-5 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Medicine Details
                  </h3>
                  <button
                    onClick={closeModals}
                    aria-label="Close"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Information */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900 border-b pb-2">
                      Basic Information
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Name:</span>
                        <span className="text-gray-900">
                          {selectedMedicine.name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Category:
                        </span>
                        <span className="text-gray-900">
                          {selectedMedicine.category}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Type:</span>
                        <span className="text-gray-900">
                          {selectedMedicine.type}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Price:
                        </span>
                        <span className="text-green-600 font-semibold">
                          ₹{selectedMedicine.price}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stock & Status */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900 border-b pb-2">
                      Stock Information
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Status:
                        </span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            selectedMedicine.status === "In Stock"
                              ? "bg-green-100 text-green-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {selectedMedicine.status}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Available Quantity:
                        </span>
                        <span className="text-gray-900">
                          {selectedMedicine.quantity} units
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Expiry Date:
                        </span>
                        <span className="text-gray-900">
                          {selectedMedicine.expiry}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Manufacturer & Supplier */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900 border-b pb-2">
                      Manufacturing
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Manufacturer:
                        </span>
                        <span className="text-gray-900">
                          {selectedMedicine.manufacturer}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">
                          Supplier:
                        </span>
                        <span className="text-gray-900">
                          {selectedMedicine.supplier}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Composition & Description */}
                  <div className="space-y-4 md:col-span-2">
                    <h4 className="font-semibold text-gray-900 border-b pb-2">
                      Details
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <span className="font-medium text-gray-600 block mb-1">
                          Composition:
                        </span>
                        <p className="text-gray-900">
                          {selectedMedicine.composition}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600 block mb-1">
                          Description:
                        </span>
                        <p className="text-gray-900 text-sm">
                          {selectedMedicine.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-gray-200 bg-gray-50">
                <div className="flex justify-end">
                  <button
                    onClick={closeModals}
                    className="px-6 min-h-[44px] bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-150"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>

      <PageHeader
        title="Search Medicine"
        description="Available medicines from all medical stores."
        actions={
          <button
            onClick={navigateToStores}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 bg-white text-gray-800 text-sm font-medium hover:bg-gray-50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            Find Nearby Stores
          </button>
        }
      />

      {/* Search toolbar */}
      <Panel className="mb-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <label htmlFor="medSearch" className="block text-sm font-medium text-gray-700 mb-1">
              Search Medicine
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
              <input
                id="medSearch"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={`Enter ${searchBy.toLowerCase()}...`}
                className="w-full min-h-[44px] pl-9 pr-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          </div>

          {/* Search By Dropdown */}
          <div className="lg:col-span-3">
            <span className="block text-sm font-medium text-gray-700 mb-1">Search By</span>
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                aria-haspopup="listbox"
                aria-expanded={isDropdownOpen}
                className="w-full min-h-[44px] px-3 border border-gray-300 rounded-lg bg-white text-left text-sm flex items-center justify-between focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <span>{searchBy}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${isDropdownOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>

              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
                  {searchOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setSearchBy(option);
                        setIsDropdownOpen(false);
                      }}
                      className="w-full min-h-[44px] px-3 text-left text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg transition-colors duration-150"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Store Filter */}
          <div className="lg:col-span-3">
            <label htmlFor="medStore" className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Store
            </label>
            <div className="relative">
              <select
                id="medStore"
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="w-full min-h-[44px] pl-3 pr-9 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none appearance-none"
              >
                <option value="all">All Stores</option>
                {storesLoading ? (
                  <option disabled>Loading stores...</option>
                ) : (
                  nearbyStores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {store.name}
                      {storeMeta(store) ? ` (${storeMeta(store)})` : ""}
                    </option>
                  ))
                )}
              </select>
              <Store className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
            </div>
            {selectedStore !== "all" && storeById(selectedStore) && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                {storeById(selectedStore).rating != null && storeById(selectedStore).ratingCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <StarRating value={storeById(selectedStore).rating} size={13} label="Store rating" />
                    {Number(storeById(selectedStore).rating).toFixed(1)} ({storeById(selectedStore).ratingCount})
                  </span>
                ) : (
                  <span>No reviews yet</span>
                )}
                {storeById(selectedStore).isOpenNow === true && <StatusBadge tone="green">Open now</StatusBadge>}
                {storeById(selectedStore).isOpenNow === false && <StatusBadge tone="red">Closed</StatusBadge>}
                {storeById(selectedStore).nearbyMatch === "pincode" && <StatusBadge tone="blue">Same pincode</StatusBadge>}
                {storeById(selectedStore).nearbyMatch === "city" && <StatusBadge tone="gray">Same city</StatusBadge>}
              </div>
            )}
          </div>
        </div>

        {/* Active filters + results summary */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="text-sm text-gray-600 mr-auto">
            Showing {filteredMedicines.length} medicine
            {filteredMedicines.length !== 1 ? "s" : ""}
            {selectedStore !== "all" &&
              ` from ${nearbyStores.find((s) => s.id === selectedStore)?.name}`}
          </p>
          {searchTerm && (
            <span className="inline-flex items-center pl-3 pr-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              Search: &quot;{searchTerm}&quot;
              <button
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="ml-1 min-h-[44px] min-w-[44px] -my-3 flex items-center justify-center hover:text-blue-600"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </span>
          )}
          {selectedStore !== "all" && (
            <span className="inline-flex items-center pl-3 pr-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Store:{" "}
              {nearbyStores.find((s) => s.id === selectedStore)?.name || "Selected Store"}
              <button
                onClick={() => setSelectedStore("all")}
                aria-label="Clear store filter"
                className="ml-1 min-h-[44px] min-w-[44px] -my-3 flex items-center justify-center hover:text-green-600"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </span>
          )}
          {filteredMedicines.length > 0 && (
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedStore("all");
              }}
              className="min-h-[44px] px-2 text-blue-700 hover:underline text-sm font-medium"
            >
              Clear all filters
            </button>
          )}
        </div>
      </Panel>

      {/* Medicine Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
        {filteredMedicines.map((medicine) => (
          <Panel key={medicine._id} className="flex flex-col">
            {/* Header with stock status */}
            <div className="flex items-start justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-gray-900 flex-1">{medicine.name}</h3>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                  medicine.status === "In Stock"
                    ? "bg-green-100 text-green-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {medicine.status}
              </span>
            </div>

            {/* Medicine details */}
            <dl className="space-y-1.5 mb-3 text-sm">
              {[
                ["Category:", medicine.category],
                ["Manufacturer:", medicine.manufacturer],
                ["Type:", medicine.type],
                ["Available:", `${medicine.quantity} units`],
                ["Store:", medicine.storeName || "Store Info"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-gray-600">{k}</dt>
                  <dd className="text-gray-900 text-right">{v}</dd>
                </div>
              ))}
              {storeById(medicine.storeId)?.ratingCount > 0 && (
                <div className="flex justify-between items-center gap-3">
                  <dt className="text-gray-600">Store rating:</dt>
                  <dd className="inline-flex items-center gap-1.5 text-gray-900">
                    <StarRating value={storeById(medicine.storeId).rating} size={13} label="Store rating" />
                    ({storeById(medicine.storeId).ratingCount})
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Price:</dt>
                <dd className="font-semibold text-gray-900">₹{medicine.price}</dd>
              </div>
            </dl>

            {/* Composition */}
            <p className="text-sm text-gray-600 mb-4 leading-relaxed line-clamp-3">
              <strong>Composition:</strong> {medicine.composition}
            </p>

            {/* Action buttons */}
            <div className="flex gap-2 mt-auto">
              <button
                onClick={() => openDetailModal(medicine)}
                className="flex-1 min-h-[44px] px-3 border border-gray-300 bg-white text-gray-800 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors duration-150 flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                Details
              </button>
              <button
                onClick={() => openOrderModal(medicine)}
                className="flex-1 min-h-[44px] px-3 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={medicine.status !== "In Stock" || medicine.quantity === 0}
              >
                {medicine.status === "In Stock" && medicine.quantity > 0 ? "Order" : "Out of Stock"}
              </button>
            </div>
          </Panel>
        ))}
      </div>

      {filteredMedicines.length === 0 && (
        <EmptyState
          icon={Search}
          title="No medicines found"
          description={
            searchTerm || selectedStore !== "all"
              ? "No medicines match your current filters. Try adjusting your search criteria."
              : "No medicines are currently available in the system."
          }
          action={
            searchTerm || selectedStore !== "all" ? (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedStore("all");
                }}
                className="bg-blue-600 text-white min-h-[44px] px-5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-150"
              >
                Clear Filters
              </button>
            ) : null
          }
        />
      )}
    </div>
  );
}
