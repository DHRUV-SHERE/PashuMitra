import { Users } from "lucide-react";
import { DataTable, StatusBadge, EmptyState } from "../Dashboard";
import { Modal } from "./common";
import { ViewAnimalButton } from "./AnimalRecordModal";

const STATUS_TONE = { completed: "green", follow_up: "amber", approved: "blue" };
const STATUS_LABEL = { completed: "Completed", follow_up: "Follow-up", approved: "Active", pending: "Pending" };

/** The history endpoint sends treatmentDate as dd/mm/yyyy (en-GB); fall back to createdAt. */
export function parseVisitDate(c) {
  const t = c?.treatmentDate;
  if (typeof t === "string") {
    const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  const d = new Date(c?.createdAt || t);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Group consultations by farmer, most visits first. */
export function groupByFarmer(list) {
  const map = new Map();
  list.forEach((c) => {
    const key = String(c.farmerId || c.farmerUserId || c.farmerName || c.id);
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: c.farmerName || "Unknown farmer",
        phone: c.farmerPhone || "",
        email: c.farmerEmail || "",
        visits: [],
      });
    }
    map.get(key).visits.push(c);
  });
  const groups = [...map.values()];
  groups.forEach((g) => {
    g.visits.sort((a, b) => (parseVisitDate(b)?.getTime() || 0) - (parseVisitDate(a)?.getTime() || 0));
    g.last = g.visits[0];
    g.animals = [...new Set(g.visits.map((v) => v.animalType).filter((a) => a && a !== "Not specified"))];
  });
  return groups.sort((a, b) => b.visits.length - a.visits.length || a.name.localeCompare(b.name));
}

const th = "px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider";

export function FarmerGroups({ consultations, onOpen }) {
  const groups = groupByFarmer(consultations);
  if (!groups.length)
    return <EmptyState icon={Users} title="No patients yet" description="Farmers you consult will be grouped here." />;
  return (
    <DataTable caption="Patients grouped by farmer">
      <thead className="border-b border-gray-200 bg-gray-50">
        <tr>
          <th className={th}>Farmer</th>
          <th className={th}>Visits</th>
          <th className={th}>Animals</th>
          <th className={th}>Last visit</th>
          <th className={th}>Timeline</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {groups.map((g) => (
          <tr key={g.key} className="hover:bg-gray-50">
            <td className="px-4 py-3">
              <div className="font-medium text-gray-900">{g.name}</div>
              <div className="text-xs text-gray-500">{g.phone || g.email}</div>
            </td>
            <td className="px-4 py-3">
              {g.visits.length}
              {g.visits.length > 1 && (
                <span className="ml-2">
                  <StatusBadge tone="blue">Repeat</StatusBadge>
                </span>
              )}
            </td>
            <td className="px-4 py-3">{g.animals.join(", ") || "-"}</td>
            <td className="px-4 py-3">{g.last?.treatmentDate || "-"}</td>
            <td className="px-4 py-3">
              <button
                type="button"
                onClick={() => onOpen(g)}
                className="min-h-[32px] rounded-md px-2 text-sm font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                View visits
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

function Line({ label, children }) {
  return (
    <div>
      <dt className="inline text-gray-500">{label}: </dt>
      <dd className="inline">{children}</dd>
    </div>
  );
}

export function FarmerTimelineModal({ group, onClose, onViewAnimal }) {
  return (
    <Modal title={`Visits: ${group.name}`} onClose={onClose} size="max-w-3xl">
      <p className="mb-4 text-sm text-gray-600">
        {group.visits.length} visit{group.visits.length === 1 ? "" : "s"}
        {group.animals.length ? `, animals: ${group.animals.join(", ")}` : ""}
      </p>
      <ol className="relative space-y-4 border-l border-gray-200 pl-5">
        {group.visits.map((v) => (
          <li key={v.id} className="relative">
            <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">{v.treatmentDate}</span>
              {v.startTime && <span className="text-xs text-gray-500">{v.startTime}</span>}
              <StatusBadge tone={STATUS_TONE[v.status] || "gray"}>{STATUS_LABEL[v.status] || v.status}</StatusBadge>
            </div>
            <dl className="mt-1 space-y-0.5 text-sm text-gray-700">
              <Line label="Animal">
                {v.animalType}
                {v.animalBreed && v.animalBreed !== "Not specified" ? ` (${v.animalBreed})` : ""}
              </Line>
              {v.symptoms && v.symptoms !== "No symptoms recorded" && <Line label="Symptoms">{v.symptoms}</Line>}
              {v.diagnosis && <Line label="Diagnosis">{v.diagnosis}</Line>}
              {v.treatmentPlan && <Line label="Treatment">{v.treatmentPlan}</Line>}
              {v.followUpDate && <Line label="Follow-up">{new Date(v.followUpDate).toLocaleDateString()}</Line>}
            </dl>
            {onViewAnimal && v.animalId && <ViewAnimalButton onClick={() => onViewAnimal(v.id)} className="mt-1 -ml-2" />}
          </li>
        ))}
      </ol>
    </Modal>
  );
}
