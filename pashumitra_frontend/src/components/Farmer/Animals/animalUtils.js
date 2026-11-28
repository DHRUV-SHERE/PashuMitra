export const SPECIES = ["Cow", "Buffalo", "Goat", "Sheep", "Poultry", "Pig", "Horse", "Camel", "Dog", "Other"];
export const SEXES = ["Male", "Female", "Unknown"];
export const STATUSES = ["Healthy", "Under treatment", "Pregnant", "Lactating", "Sick", "Sold", "Deceased"];
export const RECORD_TYPES = ["Checkup", "Illness", "Treatment", "Injury", "Other"];
export const VACCINE_SUGGESTIONS = [
  "FMD",
  "HS",
  "BQ",
  "Brucellosis",
  "PPR",
  "Anthrax",
  "Rabies",
  "Deworming",
  "Theileriosis",
  "Lumpy Skin Disease",
  "Ranikhet (Newcastle)",
];

// Field limits (mirror backend model)
export const LIMITS = { name: 60, tagNumber: 40, breed: 60, notes: 500, vaxNotes: 300, recordNotes: 1000, weightMax: 2000, vaccine: 80, title: 100, givenBy: 80 };

export const STATUS_TONE = {
  Healthy: "green",
  "Under treatment": "amber",
  Pregnant: "blue",
  Lactating: "blue",
  Sick: "red",
  Sold: "gray",
  Deceased: "gray",
};

export const RECORD_TONE = { Checkup: "green", Illness: "red", Treatment: "amber", Injury: "red", Other: "gray" };

export const todayISO = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

export const toInputDate = (d) => {
  if (!d) return "";
  const s = String(d);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};

export const fmtDate = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return isNaN(dt) ? "" : dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

/** "2 yr 3 mo" from a date of birth. Empty string when unknown. */
export function animalAgeText(dob) {
  if (!dob) return "";
  const b = new Date(dob);
  if (isNaN(b)) return "";
  const now = new Date();
  let months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
  if (now.getDate() < b.getDate()) months -= 1;
  if (months < 0) return "";
  if (months < 1) return "Under 1 mo";
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (!y) return `${m} mo`;
  return m ? `${y} yr ${m} mo` : `${y} yr`;
}

export const dueLabel = (daysLeft) => {
  if (daysLeft == null) return "";
  if (daysLeft < 0) return `${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? "" : "s"} overdue`;
  if (daysLeft === 0) return "Due today";
  return `Due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`;
};

export const daysUntil = (d) => {
  const t = new Date(d);
  if (isNaN(t)) return null;
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  t.setHours(0, 0, 0, 0);
  return Math.round((t - a) / 86400000);
};

export const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

export const inputCls =
  "w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-base sm:text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2";
