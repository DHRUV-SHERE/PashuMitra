import { useCallback, useEffect, useState } from "react";
import { PawPrint, Syringe, Stethoscope, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "../../config/api";
import { DataTable, StatusBadge, EmptyState, Skeleton } from "../Dashboard";
import { Modal, btnSecondary, fmtDate } from "./common";

const TYPE_TONE = { Checkup: "blue", Illness: "red", Treatment: "green", Injury: "amber", Other: "gray" };
const STATUS_TONE = { active: "green", sold: "gray", deceased: "red", inactive: "gray" };

export function formatAge(dob) {
  if (!dob) return "-";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "-";
  const now = new Date();
  let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
  if (now.getDate() < d.getDate()) months -= 1;
  if (months < 0) return "-";
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m} mo`;
  return m ? `${y} yr ${m} mo` : `${y} yr`;
}

const th = "px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider";

function Fact({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="text-sm font-medium text-gray-900">{value || "-"}</dd>
    </div>
  );
}

function RecordBody({ animal }) {
  const [tab, setTab] = useState("vaccinations");
  const vaccinations = animal.vaccinations || [];
  const history = [...(animal.healthRecords || [])].sort(
    (a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0)
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tabs = [
    { id: "vaccinations", label: "Vaccinations", count: vaccinations.length },
    { id: "history", label: "Health history", count: history.length },
  ];

  return (
    <div>
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-lg font-semibold text-gray-900">{animal.name || "Unnamed animal"}</h4>
          {animal.tagNumber && <span className="text-sm text-gray-500">Tag {animal.tagNumber}</span>}
          {animal.status && (
            <StatusBadge tone={STATUS_TONE[String(animal.status).toLowerCase()] || "gray"}>{animal.status}</StatusBadge>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <Fact label="Species / breed" value={[animal.species, animal.breed].filter(Boolean).join(" / ")} />
          <Fact label="Sex" value={animal.sex} />
          <Fact label="Age" value={formatAge(animal.dateOfBirth)} />
          <Fact label="Weight" value={animal.weightKg ? `${animal.weightKg} kg` : ""} />
        </dl>
        {animal.notes && <p className="mt-3 text-sm text-gray-700">{animal.notes}</p>}
      </div>

      <div role="tablist" aria-label="Animal record sections" className="mt-4 flex gap-1 border-b border-gray-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`animal-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`animal-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px min-h-[40px] border-b-2 px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              tab === t.id ? "border-blue-600 text-blue-700" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`animal-panel-${tab}`}
        aria-labelledby={`animal-tab-${tab}`}
        className="mt-4"
      >
        {tab === "vaccinations" &&
          (vaccinations.length ? (
            <DataTable caption="Vaccinations">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className={th}>Vaccine</th>
                  <th className={th}>Date given</th>
                  <th className={th}>Next due</th>
                  <th className={th}>Given by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vaccinations.map((v, i) => {
                  const due = v.nextDueDate ? new Date(v.nextDueDate) : null;
                  const overdue = due && !Number.isNaN(due.getTime()) && due < today;
                  return (
                    <tr key={v._id || i}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{v.vaccine}</div>
                        {v.notes && <div className="text-xs text-gray-500">{v.notes}</div>}
                      </td>
                      <td className="px-4 py-3">{fmtDate(v.dateGiven)}</td>
                      <td className="px-4 py-3">
                        {due ? (
                          <span className="inline-flex items-center gap-2">
                            <span className={overdue ? "font-medium text-red-700" : ""}>{fmtDate(v.nextDueDate)}</span>
                            {overdue && <StatusBadge tone="red">Overdue</StatusBadge>}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-3">{v.givenBy || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
          ) : (
            <EmptyState icon={Syringe} title="No vaccinations recorded" description="The farmer has not logged any vaccinations for this animal." />
          ))}

        {tab === "history" &&
          (history.length ? (
            <ol className="relative space-y-4 border-l border-gray-200 pl-5">
              {history.map((h, i) => (
                <li key={h._id || i} className="relative">
                  <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{fmtDate(h.date || h.createdAt)}</span>
                    <StatusBadge tone={TYPE_TONE[h.type] || "gray"}>{h.type || "Other"}</StatusBadge>
                    {h.consultation && <span className="text-xs text-gray-500">From a consultation</span>}
                  </div>
                  <p className="mt-0.5 text-sm font-medium text-gray-800">{h.title}</p>
                  {h.notes && <p className="text-sm text-gray-600">{h.notes}</p>}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon={Stethoscope} title="No health history yet" description="Checkups, illnesses and treatments will appear here." />
          ))}
      </div>
    </div>
  );
}

function RecordSkeleton() {
  return (
    <div role="status" aria-label="Loading animal record" className="space-y-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export default function AnimalRecordModal({ consultationId, open, onClose }) {
  const [state, setState] = useState({ status: "loading", animal: null, message: "" });

  const load = useCallback(() => {
    setState({ status: "loading", animal: null, message: "" });
    return api
      .get(`/api/animals/for-consultation/${consultationId}`)
      .then((res) => setState({ status: "ready", animal: res.data?.animal || null, message: "" }))
      .catch((err) => {
        if (err?.response?.status === 404) setState({ status: "none", animal: null, message: "" });
        else
          setState({
            status: "error",
            animal: null,
            message: err?.response?.data?.message || "Could not load the animal record.",
          });
      });
  }, [consultationId]);

  useEffect(() => {
    if (open && consultationId) load();
  }, [open, consultationId, load]);

  if (!open) return null;

  return (
    <Modal
      title="Animal record"
      onClose={onClose}
      size="max-w-3xl"
      footer={
        <button type="button" className={btnSecondary} onClick={onClose}>
          Close
        </button>
      }
    >
      {state.status === "loading" && <RecordSkeleton />}
      {state.status === "none" && (
        <EmptyState icon={PawPrint} title="No animal record linked to this consultation" description="The farmer did not link an animal when booking." />
      )}
      {state.status === "error" && (
        <EmptyState
          icon={AlertCircle}
          title="Could not load animal record"
          description={state.message}
          action={
            <button type="button" className={btnSecondary} onClick={load}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Retry
            </button>
          }
        />
      )}
      {state.status === "ready" && state.animal && <RecordBody animal={state.animal} />}
      {state.status === "ready" && !state.animal && (
        <EmptyState icon={PawPrint} title="No animal record linked to this consultation" />
      )}
    </Modal>
  );
}

/** Small reusable trigger; render only when animalId is truthy. */
export function ViewAnimalButton({ onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 text-sm font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${className}`}
    >
      <PawPrint className="h-4 w-4" aria-hidden="true" />
      View animal record
    </button>
  );
}
