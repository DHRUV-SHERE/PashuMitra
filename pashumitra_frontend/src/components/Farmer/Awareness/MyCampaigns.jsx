import { useState } from "react";
import { CalendarCheck, Calendar, Clock, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../../config/api";
import { EmptyState, StatusBadge, Skeleton } from "../../Dashboard";

const CAMPAIGN_TONE = { upcoming: "blue", ongoing: "green", completed: "gray" };
const ATTEND = {
  registered: { tone: "blue", label: "Registered" },
  attended: { tone: "green", label: "Attended" },
  missed: { tone: "red", label: "Missed" },
};
const fmt = (d) => (d ? new Date(d).toLocaleDateString() : "");

/** Farmer's own campaign registrations (GET /api/campaign-registrations/farmer/me) with cancel. */
export default function MyCampaigns({ regs, loading, onChanged }) {
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api.delete(`/api/campaign-registrations/${target._id}`);
      toast.success("Registration cancelled.");
      setTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not cancel registration.");
      setTarget(null);
      onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" aria-busy="true">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const rows = regs.filter((r) => r.campaign);
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="No registrations yet"
        description="Campaigns you register for will be listed here."
      />
    );
  }

  return (
    <div>
      <ul className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
        {rows.map((r) => {
          const c = r.campaign;
          const att = ATTEND[r.attendanceStatus] || ATTEND.registered;
          const canCancel = !c.removed && c.status !== "completed" && r.attendanceStatus !== "attended";
          return (
            <li key={r._id} className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3 className="text-base font-semibold text-gray-900 min-w-0 break-words">{c.title}</h3>
                <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                  {c.status && (
                    <StatusBadge tone={CAMPAIGN_TONE[c.status] || "gray"}>{c.removed ? "Removed" : c.status}</StatusBadge>
                  )}
                  <StatusBadge tone={att.tone}>{att.label}</StatusBadge>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {fmt(c.startDate)}
                  {c.endDate && fmt(c.endDate) !== fmt(c.startDate) ? ` to ${fmt(c.endDate)}` : ""}
                </p>
                {c.startTime && (
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {c.startTime}
                    {c.endTime ? ` - ${c.endTime}` : ""}
                  </p>
                )}
                {c.location && (
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    {c.location}
                  </p>
                )}
                <p className="text-xs text-gray-500">
                  {r.membersAttending || 1} attending
                  {r.animalsCount ? `, ${r.animalsCount} animals` : ""}
                </p>
              </div>
              {canCancel && (
                <button
                  type="button"
                  onClick={() => setTarget(r)}
                  className="mt-auto w-full min-h-[44px] rounded-lg border border-red-300 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors duration-150"
                >
                  Cancel registration
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {target && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cancel registration"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
            <h3 className="text-base font-semibold text-gray-900">Cancel registration?</h3>
            <p className="mt-1 text-sm text-gray-600">
              You will give up your seat for &quot;{target.campaign.title}&quot;. You can register again if seats remain.
            </p>
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setTarget(null)}
                disabled={busy}
                className="min-h-[44px] px-4 rounded-lg border border-gray-300 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Keep registration
              </button>
              <button
                type="button"
                onClick={cancel}
                disabled={busy}
                className="min-h-[44px] px-4 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {busy ? "Cancelling..." : "Cancel registration"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
