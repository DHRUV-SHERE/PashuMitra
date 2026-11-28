"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";
import axios from "axios";
import { toast } from "react-hot-toast";
import {
  Inbox,
  CalendarDays,
  Stethoscope,
  Megaphone,
  CalendarClock,
  MessageCircle,
  FileText,
  Target,
  History,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Clock,
  PawPrint,
  Users,
  CheckCircle2,
  Heart,
  Eye,
  Star,
} from "lucide-react";
import { API_BASE_URL, api } from "../../config/api";
import AnimalRecordModal, { ViewAnimalButton } from "../../components/Doctor/AnimalRecordModal";
import { PageHeader, Panel, StatCard, StatusBadge as Badge, EmptyState as EmptyBox, Skeleton } from "../../components/Dashboard";

const STATUS_TONES = {
  pending: "amber",
  approved: "green",
  completed: "green",
  rejected: "red",
  cancelled: "red",
  follow_up: "blue",
};

const STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  follow_up: "Follow-up",
};

function StatusBadge({ status }) {
  const key = status || "pending";
  return <Badge tone={STATUS_TONES[key] || "blue"}>{STATUS_LABELS[key] || key}</Badge>;
}

function SectionCard({ title, action, children }) {
  return (
    <Panel title={title} actions={action}>
      {children}
    </Panel>
  );
}

function EmptyState({ icon, text }) {
  return <EmptyBox icon={icon} title={text} />;
}

function RowSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full animate-pulse" />
      ))}
    </div>
  );
}

function SectionError({ message, onRetry }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      <span className="flex items-center gap-2">
        <AlertCircle size={16} aria-hidden="true" />
        {message}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 min-h-[44px] px-3 font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
      >
        <RefreshCw size={14} aria-hidden="true" /> Retry
      </button>
    </div>
  );
}

const formatDate = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? "" : dt.toLocaleDateString();
};

const isSameDay = (d) => {
  if (!d) return false;
  const dt = new Date(d);
  return !isNaN(dt.getTime()) && dt.toDateString() === new Date().toDateString();
};

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const doctorId = user?._id;

  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);

  const [campaigns, setCampaigns] = useState([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);

  const [engagement, setEngagement] = useState(null);
  const [rating, setRating] = useState(null);

  const [busyId, setBusyId] = useState(null);
  const [animalRecordFor, setAnimalRecordFor] = useState(null);
  const socketRef = useRef(null);

  // Same endpoint as the Consultations page
  const fetchRequests = useCallback(async () => {
    try {
      setRequestsError(false);
      const res = await axios.get(
        `${API_BASE_URL}/api/consultations/doctor/${doctorId}/requests?status=all`
      );
      setRequests(
        (res.data || []).filter((c) => c && c._id && c.farmerUserId && c.requestId)
      );
    } catch (err) {
      console.error("Error fetching consultations:", err);
      setRequestsError(true);
    } finally {
      setRequestsLoading(false);
    }
  }, [doctorId]);

  // Same endpoint as the Patient History page
  const fetchHistory = useCallback(async () => {
    try {
      setHistoryError(false);
      const res = await axios.get(
        `${API_BASE_URL}/api/consultations/doctor/${doctorId}/history`,
        { params: { status: "all", search: "" } }
      );
      setHistory(res.data?.consultations || []);
    } catch (err) {
      console.error("Error fetching history:", err);
      setHistoryError(true);
    } finally {
      setHistoryLoading(false);
    }
  }, [doctorId]);

  // Same endpoint as the Campaigns tab
  const fetchCampaigns = useCallback(async () => {
    try {
      const res = await api.get("/api/campaigns/mine");
      const mine = Array.isArray(res.data) ? res.data : [];
      setCampaigns(mine.filter((c) => c.status !== "completed"));
    } catch (err) {
      console.error("Error fetching campaigns", err);
    } finally {
      setCampaignsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!doctorId) return;
    api
      .get(`/api/dashboard/doctor/${doctorId}/engagement`)
      .then((r) => setEngagement(r.data?.totals || null))
      .catch(() => {});
    api
      .get("/api/reviews/received", { params: { limit: 1 } })
      .then((r) => setRating(r.data?.summary || null))
      .catch(() => {});
  }, [doctorId]);

  useEffect(() => {
    if (!doctorId) {
      setRequestsLoading(false);
      setHistoryLoading(false);
      setCampaignsLoading(false);
      return;
    }
    fetchRequests();
    fetchHistory();
    fetchCampaigns();
  }, [doctorId, fetchRequests, fetchHistory, fetchCampaigns]);

  // Socket: same events and rooms as the Consultations page
  useEffect(() => {
    if (!doctorId) return undefined;
    const socket = io(API_BASE_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current = socket;
    socket.emit("joinUserRoom", doctorId);

    socket.on("newConsultationRequest", () => {
      toast.success("New consultation request received!");
      fetchRequests();
    });
    socket.on("consultationStatusUpdated", (data) => {
      if (data.requestId) {
        setRequests((prev) =>
          prev.map((r) =>
            r.requestId === data.requestId ? { ...r, status: data.status } : r
          )
        );
      }
    });

    return () => socket.disconnect();
  }, [doctorId, fetchRequests]);

  // Approve: identical request and socket payload to Consultations page
  const handleApprove = async (req) => {
    setBusyId(req.requestId);
    try {
      await axios.put(`${API_BASE_URL}/api/consultations/${req.requestId}/approve`);
      setRequests((prev) =>
        prev.map((r) =>
          r.requestId === req.requestId ? { ...r, status: "approved" } : r
        )
      );
      if (socketRef.current) {
        socketRef.current.emit("consultationApproved", {
          requestId: req.requestId,
          farmerId: req.farmerUserId,
          doctorId: doctorId,
          status: "approved",
        });
      }
      toast.success("Consultation approved successfully! Chat is now available.", {
        duration: 4000,
        position: "bottom-right",
      });
    } catch (err) {
      console.error("Approval error:", err);
      toast.error(err.response?.data?.message || err.response?.data?.error || "Failed to approve consultation", {
        duration: 5000,
        position: "bottom-right",
      });
    } finally {
      setBusyId(null);
    }
  };

  // Reject: identical request and socket payload to Consultations page
  const handleReject = async (req) => {
    setBusyId(req.requestId);
    try {
      await axios.put(`${API_BASE_URL}/api/consultations/${req.requestId}/reject`);
      setRequests((prev) =>
        prev.map((r) =>
          r.requestId === req.requestId ? { ...r, status: "rejected" } : r
        )
      );
      if (socketRef.current) {
        socketRef.current.emit("consultationRejected", {
          requestId: req.requestId,
          farmerId: req.farmerUserId,
          doctorId: doctorId,
          status: "rejected",
        });
      }
      toast.error("Consultation rejected", {
        duration: 4000,
        position: "bottom-right",
      });
    } catch (err) {
      console.error("Error rejecting consultation:", err);
      toast.error(err.response?.data?.message || err.response?.data?.error || "Failed to reject consultation");
    } finally {
      setBusyId(null);
    }
  };

  const pending = requests.filter((r) => (r.status || "pending") === "pending");
  const todays = requests
    .filter(
      (r) =>
        isSameDay(r.date) &&
        ["pending", "approved", "completed", "follow_up"].includes(r.status || "pending")
    )
    .sort((a, b) => String(a.startTime || "").localeCompare(String(b.startTime || "")));
  const treatedCount = history.filter((h) => h.status === "completed").length;
  const recent = history.slice(0, 5);

  const firstName = user?.name || user?.fullName || "";
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <>
      <AnimalRecordModal
        consultationId={animalRecordFor}
        open={!!animalRecordFor}
        onClose={() => setAnimalRecordFor(null)}
      />
      <PageHeader
        title={firstName ? `Welcome, Dr. ${firstName}` : "Doctor dashboard"}
        description={todayLabel}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate("/doctor/Profile")}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <CalendarClock size={16} aria-hidden="true" /> Manage schedule
            </button>
            <button
              type="button"
              onClick={() => navigate("/doctor/consultations")}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <MessageCircle size={16} aria-hidden="true" /> Consultations
            </button>
          </>
        }
      />
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Inbox}
            label="Pending requests"
            value={requestsLoading ? "-" : pending.length}
            tone="amber"
          />
          <StatCard
            icon={CalendarDays}
            label="Today's appointments"
            value={requestsLoading ? "-" : todays.length}
            tone="blue"
          />
          <StatCard
            icon={Stethoscope}
            label="Patients treated"
            value={historyLoading ? "-" : treatedCount}
            tone="green"
          />
          <StatCard
            icon={Megaphone}
            label="Upcoming campaigns"
            value={campaignsLoading ? "-" : campaigns.length}
            tone="blue"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Star}
            label="Average rating"
            value={rating ? (rating.count ? Number(rating.avg).toFixed(1) : "-") : "-"}
            hint={rating ? `${rating.count || 0} review${rating.count === 1 ? "" : "s"}` : undefined}
            tone="amber"
            to="/doctor/Profile?tab=reviews"
          />
          <StatCard
            icon={Heart}
            label="Post likes"
            value={engagement ? engagement.likes : "-"}
            hint={engagement ? `${engagement.comments} comments` : undefined}
            tone="red"
            to="/doctor/Awareness"
          />
          <StatCard
            icon={Eye}
            label="Document views"
            value={engagement ? engagement.views : "-"}
            hint={engagement ? `${engagement.downloads} downloads` : undefined}
            tone="green"
            to="/doctor/Awareness"
          />
          <StatCard
            icon={Users}
            label="Campaign registrations"
            value={engagement ? engagement.registrations : "-"}
            hint={engagement ? `${engagement.campaigns} campaigns` : undefined}
            tone="blue"
            to="/doctor/Awareness"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Pending queue */}
          <div className="xl:col-span-2 space-y-4">
            <SectionCard
              title={`Pending requests${pending.length ? ` (${pending.length})` : ""}`}
              icon={Inbox}
              action={
                <button
                  type="button"
                  onClick={() => navigate("/doctor/consultations")}
                  className="inline-flex items-center gap-1 min-h-[36px] text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                >
                  All consultations <ArrowRight size={14} aria-hidden="true" />
                </button>
              }
            >
              {requestsLoading ? (
                <RowSkeleton />
              ) : requestsError ? (
                <SectionError
                  message="Could not load consultation requests."
                  onRetry={() => {
                    setRequestsLoading(true);
                    fetchRequests();
                  }}
                />
              ) : pending.length === 0 ? (
                <EmptyState icon={CheckCircle2} text="No pending requests. You are all caught up." />
              ) : (
                <ul className="divide-y divide-gray-100">
                  {pending.map((r) => (
                    <li
                      key={r.requestId}
                      className="py-3 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {r.fullName || "Unknown Farmer"}
                        </p>
                        <p className="text-sm text-gray-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <PawPrint size={14} aria-hidden="true" />
                            {r.animalType || "Not specified"}
                          </span>
                          {r.date && (
                            <span className="inline-flex items-center gap-1">
                              <Clock size={14} aria-hidden="true" />
                              {formatDate(r.date)}
                              {r.startTime ? `, ${r.startTime}` : ""}
                            </span>
                          )}
                        </p>
                        {r.symptoms && (
                          <p className="text-sm text-gray-600 mt-1 line-clamp-1">{r.symptoms}</p>
                        )}
                        {r.animalId && (
                          <ViewAnimalButton onClick={() => setAnimalRecordFor(r.requestId)} className="mt-1 -ml-2" />
                        )}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === r.requestId}
                          onClick={() => handleApprove(r)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                          <Check size={16} aria-hidden="true" /> Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.requestId}
                          onClick={() => handleReject(r)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-red-200 text-red-700 bg-white text-sm font-medium hover:bg-red-50 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
                        >
                          <X size={16} aria-hidden="true" /> Reject
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            {/* Recent patient history */}
            <SectionCard
              title="Recent patient history"
              icon={History}
              action={
                <button
                  type="button"
                  onClick={() => navigate("/doctor/Patient_History")}
                  className="inline-flex items-center gap-1 min-h-[36px] text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                >
                  View all <ArrowRight size={14} aria-hidden="true" />
                </button>
              }
            >
              {historyLoading ? (
                <RowSkeleton />
              ) : historyError ? (
                <SectionError
                  message="Could not load patient history."
                  onRetry={() => {
                    setHistoryLoading(true);
                    fetchHistory();
                  }}
                />
              ) : recent.length === 0 ? (
                <EmptyState icon={Users} text="No patient history yet." />
              ) : (
                <ul className="divide-y divide-gray-100">
                  {recent.map((h, i) => (
                    <li
                      key={h.id || h._id || i}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {h.farmerName || "Unknown Farmer"}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {h.animalType || "Not specified"}
                          {h.treatmentDate ? ` - ${h.treatmentDate}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={h.status} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className="space-y-4">
            {/* Today's schedule */}
            <SectionCard title="Today's schedule" icon={CalendarDays}>
              {requestsLoading ? (
                <RowSkeleton rows={2} />
              ) : requestsError ? (
                <p className="text-sm text-gray-500">Schedule unavailable.</p>
              ) : todays.length === 0 ? (
                <EmptyState icon={CalendarDays} text="No appointments scheduled for today." />
              ) : (
                <ul className="space-y-3">
                  {todays.map((r) => (
                    <li
                      key={r.requestId}
                      className="rounded-lg border border-gray-200 p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {r.fullName || "Unknown Farmer"}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {r.startTime || "--"}
                          {r.endTime ? ` - ${r.endTime}` : ""} - {r.animalType || "Not specified"}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            {/* Upcoming campaigns */}
            <SectionCard
              title="Upcoming campaigns"
              icon={Target}
              action={
                <button
                  type="button"
                  onClick={() => navigate("/doctor/Awareness")}
                  className="inline-flex items-center gap-1 min-h-[36px] text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                >
                  Manage <ArrowRight size={14} aria-hidden="true" />
                </button>
              }
            >
              {campaignsLoading ? (
                <RowSkeleton rows={2} />
              ) : campaigns.length === 0 ? (
                <EmptyState icon={Megaphone} text="No active campaigns." />
              ) : (
                <ul className="space-y-3">
                  {campaigns.slice(0, 4).map((c) => (
                    <li key={c._id} className="rounded-lg border border-gray-200 p-3">
                      <p className="text-sm font-medium text-gray-900 truncate">{c.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatDate(c.startDate)}
                        {c.endDate ? ` to ${formatDate(c.endDate)}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </div>
      </div>
    </>
  );
}