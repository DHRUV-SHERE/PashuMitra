import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PawPrint, Plus, Search, Syringe, Stethoscope, Users, AlertTriangle } from "lucide-react";
import { api } from "../../config/api";
import { PageHeader, StatCard, StatusBadge, EmptyState, Skeleton } from "../../components/Dashboard";
import AnimalFormModal from "../../components/Farmer/Animals/AnimalFormModal";
import AnimalDrawer from "../../components/Farmer/Animals/AnimalDrawer";
import VaccinationReminders, { useVaccinationReminders } from "../../components/Farmer/Animals/VaccinationReminders";
import {
  SPECIES, STATUSES, STATUS_TONE, animalAgeText, fmtDate, daysUntil, dueLabel, errMsg,
  inputCls, btnPrimary, btnSecondary,
} from "../../components/Farmer/Animals/animalUtils";

function AnimalCard({ a, onOpen }) {
  const age = animalAgeText(a.dateOfBirth);
  const nv = a.nextVaccinationDue;
  const days = nv ? daysUntil(nv.nextDueDate) : null;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(a._id)}
        className="block w-full text-left rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-gray-300 transition-colors duration-150 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-gray-900">{a.name}</h3>
            <p className="truncate text-sm text-gray-600">
              {[a.species, a.breed].filter(Boolean).join(" · ")}
            </p>
          </div>
          <StatusBadge tone={STATUS_TONE[a.status] || "gray"}>{a.status}</StatusBadge>
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {[a.tagNumber && `Tag ${a.tagNumber}`, age && `Age ${age}`, a.sex && a.sex !== "Unknown" && a.sex].filter(Boolean).join(" · ") || "No tag or age added"}
        </p>
        <div className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${nv?.overdue ? "bg-red-50 text-red-800" : nv ? "bg-gray-50 text-gray-700" : "bg-gray-50 text-gray-500"}`}>
          {nv?.overdue ? <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Syringe className="w-4 h-4 shrink-0" aria-hidden="true" />}
          <span className="min-w-0 truncate">
            {nv ? `${nv.vaccine}: ${dueLabel(days)} (${fmtDate(nv.nextDueDate)})` : "No vaccination due"}
          </span>
        </div>
      </button>
    </li>
  );
}

export default function MyAnimalsFarmer() {
  const [params, setParams] = useSearchParams();
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [species, setSpecies] = useState("");
  const [status, setStatus] = useState("");
  const [adding, setAdding] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const openId = params.get("animal");
  const openTab = ["overview", "vaccinations", "health"].includes(params.get("tab")) ? params.get("tab") : "overview";

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/animals");
      setAnimals(Array.isArray(res.data) ? res.data : []);
      setError("");
    } catch (err) {
      setError(errMsg(err, "Could not load your animals."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reminders = useVaccinationReminders(30, refreshKey);
  const refreshAll = useCallback(() => {
    load();
    setRefreshKey((k) => k + 1);
  }, [load]);

  const openAnimal = (id) => setParams({ animal: id }, { replace: false });
  const closeDrawer = useCallback(() => setParams({}), [setParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return animals.filter(
      (a) =>
        (!species || a.species === species) &&
        (!status || a.status === status) &&
        (!q || [a.name, a.tagNumber, a.breed].some((v) => v && v.toLowerCase().includes(q)))
    );
  }, [animals, query, species, status]);

  const dueCount = reminders.items.length;
  const attention = animals.filter((a) => a.status === "Under treatment" || a.status === "Sick").length;
  const hasFilters = query || species || status;

  return (
    <div>
      <PageHeader
        title="My animals"
        description="Keep your animals, vaccinations and health notes in one place."
        actions={
          <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add animal
          </button>
        }
      />

      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Users} tone="blue" label="Total animals" value={loading ? "-" : animals.length} />
        <StatCard icon={Syringe} tone={reminders.items.some((r) => r.overdue) ? "red" : "amber"} label="Vaccinations due" value={reminders.loading ? "-" : dueCount} hint="Overdue and next 30 days" />
        <StatCard icon={Stethoscope} tone="red" label="Need care" value={loading ? "-" : attention} hint="Sick or under treatment" />
      </div>

      <VaccinationReminders items={reminders.items} />

      {error ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load your animals"
          description={error}
          action={<button type="button" onClick={() => { setLoading(true); load(); }} className={btnPrimary}>Try again</button>}
        />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-36 w-full" />)}
        </div>
      ) : animals.length === 0 ? (
        <EmptyState
          icon={PawPrint}
          title="No animals yet"
          description="Add your cow, buffalo, goat or other animals to track vaccinations and health."
          action={<button type="button" onClick={() => setAdding(true)} className={btnPrimary}><Plus className="w-4 h-4" aria-hidden="true" />Add your first animal</button>}
        />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, tag or breed"
                aria-label="Search animals"
                className={`${inputCls} pl-9`}
              />
            </div>
            <select value={species} onChange={(e) => setSpecies(e.target.value)} aria-label="Filter by kind of animal" className={`${inputCls} sm:w-44`}>
              <option value="">All kinds</option>
              {SPECIES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by health status" className={`${inputCls} sm:w-48`}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No animals match"
              description="Try a different search or clear the filters."
              action={hasFilters && <button type="button" className={btnSecondary} onClick={() => { setQuery(""); setSpecies(""); setStatus(""); }}>Clear filters</button>}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Your animals">
              {filtered.map((a) => <AnimalCard key={a._id} a={a} onOpen={openAnimal} />)}
            </ul>
          )}
        </>
      )}

      {adding && (
        <AnimalFormModal
          onClose={() => setAdding(false)}
          onSaved={() => { setAdding(false); refreshAll(); }}
        />
      )}
      {openId && (
        <AnimalDrawer
          key={openId}
          animalId={openId}
          initialTab={openTab}
          onClose={closeDrawer}
          onChanged={refreshAll}
          onDeleted={() => { closeDrawer(); refreshAll(); }}
        />
      )}
    </div>
  );
}
