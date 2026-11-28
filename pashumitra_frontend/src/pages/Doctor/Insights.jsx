import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle, IndianRupee, Repeat, PawPrint, BarChart3 } from "lucide-react";
import { api } from "../../config/api";
import { PageHeader, Panel, StatCard, EmptyState, Skeleton, DataTable } from "../../components/Dashboard";
import { parseVisitDate, groupByFarmer, FarmerTimelineModal } from "../../components/Doctor/FarmerTimeline";
import { errMsg, getDoctorId } from "../../components/Doctor/common";

const MONTHS = 12;
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monthLabel = (d) => d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });

/** Last N calendar months ending now (oldest first). */
function lastMonths(n) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return { key: monthKey(d), label: monthLabel(d), count: 0, fees: 0 };
  });
}

/** Simple accessible SVG bar chart. */
function BarChart({ data, valueKey, format = (v) => v, label }) {
  const W = 720;
  const H = 220;
  const padL = 8;
  const padB = 28;
  const padT = 22;
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const slot = (W - padL * 2) / data.length;
  const barW = Math.min(36, slot * 0.6);
  const plotH = H - padB - padT;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full">
        <line x1={padL} x2={W - padL} y1={H - padB} y2={H - padB} stroke="#d1d5db" />
        {data.map((d, i) => {
          const v = d[valueKey];
          const h = (v / max) * plotH;
          const x = padL + slot * i + (slot - barW) / 2;
          const y = H - padB - h;
          return (
            <g key={d.key}>
              <rect x={x} y={y} width={barW} height={Math.max(h, v > 0 ? 2 : 0)} rx="3" fill="#2563eb">
                <title>{`${d.label}: ${format(v)}`}</title>
              </rect>
              {v > 0 && (
                <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="11" fill="#374151">
                  {format(v)}
                </text>
              )}
              <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize="11" fill="#6b7280">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.label}</th>
              <td>{format(d[valueKey])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const inr = (v) => `Rs ${Math.round(v).toLocaleString()}`;

export default function Insights() {
  const doctorId = getDoctorId();
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState(null);

  useEffect(() => {
    if (!doctorId) {
      setLoading(false);
      return;
    }
    api
      .get(`/api/consultations/doctor/${doctorId}/history`, { params: { status: "all", search: "", limit: 1000 } })
      .then((r) => {
        setList(r.data?.consultations || []);
        setTotal(r.data?.total || 0);
      })
      .catch((e) => toast.error(errMsg(e, "Could not load consultation history")))
      .finally(() => setLoading(false));
  }, [doctorId]);

  const stats = useMemo(() => {
    const completed = list.filter((c) => c.status === "completed");
    const months = lastMonths(MONTHS);
    const byKey = new Map(months.map((m) => [m.key, m]));
    completed.forEach((c) => {
      const d = parseVisitDate(c);
      const m = d && byKey.get(monthKey(d));
      if (m) {
        m.count += 1;
        m.fees += Number(c.fee) || 0;
      }
    });
    const animals = new Map();
    completed.forEach((c) => {
      const a = c.animalType && c.animalType !== "Not specified" ? c.animalType : null;
      if (a) animals.set(a, (animals.get(a) || 0) + 1);
    });
    const topAnimals = [...animals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const repeat = groupByFarmer(completed).filter((g) => g.visits.length >= 2);
    const feeTotal = completed.reduce((s, c) => s + (Number(c.fee) || 0), 0);
    return { completed, months, topAnimals, repeat, feeTotal, hasFees: completed.some((c) => Number(c.fee) > 0) };
  }, [list]);

  const truncated = total > list.length;
  const thisMonth = stats.months[stats.months.length - 1];

  return (
    <>
      <PageHeader
        title="Insights"
        description="Earnings and patient trends computed from your completed consultations."
      />

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : stats.completed.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No completed consultations yet"
          description="Insights appear after you complete consultations."
        />
      ) : (
        <div className="space-y-4">
          {truncated && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Showing the latest {list.length} of {total} consultations.
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={CheckCircle} tone="green" label="Completed consultations" value={stats.completed.length} />
            <StatCard icon={CheckCircle} tone="blue" label="Completed this month" value={thisMonth.count} />
            <StatCard
              icon={IndianRupee}
              tone="amber"
              label="Estimated fees (all time)"
              value={stats.hasFees ? inr(stats.feeTotal) : "-"}
              hint="Estimated from listed fees"
            />
            <StatCard icon={Repeat} tone="blue" label="Repeat patients" value={stats.repeat.length} hint="Farmers with 2+ visits" />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel title="Completed consultations per month" description={`Last ${MONTHS} months`}>
              <BarChart data={stats.months} valueKey="count" label="Completed consultations per month" />
            </Panel>
            <Panel title="Estimated fees per month" description="Estimated from listed fees; not actual payments received.">
              {stats.hasFees ? (
                <BarChart data={stats.months} valueKey="fees" format={inr} label="Estimated fees per month" />
              ) : (
                <p className="text-sm text-gray-600">
                  No consultation fee is recorded on your completed consultations, so there is nothing to total.
                </p>
              )}
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel title="Top animal types" description="By completed consultations">
              {stats.topAnimals.length === 0 ? (
                <p className="text-sm text-gray-500">No animal types recorded.</p>
              ) : (
                <ul className="space-y-3">
                  {stats.topAnimals.map(([name, n]) => (
                    <li key={name}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 text-gray-800">
                          <PawPrint className="h-4 w-4 text-gray-400" aria-hidden="true" /> {name}
                        </span>
                        <span className="text-gray-600">{n}</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100">
                        <div
                          className="h-2 rounded-full bg-blue-600"
                          style={{ width: `${(n / stats.topAnimals[0][1]) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title="Repeat patients"
              description="Farmers with 2 or more completed visits"
              className="xl:col-span-2"
              padded={false}
            >
              {stats.repeat.length === 0 ? (
                <p className="p-5 text-sm text-gray-500">No repeat patients yet.</p>
              ) : (
                <DataTable caption="Repeat patients" className="rounded-none border-0 shadow-none">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      {["Farmer", "Visits", "Animals", "Last visit", ""].map((h) => (
                        <th key={h} className="px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-gray-500">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stats.repeat.map((g) => (
                      <tr key={g.key}>
                        <td className="px-4 py-3 font-medium text-gray-900">{g.name}</td>
                        <td className="px-4 py-3">{g.visits.length}</td>
                        <td className="px-4 py-3">{g.animals.join(", ") || "-"}</td>
                        <td className="px-4 py-3">{g.last?.treatmentDate || "-"}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setGroup(g)}
                            className="min-h-[32px] rounded-md px-2 text-sm font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          >
                            View visits
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
            </Panel>
          </div>
        </div>
      )}
      {group && <FarmerTimelineModal group={group} onClose={() => setGroup(null)} />}
    </>
  );
}
