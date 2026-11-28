import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Stethoscope,
  Store,
  Pill,
  Users,
  Megaphone,
  Bell,
  Package,
  CalendarCheck,
  ChevronRight,
  Clock,
  CheckCircle,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { API_BASE_URL } from "../../../config/api";

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
};

const readUserId = () => {
  try {
    return localStorage.getItem("userId");
  } catch {
    return null;
  }
};

const STATUS_STYLE = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  blue: "bg-blue-100 text-blue-800",
};

function StatusBadge({ tone = "blue", icon, children }) {
  const Icon = icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_STYLE[tone]}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}

const consultStatus = (s) =>
  ({
    completed: ["green", CheckCircle, "Completed"],
    approved: ["blue", Clock, "Active"],
    pending: ["amber", Clock, "Waiting for doctor"],
    follow_up: ["amber", AlertCircle, "Follow-up needed"],
    rejected: ["red", AlertCircle, "Rejected"],
    cancelled: ["red", AlertCircle, "Cancelled"],
  })[s] || ["blue", AlertCircle, s || "Update"];

const orderStatus = (s) =>
  ({
    completed: ["green", CheckCircle, "Completed"],
    approved: ["green", CheckCircle, "Approved"],
    pending: ["amber", Clock, "Pending"],
    rejected: ["red", AlertCircle, "Rejected"],
    cancelled: ["red", AlertCircle, "Cancelled"],
  })[s] || ["blue", AlertCircle, s || "Update"];

const fmtDate = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return isNaN(dt) ? "" : dt.toLocaleDateString();
};

function StatCard({ icon, tint, label, value, loading, onClick }) {
  const Icon = icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:border-blue-300 transition-colors min-h-[44px]"
    >
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${tint}`}>
        <Icon size={20} aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-semibold text-gray-900">
        {loading ? (
          <span className="inline-block h-7 w-10 rounded bg-gray-100 animate-pulse" aria-label="Loading" />
        ) : (
          value
        )}
      </p>
    </button>
  );
}

function ActionTile({ icon, title, hint, tint, to, navigate }) {
  const Icon = icon;
  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      className="flex items-center gap-4 text-left bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:border-blue-300 transition-colors min-h-[72px]"
    >
      <span className={`w-12 h-12 shrink-0 rounded-lg flex items-center justify-center ${tint}`}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold text-gray-900">{title}</span>
        <span className="block text-sm text-gray-500">{hint}</span>
      </span>
      <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" aria-hidden="true" />
    </button>
  );
}

function ListCard({ title, linkLabel, onLink, loading, empty, items }) {
  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <button
          type="button"
          onClick={onLink}
          className="text-sm font-medium text-blue-700 hover:underline min-h-[44px] px-1"
        >
          {linkLabel}
        </button>
      </div>
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center text-center py-8 text-gray-500">
          <Inbox className="w-8 h-8 text-gray-300 mb-2" aria-hidden="true" />
          <p className="text-sm">{empty}</p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">{items}</ul>
      )}
    </section>
  );
}

export default function FarmerDashboard() {
  const navigate = useNavigate();
  const user = readUser();
  const farmerId = user?._id;
  const notifId = readUserId() || farmerId;

  const [consultations, setConsultations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState({ c: true, o: true, n: true, r: true });

  useEffect(() => {
    const done = (k) => setLoading((l) => ({ ...l, [k]: false }));

    if (!farmerId) {
      setLoading({ c: false, o: false, n: false, r: false });
      return;
    }

    axios
      .get(`${API_BASE_URL}/api/consultations/farmer/${farmerId}`)
      .then((res) => setConsultations(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Error fetching consultations:", err))
      .finally(() => done("c"));

    Promise.all([
      axios.get(`${API_BASE_URL}/api/community-medicine-orders/farmer/${farmerId}`),
      axios.get(`${API_BASE_URL}/api/medicine-orders/farmer/${farmerId}`),
    ])
      .then(([community, regular]) =>
        setOrders([...(community.data.data || []), ...(regular.data.data || [])])
      )
      .catch((err) => console.error("Error fetching orders:", err))
      .finally(() => done("o"));

    axios
      .get(`${API_BASE_URL}/api/campaign-registrations/farmer/${farmerId}`)
      .then((res) => setRegistrations(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Error fetching registrations:", err))
      .finally(() => done("r"));

    axios
      .get(`${API_BASE_URL}/api/notifications/${notifId}`)
      .then((res) => setNotifications(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Error fetching notifications:", err))
      .finally(() => done("n"));
  }, [farmerId, notifId]);

  const unread = notifications.filter((n) => !n.isReadBy?.includes(notifId));
  const activeConsults = consultations.filter(
    (c) => c.status === "pending" || c.status === "approved" || c.status === "follow_up"
  );
  const activeOrders = orders.filter((o) => o.status === "pending" || o.status === "approved");

  const recentConsults = [...consultations]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 3);
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 3);

  const nextSteps = [];
  if (consultations.some((c) => c.status === "follow_up"))
    nextSteps.push({ text: "A doctor asked for a follow-up. Open your consultations.", to: "/farmer/my-consultations" });
  if (unread.length > 0)
    nextSteps.push({
      text: `You have ${unread.length} new notification${unread.length > 1 ? "s" : ""}.`,
      to: "/farmer/notifications",
    });
  if (orders.some((o) => o.status === "pending"))
    nextSteps.push({ text: "Some medicine orders are waiting for the store.", to: "/farmer/my-orders" });
  if (!loading.c && consultations.length === 0)
    nextSteps.push({ text: "Talk to a doctor about your animal's health.", to: "/farmer/doctor-consult" });

  const greetingName = user?.name ? user.name.split(" ")[0] : "Farmer";

  const consultItems = recentConsults.map((c) => {
    const [tone, icon, label] = consultStatus(c.status);
    return (
      <li key={c._id || c.id} className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">
            {c.doctorInfo?.fullName || c.doctorName || "Doctor consultation"}
          </p>
          <p className="text-xs text-gray-500">{fmtDate(c.date)}</p>
        </div>
        <StatusBadge tone={tone} icon={icon}>
          {label}
        </StatusBadge>
      </li>
    );
  });

  const orderItems = recentOrders.map((o) => {
    const [tone, icon, label] = orderStatus(o.status);
    return (
      <li key={o._id} className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{o.medicineName || "Medicine order"}</p>
          <p className="text-xs text-gray-500">{fmtDate(o.createdAt)}</p>
        </div>
        <StatusBadge tone={tone} icon={icon}>
          {label}
        </StatusBadge>
      </li>
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Namaste, {greetingName}</h1>
        <p className="text-sm text-gray-500 mt-1">Here is what is happening with your animals and orders.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CalendarCheck} tint="bg-blue-50 text-blue-600" label="Open consultations" value={activeConsults.length} loading={loading.c} onClick={() => navigate("/farmer/my-consultations")} />
        <StatCard icon={Package} tint="bg-amber-50 text-amber-600" label="Active orders" value={activeOrders.length} loading={loading.o} onClick={() => navigate("/farmer/my-orders")} />
        <StatCard icon={Bell} tint="bg-red-50 text-red-600" label="New notifications" value={unread.length} loading={loading.n} onClick={() => navigate("/farmer/notifications")} />
        <StatCard icon={Megaphone} tint="bg-green-50 text-green-600" label="Registered campaigns" value={registrations.length} loading={loading.r} onClick={() => navigate("/farmer/awareness")} />
      </div>

      {nextSteps.length > 0 && (
        <section className="bg-blue-50 rounded-xl border border-blue-200 p-5" aria-label="Next steps">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Next steps</h2>
          <ul className="space-y-1">
            {nextSteps.map((s) => (
              <li key={s.text}>
                <button
                  type="button"
                  onClick={() => navigate(s.to)}
                  className="flex items-center justify-between gap-3 w-full text-left text-sm text-blue-900 min-h-[44px] hover:underline"
                >
                  <span>{s.text}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3" aria-label="Quick actions">
        <h2 className="text-lg font-semibold text-gray-900">What do you need?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <ActionTile navigate={navigate} to="/farmer/doctor-consult" icon={Stethoscope} tint="bg-blue-50 text-blue-600" title="Consult a doctor" hint="Chat with a vet" />
          <ActionTile navigate={navigate} to="/farmer/nearbystore" icon={Store} tint="bg-green-50 text-green-600" title="Find nearby store" hint="Medical stores near you" />
          <ActionTile navigate={navigate} to="/farmer/medicine-search" icon={Pill} tint="bg-amber-50 text-amber-600" title="Order medicine" hint="Search and order" />
          <ActionTile navigate={navigate} to="/farmer/community-bank" icon={Users} tint="bg-purple-50 text-purple-600" title="Community medicine bank" hint="Share and request medicine" />
          <ActionTile navigate={navigate} to="/farmer/awareness" icon={Megaphone} tint="bg-red-50 text-red-600" title="Awareness" hint="Campaigns and posts" />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ListCard
          title="Recent consultations"
          linkLabel="View all"
          onLink={() => navigate("/farmer/my-consultations")}
          loading={loading.c}
          empty="No consultations yet. Tap Consult a doctor to start."
          items={consultItems}
        />
        <ListCard
          title="Recent orders"
          linkLabel="View all"
          onLink={() => navigate("/farmer/my-orders")}
          loading={loading.o}
          empty="No orders yet. Tap Order medicine to begin."
          items={orderItems}
        />
      </div>
    </div>
  );
}
