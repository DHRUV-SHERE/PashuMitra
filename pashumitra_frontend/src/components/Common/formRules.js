export const validators = {
  email: (v) =>
    v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
      ? "Enter a valid email address, like name@example.com"
      : "",
  phone: (v) =>
    v && !/^\+?[0-9\s-]{10,15}$/.test(v.trim())
      ? "Enter a valid phone number (10 digits)"
      : "",
  password: (v) => (v && v.length < 8 ? "Use at least 8 characters" : ""),
  pincode: (v) => (v && !/^[0-9]{6}$/.test(v.trim()) ? "Pin-code is 6 digits" : ""),
};

export const SPECIALIZATIONS = [
  "General Veterinary Medicine",
  "Small Animal Medicine",
  "Large Animal Medicine",
  "Equine Medicine",
  "Canine and Feline Practice",
  "Food Animal Medicine",
  "Poultry Medicine",
  "Wildlife and Zoo Medicine",
  "Exotic Animal Medicine",
  "Veterinary Surgery",
  "Veterinary Internal Medicine",
  "Veterinary Dermatology",
  "Veterinary Ophthalmology",
  "Veterinary Dentistry",
  "Veterinary Anesthesiology",
  "Veterinary Radiology & Imaging",
  "Veterinary Pathology",
  "Veterinary Microbiology",
  "Veterinary Pharmacology",
  "Veterinary Parasitology",
  "Veterinary Public Health",
  "Veterinary Toxicology",
  "Veterinary Epidemiology",
  "Veterinary Oncology",
  "Veterinary Neurology",
  "Veterinary Nutrition",
  "Aquatic Animal Health",
  "Dairy Science",
  "Animal Reproduction & Gynecology",
  "Veterinary Emergency & Critical Care",
  "Veterinary Preventive Medicine",
  "Veterinary Biotechnology",
];

/** Informational password strength (never blocks beyond the 8-char backend rule). */
export const passwordStrength = (v = "") => {
  if (!v) return { level: 0, label: "" };
  if (v.length < 8) return { level: 1, label: "Weak" };
  const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(v)).length;
  if (variety >= 3 && v.length >= 10) return { level: 3, label: "Strong" };
  return { level: 2, label: "OK" };
};
