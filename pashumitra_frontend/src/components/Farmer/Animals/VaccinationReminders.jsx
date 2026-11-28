import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Syringe } from "lucide-react";
import { api } from "../../../config/api";
import { Panel, StatusBadge } from "../../Dashboard";
import { dueLabel, fmtDate } from "./animalUtils";

/** Loads reminders; failure resolves to an empty list so callers never block. */
export function useVaccinationReminders(days = 30, refreshKey = 0) {
  const [state, setState] = useState({ items: [], loading: true, failed: false });
  useEffect(() => {
    let cancelled = false;
    api
      .get(`/api/animals/reminders/upcoming?days=${days}`)
      .then((res) => {
        if (!cancelled) setState({ items: Array.isArray(res.data) ? res.data : [], loading: false, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState({ items: [], loading: false, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [days, refreshKey]);
  return state;
}

export const animalLink = (id, tab = "vaccinations") => `/farmer/animals?animal=${id}&tab=${tab}`;

export default function VaccinationReminders({ items }) {
  if (!items.length) return null;
  const overdueCount = items.filter((r) => r.overdue).length;
  return (
    <Panel
      title="Upcoming and overdue vaccinations"
      description={overdueCount ? `${overdueCount} overdue. Please vaccinate soon.` : "Due in the next 30 days."}
      className={`mb-6 ${overdueCount ? "border-red-200" : "border-amber-200"}`}
      padded={false}
    >
      <ul className="divide-y divide-gray-100">
        {items.map((r) => (
          <li key={`${r.animalId}-${r.vaccine}-${r.nextDueDate}`}>
            <Link
              to={animalLink(r.animalId)}
              className="flex items-center gap-3 px-4 sm:px-5 min-h-[56px] py-2 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
            >
              <span className={`h-10 w-10 shrink-0 rounded-lg inline-flex items-center justify-center ${r.overdue ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                <Syringe className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-gray-900">
                  {r.animalName} <span className="font-normal text-gray-500">({r.species})</span>
                </span>
                <span className="block truncate text-sm text-gray-600">
                  {r.vaccine} · {fmtDate(r.nextDueDate)}
                </span>
              </span>
              <StatusBadge tone={r.overdue ? "red" : "amber"}>{dueLabel(r.daysLeft)}</StatusBadge>
              <ChevronRight className="w-4 h-4 shrink-0 text-gray-400" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
