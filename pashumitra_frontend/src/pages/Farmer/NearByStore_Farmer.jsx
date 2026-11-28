"use client"

import { useState, useEffect } from "react"
import { Phone, Clock, MapPin, ChevronDown, Bell, Navigation, RefreshCw } from "lucide-react"
import { apiFetch } from "../../config/api"
import { PageHeader, Panel, EmptyState, Skeleton, StarRating, StatusBadge } from "../../components/Dashboard"
import { AlertCircle } from "lucide-react"

export default function NearbyStores() {
  const [filters, setFilters] = useState({
    distance: "Within 5 km",
    specialty: "All Specialties",
    openOnly: false,
  })
  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Fetch stores from API
  const fetchStores = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Build query string from filters
      const queryParams = new URLSearchParams({
        distance: filters.distance,
        specialty: filters.specialty,
        openOnly: filters.openOnly.toString()
      }).toString()

      const response = await apiFetch(`/api/stores/filter/stores?${queryParams}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch stores')
      }

      const storesData = await response.json()
      setStores(storesData)
    } catch (err) {
      console.error('Error fetching stores:', err)
      setError('Failed to load stores. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Fetch stores when component mounts
  useEffect(() => {
    fetchStores()
  }, [])

  // Handle filter changes
  const handleFilterChange = () => {
    fetchStores()
  }

  const getStockColor = (available, total) => {
    const percentage = total > 0 ? (available / total) * 100 : 0
    if (percentage >= 80) return "bg-green-500"
    if (percentage >= 50) return "bg-yellow-500"
    return "bg-red-500"
  }

  const handleCallStore = (phoneNumber) => {
    window.open(`tel:${phoneNumber}`, '_self')
  }

  const handleGetDirections = (address) => {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    window.open(mapsUrl, '_blank')
  }

  const filtersActive =
    filters.openOnly || filters.specialty !== "All Specialties" || filters.distance !== "Within 5 km"

  const selectCls =
    "w-full min-h-[44px] pl-3 pr-9 border border-gray-300 rounded-lg appearance-none bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"

  let body
  if (loading) {
    body = (
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3" aria-busy="true" aria-label="Loading stores">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-64 w-full rounded-xl" />
        ))}
      </div>
    )
  } else if (error) {
    body = (
      <EmptyState
        icon={AlertCircle}
        title="Could not load stores"
        description={error}
        action={
          <button
            onClick={fetchStores}
            className="bg-blue-600 text-white min-h-[44px] px-5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-150"
          >
            Try Again
          </button>
        }
      />
    )
  } else if (stores.length === 0) {
    body = (
      <EmptyState
        icon={MapPin}
        title="No stores found"
        description={
          filtersActive
            ? "No stores match your current filters. Try adjusting your search criteria."
            : "No medical stores are currently registered in the system."
        }
        action={
          filtersActive ? (
            <button
              onClick={() => {
                setFilters({ distance: "Within 5 km", specialty: "All Specialties", openOnly: false })
                setTimeout(() => fetchStores(), 100)
              }}
              className="bg-blue-600 text-white min-h-[44px] px-5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-150"
            >
              Clear Filters
            </button>
          ) : null
        }
      />
    )
  } else {
    body = (
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {stores.map((store) => {
          const stock = store.medicineStock || { available: 0, total: 0 }
          const pct = stock.total > 0 ? (stock.available / stock.total) * 100 : 0
          return (
            <Panel key={store.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-gray-900">{store.name}</h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                    {store.rating != null && store.ratingCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5">
                        <StarRating value={store.rating} size={14} label="Store rating" />
                        <span className="text-sm font-medium text-gray-700">{Number(store.rating).toFixed(1)}</span>
                        <span className="text-sm text-gray-500">({store.ratingCount})</span>
                      </span>
                    ) : (
                      <span className="text-sm text-gray-500">No reviews yet</span>
                    )}
                    {store.distance && <span className="text-sm text-gray-500">{store.distance} away</span>}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {store.isOpenNow === true && <StatusBadge tone="green">Open now</StatusBadge>}
                    {store.isOpenNow === false && <StatusBadge tone="red">Closed</StatusBadge>}
                    {store.nearbyMatch === "pincode" && <StatusBadge tone="blue">Same pincode</StatusBadge>}
                    {store.nearbyMatch === "city" && <StatusBadge tone="gray">Same city</StatusBadge>}
                  </div>
                </div>
                {store.established && (
                  <span className="text-xs text-gray-500 shrink-0">
                    Est. {new Date(store.established).getFullYear()}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 mb-3 text-sm text-gray-600">
                <div className="flex items-start">
                  <MapPin className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>
                    {store.address}, {store.city}, {store.state} - {store.pincode}
                  </span>
                </div>
                {store.phone && (
                  <div className="flex items-center">
                    <Phone className="w-4 h-4 mr-2 flex-shrink-0" aria-hidden="true" />
                    <span>{store.phone}</span>
                  </div>
                )}
                {store.hours && (
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-2 flex-shrink-0" aria-hidden="true" />
                    <span>{store.hours}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {(store.specialties || []).map((specialty, index) => (
                  <span key={index} className="px-2.5 py-0.5 bg-blue-50 text-blue-800 text-xs rounded-full">
                    {specialty}
                  </span>
                ))}
              </div>

              <div className="mb-4">
                <div className="flex justify-between items-center mb-1 text-xs text-gray-600">
                  <span>
                    Medicine stock: {stock.available}/{stock.total}
                  </span>
                  <span>{Math.round(pct)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full ${getStockColor(stock.available, stock.total)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="mt-auto grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                <button
                  onClick={() => handleCallStore(store.phone)}
                  className="bg-blue-600 text-white min-h-[44px] px-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-150 flex items-center justify-center"
                >
                  <Phone className="w-4 h-4 mr-2" aria-hidden="true" />
                  Call
                </button>
                <button
                  onClick={() => handleGetDirections(`${store.address}, ${store.city}, ${store.state}`)}
                  className="bg-white text-gray-800 border border-gray-300 min-h-[44px] px-3 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors duration-150 flex items-center justify-center"
                >
                  <Navigation className="w-4 h-4 mr-2" aria-hidden="true" />
                  Directions
                </button>
                <button
                  className="bg-white text-gray-800 border border-gray-300 min-h-[44px] px-3 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors duration-150 flex items-center justify-center"
                >
                  <Bell className="w-4 h-4 mr-2" aria-hidden="true" />
                  Alert
                </button>
              </div>
            </Panel>
          )
        })}
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={`Nearby Stores${stores.length > 0 && !loading ? ` (${stores.length})` : ""}`}
        description="Find medical stores near you and check medicine stock."
        actions={
          <button
            onClick={handleFilterChange}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Apply Filters
          </button>
        }
      />

      {/* Filters */}
      <Panel className="mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="storeDistance" className="block text-sm font-medium text-gray-700 mb-1">Distance</label>
            <div className="relative">
              <select
                id="storeDistance"
                className={selectCls}
                value={filters.distance}
                onChange={(e) => setFilters({ ...filters, distance: e.target.value })}
              >
                <option>Within 5 km</option>
                <option>Within 10 km</option>
                <option>Within 20 km</option>
                <option>All</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="storeSpecialty" className="block text-sm font-medium text-gray-700 mb-1">Specialty</label>
            <div className="relative">
              <select
                id="storeSpecialty"
                className={selectCls}
                value={filters.specialty}
                onChange={(e) => setFilters({ ...filters, specialty: e.target.value })}
              >
                <option>All Specialties</option>
                <option>Antibiotics</option>
                <option>Vaccines</option>
                <option>Emergency Care</option>
                <option>General Veterinary Medicine</option>
                <option>Small Animal Medicine</option>
                <option>Large Animal Medicine</option>
                <option>Veterinary Surgery</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
            </div>
          </div>

          <div className="flex items-center min-h-[44px]">
            <input
              type="checkbox"
              id="openOnly"
              checked={filters.openOnly}
              onChange={(e) => setFilters({ ...filters, openOnly: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="openOnly" className="ml-2 text-sm text-gray-700">
              Show only open stores
            </label>
          </div>
        </div>
      </Panel>

      {body}
    </div>
  )
}
