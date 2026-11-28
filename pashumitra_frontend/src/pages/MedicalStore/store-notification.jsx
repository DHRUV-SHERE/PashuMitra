"use client";

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Bell,
  CheckCircle,
    Trash,
  Inbox,
  Search,
  Settings,
  Pill,
  Truck,
  Boxes,
  AlarmClock,
  Star,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import {
  PageHeader,
  Panel,
  EmptyState,
  SegmentedTabs,
  primaryBtn,
  rowBtn,
  inputCls,
} from "../../components/MedicalStore/StoreUI";

export default function StoreNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const storedId =
    typeof window !== "undefined" ? localStorage.getItem("userId") : null;

  useEffect(() => {
    if (!storedId) return;
    const fetchNotifications = async () => {
      try {
        const res = await axios.get(
          `${API_BASE_URL}/api/notifications/${storedId}`
        );
        setNotifications(res.data || []);
      } catch (err) {
        console.error("❌ Error fetching notifications:", err);
      }
    };
    fetchNotifications();
  }, [storedId]);

  const markAsRead = async (id) => {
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
      console.error("❌ Error marking as read:", err);
    }
  };

  const markAllRead = async () => {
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
      console.error("❌ Error marking all read:", err);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      console.error("❌ Error deleting notification:", err);
    }
  };

  const getIconByType = (type, hasRead) => {
    const baseClass = `h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${
      hasRead
        ? "bg-white text-blue-600 border border-gray-100"
        : "bg-blue-600 text-white"
    }`;

    switch (type) {
      case "system":
        return (
          <div className={baseClass}>
            <Settings className="w-5 h-5" />
          </div>
        );
      case "inventory":
        return (
          <div className={baseClass}>
            <Boxes className="w-5 h-5" />
          </div>
        );
      case "reminder":
        return (
          <div className={baseClass}>
            <AlarmClock className="w-5 h-5" />
          </div>
        );
      case "review":
        return (
          <div className={baseClass}>
            <Star className="w-5 h-5" />
          </div>
        );
      case "medicine_request":
        return (
          <div className={baseClass}>
            <Pill className="w-5 h-5" />
          </div>
        );
      case "transport_request":
        return (
          <div className={baseClass}>
            <Truck className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className={baseClass}>
            <Bell className="w-5 h-5" />
          </div>
        );
    }
  };

  const linkFor = (n) => {
    switch (n.type) {
      case "inventory":
        return { to: "/medicalstore/inventory", label: n.data?.kind === "expiry" ? "View expiring stock" : n.data?.kind === "low_stock" ? "View low stock" : "Open inventory" };
      case "medicine_request":
        return { to: "/medicalstore/Requests", label: "View requests" };
      case "review":
        return { to: "/medicalstore/Profile", label: "View reviews" };
      default:
        return null;
    }
  };

  const filtered = notifications
    .filter((n) => (filter === "all" ? true : n.type === filter))
    .filter(
      (n) =>
        n.title?.toLowerCase().includes(query.toLowerCase()) ||
        n.message?.toLowerCase().includes(query.toLowerCase())
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const unreadCount = notifications.filter((n) => !n.isReadBy?.includes(storedId)).length;
  const tabs = [
    { key: "all", label: "All" },
    { key: "inventory", label: "Inventory" },
    { key: "review", label: "Reviews" },
    { key: "reminder", label: "Reminders" },
    { key: "system", label: "System" },
    { key: "medicine_request", label: "Medicine requests" },
    { key: "transport_request", label: "Transport" },
  ];

  return (
    <>
      <PageHeader
        title="Notifications"
        description={`Medicine and transport updates for your store. ${unreadCount} unread.`}
        actions={
          <button type="button" onClick={markAllRead} className={primaryBtn}>
            <CheckCircle size={16} aria-hidden="true" />
            Mark all read
          </button>
        }
      />

      <Panel padded={false}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3 border-b border-gray-200">
          <SegmentedTabs tabs={tabs} value={filter} onChange={setFilter} label="Notification type" />
          <div className="relative sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`${inputCls} pl-9`}
              placeholder="Search notifications"
              aria-label="Search notifications"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Inbox}
              title="No notifications"
              description={query || filter !== "all" ? "Nothing matches the current filter." : "Updates will appear here as they arrive."}
            />
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {filtered.map((n) => {
              const hasRead = n.isReadBy?.includes(storedId);
              return (
                <li
                  key={n._id}
                  className={`flex items-start gap-3 px-4 py-3 ${hasRead ? "bg-white" : "bg-blue-50/60"}`}
                >
                  {getIconByType(n.type, hasRead)}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900">{n.title}</h4>
                    <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
                    <p className="text-xs text-gray-500 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                    {linkFor(n) && (
                      <Link to={linkFor(n).to} onClick={() => !hasRead && markAsRead(n._id)} className="mt-1 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">
                        {linkFor(n).label}
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                    {!hasRead && (
                      <button type="button" onClick={() => markAsRead(n._id)} className={rowBtn}>
                        Mark read
                      </button>
                    )}
                    <button type="button" onClick={() => deleteNotification(n._id)} className={rowBtn} aria-label={`Delete ${n.title}`}>
                      <Trash size={14} aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
