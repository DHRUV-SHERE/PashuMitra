const express = require('express');
const router = express.Router();
const { escapeRegex } = require('../../middleware/sanitize');
const User = require('../../models/UserModel');
const Farmer = require('../../models/Farmer/FarmerModel');
const Store = require('../../models/MedicalStore/StoreModel');
const MedicalSchedule = require('../../models/MedicalStore/MedicalScheduleModel');
// Medicine is an ES module model (default export)
const Medicine = require('../../models/MedicalStore/Medicine.js').default;

// ---------------------------------------------------------------------------------------------
// All values below are REAL. Anything we cannot know is returned as null (never fabricated):
//   rating / ratingCount  -> from the store profile (denormalised from reviews); rating null if no reviews
//   distance / distanceKm -> only when the farmer sends lat/lng AND the store has coordinates; else null
//   hours / isOpenNow     -> from the store's weekly schedule in Asia/Kolkata; null if no schedule saved
//   medicineStock         -> counted from the store's Medicine inventory
// ---------------------------------------------------------------------------------------------

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Current weekday + minutes-since-midnight in India time
const nowInIndia = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const hour = parseInt(get('hour'), 10) % 24;
  return { day: get('weekday'), minutes: hour * 60 + parseInt(get('minute'), 10) };
};

const toMinutes = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''));
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
};

const to12h = (hhmm) => {
  const mins = toMinutes(hhmm);
  if (mins === null) return String(hhmm);
  const h = Math.floor(mins / 60);
  return `${h % 12 || 12}:${String(mins % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

// -> { hours: string|null, isOpenNow: boolean|null }
const scheduleStatus = (schedule, now) => {
  if (!schedule) return { hours: null, isOpenNow: null };
  const today = schedule[now.day];
  if (!today || !today.available) return { hours: 'Closed today', isOpenNow: false };
  const start = toMinutes(today.startTime);
  const end = toMinutes(today.endTime);
  if (start === null || end === null) return { hours: null, isOpenNow: null };
  const open = start <= end ? now.minutes >= start && now.minutes < end : now.minutes >= start || now.minutes < end;
  return { hours: `${to12h(today.startTime)} - ${to12h(today.endTime)}`, isOpenNow: open };
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
};

// Store coordinates if the profile has any (GeoJSON `location.coordinates` = [lng, lat], or latitude/longitude)
const storeCoords = (profile) => {
  if (!profile) return null;
  const c = profile.location && profile.location.coordinates;
  if (Array.isArray(c) && c.length === 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])) return { lat: c[1], lng: c[0] };
  if (Number.isFinite(profile.latitude) && Number.isFinite(profile.longitude)) return { lat: profile.latitude, lng: profile.longitude };
  return null;
};

const num = (v) => (v === undefined || v === null || v === '' ? NaN : Number(v));

// Builds the farmer-facing store objects for a list of store User docs using batched queries only
const buildStores = async (users, ctx = {}) => {
  const ids = users.map((u) => u._id);
  const [profiles, schedules, stockAgg] = await Promise.all([
    Store.find({ userId: { $in: ids } }).lean(),
    MedicalSchedule.find({ userId: { $in: ids } }).lean(),
    Medicine.aggregate([
      { $match: { storeId: { $in: ids }, isActive: { $ne: false } } },
      {
        $group: {
          _id: '$storeId',
          total: { $sum: 1 },
          available: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'In Stock'] }, { $gt: ['$quantity', 0] }] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const profileBy = new Map(profiles.map((p) => [String(p.userId), p]));
  const scheduleBy = new Map(schedules.map((s) => [String(s.userId), s]));
  const stockBy = new Map(stockAgg.map((s) => [String(s._id), s]));
  const now = nowInIndia();
  const hasOrigin = Number.isFinite(ctx.lat) && Number.isFinite(ctx.lng);
  const city = (ctx.city || '').trim().toLowerCase();
  const pincode = (ctx.pincode || '').trim();

  return users.map((user) => {
    const p = profileBy.get(String(user._id));
    const { hours, isOpenNow } = scheduleStatus(scheduleBy.get(String(user._id)), now);
    const stock = stockBy.get(String(user._id));
    const coords = storeCoords(p);
    const distanceKm = hasOrigin && coords ? Math.round(haversineKm(ctx.lat, ctx.lng, coords.lat, coords.lng) * 10) / 10 : null;
    const rated = p && p.ratingCount > 0 && Number.isFinite(p.ratingAvg);
    let nearbyMatch = null;
    if (p) {
      if (pincode && p.pincode === pincode) nearbyMatch = 'pincode';
      else if (city && String(p.city || '').trim().toLowerCase() === city) nearbyMatch = 'city';
    }

    return {
      id: user._id,
      name: (p && p.storeName) || 'Medical Store',
      ownerName: p && p.ownerName,
      specialization: p && p.specialization,
      address: p && p.address,
      state: p && p.state,
      city: p && p.city,
      pincode: p && p.pincode,
      email: user.email,
      phone: user.phone,
      established: p && p.established,
      // --- honest values: may be null ---
      rating: rated ? Math.round(p.ratingAvg * 10) / 10 : null,
      ratingCount: (p && p.ratingCount) || 0,
      distance: distanceKm === null ? null : `${distanceKm} km`,
      distanceKm,
      hours,
      isOpenNow,
      nearbyMatch,
      specialties: [(p && p.specialization) || 'General Veterinary Medicine'],
      medicineStock: { available: stock ? stock.available : 0, total: stock ? stock.total : 0 },
    };
  });
};

// Ranking: nearest first when distances exist, else same pincode, then same city, then name
const rank = (stores) => {
  const weight = { pincode: 0, city: 1 };
  return stores.sort((a, b) => {
    if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
    if (a.distanceKm !== null) return -1;
    if (b.distanceKm !== null) return 1;
    const wa = a.nearbyMatch in weight ? weight[a.nearbyMatch] : 2;
    const wb = b.nearbyMatch in weight ? weight[b.nearbyMatch] : 2;
    return wa - wb || String(a.name).localeCompare(String(b.name));
  });
};

// Request context: lat/lng + city/pincode from the query; falls back to the calling farmer's own profile
const contextFor = async (req) => {
  const q = req.query || {};
  const ctx = {
    lat: num(q.latitude !== undefined ? q.latitude : q.lat),
    lng: num(q.longitude !== undefined ? q.longitude : (q.lng !== undefined ? q.lng : q.lon)),
    city: typeof q.city === 'string' ? q.city : '',
    pincode: typeof q.pincode === 'string' ? q.pincode : '',
  };
  if (!ctx.city && !ctx.pincode && req.user && req.user.role === 'Farmer') {
    const f = await Farmer.findOne({ userId: req.user.id }).select('city pincode').lean();
    if (f) { ctx.city = f.city || ''; ctx.pincode = f.pincode || ''; }
  }
  return ctx;
};

const allStoreUsers = () => User.find({ role: 'MedicalStore', status: { $ne: 'deactivated' } }).select('-password');

// GET all medical stores with real data for farmers (nearest / same pincode / same city first)
router.get('/', async (req, res) => {
  try {
    const users = await allStoreUsers();
    const stores = await buildStores(users, await contextFor(req));
    res.json(rank(stores));
  } catch (err) {
    console.error('Error in GET /stores:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET single medical store by ID
router.get('/:id', async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) return res.status(404).json({ message: 'Store not found' });
    const user = await User.findById(req.params.id).select('-password');
    if (!user || user.role !== 'MedicalStore') return res.status(404).json({ message: 'Store not found' });

    const [store] = await buildStores([user], await contextFor(req));
    res.json(store);
  } catch (err) {
    console.error('Error in GET /stores/:id:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET stores with filters (distance, specialty, open status). The distance filter only applies to
// stores whose distance is actually known; stores without coordinates are never excluded by it.
router.get('/filter/stores', async (req, res) => {
  try {
    const { distance, specialty, openOnly } = req.query;
    const users = await allStoreUsers();
    let stores = await buildStores(users, await contextFor(req));

    if (distance && distance !== 'All') {
      const m = /(\d+)/.exec(String(distance));
      const maxKm = m ? parseInt(m[1], 10) : null;
      if (maxKm) stores = stores.filter((s) => s.distanceKm === null || s.distanceKm <= maxKm);
    }

    if (specialty && specialty !== 'All Specialties') {
      stores = stores.filter((s) => s.specialties.includes(specialty));
    }

    if (openOnly === 'true') {
      stores = stores.filter((s) => s.isOpenNow === true);
    }

    res.json(rank(stores));
  } catch (err) {
    console.error('Error in GET /stores/filter/stores:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET stores by specialty
router.get('/specialty/:specialty', async (req, res) => {
  try {
    const profiles = await Store.find({
      specialization: new RegExp(escapeRegex(req.params.specialty), 'i'),
    }).select('userId').lean();
    const users = await User.find({ _id: { $in: profiles.map((p) => p.userId).filter(Boolean) }, role: 'MedicalStore' }).select('-password');
    res.json(rank(await buildStores(users, await contextFor(req))));
  } catch (err) {
    console.error('Error in GET /stores/specialty/:specialty:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET nearby stores. Real distance needs ?latitude=&longitude= AND store coordinates; stores without
// coordinates are listed (never faked) ranked by same pincode / same city. `radius` (km) only excludes
// stores whose distance is known to be larger.
router.get('/nearby/location', async (req, res) => {
  try {
    const radius = parseFloat(req.query.radius) || 10;
    const users = await allStoreUsers();
    const stores = await buildStores(users, await contextFor(req));
    res.json(rank(stores.filter((s) => s.distanceKm === null || s.distanceKm <= radius)));
  } catch (err) {
    console.error('Error in GET /stores/nearby/location:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
