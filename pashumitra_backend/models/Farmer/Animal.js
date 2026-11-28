const mongoose = require('mongoose');

const notFuture = {
  validator: (v) => !v || v.getTime() <= Date.now() + 24 * 3600 * 1000,
  message: 'Date cannot be in the future',
};

const VaccinationSchema = new mongoose.Schema({
  vaccine: { type: String, required: [true, 'Vaccine name is required'], trim: true, maxlength: 80 },
  dateGiven: { type: Date, required: [true, 'Date given is required'], validate: notFuture },
  nextDueDate: {
    type: Date,
    validate: {
      validator: function (v) { return !v || !this.dateGiven || v >= this.dateGiven; },
      message: 'Next due date cannot be before the date given',
    },
  },
  notes: { type: String, trim: true, maxlength: 300 },
  givenBy: { type: String, trim: true, maxlength: 80 },
});

const HealthRecordSchema = new mongoose.Schema({
  date: { type: Date, required: [true, 'Date is required'] },
  type: { type: String, enum: ['Checkup', 'Illness', 'Treatment', 'Injury', 'Other'], default: 'Checkup' },
  title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 100 },
  notes: { type: String, trim: true, maxlength: 1000 },
  consultation: { type: mongoose.Schema.Types.ObjectId, ref: 'ConsultationRequest' },
  createdAt: { type: Date, default: Date.now },
});

const AnimalSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
  tagNumber: { type: String, trim: true, maxlength: 40 },
  species: {
    type: String,
    required: [true, 'Species is required'],
    enum: ['Cow', 'Buffalo', 'Goat', 'Sheep', 'Poultry', 'Pig', 'Horse', 'Camel', 'Dog', 'Other'],
  },
  breed: { type: String, trim: true, maxlength: 60 },
  sex: { type: String, enum: ['Male', 'Female', 'Unknown'], default: 'Unknown' },
  dateOfBirth: { type: Date, validate: notFuture },
  weightKg: { type: Number, min: 0, max: 2000 },
  status: {
    type: String,
    enum: ['Healthy', 'Under treatment', 'Pregnant', 'Lactating', 'Sick', 'Sold', 'Deceased'],
    default: 'Healthy',
  },
  notes: { type: String, trim: true, maxlength: 500 },
  vaccinations: {
    type: [VaccinationSchema],
    validate: { validator: (v) => v.length <= 200, message: 'Too many vaccination records (max 200)' },
  },
  healthRecords: {
    type: [HealthRecordSchema],
    validate: { validator: (v) => v.length <= 500, message: 'Too many health records (max 500)' },
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

AnimalSchema.index({ owner: 1, isActive: 1, createdAt: -1 });

const Animal = mongoose.models.Animal || mongoose.model('Animal', AnimalSchema);

// Vaccinations whose nextDueDate is not superseded by a later dose of the same vaccine
// (same name, case-insensitive, dateGiven >= that nextDueDate). Sorted by nextDueDate ascending.
Animal.pendingVaccinations = function pendingVaccinations(animal) {
  const vacs = (animal && animal.vaccinations) || [];
  const norm = (s) => String(s || '').trim().toLowerCase();
  return vacs
    .filter((v) => {
      if (!v.nextDueDate) return false;
      const name = norm(v.vaccine);
      const due = new Date(v.nextDueDate).getTime();
      return !vacs.some((w) =>
        w !== v && norm(w.vaccine) === name && w.dateGiven && new Date(w.dateGiven).getTime() >= due
      );
    })
    .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));
};

module.exports = Animal;
