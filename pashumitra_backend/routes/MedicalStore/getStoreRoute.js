// routes/MedicalStore/storeTransferRoutes.js
const express = require('express');
const router = express.Router();
const User = require('../../models/UserModel');
const Store = require('../../models/MedicalStore/StoreModel');
const RegularMedicineOrder = require('../../models/MedicalStore/MedicineOrder.js').default;
const { escapeRegex } = require('../../middleware/sanitize');

// Helper function to format store data for transfer selection
const formatStoreForTransfer = (store) => {
  return {
    id: store.userId._id, // Use userId as store ID for notifications
    storeId: store._id,
    storeName: store.storeName,
    ownerName: store.ownerName,
    specialization: store.specialization,
    address: store.address,
    city: store.city,
    state: store.state,
    pincode: store.pincode,
    contact: store.userId.phone,
    email: store.userId.email,
    fullAddress: `${store.address}, ${store.city}, ${store.state} - ${store.pincode}`,
    // Additional fields specific to transfer context
    isActive: true,
    transferEligible: true,
    acceptanceRate: null, // not tracked yet (previously faked)
    avgResponseTime: null // not tracked yet (previously faked)
  };
};

// GET all stores for transfer selection (EXCLUDING CURRENT STORE)
router.get('/available-stores', async (req, res) => {
  try {
    const { currentStoreId } = req.query;
    
    console.log("🔍 Fetching available stores for transfer, excluding:", currentStoreId);
    
    if (!currentStoreId) {
      return res.status(400).json({
        success: false,
        message: "Current store ID is required"
      });
    }

    // Find all stores except the current one
    const stores = await Store.find({})
      .populate('userId', 'email phone')
      .select('storeName ownerName specialization address city state pincode userId')
      .sort({ storeName: 1 });

    // Filter out current store and format data
    const availableStores = stores
      .filter(store => store.userId._id.toString() !== currentStoreId)
      .map(store => formatStoreForTransfer(store));

    console.log(`✅ Found ${availableStores.length} stores available for transfer`);

    res.json({
      success: true,
      count: availableStores.length,
      data: availableStores
    });

  } catch (err) {
    console.error("❌ Error fetching available stores for transfer:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching available stores",
      error: err.message
    });
  }
});

// GET stores by specialization for transfer
router.get('/specialty/:specialty', async (req, res) => {
  try {
    const { specialty } = req.params;
    const { currentStoreId } = req.query;
    
    console.log(`🔍 Fetching ${specialty} stores for transfer, excluding:`, currentStoreId);

    if (!currentStoreId) {
      return res.status(400).json({
        success: false,
        message: "Current store ID is required"
      });
    }

    const stores = await Store.find({ 
      specialization: new RegExp(escapeRegex(specialty), 'i'),
      userId: { $ne: currentStoreId } // Exclude current store
    }).populate('userId', 'email phone');

    const formattedStores = stores.map(store => formatStoreForTransfer(store));

    res.json({
      success: true,
      count: formattedStores.length,
      data: formattedStores
    });

  } catch (err) {
    console.error("❌ Error fetching specialty stores for transfer:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching specialty stores",
      error: err.message
    });
  }
});

// GET nearby stores for transfer (with distance filter)
router.get('/nearby', async (req, res) => {
  try {
    const { currentStoreId, radius = 50 } = req.query; // radius in km
    
    console.log(`🔍 Fetching stores within ${radius}km for transfer, excluding:`, currentStoreId);

    if (!currentStoreId) {
      return res.status(400).json({
        success: false,
        message: "Current store ID is required"
      });
    }

    // Get current store location
    const currentStore = await Store.findOne({ userId: currentStoreId });
    if (!currentStore) {
      return res.status(404).json({
        success: false,
        message: "Current store not found"
      });
    }

    // In a real app, you'd use geospatial queries here
    // For now, we'll return all stores except current one
    const stores = await Store.find({
      userId: { $ne: currentStoreId }
    }).populate('userId', 'email phone');

    // No coordinates are stored for stores, so no distance can be computed honestly:
    // distance is null and stores in the same city / pincode are ranked first.
    const sameCity = (st) => String(st.city || '').toLowerCase() === String(currentStore.city || '').toLowerCase();
    const samePin = (st) => st.pincode && st.pincode === currentStore.pincode;
    const nearbyStores = stores
      .map(store => ({
        ...formatStoreForTransfer(store),
        distance: null,
        distanceValue: null,
        sameCity: sameCity(store),
        samePincode: Boolean(samePin(store))
      }))
      .sort((x, y) => (y.samePincode - x.samePincode) || (y.sameCity - x.sameCity) || String(x.storeName).localeCompare(String(y.storeName)));

    res.json({
      success: true,
      count: nearbyStores.length,
      currentStoreLocation: `${currentStore.city}, ${currentStore.state}`,
      data: nearbyStores
    });

  } catch (err) {
    console.error("❌ Error fetching nearby stores for transfer:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching nearby stores",
      error: err.message
    });
  }
});

// GET store transfer statistics
router.get('/transfer-stats/:storeId', async (req, res) => {
  try {
    const { storeId } = req.params;
    
    if (req.user && req.user.role !== 'Admin' && String(storeId) !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only view your own store's statistics" });
    }
    // Real counts from the orders collection (a rejected transfer returns the order to the sender,
    // so only currently-active transfers and accepted ones can be counted)
    const [totalTransfersOut, totalTransfersIn, successfulTransfers] = await Promise.all([
      RegularMedicineOrder.countDocuments({ storeId, "transferredToStore.storeId": { $exists: true } }),
      RegularMedicineOrder.countDocuments({ "transferredToStore.storeId": storeId }),
      RegularMedicineOrder.countDocuments({ storeId, "transferredToStore.storeId": { $exists: true }, status: { $in: ["approved", "completed"] } })
    ]);
    const stats = {
      totalTransfersOut,
      totalTransfersIn,
      successfulTransfers,
      avgTransferTime: null,
      topTransferPartners: []
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (err) {
    console.error("❌ Error fetching transfer stats:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching transfer statistics",
      error: err.message
    });
  }
});

module.exports = router;