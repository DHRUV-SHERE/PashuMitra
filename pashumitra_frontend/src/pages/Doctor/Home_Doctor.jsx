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
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  follow_up: "bg-blue-50 text-blue-700 border-blue-200",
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
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-medium ${
        STATUS_STYLES[key] || "bg-blue-50 text-blue-700 border-blue-200"
      }`}
    >
      {STATUS_LABELS[key] || key}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, tint, loading }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex items-center gap-4">
      <div className={`rounded-lg p-3 shrink-0 ${tint}`}>
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{label}</p>
        {loading ? (
          <div className="h-8 w-12 mt-1 rounded bg-gray-100 animate-pulse" />
        ) : (
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
        )}
      </div>
    </div>
  );
}

function SectionCard({ title, icon: Icon, action, children }) {
  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          {Icon && <Icon size={18} className="text-blue-600" aria-hidden="true" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-8 text-gray-500">
      <div className="rounded-full bg-gray-100 p-3 mb-3">
        <Icon size={20} aria-hidden="true" />
      </div>
      <p className="text-sm">{text}</p>
    </div>
  );
}

function RowSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 rounded-lg bg-gray-100 animate-pulse" />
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

const quickActions = [
  { label: "Manage schedule", icon: CalendarClock, path: "/doctor/Profile" },
  { label: "Consultations", icon: MessageCircle, path: "/doctor/consultations" },
  { label: "Awareness posts & blogs", icon: FileText, path: "/doctor/Awareness" },
  { label: "Campaigns", icon: Target, path: "/doctor/Awareness" },
  { label: "Patient history", icon: History, path: "/doctor/Patient_History" },
];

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

  const [busyId, setBusyId] = useState(null);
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
      const res = await axios.get(`${API_BASE_URL}/api/campaigns/active`);
      setCampaigns(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching campaigns", err);
    } finally {
      setCampaignsLoading(false);
    }
  }, []);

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
      toast.error(err.response?.data?.error || "Failed to approve consultation", {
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
      toast.error("Failed to reject consultation");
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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {firstName ? `Welcome, Dr. ${firstName}` : "Doctor dashboard"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">{todayLabel}</p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Inbox}
            label="Pending requests"
            value={pending.length}
            tint="bg-amber-50 text-amber-600"
            loading={requestsLoading}
          />
          <StatCard
            icon={CalendarDays}
            label="Today's appointments"
            value={todays.length}
            tint="bg-blue-50 text-blue-600"
            loading={requestsLoading}
          />
          <StatCard
            icon={Stethoscope}
            label="Patients treated"
            value={treatedCount}
            tint="bg-green-50 text-green-600"
            loading={historyLoading}
          />
          <StatCard
            icon={Megaphone}
            label="Upcoming campaigns"
            value={campaigns.length}
            tint="bg-blue-50 text-blue-600"
            loading={campaignsLoading}
          />
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {quickActions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => navigate(a.path)}
              className="flex items-center gap-3 min-h-[44px] bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm text-left text-sm font-medium text-gray-700 hover:border-blue-300 hover:text-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <a.icon size={18} className="text-blue-600 shrink-0" aria-hidden="true" />
              {a.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pending queue */}
          <div className="lg:col-span-2 space-y-6">
            <SectionCard
              title={`Pending requests${pending.length ? ` (${pending.length})` : ""}`}
              icon={Inbox}
              action={
                <button
                  type="button"
                  onClick={() => navigate("/doctor/consultations")}
                  className="inline-flex items-center gap-1 min-h-[44px] text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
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
                  className="inline-flex items-center gap-1 min-h-[44px] text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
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

          <div className="space-y-6">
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
                  className="inline-flex items-center gap-1 min-h-[44px] text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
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
    </div>
  );
}
