const express = require('express');
const mongoose = require('mongoose');
const Animal = require('../../models/Farmer/Animal');
const Farmer = require('../../models/Farmer/FarmerModel');
const auth = require('../../middleware/auth');
const { requireRole } = auth;
// ES-module model exposes its model as `default` when required from CommonJS
const ConsultationRequest = require('../../models/Common/consultationRequestModel.js').default;

const router = express.Router();
const MAX_ACTIVE_ANIMALS = 200;
const DAY = 24 * 3600 * 1000;
const farmerOnly = requireRole('Farmer', 'Admin');
const isAdmin = (req) => req.user.role === 'Admin';

const pick = (src, keys) => {
  const out = {};
  for (const k of keys) if (src && src[k] !== undefined) out[k] = src[k];
  return out;
};
const BASIC_FIELDS = ['name', 'tagNumber', 'species', 'breed', 'sex', 'dateOfBirth', 'weightKg', 'status', 'notes'];
const VAX_FIELDS = ['vaccine', 'dateGiven', 'nextDueDate', 'notes', 'givenBy'];
const HEALTH_FIELDS = ['date', 'type', 'title', 'notes'];

// '' / null clear optional fields instead of failing the cast
const clean = (obj) => {
  for (const k of Object.keys(obj)) if (obj[k] === '' || obj[k] === null) obj[k] = undefined;
  return obj;
};

const fail = (res, err, label) => {
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    const msg = err.errors ? Object.values(err.errors)[0].message : `Invalid value for ${err.path || 'field'}`;
    return res.status(400).json({ message: msg });
  }
  console.error(`${label}:`, err);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
};

const badId = (res, ...ids) => {
  for (const id of ids) {
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ message: 'Invalid id' });
      return true;
    }
  }
  return false;
};

// Loads an active animal and checks ownership (Admin bypass). Sends the error response itself.
const loadOwned = async (req, res) => {
  if (badId(res, req.params.id)) return null;
  const animal = await Animal.findById(req.params.id);
  if (!animal || !animal.isActive) {
    res.status(404).json({ message: 'Animal not found' });
    return null;
  }
  if (!isAdmin(req) && String(animal.owner) !== req.user.id) {
    res.status(403).json({ message: 'You can only access your own animals' });
    return null;
  }
  return animal;
};

const istDayNum = (d) => Math.floor((new Date(d).getTime() + 5.5 * 3600 * 1000) / DAY);

const dueInfo = (v, now = new Date()) => {
  const daysLeft = istDayNum(v.nextDueDate) - istDayNum(now);
  return { vaccine: v.vaccine, nextDueDate: v.nextDueDate, overdue: daysLeft < 0, daysLeft };
};

// ---- collection -------------------------------------------------------------------------------
router.get('/', farmerOnly, async (req, res) => {
  try {
    const animals = await Animal.find({ owner: req.user.id, isActive: true }).sort({ createdAt: -1 }).lean();
    res.json(animals.map(({ vaccinations = [], healthRecords = [], ...rest }) => {
      const next = Animal.pendingVaccinations({ vaccinations })[0];
      const info = next ? dueInfo(next) : null;
      return {
        ...rest,
        vaccinationCount: vaccinations.length,
        healthRecordCount: healthRecords.length,
        nextVaccinationDue: info && { vaccine: info.vaccine, nextDueDate: info.nextDueDate, overdue: info.overdue },
      };
    }));
  } catch (err) {
    fail(res, err, 'List animals failed');
  }
});

router.post('/', farmerOnly, async (req, res) => {
  try {
    const count = await Animal.countDocuments({ owner: req.user.id, isActive: true });
    if (count >= MAX_ACTIVE_ANIMALS) {
      return res.status(409).json({ message: `You can register at most ${MAX_ACTIVE_ANIMALS} animals` });
    }
    const animal = await Animal.create({ ...clean(pick(req.body, BASIC_FIELDS)), owner: req.user.id });
    res.status(201).json(animal);
  } catch (err) {
    fail(res, err, 'Create animal failed');
  }
});

// ---- fixed paths (declared before /:id) ---------------------------------------------------------
router.get('/reminders/upcoming', farmerOnly, async (req, res) => {
  try {
    let days = parseInt(req.query.days, 10);
    if (!Number.isFinite(days)) days = 30;
    days = Math.min(365, Math.max(1, days));
    const now = new Date();
    const animals = await Animal.find({ owner: req.user.id, isActive: true, 'vaccinations.nextDueDate': { $exists: true } }).lean();
    const items = [];
    for (const a of animals) {
      for (const v of Animal.pendingVaccinations(a)) {
        const info = dueInfo(v, now);
        if (info.daysLeft > days) continue;
        items.push({
          animalId: a._id, animalName: a.name, species: a.species,
          vaccine: v.vaccine, nextDueDate: v.nextDueDate, overdue: info.overdue, daysLeft: info.daysLeft,
        });
      }
    }
    items.sort((x, y) => new Date(x.nextDueDate) - new Date(y.nextDueDate));
    res.json(items);
  } catch (err) {
    fail(res, err, 'Upcoming reminders failed');
  }
});

router.get('/for-consultation/:consultationId', async (req, res) => {
  try {
    if (badId(res, req.params.consultationId)) return;
    const consultation = await ConsultationRequest.findById(req.params.consultationId).select('doctorId farmerId animalId');
    if (!consultation) return res.status(404).json({ message: 'Consultation not found' });

    let allowed = isAdmin(req) || String(consultation.doctorId) === req.user.id;
    if (!allowed && req.user.role === 'Farmer') {
      const profile = await Farmer.findOne({ userId: req.user.id }).select('_id');
      allowed = !!profile && String(profile._id) === String(consultation.farmerId);
    }
    if (!allowed) return res.status(403).json({ message: 'You do not have access to this consultation' });

    if (!consultation.animalId) return res.status(404).json({ message: 'No animal record linked to this consultation' });
    const animal = await Animal.findById(consultation.animalId);
    if (!animal) return res.status(404).json({ message: 'Animal record not found' });
    res.json({ animal, consultationId: consultation._id });
  } catch (err) {
    fail(res, err, 'Animal for consultation failed');
  }
});

// ---- single animal ------------------------------------------------------------------------------
router.get('/:id', farmerOnly, async (req, res) => {
  try {
    const animal = await loadOwned(req, res);
    if (animal) res.json(animal);
  } catch (err) {
    fail(res, err, 'Get animal failed');
  }
});

router.put('/:id', farmerOnly, async (req, res) => {
  try {
    const animal = await loadOwned(req, res);
    if (!animal) return;
    animal.set(clean(pick(req.body, BASIC_FIELDS)));
    await animal.save();
    res.json(animal);
  } catch (err) {
    fail(res, err, 'Update animal failed');
  }
});

router.delete('/:id', farmerOnly, async (req, res) => {
  try {
    const animal = await loadOwned(req, res);
    if (!animal) return;
    animal.isActive = false;
    await animal.save();
    res.json({ message: 'Animal removed' });
  } catch (err) {
    fail(res, err, 'Delete animal failed');
  }
});

// ---- vaccinations -------------------------------------------------------------------------------
router.post('/:id/vaccinations', farmerOnly, async (req, res) => {
  try {
    const animal = await loadOwned(req, res);
    if (!animal) return;
    animal.vaccinations.push(clean(pick(req.body, VAX_FIELDS)));
    await animal.save();
    res.status(201).json(animal);
  } catch (err) {
    fail(res, err, 'Add vaccination failed');
  }
});

router.put('/:id/vaccinations/:vid', farmerOnly, async (req, res) => {
  try {
    if (badId(res, req.params.id, req.params.vid)) return;
    const animal = await loadOwned(req, res);
    if (!animal) return;
    const vac = animal.vaccinations.id(req.params.vid);
    if (!vac) return res.status(404).json({ message: 'Vaccination record not found' });
    vac.set(clean(pick(req.body, VAX_FIELDS)));
    await animal.save();
    res.json(animal);
  } catch (err) {
    fail(res, err, 'Update vaccination failed');
  }
});

router.delete('/:id/vaccinations/:vid', farmerOnly, async (req, res) => {
  try {
    if (badId(res, req.params.id, req.params.vid)) return;
    const animal = await loadOwned(req, res);
    if (!animal) return;
    const vac = animal.vaccinations.id(req.params.vid);
    if (!vac) return res.status(404).json({ message: 'Vaccination record not found' });
    animal.vaccinations.pull({ _id: vac._id });
    await animal.save();
    res.json(animal);
  } catch (err) {
    fail(res, err, 'Delete vaccination failed');
  }
});

// ---- health records -----------------------------------------------------------------------------
router.post('/:id/health-records', farmerOnly, async (req, res) => {
  try {
    const animal = await loadOwned(req, res);
    if (!animal) return;
    animal.healthRecords.push(clean(pick(req.body, HEALTH_FIELDS)));
    await animal.save();
    res.status(201).json(animal);
  } catch (err) {
    fail(res, err, 'Add health record failed');
  }
});

router.delete('/:id/health-records/:rid', farmerOnly, async (req, res) => {
  try {
    if (badId(res, req.params.id, req.params.rid)) return;
    const animal = await loadOwned(req, res);
    if (!animal) return;
    const rec = animal.healthRecords.id(req.params.rid);
    if (!rec) return res.status(404).json({ message: 'Health record not found' });
    animal.healthRecords.pull({ _id: rec._id });
    await animal.save();
    res.json(animal);
  } catch (err) {
    fail(res, err, 'Delete health record failed');
  }
});

module.exports = router;
