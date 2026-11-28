"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Bell,
  CheckCircle,
  X,
  Clock,
  Trash,
  Inbox,
  Search,
  Newspaper,
  Megaphone,
  Star,
  ShieldCheck,
  Package,
  AlarmClock,
  Info,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { PageHeader, StatCard, EmptyState } from "../../components/Dashboard";

const TYPE_META = {
  consultation: { label: "Consultation", icon: Clock },
  post: { label: "Post", icon: Newspaper },
  campaign: { label: "Campaign", icon: Megaphone },
  review: { label: "Review", icon: Star },
  verification: { label: "Verification", icon: ShieldCheck },
  inventory: { label: "Inventory", icon: Package },
  reminder: { label: "Reminder", icon: AlarmClock },
  system: { label: "System", icon: Info },
};
const typeMeta = (t) => TYPE_META[t] || { label: "Update", icon: Bell };

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const storedId = typeof window !== "undefined" ? localStorage.getItem("userId") : null;

  // ✅ Fetch notifications from backend
  useEffect(() => {
    if (!storedId) return undefined;

    const fetchNotifications = async () => {
      try {
        const res = await axios.get(
          `${API_BASE_URL}/api/notifications/${storedId}`
        );
        setNotifications(res.data || []);
      } catch (err) {
        console.error(
          "Error fetching notifications:",
          err.response?.data || err.message
        );
      }
    };
    fetchNotifications();
    // Live: the shell dispatches this event when a notification arrives over the socket
    window.addEventListener("pm:notification", fetchNotifications);
    return () => window.removeEventListener("pm:notification", fetchNotifications);
  }, [storedId]);

  // ✅ Mark one notification as read
  const markAsRead = async (id) => {
    if (!storedId) return;

    try {
      await axios.put(
        `${API_BASE_URL}/api/notifications/${id}/read/${storedId}`
      );
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === id
            ? { ...n, isReadBy: [...(n.isReadBy || []), storedId] }
            : n
        )
      );
    } catch (err) {
      console.error(
        "❌ Error marking notification as read:",
        err.response?.data || err.message
      );
    }
  };

  // ✅ Mark all as read
  const markAllRead = async () => {
    if (!storedId) return;

    try {
      await axios.put(
        `${API_BASE_URL}/api/notifications/user/${storedId}/readall`
      );
      setNotifications((prev) =>
        prev.map((n) =>
          n.isReadBy?.includes(storedId)
            ? n
            : { ...n, isReadBy: [...(n.isReadBy || []), storedId] }
        )
      );
    } catch (err) {
      console.error(
        "❌ Error marking all as read:",
        err.response?.data || err.message
      );
    }
  };

  // ✅ Delete one
  const deleteNotification = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      console.error(
        "❌ Error deleting notification:",
        err.response?.data || err.message
      );
    }
  };

  // 🔍 Search + Filter
  const filtered = notifications
    .filter((n) => (filter === "all" ? true : n.type === filter))
    .filter(
      (n) =>
        n.title?.toLowerCase().includes(query.toLowerCase()) ||
        n.message?.toLowerCase().includes(query.toLowerCase())
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const unreadCount = notifications.filter(
    (n) => !n.isReadBy?.includes(storedId)
  ).length;

  const filterTabs = [
    { value: "all", label: "All", icon: Inbox },
    { value: "consultation", label: "Consultations", icon: Clock },
    { value: "post", label: "Posts", icon: Newspaper },
    { value: "campaign", label: "Campaigns", icon: Megaphone },
    { value: "review", label: "Reviews", icon: Star },
    { value: "verification", label: "Verification", icon: ShieldCheck },
    { value: "system", label: "System", icon: X },
  ];

  const btnBase =
    "inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors duration-150";

  return (
    <>
      <PageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `${unreadCount} unread. Requests, updates and alerts.`
            : "Requests, updates and alerts. You are all caught up."
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setNotifications([])}
              className={`${btnBase} border border-red-200 bg-white text-red-700 hover:bg-red-50`}
            >
              <Trash className="w-4 h-4" aria-hidden="true" /> Clear all
            </button>
            <button
              type="button"
              onClick={markAllRead}
              className={`${btnBase} bg-blue-600 text-white hover:bg-blue-700`}
            >
              <CheckCircle className="w-4 h-4" aria-hidden="true" /> Mark all read
            </button>
          </>
        }
      />

      <div className="space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          <StatCard icon={Bell} label="Total" value={notifications.length} tone="blue" />
          <StatCard icon={Inbox} label="Unread" value={unreadCount} tone="amber" />
          <StatCard
            icon={CheckCircle}
            label="Read"
            value={notifications.length - unreadCount}
            tone="green"
          />
        </div>

        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter notifications"
            className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1 self-start"
          >
            {filterTabs.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={filter === t.value}
                onClick={() => setFilter(t.value)}
                className={`inline-flex items-center gap-1.5 min-h-[32px] px-3 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  filter === t.value
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <t.icon className="w-4 h-4" aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Search notifications"
              aria-label="Search notifications"
            />
          </div>
        </div>

        {/* Notifications list */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You are all caught up."
          />
        ) : (
          <ul className="bg-white rounded-xl border border-gray-200 shadow-sm divide-y divide-gray-100 overflow-hidden">
            {filtered.map((n) => {
              const hasRead = n.isReadBy?.includes(storedId);
              return (
                <li
                  key={n._id}
                  className={`flex items-start gap-3 px-4 py-3 ${
                    hasRead ? "bg-white" : "bg-blue-50/60"
                  }`}
                >
                  <span
                    className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600"
                    title={typeMeta(n.type).label}
                  >
                    {(() => {
                      const Icon = typeMeta(n.type).icon;
                      return <Icon className="h-4 w-4" aria-hidden="true" />;
                    })()}
                    <span className="sr-only">{typeMeta(n.type).label}, {hasRead ? "read" : "unread"}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-4">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                          {!hasRead && <span className="h-2 w-2 rounded-full bg-blue-600" aria-hidden="true" />}
                          {n.title}
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                            {typeMeta(n.type).label}
                          </span>
                        </h4>
                        <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
                      </div>
                      <time className="text-xs text-gray-500 shrink-0">
                        {new Date(n.createdAt).toLocaleString()}
                      </time>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      {!hasRead && (
                        <button
                          type="button"
                          onClick={() => markAsRead(n._id)}
                          className="text-xs min-h-[28px] px-2 rounded border border-blue-200 bg-white text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteNotification(n._id)}
                        className="text-xs min-h-[28px] px-2 rounded border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
