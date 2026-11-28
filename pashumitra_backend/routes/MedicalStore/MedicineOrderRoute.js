// routes/MedicalStore/regularMedicineOrderRoutes.js
import express from "express";
import mongoose from "mongoose";
import RegularMedicineOrder from "../../models/MedicalStore/MedicineOrder.js";
import Medicine from "../../models/MedicalStore/Medicine.js";
import User from "../../models/UserModel.js";
import { notifyUsers } from "../../services/notify.js";
import { isExpired } from "../../services/expiry.js";
import auth from "../../middleware/auth.js";
const { requireRole, requireSelfOrAdmin } = auth;

const router = express.Router();

// Dynamic import for Farmer model to handle CommonJS/ES6 compatibility
let Farmer;

const loadFarmerModel = async () => {
  if (!Farmer) {
    try {
      // Try ES6 import first
      const farmerModule = await import("../../models/Farmer/FarmerModel.js");
      Farmer = farmerModule.default;
      // console.log("✅ Farmer model loaded via ES6 import");
    } catch (es6Error) {
      try {
        // Fallback to require for CommonJS
        Farmer = require("../../models/Farmer/FarmerModel.js");
        // console.log("✅ Farmer model loaded via CommonJS require");
      } catch (requireError) {
        console.error("❌ Failed to load Farmer model:", requireError);
        Farmer = null;
      }
    }
  }
  return Farmer;
};

// Helper function to get farmer details
const getFarmerDetails = async (farmerId) => {
  try {
    const FarmerModel = await loadFarmerModel();
    if (!FarmerModel) {
      return null;
    }

    const farmer = await FarmerModel.findOne({ userId: farmerId })
      .populate('userId', 'email phone');
    
    return farmer;
  } catch (error) {
    console.error("❌ Error fetching farmer details:", error);
    return null;
  }
};


const isAdmin = (req) => req.user && req.user.role === "Admin";
// Optional ?limit: undefined when absent (keeps legacy "return everything"), capped at 500
const parseLimit = (v) => {
  const n = parseInt(v, 10);
  return n > 0 ? Math.min(n, 500) : undefined;
};
// The store that owns the order (Admin always passes)
const ownsOrderAsStore = (order, req) => isAdmin(req) || String(order.storeId) === req.user.id;
// Anyone legitimately party to the order: farmer, original store, or the store it was transferred to
const isOrderParty = (order, userId) =>
  [order.farmerId, order.storeId, order.transferredToStore && order.transferredToStore.storeId]
    .filter(Boolean)
    .some((id) => String(id._id || id) === String(userId));

// Batched lookup: Map(farmerUserId -> { farmer, user }) using two queries total (no per-order N+1)
const farmerMapFor = async (userIds) => {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))].filter((i) => mongoose.isValidObjectId(i));
  const map = new Map();
  if (!ids.length) return map;
  const FarmerModel = await loadFarmerModel();
  if (!FarmerModel) return map;
  const [farmers, users] = await Promise.all([
    FarmerModel.find({ userId: { $in: ids } }),
    User.find({ _id: { $in: ids } }).select("email phone")
  ]);
  const userById = new Map(users.map((u) => [String(u._id), u]));
  farmers.forEach((f) => map.set(String(f.userId), { farmer: f, user: userById.get(String(f.userId)) || null }));
  return map;
};
const fullFarmerDetails = ({ farmer, user }) => ({
  name: farmer.fullName,
  email: user && user.email,
  phone: user && user.phone,
  address: farmer.address,
  village: farmer.village,
  city: farmer.city,
  state: farmer.state,
  pincode: farmer.pincode,
  completeAddress: `${farmer.address}${farmer.village ? ', ' + farmer.village : ''}, ${farmer.city}, ${farmer.state} - ${farmer.pincode}`
});

// Create regular medicine order
router.post("/", requireRole("Farmer", "Admin"), async (req, res) => {
  try {
    const {
      medicineId,
      storeId,
      farmerId,
      animalType,
      animalCount,
      animalWeight,
      animalAge,
      symptoms,
      quantityRequested,
      deliveryOption,
      deliveryAddress,
      farmerNotes,
      prescriptionDocument
    } = req.body;

    if (req.user.role !== "Admin" && String(farmerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only place orders for yourself" });
    }

    // Validate required fields
    if (!medicineId || !storeId || !farmerId || !animalType || !animalCount || !quantityRequested) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }

    if (!mongoose.isValidObjectId(medicineId) || !mongoose.isValidObjectId(storeId)) {
      return res.status(400).json({ success: false, message: "Invalid medicine or store id" });
    }
    if (!Number.isInteger(Number(quantityRequested)) || Number(quantityRequested) < 1) {
      return res.status(400).json({ success: false, message: "quantityRequested must be a positive whole number" });
    }

    // Check medicine availability
    const medicine = await Medicine.findById(medicineId);
    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found"
      });
    }
    // The order's store must be the store that actually stocks this medicine (blocks spoofed storeId)
    if (String(medicine.storeId) !== String(storeId)) {
      return res.status(400).json({ success: false, message: "Medicine does not belong to the selected store" });
    }
    if (isExpired(medicine.expiry)) {
      return res.status(400).json({ success: false, message: "This medicine stock has expired and cannot be ordered" });
    }

    if (medicine.status !== "In Stock") {
      return res.status(400).json({
        success: false,
        message: "Medicine is out of stock"
      });
    }

    if (quantityRequested > medicine.quantity) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity exceeds available stock. Available: ${medicine.quantity}`
      });
    }

    // Fetch farmer details from Farmer_User model
    const farmer = await getFarmerDetails(farmerId);
    
    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: "Farmer details not found"
      });
    }

    // Extract farmer information
    const farmerName = farmer.fullName;
    const farmerContact = farmer.userId.phone;
    const farmerLocation = `${farmer.village ? farmer.village + ', ' : ''}${farmer.city}, ${farmer.state} - ${farmer.pincode}`;
    const farmerAddress = farmer.address;

    // Use delivery address if provided, otherwise use farmer's address
    const finalDeliveryAddress = deliveryOption === "delivery" && deliveryAddress 
      ? deliveryAddress 
      : farmerAddress;

    // Calculate total price
    const totalPrice = medicine.price * quantityRequested;

    // Create new order
    const newOrder = new RegularMedicineOrder({
      medicineId,
      storeId,
      farmerId,
      farmerName,
      farmerContact,
      farmerLocation,
      farmerAddress,
      animalType,
      animalCount,
      animalWeight,
      animalAge,
      symptoms,
      medicineName: medicine.name,
      quantityRequested,
      totalPrice,
      deliveryOption,
      deliveryAddress: finalDeliveryAddress,
      farmerNotes,
      prescriptionDocument
    });

    const savedOrder = await newOrder.save();

    await notifyUsers({
      userIds: [storeId],
      type: "medicine_order",
      title: "New Regular Medicine Order",
      message: `Farmer ${farmerName} has ordered ${quantityRequested} units of ${medicine.name} for ${animalType}.`,
      data: { orderId: String(savedOrder._id), event: "regular_medicine_order" }
    });

    res.status(201).json({
      success: true,
      message: "Medicine order created successfully",
      data: savedOrder
    });

  } catch (error) {
    console.error("❌ Error creating regular medicine order:", error);
    res.status(500).json({
      success: false,
      message: "Error creating medicine order",
      error: error.message
    });
  }
});
// Get orders for store - INCLUDING ACCEPTED TRANSFERS (optional ?limit, max 500)
router.get("/store/:storeId", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { storeId } = req.params;
    const { status } = req.query;

    if (!mongoose.isValidObjectId(storeId)) {
      return res.status(400).json({ success: false, message: "Invalid store id" });
    }
    if (!isAdmin(req) && storeId !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only view your own store's orders" });
    }

    // Build filter to include:
    // 1. Orders where this store is the original store (storeId)
    // 2. OR Orders that were transferred to this store AND accepted/completed
    const filter = {
      $or: [
        { storeId }, // Original orders
        {
          "transferredToStore.storeId": storeId,
          status: { $in: ["approved", "completed", "accepted"] } // Accepted transfers
        }
      ]
    };

    // Apply status filter if provided
    if (status && status !== "All") {
      const statusMap = {
        "Pending": "pending",
        "Approved": "approved",
        "Rejected": "rejected",
        "Completed": "completed",
        "Transferred": "transferred"
      };

      const statusValue = statusMap[status] || status.toLowerCase();

      // Apply status filter to both conditions
      filter.$or = filter.$or.map(condition => ({
        ...condition,
        status: statusValue
      }));
    }

    let query = RegularMedicineOrder.find(filter)
      .populate("medicineId", "name price manufacturer composition")
      .sort({ createdAt: -1 });
    const limit = parseLimit(req.query.limit);
    if (limit) query = query.limit(limit);
    const orders = await query;

    // One batched farmer lookup instead of one query per order
    const farmerMap = await farmerMapFor(orders.map((o) => o.farmerId));

    const ordersWithFarmerDetails = orders.map((order) => {
      const orderObj = order.toObject();
      orderObj.orderType = "regular"; // for frontend identification
      const entry = farmerMap.get(String(order.farmerId));
      if (entry && entry.user) {
        orderObj.farmerDetails = fullFarmerDetails(entry);
      } else {
        orderObj.farmerDetails = {
          name: "Farmer details not found",
          email: "N/A",
          phone: "N/A",
          address: "N/A"
        };
      }
      return orderObj;
    });

    res.json({
      success: true,
      count: ordersWithFarmerDetails.length,
      data: ordersWithFarmerDetails
    });

  } catch (error) {
    console.error("Error fetching store orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
});

// Get orders for farmer (optional ?limit, max 500)
router.get("/farmer/:farmerId", requireSelfOrAdmin("farmerId"), async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { status } = req.query;

    const filter = { farmerId };
    if (status) filter.status = status;

    let query = RegularMedicineOrder.find(filter)
      .populate("medicineId", "name price manufacturer composition")
      .populate("storeId", "email")
      .populate("transferredToStore.storeId", "email")
      .sort({ createdAt: -1 });
    const limit = parseLimit(req.query.limit);
    if (limit) query = query.limit(limit);
    const orders = await query;

    // All orders here belong to one farmer: a single profile lookup
    const farmerMap = await farmerMapFor([farmerId]);
    const entry = farmerMap.get(String(farmerId));
    const farmer = entry && entry.farmer;

    const ordersWithFarmerDetails = orders.map((order) => {
      const orderObj = order.toObject();
      if (farmer) {
        const completeAddress = `${farmer.address}${farmer.village ? ', ' + farmer.village : ''}, ${farmer.city}, ${farmer.state} - ${farmer.pincode}`;
        orderObj.farmerDetails = {
          name: farmer.fullName,
          address: farmer.address,
          village: farmer.village,
          city: farmer.city,
          state: farmer.state,
          pincode: farmer.pincode,
          completeAddress
        };
        orderObj.farmerLocation = completeAddress;
        if (!orderObj.farmerAddress) orderObj.farmerAddress = farmer.address;
      } else {
        orderObj.farmerDetails = {
          name: order.farmerName || "Farmer details not found",
          address: "Not specified",
          village: "Not specified",
          city: "Not specified",
          state: "Not specified",
          pincode: "Not specified",
          completeAddress: "Location not specified"
        };
        orderObj.farmerLocation = "Location not specified";
      }
      return orderObj;
    });

    res.json({
      success: true,
      count: orders.length,
      data: ordersWithFarmerDetails
    });

  } catch (error) {
    console.error("Error fetching REGULAR farmer orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
});

// Farmer cancels their own order while it is still pending.
// Stock is only decremented when a store APPROVES an order, so a pending order holds no stock and
// there is nothing to restore here.
router.patch("/:orderId/cancel", requireRole("Farmer", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order id" });
    }
    const order = await RegularMedicineOrder.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (!isAdmin(req) && String(order.farmerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only cancel your own orders" });
    }
    if (order.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: `Only pending orders can be cancelled (current status: ${order.status})`
      });
    }

    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim().slice(0, 500) : "";
    order.status = "cancelled";
    order.cancelledAt = new Date();
    order.cancellationReason = reason || "Cancelled by farmer";
    await order.save();

    await notifyUsers({
      userIds: [order.storeId],
      type: "medicine_order",
      title: "Order Cancelled",
      message: `${order.farmerName} cancelled their order for ${order.quantityRequested} unit(s) of ${order.medicineName}.`,
      data: { orderId: String(order._id), event: "regular_order_cancelled" }
    });

    res.json({ success: true, message: "Order cancelled successfully", data: order });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({ success: false, message: "Error cancelling order", error: error.message });
  }
});

// Get farmer details for a specific order (the order's store, a store it was transferred to, its farmer, or Admin)
router.get("/:orderId/farmer-details", async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order id" });
    }

    const order = await RegularMedicineOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (!isAdmin(req) && !isOrderParty(order, req.user.id)) {
      return res.status(403).json({ success: false, message: "You do not have access to this order" });
    }

    const farmerMap = await farmerMapFor([order.farmerId]);
    const entry = farmerMap.get(String(order.farmerId));

    if (!entry || !entry.user) {
      return res.status(404).json({
        success: false,
        message: "Farmer details not found"
      });
    }

    res.json({
      success: true,
      data: fullFarmerDetails(entry)
    });

  } catch (error) {
    console.error("Error fetching farmer details:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching farmer details",
      error: error.message
    });
  }
});

// Simple endpoint without farmer details (fallback)
router.get("/store-simple/:storeId", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { storeId } = req.params;
    const { status } = req.query;

    if (!isAdmin(req) && storeId !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only view your own store's orders" });
    }

    const filter = { storeId };
    if (status) filter.status = status;

    let query = RegularMedicineOrder.find(filter)
      .populate("medicineId", "name price manufacturer composition")
      .sort({ createdAt: -1 });
    const limit = parseLimit(req.query.limit);
    if (limit) query = query.limit(limit);
    const orders = await query;

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });

  } catch (error) {
    console.error("Error in simple store orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
});

// Approve regular medicine order (owning store or Admin; pending only; decrements stock)
router.patch("/:orderId/approve", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { storeNotes, expectedDeliveryDate } = req.body;

    const order = await RegularMedicineOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (!ownsOrderAsStore(order, req)) {
      return res.status(403).json({ success: false, message: "You can only manage your own store's orders" });
    }
    if (order.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: `Only pending orders can be approved (current status: ${order.status})`
      });
    }

    // Check medicine availability
    const medicine = await Medicine.findById(order.medicineId);
    if (!medicine || medicine.quantity < order.quantityRequested) {
      return res.status(400).json({
        success: false,
        message: "Insufficient medicine quantity"
      });
    }

    // Update medicine quantity
    medicine.quantity -= order.quantityRequested;
    if (medicine.quantity === 0) {
      medicine.status = "Out of Stock";
    }
    await medicine.save();

    // Update order status
    order.status = "approved";
    order.responseDate = new Date();
    order.storeNotes = storeNotes;
    if (expectedDeliveryDate) order.expectedDeliveryDate = expectedDeliveryDate;

    const updatedOrder = await order.save();

    await notifyUsers({
      userIds: [order.farmerId],
      type: "important",
      title: "Medicine Order Approved",
      message: `Your order for ${order.medicineName} has been approved by the store. ${storeNotes || 'Please contact the store for delivery details.'}`,
      data: { orderId: String(updatedOrder._id), event: "regular_medicine_approved" }
    });

    res.json({
      success: true,
      message: "Order approved successfully",
      data: updatedOrder
    });

  } catch (error) {
    console.error("Error approving order:", error);
    res.status(500).json({
      success: false,
      message: "Error approving order",
      error: error.message
    });
  }
});

// Reject regular medicine order (owning store or Admin; pending only)
router.patch("/:orderId/reject", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { storeNotes } = req.body;

    const existing = await RegularMedicineOrder.findById(orderId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (!ownsOrderAsStore(existing, req)) {
      return res.status(403).json({ success: false, message: "You can only manage your own store's orders" });
    }
    if (existing.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: `Only pending orders can be rejected (current status: ${existing.status})`
      });
    }

    existing.status = "rejected";
    existing.responseDate = new Date();
    existing.storeNotes = storeNotes;
    const order = await existing.save();

    await notifyUsers({
      userIds: [order.farmerId],
      type: "alert",
      title: "Medicine Order Rejected",
      message: `Your order for ${order.medicineName} has been rejected. ${storeNotes ? `Reason: ${storeNotes}` : ''}`,
      data: { orderId: String(order._id), event: "regular_medicine_rejected" }
    });

    res.json({
      success: true,
      message: "Order rejected successfully",
      data: order
    });

  } catch (error) {
    console.error("Error rejecting order:", error);
    res.status(500).json({
      success: false,
      message: "Error rejecting order",
      error: error.message
    });
  }
});

// Transfer a pending order to another store (owning store or Admin).
// NOTE: this is the former "enhanced" definition (validation, pending-only, notifies farmer AND target
// store). The older simpler duplicate registered before it shadowed it and has been removed.
router.patch("/:orderId/transfer", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { targetStoreId, targetStoreName, transferReason } = req.body;

    // Validate required fields
    if (!targetStoreId || !targetStoreName) {
      return res.status(400).json({
        success: false,
        message: "Target store ID and name are required"
      });
    }
    if (!mongoose.isValidObjectId(targetStoreId)) {
      return res.status(400).json({ success: false, message: "Invalid target store id" });
    }

    // Find the order with all details
    const order = await RegularMedicineOrder.findById(orderId)
      .populate("medicineId", "name price manufacturer composition")
      .populate("storeId", "email");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (!isAdmin(req) && String(order.storeId?._id || order.storeId) !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only transfer your own store's orders" });
    }
    if (String(targetStoreId) === String(order.storeId?._id || order.storeId)) {
      return res.status(400).json({ success: false, message: "Cannot transfer an order to the same store" });
    }

    // Check if order is pending
    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending orders can be transferred"
      });
    }

    // Update order with transfer details
    order.status = "transferred";
    order.transferredToStore = {
      storeId: targetStoreId,
      storeName: targetStoreName,
      transferDate: new Date(),
      transferReason: transferReason || "Transferred to another store"
    };
    order.responseDate = new Date();

    const updatedOrder = await order.save();

    await notifyUsers({
      userIds: [order.farmerId],
      type: "info",
      title: "Order Transferred to Another Store",
      message: `Your order for ${order.medicineName} has been transferred to ${targetStoreName}. ${transferReason ? `Reason: ${transferReason}` : 'The new store will contact you soon.'}`,
      data: { orderId: String(updatedOrder._id), event: "medicine_transferred" }
    });

    await notifyUsers({
      userIds: [targetStoreId],
      type: "medicine_order",
      title: "New Transferred Order Received",
      message: `A medicine order for ${order.quantityRequested} units of ${order.medicineName} has been transferred to your store. Farmer: ${order.farmerName}, Contact: ${order.farmerContact}`,
      data: { orderId: String(updatedOrder._id), event: "transferred_order_received" }
    });

    res.json({
      success: true,
      message: `Order successfully transferred to ${targetStoreName}`,
      data: updatedOrder
    });

  } catch (error) {
    console.error("Error transferring order:", error);
    res.status(500).json({
      success: false,
      message: "Error transferring order",
      error: error.message
    });
  }
});

// Incoming / outgoing transfers share one shape
const transferList = (field) => async (req, res) => {
  try {
    const { storeId } = req.params;
    if (!isAdmin(req) && storeId !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only view your own store's transfers" });
    }

    const incoming = field === "incoming";
    let query = RegularMedicineOrder.find(
      incoming ? { "transferredToStore.storeId": storeId, status: "transferred" } : { storeId, status: "transferred" }
    )
      .populate("medicineId", "name price manufacturer composition")
      .populate(incoming ? "storeId" : "transferredToStore.storeId", "email")
      .sort({ createdAt: -1 });
    const limit = parseLimit(req.query.limit);
    if (limit) query = query.limit(limit);
    const transfers = await query;

    const farmerMap = await farmerMapFor(transfers.map((t) => t.farmerId));
    const data = transfers.map((t) => {
      const obj = t.toObject();
      const entry = farmerMap.get(String(t.farmerId));
      if (entry && entry.user) obj.farmerDetails = fullFarmerDetails(entry);
      return obj;
    });

    res.json({ success: true, count: data.length, data });
  } catch (error) {
    console.error(`Error fetching ${field} transfers:`, error);
    res.status(500).json({
      success: false,
      message: `Error fetching ${field} transfers`,
      error: error.message
    });
  }
};
router.get("/transfers/incoming/:storeId", requireRole("MedicalStore", "Admin"), transferList("incoming"));
router.get("/transfers/outgoing/:storeId", requireRole("MedicalStore", "Admin"), transferList("outgoing"));

// The receiving store is the authenticated store (Admin may still pass store-id for support use)
const receivingStoreId = (req) => (isAdmin(req) ? req.headers["store-id"] || req.query.storeId : req.user.id);

router.patch("/:orderId/accept-transfer", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { storeNotes } = req.body;

    const order = await RegularMedicineOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    const currentStoreId = receivingStoreId(req);
    if (!currentStoreId) {
      return res.status(401).json({
        success: false,
        message: "Store ID is required"
      });
    }
    if (order.status !== "transferred" || !order.transferredToStore?.storeId) {
      return res.status(409).json({ success: false, message: "This order has no pending transfer" });
    }
    if (order.transferredToStore.storeId.toString() !== currentStoreId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to accept this transfer. This transfer is intended for another store."
      });
    }

    order.status = "approved"; // Using "approved" to match your existing status
    order.storeNotes = storeNotes;
    order.responseDate = new Date();

    const updatedOrder = await order.save();

    await notifyUsers({
      userIds: [order.farmerId],
      type: "important",
      title: "Transferred Order Accepted",
      message: `Your transferred order for ${order.medicineName} has been accepted by ${order.transferredToStore.storeName}. They will contact you soon.`,
      data: { orderId: String(updatedOrder._id), event: "transfer_accepted" }
    });
    await notifyUsers({
      userIds: [order.storeId],
      type: "info",
      title: "Transfer Accepted",
      message: `Your transfer of ${order.medicineName} order to ${order.transferredToStore.storeName} has been accepted.`,
      data: { orderId: String(updatedOrder._id), event: "transfer_accepted_notification" }
    });

    res.json({
      success: true,
      message: "Transfer accepted successfully",
      data: updatedOrder
    });

  } catch (error) {
    console.error("Error accepting transfer:", error);
    res.status(500).json({
      success: false,
      message: "Error accepting transfer",
      error: error.message
    });
  }
});

router.patch("/:orderId/reject-transfer", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { storeNotes } = req.body;

    const order = await RegularMedicineOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    const currentStoreId = receivingStoreId(req);
    if (!currentStoreId) {
      return res.status(401).json({
        success: false,
        message: "Store ID is required"
      });
    }
    if (order.status !== "transferred" || !order.transferredToStore?.storeId) {
      return res.status(409).json({ success: false, message: "This order has no pending transfer" });
    }
    if (order.transferredToStore.storeId.toString() !== currentStoreId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to reject this transfer"
      });
    }

    const targetStoreName = order.transferredToStore.storeName;
    order.status = "pending";
    order.transferredToStore = undefined;
    order.storeNotes = storeNotes || "Transfer rejected by receiving store";

    const updatedOrder = await order.save();

    await notifyUsers({
      userIds: [order.farmerId],
      type: "alert",
      title: "Transferred Order Rejected",
      message: `Your transferred order for ${order.medicineName} was rejected by ${targetStoreName}. The order has been returned to the original store.`,
      data: { orderId: String(updatedOrder._id), event: "transfer_rejected" }
    });
    await notifyUsers({
      userIds: [order.storeId],
      type: "info",
      title: "Transfer Rejected",
      message: `Your transfer of ${order.medicineName} order to ${targetStoreName} was rejected. The order is back in your pending list.`,
      data: { orderId: String(updatedOrder._id), event: "transfer_returned" }
    });

    res.json({
      success: true,
      message: "Transfer rejected successfully",
      data: updatedOrder
    });

  } catch (error) {
    console.error("Error rejecting transfer:", error);
    res.status(500).json({
      success: false,
      message: "Error rejecting transfer",
      error: error.message
    });
  }
});


// Complete an approved order (owning store, the accepting store of a transfer, or Admin)
router.patch("/:orderId/complete", requireRole("MedicalStore", "Admin"), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { storeNotes } = req.body;

    const order = await RegularMedicineOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (!isAdmin(req) && !isOrderParty(order, req.user.id)) {
      return res.status(403).json({ success: false, message: "You can only manage your own store's orders" });
    }
    if (order.status !== "approved") {
      return res.status(409).json({
        success: false,
        message: `Only approved orders can be completed (current status: ${order.status})`
      });
    }

    order.status = "completed";
    order.completionDate = new Date();
    if (storeNotes) order.storeNotes = storeNotes;
    await order.save();

    await notifyUsers({
      userIds: [order.farmerId],
      type: "info",
      title: "Medicine Order Completed",
      message: `Your order for ${order.medicineName} has been marked as completed by the store. Thank you for your order!`,
      data: { orderId: String(order._id), event: "regular_medicine_completed" }
    });

    res.json({
      success: true,
      message: "Order marked as completed successfully",
      data: order
    });

  } catch (error) {
    console.error("Error completing order:", error);
    res.status(500).json({
      success: false,
      message: "Error completing order",
      error: error.message
    });
  }
});

export default router;
