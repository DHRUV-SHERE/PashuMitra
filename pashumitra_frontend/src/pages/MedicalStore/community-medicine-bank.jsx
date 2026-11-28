"use client"

import { useState, useEffect } from "react";
import axios from "axios";
import { User, Package, Building, Shield, Search, Plus, X, Clock, ShoppingCart, Phone, RefreshCw, Loader2 } from "lucide-react"
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../config/api";
import {
  PageHeader, Panel, StatusBadge, EmptyState, LoadingState, SegmentedTabs,
  primaryBtn, secondaryBtn, rowBtn, inputCls,
} from "../../components/MedicalStore/StoreUI";

export default function CommunityMedicineBank() {
  const [activeTab, setActiveTab] = useState("available")
  const [storeData, setStoreData] = useState(null)
  const [farmerData, setFarmerData] = useState(null)
  const [formData, setFormData] = useState({
    organizationName: "",
    contactPerson: "",
    contactNumber: "",
    email: "",
    medicineName: "",
    composition: "",
    category: "",
    manufacturer: "",
    quantity: "",
    expiryDate: "",
    batchNumber: "",
    description: "",
    isFree: true,
    distributionLimit: 1
  })
  const [medicines, setMedicines] = useState([]);
  const [medicineDatabase, setMedicineDatabase] = useState([]);
  const [loading, setLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [listQuery, setListQuery] = useState("");

  useEffect(() => {
    // Check user type from localStorage
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      if (user.role === "MedicalStore") {
        setStoreData(user);
        console.log("🏪 Store user data loaded:", user);
      } else if (user.role === "Farmer") {
        setFarmerData(user);
        console.log("👨‍🌾 Farmer user data loaded:", user);
      }
    }
    
    fetchMedicines();
    fetchMedicineDatabase();
  }, []);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/community-medicines?status=Available&verified=true`);
      setMedicines(res.data.data || []);
      
      // Debug medicine data
      if (res.data.data && res.data.data.length > 0) {
        console.log("🔍 Medicine data analysis:");
        res.data.data.forEach((medicine, index) => {
          console.log(`Medicine ${index + 1}:`, {
            name: medicine.medicineName,
            storeId: medicine.storeId,
            storeIdType: typeof medicine.storeId,
            isObject: typeof medicine.storeId === 'object',
            has_id: medicine.storeId && medicine.storeId._id
          });
        });
      }
    } catch (err) {
      console.error("Error fetching medicines:", err);
      toast.error("Failed to load medicines");
    } finally {
      setLoading(false);
    }
  };

  const fetchMedicineDatabase = async () => {
    try {
      setSearchLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/medicine-list`);
      setMedicineDatabase(res.data || []);
    } catch (err) {
      console.error("Error fetching medicine database:", err);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleRequestMedicine = async (medicine) => {
    if (!farmerData) {
      toast.error("Please login as a farmer to request medicines");
      return;
    }

    try {
      setOrderLoading(medicine._id);
      
      console.log("🟡 Starting medicine request for:", medicine._id);
      console.log("🔍 Medicine data:", medicine);
      
      // Debug storeId
      console.log("🏪 StoreId analysis:", {
        storeId: medicine.storeId,
        type: typeof medicine.storeId,
        isNull: medicine.storeId === null,
        isObject: typeof medicine.storeId === 'object',
        isString: typeof medicine.storeId === 'string'
      });

      let validStoreId;

      // Case 1: storeId is populated as object
      if (medicine.storeId && typeof medicine.storeId === 'object' && medicine.storeId._id) {
        validStoreId = medicine.storeId._id;
        console.log("✅ Using populated store object ID:", validStoreId);
      }
      // Case 2: storeId is a string (not populated)
      else if (medicine.storeId && typeof medicine.storeId === 'string') {
        validStoreId = medicine.storeId;
        console.log("✅ Using string store ID:", validStoreId);
      }
      // Case 3: storeId is null or undefined - try to fetch fresh data
      else {
        console.log("❌ No valid storeId found in medicine data");
        
        // Try to fetch the medicine with proper population
        console.log("🔄 Fetching medicine with store details...");
        try {
          const medicineResponse = await axios.get(`${API_BASE_URL}/api/community-medicines/${medicine._id}`);
          const freshMedicine = medicineResponse.data.data;
          
          if (freshMedicine.storeId) {
            if (typeof freshMedicine.storeId === 'object' && freshMedicine.storeId._id) {
              validStoreId = freshMedicine.storeId._id;
            } else if (typeof freshMedicine.storeId === 'string') {
              validStoreId = freshMedicine.storeId;
            }
            console.log("✅ Retrieved storeId from fresh fetch:", validStoreId);
          } else {
            throw new Error("Store ID still missing after fresh fetch");
          }
        } catch (fetchError) {
          console.error("❌ Error fetching fresh medicine data:", fetchError);
          toast.error("This medicine is not properly associated with a store. Please contact support.");
          return;
        }
      }

      if (!validStoreId) {
        toast.error("Cannot place order: Store information is missing for this medicine.");
        return;
      }

      const orderData = {
        medicineId: medicine._id,
        medicineName: medicine.medicineName,
        farmerId: farmerData._id,
        farmerName: farmerData.name || farmerData.email,
        farmerContact: farmerData.phone || "8511646911",
        farmerLocation: farmerData.location || "Not specified",
        storeId: validStoreId,
        quantityRequested: 1,
        farmerNotes: "Requesting medicine from community bank",
        organizationName: medicine.organizationName
      };

      console.log("📤 Sending order data:", orderData);

      const response = await axios.post(
        `${API_BASE_URL}/api/community-medicine-orders`, 
        orderData,
        {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );
      
      console.log("✅ Order response received:", response.data);
      
      if (response.data.success) {
        toast.success("Medicine request sent successfully! The store will contact you soon.");
        fetchMedicines();
      } else {
        toast.error(response.data.message || "Failed to request medicine");
      }
      
    } catch (err) {
      console.error("❌ Error requesting medicine:", err);
      
      if (err.response) {
        console.error("🔴 Server Response Error:", {
          status: err.response.status,
          data: err.response.data,
          url: err.config.url
        });
        
        if (err.response.data.message) {
          toast.error(`Error: ${err.response.data.message}`);
        } else {
          toast.error(`Server error: ${err.response.status}`);
        }
      } else if (err.request) {
        console.error("🔴 Network Error:", err.request);
        toast.error("Network error: Could not connect to server");
      } else {
        console.error("🔴 Unexpected Error:", err.message);
        toast.error("Unexpected error: " + err.message);
      }
    } finally {
      setOrderLoading(null);
    }
  };

  const handleContactDonor = (medicine) => {
    if (medicine.contactNumber || medicine.contactPerson) {
      const phoneNumber = medicine.contactNumber || medicine.contactPerson
      window.open(`tel:${phoneNumber}`, '_self')
    } else {
      toast.error("Contact information not available")
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query.length > 1) {
      const results = medicineDatabase.filter(medicine =>
        medicine.name.toLowerCase().includes(query.toLowerCase()) ||
        medicine.composition.toLowerCase().includes(query.toLowerCase()) ||
        medicine.manufacturer.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(results);
      setShowSearchResults(true);
    } else {
      setShowSearchResults(false);
    }
  };

  const selectMedicine = (medicine) => {
    setFormData(prev => ({
      ...prev,
      medicineName: medicine.name,
      composition: medicine.composition,
      category: medicine.category,
      manufacturer: medicine.manufacturer
    }));
    setSearchQuery(medicine.name);
    setShowSearchResults(false);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setShowSearchResults(false);
    setFormData(prev => ({
      ...prev,
      medicineName: "",
      composition: "",
      category: "",
      manufacturer: ""
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if store is logged in
    if (!storeData) {
      toast.error("Please login as a Medical Store to donate medicines.");
      return;
    }

    try {
      // Use the actual store ID from localStorage
      const submitData = {
        ...formData,
        storeId: storeData._id, // Use actual store ID from localStorage
        quantity: parseInt(formData.quantity),
        distributionLimit: parseInt(formData.distributionLimit)
      };

      console.log("📤 Submitting medicine donation with store ID:", storeData._id);

      const response = await axios.post(`${API_BASE_URL}/api/community-medicines`, submitData);
      
      if (response.data.success) {
        toast.success("Medicine donated successfully! It will be available after admin verification.");
        
        // Clear the form after submission
        setFormData({
          organizationName: "",
          contactPerson: "",
          contactNumber: "",
          email: "",
          medicineName: "",
          composition: "",
          category: "",
          manufacturer: "",
          quantity: "",
          expiryDate: "",
          batchNumber: "",
          description: "",
          isFree: true,
          distributionLimit: 1
        });
        setSearchQuery("");

        // Refresh the available medicines list
        fetchMedicines();

        // Switch tab back to "Available Medicines"
        setActiveTab("available");
      } else {
        toast.error(response.data.message || "Failed to donate medicine");
      }
      
    } catch (err) {
      console.error("Error submitting medicine:", err);
      
      if (err.response && err.response.data) {
        toast.error("Failed to donate medicine: " + err.response.data.message);
      } else {
        toast.error("Failed to donate medicine. Please check your connection and try again.");
      }
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      "Available": { tone: "green", label: "Available" },
      "Distributed": { tone: "gray", label: "Distributed" },
      "Expired": { tone: "red", label: "Expired" }
    };
    return statusConfig[status] || statusConfig["Available"];
  };

  const tabs = [
    { key: "available", label: "Available medicines", count: medicines.length },
    { key: "donate", label: storeData ? "Donate medicine" : "Donate (store only)" },
  ];
  const handleTabChange = (key) => {
    if (key === "donate") {
      if (!storeData) {
        toast.error("Only Medical Stores can donate medicines. Please login as a store.");
        return;
      }
      setActiveTab("donate");
    } else {
      setActiveTab(key);
    }
  };

  const lq = listQuery.trim().toLowerCase();
  const visibleMedicines = medicines.filter(
    (m) =>
      !lq ||
      [m.medicineName, m.manufacturer, m.composition, m.organizationName, m.category]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(lq))
  );

  const storeLabel = (medicine) =>
    medicine.storeId
      ? typeof medicine.storeId === "object"
        ? medicine.storeId.storeName || "Associated Store"
        : "Verified Store"
      : "Store information loading...";

  const renderActions = (medicine) => (
    <div className="flex flex-wrap justify-end gap-1.5">
      <button
        type="button"
        onClick={() => handleRequestMedicine(medicine)}
        disabled={orderLoading === medicine._id || !farmerData}
        className={`${rowBtn} text-blue-700 border-blue-200 hover:bg-blue-50`}
      >
        {orderLoading === medicine._id ? (
          <>
            <Clock size={14} className="animate-spin" aria-hidden="true" />
            Requesting...
          </>
        ) : (
          <>
            <ShoppingCart size={14} aria-hidden="true" />
            {!farmerData ? "Farmers only" : "Request"}
          </>
        )}
      </button>
      <button type="button" onClick={() => handleContactDonor(medicine)} className={rowBtn}>
        <Phone size={14} aria-hidden="true" />
        Contact
      </button>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Community medicine bank"
        description="Share unused medicines with the community and browse donated stock."
        actions={
          activeTab === "available" ? (
            <>
              <button type="button" onClick={fetchMedicines} disabled={loading} className={secondaryBtn}>
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
                Refresh
              </button>
              <button type="button" onClick={() => handleTabChange("donate")} className={primaryBtn}>
                <Plus size={16} aria-hidden="true" />
                Donate medicine
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setActiveTab("available")} className={secondaryBtn}>
              Back to available medicines
            </button>
          )
        }
      />

      {(storeData || farmerData) && (
        <p className="mb-4 flex items-center gap-2 text-sm text-gray-600">
          {storeData ? <Building size={16} aria-hidden="true" /> : <User size={16} aria-hidden="true" />}
          <span>
            Signed in as {storeData ? "Medical Store" : "Farmer"}:{" "}
            <strong className="text-gray-900">{storeData ? storeData.email : farmerData.name || farmerData.email}</strong>
          </span>
        </p>
      )}

      {activeTab === "available" ? (
        <Panel padded={false}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3 border-b border-gray-200">
            <SegmentedTabs tabs={tabs} value={activeTab} onChange={handleTabChange} label="Community bank view" />
            <div className="relative sm:w-72">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="text"
                value={listQuery}
                onChange={(e) => setListQuery(e.target.value)}
                placeholder="Search medicine, donor, category"
                aria-label="Search community medicines"
                className={`${inputCls} pl-9`}
              />
            </div>
          </div>

          {loading ? (
            <div className="p-4"><LoadingState label="Loading medicines" /></div>
          ) : visibleMedicines.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Package}
                title={medicines.length === 0 ? "No medicines available" : "No matching medicines"}
                description={
                  medicines.length === 0
                    ? "Donate unused medicines to help the community."
                    : "Try a different search."
                }
                action={
                  medicines.length === 0 ? (
                    <button type="button" onClick={() => handleTabChange("donate")} className={primaryBtn}>
                      <Plus size={16} aria-hidden="true" />
                      Donate medicine
                    </button>
                  ) : null
                }
              />
            </div>
          ) : (
            <>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">Available community medicines</caption>
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th scope="col" className="py-2 px-4 font-medium">Medicine</th>
                      <th scope="col" className="py-2 px-4 font-medium">Qty</th>
                      <th scope="col" className="py-2 px-4 font-medium">Expiry</th>
                      <th scope="col" className="py-2 px-4 font-medium">Donor</th>
                      <th scope="col" className="py-2 px-4 font-medium">Terms</th>
                      <th scope="col" className="py-2 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {visibleMedicines.map((medicine) => {
                      const statusBadge = getStatusBadge(medicine.status);
                      return (
                        <tr key={medicine._id} className="hover:bg-gray-50 transition-colors duration-150 align-top">
                          <td className="py-2 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-gray-900">{medicine.medicineName}</span>
                              <StatusBadge tone={statusBadge.tone}>{statusBadge.label}</StatusBadge>
                              {medicine.verifiedByAdmin && (
                                <span className="inline-flex items-center gap-1 text-xs text-green-700">
                                  <Shield size={12} aria-hidden="true" />
                                  Verified
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              {[medicine.manufacturer, medicine.category, medicine.composition].filter(Boolean).join(" - ")}
                            </div>
                            {medicine.description && <div className="text-xs text-gray-500 mt-0.5 max-w-md">{medicine.description}</div>}
                          </td>
                          <td className="py-2 px-4 text-gray-900 tabular-nums">{medicine.quantity} units</td>
                          <td className="py-2 px-4 text-gray-600">
                            {medicine.expiryDate ? new Date(medicine.expiryDate).toLocaleDateString() : "-"}
                            {medicine.batchNumber && <div className="text-xs text-gray-500">Batch {medicine.batchNumber}</div>}
                          </td>
                          <td className="py-2 px-4 text-gray-600">
                            <div className="text-gray-900">{medicine.organizationName}</div>
                            <div className="text-xs text-gray-500">
                              {[storeLabel(medicine), medicine.contactPerson, medicine.contactNumber, medicine.email].filter(Boolean).join(" - ")}
                            </div>
                          </td>
                          <td className="py-2 px-4 text-gray-600">
                            {medicine.isFree ? "Free" : "Paid service"}
                            <div className="text-xs text-gray-500">Max {medicine.distributionLimit} per farmer</div>
                          </td>
                          <td className="py-2 px-4">{renderActions(medicine)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="lg:hidden divide-y divide-gray-100">
                {visibleMedicines.map((medicine) => {
                  const statusBadge = getStatusBadge(medicine.status);
                  return (
                    <li key={medicine._id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900">{medicine.medicineName}</p>
                          <p className="text-xs text-gray-500">
                            {[medicine.manufacturer, medicine.category].filter(Boolean).join(" - ")}
                          </p>
                        </div>
                        <StatusBadge tone={statusBadge.tone}>{statusBadge.label}</StatusBadge>
                      </div>
                      <dl className="mt-2 grid grid-cols-2 gap-2 text-xs text-gray-600">
                        <div><dt className="text-gray-500">Quantity</dt><dd className="font-medium text-gray-900">{medicine.quantity} units</dd></div>
                        <div><dt className="text-gray-500">Expiry</dt><dd className="font-medium text-gray-900">{medicine.expiryDate ? new Date(medicine.expiryDate).toLocaleDateString() : "-"}</dd></div>
                        <div><dt className="text-gray-500">Donor</dt><dd className="font-medium text-gray-900">{medicine.organizationName}</dd></div>
                        <div><dt className="text-gray-500">Terms</dt><dd className="font-medium text-gray-900">{medicine.isFree ? "Free" : "Paid service"}, max {medicine.distributionLimit}</dd></div>
                      </dl>
                      <div className="mt-3 [&>div]:justify-start">{renderActions(medicine)}</div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>
      ) : (
        <>
          <div className="mb-4">
            <SegmentedTabs tabs={tabs} value={activeTab} onChange={handleTabChange} label="Community bank view" />
          </div>

          {!storeData ? (
            <Panel>
              <EmptyState
                icon={Shield}
                title="Access required"
                description="Only verified Medical Stores can donate medicines to the community bank."
                action={
                  <button type="button" onClick={() => setActiveTab("available")} className={primaryBtn}>
                    View available medicines
                  </button>
                }
              />
            </Panel>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
              <div className="xl:col-span-2 space-y-4">
                <Panel title="Medicine details" description="Search the database to fill details quickly, or enter them manually">
                  <Field label="Search medicine database" htmlFor="cb-search" hint="Optional">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
                      <input
                        id="cb-search"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearch(e.target.value)}
                        placeholder="Medicine name, composition or manufacturer"
                        className={`${inputCls} pl-9 pr-9`}
                        disabled={searchLoading}
                      />
                      {searchLoading && (
                        <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-blue-600" aria-hidden="true" />
                      )}
                      {!searchLoading && searchQuery && (
                        <button
                          type="button"
                          onClick={clearSearch}
                          aria-label="Clear search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}

                      {showSearchResults && searchResults.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                          {searchResults.map((medicine, index) => (
                            <button
                              type="button"
                              key={medicine._id || index}
                              onClick={() => selectMedicine(medicine)}
                              className="block w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-gray-900 truncate">{medicine.name}</div>
                                  <div className="text-xs text-gray-600 truncate">{medicine.composition}</div>
                                </div>
                                <span className="text-xs text-gray-500 shrink-0">{medicine.category}</span>
                              </div>
                              <div className="text-xs text-gray-500 mt-0.5 flex justify-between">
                                <span>{medicine.manufacturer}</span>
                                {medicine.type && <span className="text-gray-400">Type: {medicine.type}</span>}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {showSearchResults && searchResults.length === 0 && searchQuery.length > 1 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-center text-sm text-gray-500">
                          No medicines found in database. Please add manually.
                        </div>
                      )}
                    </div>
                  </Field>
                  {medicineDatabase.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1.5">
                      Database contains {medicineDatabase.length} medicines.
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Medicine name *" htmlFor="cb-medicineName">
                      <input id="cb-medicineName" type="text" name="medicineName" value={formData.medicineName} onChange={handleInputChange} placeholder="Enter medicine name" className={inputCls} required />
                    </Field>
                    <Field label="Category *" htmlFor="cb-category">
                      <select id="cb-category" name="category" value={formData.category} onChange={handleInputChange} className={inputCls} required>
                        <option value="">Select category</option>
                        <option value="Antibiotic">Antibiotic</option>
                        <option value="Supplement">Supplement</option>
                        <option value="Antiparasitic">Antiparasitic</option>
                        <option value="Painkiller">Painkiller</option>
                        <option value="Vaccine">Vaccine</option>
                        <option value="Other">Other</option>
                      </select>
                    </Field>
                    <Field label="Composition" htmlFor="cb-composition">
                      <input id="cb-composition" type="text" name="composition" value={formData.composition} onChange={handleInputChange} placeholder="Active ingredients" className={inputCls} />
                    </Field>
                    <Field label="Manufacturer" htmlFor="cb-manufacturer">
                      <input id="cb-manufacturer" type="text" name="manufacturer" value={formData.manufacturer} onChange={handleInputChange} placeholder="Manufacturer name" className={inputCls} />
                    </Field>
                    <Field label="Quantity *" htmlFor="cb-quantity">
                      <input id="cb-quantity" type="number" name="quantity" value={formData.quantity} onChange={handleInputChange} placeholder="Number of units" min="1" className={inputCls} required />
                    </Field>
                    <Field label="Batch number" htmlFor="cb-batchNumber">
                      <input id="cb-batchNumber" type="text" name="batchNumber" value={formData.batchNumber} onChange={handleInputChange} placeholder="Batch/Lot number" className={inputCls} />
                    </Field>
                    <Field label="Expiry date" htmlFor="cb-expiryDate">
                      <input id="cb-expiryDate" type="date" name="expiryDate" value={formData.expiryDate} onChange={handleInputChange} className={inputCls} />
                    </Field>
                    <Field label="Distribution limit" htmlFor="cb-distributionLimit">
                      <input id="cb-distributionLimit" type="number" name="distributionLimit" value={formData.distributionLimit} onChange={handleInputChange} placeholder="Max units per farmer" min="1" className={inputCls} />
                    </Field>
                  </div>

                  <div className="mt-4">
                    <Field label="Description" htmlFor="cb-description">
                      <textarea
                        id="cb-description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        placeholder="Additional information, usage instructions, storage conditions"
                        rows={3}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      />
                    </Field>
                  </div>

                  <div className="mt-4 flex items-center">
                    <input
                      id="cb-isFree"
                      type="checkbox"
                      name="isFree"
                      checked={formData.isFree}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="cb-isFree" className="ml-2 text-sm text-gray-700">This medicine is free for the community</label>
                  </div>
                </Panel>
              </div>

              <div className="xl:col-span-1 space-y-4">
                <Panel title="Organization and contact" description={`Donating as store ${storeData._id}`}>
                  <div className="space-y-3">
                    <Field label="Organization name *" htmlFor="cb-organizationName">
                      <input id="cb-organizationName" type="text" name="organizationName" value={formData.organizationName} onChange={handleInputChange} placeholder="Enter organization name" className={inputCls} required />
                    </Field>
                    <Field label="Contact person" htmlFor="cb-contactPerson">
                      <input id="cb-contactPerson" type="text" name="contactPerson" value={formData.contactPerson} onChange={handleInputChange} placeholder="Contact person name" className={inputCls} />
                    </Field>
                    <Field label="Contact number *" htmlFor="cb-contactNumber">
                      <input id="cb-contactNumber" type="tel" name="contactNumber" value={formData.contactNumber} onChange={handleInputChange} placeholder="+91 98765 43210" className={inputCls} required />
                    </Field>
                    <Field label="Email" htmlFor="cb-email">
                      <input id="cb-email" type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="contact@organization.com" className={inputCls} />
                    </Field>
                  </div>
                </Panel>
                <button type="submit" className={`${primaryBtn} w-full`}>
                  Donate medicine to community
                </button>
                <p className="text-xs text-gray-500">Donations become available after admin verification.</p>
              </div>
            </form>
          )}
        </>
      )}
    </>
  )
}

function Field({ label, htmlFor, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {hint && <span className="text-xs text-gray-500 ml-2 font-normal">({hint})</span>}
      </label>
      {children}
    </div>
  )
}
