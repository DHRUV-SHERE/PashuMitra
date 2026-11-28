import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, X, Users } from "lucide-react";
import { api } from "../../../config/api";
import { StatusBadge, EmptyState, Skeleton } from "../../Dashboard";
import { Modal, errMsg, btnSecondary } from "../common";

const tone = { attended: "green", missed: "red", registered: "blue" };
const thCls = "px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500";

export default function CampaignRegistrations({ campaign, onClose, onCounts }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/campaigns/${campaign._id}/registrations`);
      setData(res.data);
      onCounts?.({
        participants: res.data.participants,
        registrationsCount: res.data.registrationsCount,
        attendedCount: res.data.attendedCount,
      });
    } catch (e) {
      toast.error(errMsg(e, "Failed to load registrations"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign._id]);

  useEffect(() => {
    load();
  }, [load]);

  const mark = async (reg, status) => {
    setBusyId(reg._id);
    try {
      await api.put(`/api/campaign-registrations/${reg._id}/attendance`, { status });
      setData((d) => {
        const registrations = d.registrations.map((r) => (r._id === reg._id ? { ...r, attendanceStatus: status } : r));
        const attendedCount = registrations.filter((r) => r.attendanceStatus === "attended").length;
        onCounts?.({ attendedCount });
        return { ...d, registrations, attendedCount };
      });
      toast.success(`Marked ${status}`);
    } catch (e) {
      toast.error(errMsg(e, "Could not update attendance"));
    } finally {
      setBusyId(null);
    }
  };

  const regs = data?.registrations || [];

  return (
    <Modal title={`Registrations: ${campaign.title}`} onClose={onClose} size="max-w-5xl">
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : !data ? (
        <p className="text-sm text-red-600" role="alert">Could not load registrations.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-gray-600">
            {data.registrationsCount} registered, {data.attendedCount} attended
            {data.maxParticipants ? `, capacity ${data.maxParticipants}` : ""}
          </p>
          {regs.length === 0 ? (
            <EmptyState icon={Users} title="No registrations yet" description="Farmers who register will appear here." />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className={thCls}>Farmer</th>
                    <th className={thCls}>Phone</th>
                    <th className={thCls}>Village</th>
                    <th className={thCls}>Animals</th>
                    <th className={thCls}>Slot</th>
                    <th className={thCls}>Remarks</th>
                    <th className={thCls}>Status</th>
                    <th className={thCls}>Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {regs.map((r) => {
                    const f = r.farmer || {};
                    return (
                      <tr key={r._id}>
                        <td className="px-3 py-2 font-medium text-gray-900">{r.farmerName || f.fullName || f.name || "-"}</td>
                        <td className="px-3 py-2">{f.phone || "-"}</td>
                        <td className="px-3 py-2">{f.village || f.city || "-"}</td>
                        <td className="px-3 py-2">
                          {r.animalType || "-"}
                          {r.animalsCount ? ` x ${r.animalsCount}` : ""}
                        </td>
                        <td className="px-3 py-2">{r.timeSlot || "-"}</td>
                        <td className="max-w-[200px] truncate px-3 py-2" title={r.remarks || ""}>{r.remarks || "-"}</td>
                        <td className="px-3 py-2">
                          <StatusBadge tone={tone[r.attendanceStatus] || "gray"}>{r.attendanceStatus || "registered"}</StatusBadge>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              className={btnSecondary}
                              disabled={busyId === r._id || r.attendanceStatus === "attended"}
                              onClick={() => mark(r, "attended")}
                            >
                              <Check className="h-4 w-4 text-green-600" aria-hidden="true" /> Attended
                            </button>
                            <button
                              type="button"
                              className={btnSecondary}
                              disabled={busyId === r._id || r.attendanceStatus === "missed"}
                              onClick={() => mark(r, "missed")}
                            >
                              <X className="h-4 w-4 text-red-600" aria-hidden="true" /> Missed
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
