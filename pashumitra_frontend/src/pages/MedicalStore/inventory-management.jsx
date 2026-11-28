"use client"

import { useState, useEffect, useRef } from "react"
import { Search, Plus, Edit3, Trash2, Filter, X, GripVertical, RefreshCw, Package, BarChart3, AlertTriangle, Upload, Download, Clock } from "lucide-react"
import {
  PageHeader, Panel, StatCard, StatusBadge, EmptyState, LoadingState, ErrorState, SegmentedTabs,
  primaryBtn, secondaryBtn, rowBtn, inputCls,
} from "../../components/MedicalStore/StoreUI"
import { API_BASE_URL, apiFetch } from "../../config/api";
import { expiryStatus, downloadCsv } from "../../components/MedicalStore/storeUtils";

const categories = ["All Categories", "Antibiotic", "Analgesic", "Antipyretic", "Vitamin Supplement", "Antacid", "Antihistamine", "Antifungal", "Antiseptic", "Antiviral"]

export default function InventoryManagement() {
  const [medicines, setMedicines] = useState([])
  const [medicineList, setMedicineList] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All Categories")
  const [stockFilter, setStockFilter] = useState("all")
  const addInputRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [, setDebugInfo] = useState({})
  
  const [storeId, setStoreId] = useState("")

  // New states for manual add functionality
  const [manualSearchTerm, setManualSearchTerm] = useState("")
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)

  // Initialize store ID
  useEffect(() => {
    const userId = localStorage.getItem("userId")
    if (userId) {
      setStoreId(userId)
    } else {
      const demoStoreId = "68c841acd6f25e4e002618c0"
      console.log("🆔 Using demo store ID:", demoStoreId)
      setStoreId(demoStoreId)
    }
  }, [])

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedMedicine, setSelectedMedicine] = useState(null)
  const [draggedMedicine, setDraggedMedicine] = useState(null)
  const [isDragOver, setIsDragOver] = useState(false)

  const fetchData = async () => {
    if (!storeId) {
      console.log("❌ No store ID available")
      setLoading(false)
      return
    }

    try {
      setError("")
      setLoading(true)
      
      const medicinesUrl = `${API_BASE_URL}/api/medicines/store/${storeId}`
      const medicineListUrl = `${API_BASE_URL}/api/medicine-list`
      
      const [medicinesRes, medicineListRes] = await Promise.all([
        apiFetch(medicinesUrl),
        apiFetch(medicineListUrl)
      ])
      
      if (!medicinesRes.ok) throw new Error('Failed to fetch store medicines')
      if (!medicineListRes.ok) throw new Error('Failed to fetch medicine list')
      
      const medicinesData = await medicinesRes.json()
      const medicineListData = await medicineListRes.json()
      
      setMedicines(medicinesData)
      setMedicineList(medicineListData)
      
      setDebugInfo({
        storeId,
        medicinesCount: medicinesData.length,
        medicineListCount: medicineListData.length,
        lastUpdated: new Date().toLocaleTimeString()
      })
      
    } catch (err) {
      console.error("❌ Error fetching data:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (storeId) {
      fetchData()
    }
  }, [storeId])

  // Search suggestions for manual add
  useEffect(() => {
    if (manualSearchTerm.length > 1) {
      const filtered = medicineList.filter(medicine =>
        medicine.name.toLowerCase().includes(manualSearchTerm.toLowerCase()) ||
        medicine.manufacturer.toLowerCase().includes(manualSearchTerm.toLowerCase()) ||
        medicine.composition.toLowerCase().includes(manualSearchTerm.toLowerCase())
      )
      setSuggestions(filtered.slice(0, 5))
      setShowSuggestions(true)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }, [manualSearchTerm, medicineList])

  // Drag and drop handlers
  const handleDragStart = (medicine) => {
    setDraggedMedicine(medicine)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    
    if (draggedMedicine) {
      // Auto-fill supplier with manufacturer when dragging
      const formData = {
        quantity: 0,
        expiry: "",
        price: draggedMedicine.defaultPrice || 0,
        supplier: draggedMedicine.manufacturer, // Auto-fill supplier with manufacturer
        status: "In Stock"
      }
      
      setSelectedMedicine({
        ...draggedMedicine,
        ...formData
      })
      setIsModalOpen(true)
      setDraggedMedicine(null)
    }
  }

  // Add medicine to store inventory
  const handleAddMedicine = async (formData) => {
    try {
      const medicineData = {
        medicineId: selectedMedicine._id,
        storeId: storeId,
        name: selectedMedicine.name,
        category: selectedMedicine.category,
        type: selectedMedicine.type,
        composition: selectedMedicine.composition,
        manufacturer: selectedMedicine.manufacturer,
        description: selectedMedicine.description,
        expiryRange: selectedMedicine.expiryRange,
        ...formData
      }

      console.log("➕ Adding medicine:", medicineData)

      const res = await apiFetch(`${API_BASE_URL}/api/medicines`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(medicineData),
      })
      
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || "Failed to add medicine")
      }
      
      const data = await res.json()
      setMedicines([...medicines, data])
      setIsModalOpen(false)
      setSelectedMedicine(null)
      setError("")
      
      fetchData()
    } catch (err) {
      console.error("Error adding medicine:", err)
      setError(err.message || "Failed to add medicine. Please try again.")
    }
  }

  // Update medicine - FIXED: Now properly updates existing medicine
  const handleUpdateMedicine = async (medicineId, updatedData) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/medicines/${medicineId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      })
      
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || "Failed to update medicine")
      }
      
      const data = await res.json()
      setMedicines(medicines.map(med => 
        med._id === medicineId ? data : med
      ))
      setIsModalOpen(false)
      setSelectedMedicine(null)
      setError("")
    } catch (err) {
      console.error("Error updating medicine:", err)
      setError(err.message || "Failed to update medicine. Please try again.")
    }
  }

  // Delete medicine
  const handleDeleteMedicine = async (medicineId) => {
    if (!confirm("Are you sure you want to delete this medicine from your inventory?")) return
    
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/medicines/${medicineId}`, {
        method: "DELETE",
      })
      
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || "Failed to delete medicine")
      }
      
      setMedicines(medicines.filter(med => med._id !== medicineId))
      setError("")
    } catch (err) {
      console.error("Error deleting medicine:", err)
      setError(err.message || "Failed to delete medicine. Please try again.")
    }
  }

  // Handle manual add from suggestions
  const handleManualAdd = (medicine) => {
    setShowSuggestions(false)
    setManualSearchTerm("")
    
    // Auto-fill supplier with manufacturer
    const formData = {
      quantity: 0,
      expiry: "",
      price: medicine.defaultPrice || 0,
      supplier: medicine.manufacturer, // Auto-fill supplier with manufacturer
      status: "In Stock"
    }
    
    setSelectedMedicine({
      ...medicine,
      ...formData
    })
    setIsModalOpen(true)
  }

  // Handle new medicine creation (not in catalog)
  const handleCreateNewMedicine = () => {
    if (manualSearchTerm.trim()) {
      const newMedicine = {
        _id: `new-${Date.now()}`,
        name: manualSearchTerm,
        category: "Other",
        manufacturer: "Unknown",
        composition: "To be specified",
        description: "New medicine entry",
        defaultPrice: 0,
        type: "Tablet",
        expiryRange: "1 year"
      }
      
      handleManualAdd(newMedicine)
    }
  }

  const filteredMedicines = medicines.filter((medicine) => {
    const matchesSearch = medicine.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "All Categories" || medicine.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  // Get low stock medicines
  const lowStockMedicines = medicines.filter(med => med.quantity < 10 && med.quantity > 0)
  const outOfStockMedicines = medicines.filter(med => med.quantity === 0)

  const stockStatus = (m) => (m.quantity === 0 ? "out of stock" : m.quantity < 10 ? "low stock" : "in stock")

  const expiredMedicines = medicines.filter((m) => expiryStatus(m.expiry).key === "expired")
  const expiringMedicines = medicines.filter((m) => expiryStatus(m.expiry).key === "soon")

  const visibleMedicines = filteredMedicines.filter((m) => {
    if (stockFilter === "low") return m.quantity > 0 && m.quantity < 10
    if (stockFilter === "out") return m.quantity === 0
    if (stockFilter === "soon") return expiryStatus(m.expiry).key === "soon"
    if (stockFilter === "expired") return expiryStatus(m.expiry).key === "expired"
    return true
  })

  const exportCsv = () => {
    const rows = [["Name", "Category", "Quantity", "Min stock", "Price", "Expiry", "Expiry status", "Status"]]
    visibleMedicines.forEach((m) => {
      rows.push([m.name, m.category, m.quantity, m.minStockLevel ?? "", m.price, m.expiry, expiryStatus(m.expiry).label, stockStatus(m)])
    })
    downloadCsv(`inventory-${new Date().toISOString().slice(0, 10)}.csv`, rows)
  }

  const expiryChip = (medicine) => {
    const st = expiryStatus(medicine.expiry)
    return <StatusBadge tone={st.tone} label={st.key === "soon" ? "Expires soon" : st.label} />
  }

  const stockTabs = [
    { key: "all", label: "All", count: medicines.length },
    { key: "low", label: "Low stock", count: lowStockMedicines.length },
    { key: "out", label: "Out of stock", count: outOfStockMedicines.length },
    { key: "soon", label: "Expiring soon", count: expiringMedicines.length },
    { key: "expired", label: "Expired", count: expiredMedicines.length },
  ]

  const openEdit = (medicine) => {
    setSelectedMedicine(medicine)
    setIsModalOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Manage your medicine stock, prices and expiry dates."
        actions={
          <>
            <button type="button" onClick={exportCsv} disabled={loading || visibleMedicines.length === 0} className={secondaryBtn}>
              <Download size={16} aria-hidden="true" />
              Export CSV
            </button>
            <button type="button" onClick={fetchData} disabled={loading || !storeId} className={secondaryBtn}>
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={() => addInputRef.current?.focus()} className={primaryBtn}>
              <Plus size={16} aria-hidden="true" />
              Add medicine
            </button>
          </>
        }
      />

      <section aria-label="Inventory summary" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-4">
        <StatCard icon={Package} tone="blue" label="Total medicines" value={medicines.length} />
        <StatCard icon={BarChart3} tone="green" label="In stock" value={medicines.filter(m => m.quantity > 0).length} />
        <StatCard icon={AlertTriangle} tone="amber" label="Low stock" value={lowStockMedicines.length} hint="Under 10 units" />
        <StatCard icon={X} tone="red" label="Out of stock" value={outOfStockMedicines.length} />
      </section>

      {error && <ErrorState message={error} onRetry={() => setError("")} />}

      {!loading && (lowStockMedicines.length + outOfStockMedicines.length + expiringMedicines.length + expiredMedicines.length) > 0 && (
        <div role="status" className="mb-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <Clock size={16} className="shrink-0" aria-hidden="true" />
            <span>
              {expiredMedicines.length} expired, {expiringMedicines.length} expiring within 30 days, {lowStockMedicines.length} low stock, {outOfStockMedicines.length} out of stock.
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {expiredMedicines.length > 0 && <button type="button" className={rowBtn} onClick={() => setStockFilter("expired")}>View expired</button>}
            {expiringMedicines.length > 0 && <button type="button" className={rowBtn} onClick={() => setStockFilter("soon")}>View expiring</button>}
            {lowStockMedicines.length > 0 && <button type="button" className={rowBtn} onClick={() => setStockFilter("low")}>View low stock</button>}
          </div>
        </div>
      )}

      {!storeId ? (
        <LoadingState label="Loading store information" />
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
            {/* Inventory table */}
            <Panel padded={false} className="xl:col-span-3 xl:order-1">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between px-4 py-3 border-b border-gray-200">
                <SegmentedTabs tabs={stockTabs} value={stockFilter} onChange={setStockFilter} label="Stock status" />
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Search inventory"
                      aria-label="Search inventory"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} aria-hidden="true" />
                    <select
                      aria-label="Filter by category"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className={`${inputCls} pl-8 sm:w-48`}
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="p-4"><LoadingState label="Loading inventory" /></div>
              ) : medicines.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    icon={Package}
                    title="Your inventory is empty"
                    description="Search on the right or drag a medicine from the catalog to add it."
                  />
                </div>
              ) : visibleMedicines.length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={Search} title="No matching medicines" description="Try a different search, category or stock filter." />
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <caption className="sr-only">Medicine inventory</caption>
                      <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th scope="col" className="py-2 px-4 font-medium">Medicine</th>
                          <th scope="col" className="py-2 px-4 font-medium">Category</th>
                          <th scope="col" className="py-2 px-4 font-medium">Stock</th>
                          <th scope="col" className="py-2 px-4 font-medium">Price</th>
                          <th scope="col" className="py-2 px-4 font-medium">Expiry</th>
                          <th scope="col" className="py-2 px-4 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {visibleMedicines.map((medicine) => (
                          <tr key={medicine._id} className="hover:bg-gray-50 transition-colors duration-150">
                            <td className="py-2 px-4">
                              <div className="font-medium text-gray-900">{medicine.name}</div>
                              <div className="text-xs text-gray-500">{medicine.manufacturer}</div>
                            </td>
                            <td className="py-2 px-4 text-gray-600">{medicine.category}</td>
                            <td className="py-2 px-4">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-gray-900 tabular-nums">{medicine.quantity}</span>
                                <StatusBadge status={stockStatus(medicine)} />
                              </div>
                            </td>
                            <td className="py-2 px-4 text-gray-900 tabular-nums">₹{medicine.price}</td>
                            <td className="py-2 px-4 text-gray-600">
                              <div className="flex items-center gap-2"><span>{medicine.expiry}</span>{expiryChip(medicine)}</div>
                            </td>
                            <td className="py-2 px-4">
                              <div className="flex justify-end gap-1.5">
                                <button type="button" onClick={() => openEdit(medicine)} className={rowBtn} aria-label={`Edit ${medicine.name}`}>
                                  <Edit3 size={14} aria-hidden="true" />
                                  Edit
                                </button>
                                <button type="button" onClick={() => handleDeleteMedicine(medicine._id)} className={`${rowBtn} text-red-700 hover:bg-red-50`} aria-label={`Delete ${medicine.name}`}>
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile stacked rows */}
                  <ul className="md:hidden divide-y divide-gray-100">
                    {visibleMedicines.map((medicine) => (
                      <li key={medicine._id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate">{medicine.name}</p>
                            <p className="text-xs text-gray-500">{medicine.manufacturer} - {medicine.category}</p>
                          </div>
                          <StatusBadge status={stockStatus(medicine)} />
                        </div>
                        <dl className="mt-2 grid grid-cols-3 gap-2 text-xs text-gray-600">
                          <div><dt className="text-gray-500">Stock</dt><dd className="font-medium text-gray-900">{medicine.quantity}</dd></div>
                          <div><dt className="text-gray-500">Price</dt><dd className="font-medium text-gray-900">₹{medicine.price}</dd></div>
                          <div><dt className="text-gray-500">Expiry</dt><dd className="font-medium text-gray-900">{medicine.expiry} {expiryChip(medicine)}</dd></div>
                        </dl>
                        <div className="mt-3 flex gap-2">
                          <button type="button" onClick={() => openEdit(medicine)} className={rowBtn}>
                            <Edit3 size={14} aria-hidden="true" />
                            Edit
                          </button>
                          <button type="button" onClick={() => handleDeleteMedicine(medicine._id)} className={`${rowBtn} text-red-700 hover:bg-red-50`}>
                            <Trash2 size={14} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>

            {/* Add medicine + catalog */}
            <div className="xl:col-span-1 xl:order-2 space-y-4">
              <Panel title="Add medicine" description="Search the catalog or add a new one">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} aria-hidden="true" />
                  <input
                    ref={addInputRef}
                    type="text"
                    value={manualSearchTerm}
                    onChange={(e) => setManualSearchTerm(e.target.value)}
                    placeholder="Name, manufacturer, composition"
                    aria-label="Search medicine to add"
                    className={`${inputCls} pl-9`}
                  />
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-64 overflow-y-auto">
                      {suggestions.map((medicine) => (
                        <button
                          type="button"
                          key={medicine._id}
                          onClick={() => handleManualAdd(medicine)}
                          className="w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors border-b border-gray-100"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">{medicine.name}</p>
                              <p className="text-xs text-gray-600 truncate">{medicine.manufacturer}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-medium text-gray-900">₹{medicine.defaultPrice}</p>
                              <p className="text-xs text-gray-500">{medicine.type}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleCreateNewMedicine}
                        className="w-full text-left px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 transition-colors flex items-center gap-2"
                      >
                        <Plus size={14} aria-hidden="true" />
                        <span>Add "{manualSearchTerm}" as new medicine</span>
                      </button>
                    </div>
                  )}
                </div>
                {manualSearchTerm && !showSuggestions && (
                  <button type="button" onClick={handleCreateNewMedicine} className={`${primaryBtn} mt-2 w-full`}>
                    <Plus size={16} aria-hidden="true" />
                    <span className="truncate">Add "{manualSearchTerm}" as new</span>
                  </button>
                )}
              </Panel>

              <Panel
                title="Medicine catalog"
                description="Drag a medicine onto the drop area to add it"
                actions={<span className="text-xs text-gray-500">{medicineList.length}</span>}
              >
                <div
                  className={`mb-3 rounded-lg border border-dashed px-3 py-3 text-center text-sm transition-colors duration-150 ${
                    isDragOver ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-300 text-gray-500"
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <Upload size={16} className="inline mr-2 -mt-0.5" aria-hidden="true" />
                  {isDragOver ? "Drop to add medicine" : "Drop medicine here"}
                </div>
                <div className="max-h-[420px] overflow-y-auto">
                  {loading ? (
                    <LoadingState label="Loading catalog" />
                  ) : medicineList.length === 0 ? (
                    <EmptyState icon={Package} title="Catalog is empty" />
                  ) : (
                    <ul className="space-y-1.5">
                      {medicineList.map((medicine) => (
                        <li
                          key={medicine._id}
                          draggable
                          onDragStart={() => handleDragStart(medicine)}
                          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-2 cursor-move hover:bg-gray-50 transition-colors duration-150 group"
                        >
                          <GripVertical className="text-gray-400 shrink-0 group-hover:text-gray-600" size={14} aria-hidden="true" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm truncate">{medicine.name}</p>
                            <p className="text-xs text-gray-500 truncate">{medicine.manufacturer} - {medicine.type} - ₹{medicine.defaultPrice}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleManualAdd(medicine)}
                            className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md text-blue-600 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            aria-label={`Add ${medicine.name} to inventory`}
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Panel>
            </div>
          </div>

          {/* Add/Edit Medicine Modal */}
          {isModalOpen && selectedMedicine && (
            <AddEditMedicineModal
              medicine={selectedMedicine}
              onClose={() => {
                setIsModalOpen(false)
                setSelectedMedicine(null)
              }}
              onSubmit={medicines.some(med => med._id === selectedMedicine._id) ? handleUpdateMedicine : handleAddMedicine}
              isEdit={medicines.some(med => med._id === selectedMedicine._id)}
              isNewMedicine={selectedMedicine._id?.startsWith('new-')}
            />
          )}
        </>
      )}
    </>
  )
}

// Updated Modal Component with auto-filled supplier
function AddEditMedicineModal({ medicine, onClose, onSubmit, isEdit = false, isNewMedicine = false }) {
  const [formData, setFormData] = useState({
    quantity: 0,
    expiry: "",
    price: medicine.defaultPrice || 0,
    supplier: medicine.manufacturer || "", // Auto-fill with manufacturer
    status: "In Stock"
  })

  const [loading, setLoading] = useState(false)

  // Initialize form data when medicine changes
  useEffect(() => {
    if (medicine) {
      setFormData({
        quantity: medicine.quantity || 0,
        expiry: medicine.expiry || "",
        price: medicine.price || medicine.defaultPrice || 0,
        supplier: medicine.supplier || medicine.manufacturer || "", // Prefer existing supplier, fallback to manufacturer
        status: medicine.status || "In Stock"
      })
    }
  }, [medicine])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ 
      ...prev, 
      [name]: name === 'quantity' || name === 'price' ? Number(value) : value 
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (isEdit) {
        await onSubmit(medicine._id, formData) // Pass medicine ID for updates
      } else {
        await onSubmit(formData) // Just form data for new entries
      }
    } finally {
      setLoading(false)
    }
  }

  // Calculate suggested expiry date based on expiryRange
  const getSuggestedExpiryDate = () => {
    const today = new Date()
    const range = medicine.expiryRange
    
    if (range?.includes('year')) {
      const years = parseInt(range)
      today.setFullYear(today.getFullYear() + years)
    } else if (range?.includes('month')) {
      const months = parseInt(range)
      today.setMonth(today.getMonth() + months)
    }
    
    return today.toISOString().split('T')[0]
  }

  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/50 z-50 sm:p-4" role="dialog" aria-modal="true" aria-label="Medicine details">
      <div
        className="bg-white p-5 rounded-t-xl sm:rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-semibold text-gray-900">
            {isEdit ? 'Edit Medicine' : isNewMedicine ? 'Add New Medicine' : 'Add to Inventory'}
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={loading}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Medicine Info */}
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-900">{medicine.name}</h3>
          {isNewMedicine && (
            <div className="mb-2 p-2 bg-yellow-100 text-yellow-800 rounded text-sm">
              Note: This is a new medicine entry. Please verify details below.
            </div>
          )}
          <p className="text-sm text-gray-600">{medicine.manufacturer}</p>
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs text-gray-600">
            <div><strong>Category:</strong> {medicine.category}</div>
            <div><strong>Type:</strong> {medicine.type}</div>
            <div className="col-span-2"><strong>Composition:</strong> {medicine.composition}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Quantity *
            </label>
            <input
              type="number"
              name="quantity"
              value={formData.quantity}
              onChange={handleChange}
              required
              min="0"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Expiry Date *
            </label>
            <input
              type="date"
              name="expiry"
              value={formData.expiry}
              onChange={handleChange}
              required
              min={new Date().toISOString().split('T')[0]}
              className={inputCls}
            />
            {medicine.expiryRange && (
              <p className="text-xs text-gray-500 mt-1">
                Suggested: {getSuggestedExpiryDate()} (based on {medicine.expiryRange})
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Price (₹) *
            </label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              required
              min="1"
              step="0.01"
              className={inputCls}
            />
            <p className="text-xs text-gray-500 mt-1">
              Default price: ₹{medicine.defaultPrice}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Supplier
            </label>
            <input
              type="text"
              name="supplier"
              value={formData.supplier}
              onChange={handleChange}
              placeholder="Enter supplier name"
              className={inputCls}
            />
            <p className="text-xs text-gray-500 mt-1">
              Auto-filled from manufacturer
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status *
            </label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className={inputCls}
            >
              <option value="In Stock">In Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className={`${secondaryBtn} flex-1`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`${primaryBtn} flex-1`}
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {isEdit ? 'Updating...' : 'Adding...'}
                </>
              ) : (
                isEdit ? 'Update Medicine' : isNewMedicine ? 'Add New Medicine' : 'Add to Inventory'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}