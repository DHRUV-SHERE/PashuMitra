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
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { PageHeader, Panel, EmptyState } from "../../components/Dashboard";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const storedId = typeof window !== "undefined" ? localStorage.getItem("userId") : null;

  // Fetch notifications from backend
  useEffect(() => {
    if (!storedId) return;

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
  }, [storedId]);

  // Mark one notification as read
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
        "Error marking notification as read:",
        err.response?.data || err.message
      );
    }
  };

  // Mark all as read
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
        "Error marking all as read:",
        err.response?.data || err.message
      );
    }
  };

  // Delete one
  const deleteNotification = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      console.error(
        "Error deleting notification:",
        err.response?.data || err.message
      );
    }
  };

  // Search + Filter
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
    { key: "all", label: "All", icon: Inbox },
    { key: "consultation", label: "Consultations", icon: Clock },
    { key: "system", label: "System", icon: X },
  ];

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread of ${notifications.length} total. Updates, requests and alerts.`}
        actions={
          <>
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <CheckCircle className="w-4 h-4" aria-hidden="true" />
              Mark all read
            </button>
            <button
              onClick={() => setNotifications([])}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 bg-white text-gray-800 text-sm font-medium hover:bg-gray-50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Trash className="w-4 h-4" aria-hidden="true" />
              Clear all
            </button>
          </>
        }
      />

      <Panel padded={false}>
        {/* Toolbar */}
        <div className="flex flex-col gap-3 p-3 sm:px-5 border-b border-gray-200 md:flex-row md:items-center md:justify-between">
          <div role="tablist" aria-label="Filter notifications" className="inline-flex self-start rounded-lg bg-gray-100 p-1">
            {tabs.map((t) => {
              const TabIcon = t.icon;
              return (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={filter === t.key}
                  onClick={() => setFilter(t.key)}
                  className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    filter === t.key ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <TabIcon className="w-4 h-4" aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <div className="relative md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Search notifications"
              aria-label="Search notifications"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Bell}
              title="No notifications"
              description="You are all caught up."
            />
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {filtered.map((n) => {
              const hasRead = n.isReadBy?.includes(storedId);
              return (
                <li
                  key={n._id}
                  className={`flex items-start gap-3 px-3 sm:px-5 py-3 ${hasRead ? "bg-white" : "bg-blue-50"}`}
                >
                  <span
                    className={`mt-0.5 h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${
                      hasRead ? "bg-gray-100 text-gray-500" : "bg-blue-600 text-white"
                    }`}
                  >
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-gray-900">{n.title}</h4>
                        <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
                      </div>
                      <time className="text-xs text-gray-500 shrink-0">
                        {new Date(n.createdAt).toLocaleString()}
                      </time>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      {!hasRead && (
                        <button
                          onClick={() => markAsRead(n._id)}
                          className="text-sm min-h-[44px] px-3 rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-50"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotification(n._id)}
                        className="text-sm min-h-[44px] px-3 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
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
      </Panel>
    </div>
  );
}
