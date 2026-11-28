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
  Star,
  PhoneCall,
  Calendar,
} from "lucide-react";
import { API_BASE_URL, api } from "../../../config/api";
import { PageHeader, Panel, StatCard } from "../../Dashboard";
import { useVaccinationReminders } from "../Animals/VaccinationReminders";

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

function ActionTile({ icon, title, hint, tint, to, navigate }) {
  const Icon = icon;
  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      className="flex items-center gap-3 text-left bg-white rounded-lg border border-gray-200 px-3 py-2.5 hover:border-blue-300 hover:bg-gray-50 transition-colors duration-150 min-h-[56px]"
    >
      <span className={`w-10 h-10 shrink-0 rounded-lg flex items-center justify-center ${tint}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="block text-xs text-gray-500">{hint}</span>
      </span>
      <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" aria-hidden="true" />
    </button>
  );
}

function ListCard({ title, linkLabel, onLink, loading, empty, items, className = "" }) {
  return (
    <Panel
      title={title}
      className={className}
      actions={
        <button
          type="button"
          onClick={onLink}
          className="text-sm font-medium text-blue-700 hover:underline min-h-[44px] px-1"
        >
          {linkLabel}
        </button>
      }
    >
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
    </Panel>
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
  const [pendingReviews, setPendingReviews] = useState([]);
  const vaccines = useVaccinationReminders(7);
  const vaccOverdue = vaccines.items.filter((r) => r.overdue).length;
  const vaccSoon = vaccines.items.length - vaccOverdue;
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

    api
      .get("/api/campaign-registrations/farmer/me")
      .then((res) => setRegistrations(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Error fetching registrations:", err))
      .finally(() => done("r"));

    api
      .get("/api/reviews/pending")
      .then((res) => setPendingReviews(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});

    axios
      .get(`${API_BASE_URL}/api/notifications/${notifId}`)
      .then((res) => setNotifications(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Error fetching notifications:", err))
      .finally(() => done("n"));
  }, [farmerId, notifId]);

  const upcomingCampaigns = registrations
    .filter((r) => r.campaign && !r.campaign.removed && r.campaign.status !== "completed")
    .sort((a, b) => new Date(a.campaign.startDate) - new Date(b.campaign.startDate))
    .slice(0, 3);
  const pendingConsultReviews = pendingReviews.filter((p) => p.refModel === "ConsultationRequest").length;
  const pendingOrderReviews = pendingReviews.length - pendingConsultReviews;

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
    <div>
      <PageHeader
        title={`Namaste, ${greetingName}`}
        description="Here is what is happening with your animals and orders."
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate("/farmer/doctor-consult")}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Stethoscope className="w-4 h-4" aria-hidden="true" />
              Consult a doctor
            </button>
            <button
              type="button"
              onClick={() => navigate("/farmer/medicine-search")}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 bg-white text-gray-800 text-sm font-medium hover:bg-gray-50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Pill className="w-4 h-4" aria-hidden="true" />
              Order medicine
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        <StatCard icon={CalendarCheck} tone="blue" label="Open consultations" value={loading.c ? "-" : activeConsults.length} to="/farmer/my-consultations" />
        <StatCard icon={Package} tone="amber" label="Active orders" value={loading.o ? "-" : activeOrders.length} to="/farmer/my-orders" />
        <StatCard icon={Bell} tone="red" label="New notifications" value={loading.n ? "-" : unread.length} to="/farmer/notifications" />
        <StatCard icon={Megaphone} tone="green" label="Upcoming campaigns" value={loading.r ? "-" : upcomingCampaigns.length} to="/farmer/awareness" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3 xl:grid-cols-12">
        <div className="lg:col-span-2 xl:col-span-8 grid gap-4 xl:grid-cols-2 content-start">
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

        <div className="lg:col-span-1 xl:col-span-4 space-y-4">
          <Panel title="Emergency and helpline" className="border-red-200">
            <p className="text-sm text-gray-700">
              If an animal is in serious trouble, talk to a doctor now or call the national helpline.
            </p>
            <div className="mt-3 grid gap-2">
              <a
                href="tel:18001801551"
                className="flex items-center gap-3 min-h-[56px] rounded-lg bg-red-600 px-4 text-white hover:bg-red-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
              >
                <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Kisan Call Centre</span>
                  <span className="block text-sm">1800-180-1551 (toll free)</span>
                </span>
              </a>
              <button
                type="button"
                onClick={() => navigate("/farmer/doctor-consult")}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors duration-150"
              >
                <Stethoscope className="w-4 h-4" aria-hidden="true" />
                Consult a doctor now
              </button>
            </div>
          </Panel>
          {vaccines.items.length > 0 && (
            <Panel title="Vaccinations due" className={vaccOverdue ? "border-red-200" : "border-amber-200"}>
              <div className="flex items-start gap-3">
                <span className={`h-11 w-11 shrink-0 rounded-lg inline-flex items-center justify-center ${vaccOverdue ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                  <Syringe className="w-5 h-5" aria-hidden="true" />
                </span>
                <p className="text-sm text-gray-800">
                  {vaccOverdue > 0 && <span className="font-semibold text-red-700">{vaccOverdue} overdue. </span>}
                  {vaccSoon > 0 && <span>{vaccSoon} due in the next 7 days.</span>}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/farmer/animals")}
                className="mt-3 inline-flex items-center justify-center gap-2 min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                View my animals
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </Panel>
          )}
          {pendingReviews.length > 0 && (
            <Panel title="Rate your visits" className="border-amber-200 bg-amber-50">
              <p className="text-sm text-amber-900">
                {pendingReviews.length} completed {pendingReviews.length === 1 ? "visit is" : "visits are"} waiting for your rating. It helps other farmers choose.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {pendingConsultReviews > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate("/farmer/my-consultations")}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-white border border-amber-300 text-sm font-medium text-amber-900 hover:bg-amber-100"
                  >
                    <Star className="w-4 h-4" aria-hidden="true" />
                    Doctors ({pendingConsultReviews})
                  </button>
                )}
                {pendingOrderReviews > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate("/farmer/my-orders")}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-white border border-amber-300 text-sm font-medium text-amber-900 hover:bg-amber-100"
                  >
                    <Star className="w-4 h-4" aria-hidden="true" />
                    Stores ({pendingOrderReviews})
                  </button>
                )}
              </div>
            </Panel>
          )}
          <ListCard
            title="My upcoming campaigns"
            linkLabel="View all"
            onLink={() => navigate("/farmer/awareness")}
            loading={loading.r}
            empty="No upcoming campaigns. Browse Awareness to register."
            items={upcomingCampaigns.map((r) => (
              <li key={r._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{r.campaign.title}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {fmtDate(r.campaign.startDate)}
                    {r.campaign.startTime ? ` ${r.campaign.startTime}` : ""}
                  </p>
                </div>
                <StatusBadge tone={r.campaign.status === "ongoing" ? "green" : "blue"}>
                  {r.campaign.status === "ongoing" ? "Ongoing" : "Upcoming"}
                </StatusBadge>
              </li>
            ))}
          />
          {nextSteps.length > 0 && (
            <Panel title="Next steps" className="border-blue-200 bg-blue-50">
              <ul className="space-y-1" aria-label="Next steps">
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
            </Panel>
          )}
          <Panel title="Quick actions">
            <div className="grid grid-cols-1 gap-2" aria-label="Quick actions">
              <ActionTile navigate={navigate} to="/farmer/doctor-consult" icon={Stethoscope} tint="bg-blue-50 text-blue-600" title="Consult a doctor" hint="Chat with a vet" />
              <ActionTile navigate={navigate} to="/farmer/nearbystore" icon={Store} tint="bg-green-50 text-green-600" title="Find nearby store" hint="Medical stores near you" />
              <ActionTile navigate={navigate} to="/farmer/medicine-search" icon={Pill} tint="bg-amber-50 text-amber-600" title="Order medicine" hint="Search and order" />
              <ActionTile navigate={navigate} to="/farmer/community-bank" icon={Users} tint="bg-purple-50 text-purple-600" title="Community medicine bank" hint="Share and request medicine" />
              <ActionTile navigate={navigate} to="/farmer/awareness" icon={Megaphone} tint="bg-red-50 text-red-600" title="Awareness" hint="Campaigns and posts" />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
