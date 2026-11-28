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

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const storedId = typeof window !== "undefined" ? localStorage.getItem("userId") : null;

  // ✅ Fetch notifications from backend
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
          "❌ Error fetching notifications:",
          err.response?.data || err.message
        );
      }
    };
    fetchNotifications();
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

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-blue-600 text-white shadow">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg md:text-2xl font-semibold text-gray-900">
                Notifications
              </h1>
              <p className="text-sm text-gray-500">
                All important updates, requests and alerts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10 pr-3 py-2 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="Search notifications..."
                aria-label="Search notifications"
              />
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={markAllRead}
                className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                Mark all read
              </button>
            </div>

            <div className="sm:hidden">
              <button
                onClick={markAllRead}
                className="p-2 rounded-full bg-blue-600 text-white"
              >
                <CheckCircle className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Filters / Left column */}
          <aside className="md:col-span-1 bg-white p-4 rounded-lg shadow-sm h-fit">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Filters</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setFilter("all")}
                className={`text-left px-3 py-2 rounded-md w-full ${
                  filter === "all"
                    ? "bg-blue-50 border border-blue-200 text-blue-700"
                    : "text-gray-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Inbox className="w-4 h-4" />
                  <span>All</span>
                </div>
              </button>

              <button
                onClick={() => setFilter("consultation")}
                className={`text-left px-3 py-2 rounded-md w-full ${
                  filter === "consultation"
                    ? "bg-blue-50 border border-blue-200 text-blue-700"
                    : "text-gray-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Consultations</span>
                </div>
              </button>

              <button
                onClick={() => setFilter("system")}
                className={`text-left px-3 py-2 rounded-md w-full ${
                  filter === "system"
                    ? "bg-blue-50 border border-blue-200 text-blue-700"
                    : "text-gray-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <X className="w-4 h-4" />
                  <span>System</span>
                </div>
              </button>

              <div className="mt-4 border-t pt-4">
                <h4 className="text-xs text-gray-500 mb-2">Quick actions</h4>
                <div className="flex gap-2">
                  <button
                    onClick={() => setNotifications([])}
                    className="flex-1 px-3 py-2 rounded-md bg-red-50 text-red-700 text-sm border border-red-100"
                  >
                    <Trash className="w-4 h-4 mr-2 inline" /> Clear all
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* Notifications list */}
          <main className="md:col-span-3">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <>
                {filtered.length === 0 ? (
                  <div
                    className="text-center py-12 text-gray-500"
                  >
                    <p className="mb-2">No notifications</p>
                    <p className="text-xs">You are all caught up</p>
                  </div>
                ) : (
                  filtered.map((n) => {
                    const hasRead = n.isReadBy?.includes(storedId);
                    return (
                      <article
                        key={n._id}
                        layout
                        className={`flex items-start gap-4 p-4 rounded-lg mb-3 border ${
                          hasRead
                            ? "border-gray-100 bg-white"
                            : "border-blue-100 bg-blue-50"
                        }`}
                      >
                        <div className="shrink-0 mt-1">
                          <div
                            className={`h-10 w-10 rounded-full flex items-center justify-center ${
                              hasRead
                                ? "bg-white text-blue-600 border border-gray-100"
                                : "bg-blue-600 text-white"
                            }`}
                          >
                            <Bell className="w-5 h-5" />
                          </div>
                        </div>

                        <div className="flex-1">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h4 className="text-sm font-semibold text-gray-900">
                                {n.title}
                              </h4>
                              <p className="text-xs text-gray-600 mt-1">
                                {n.message}
                              </p>
                            </div>
                            <div className="text-xs text-gray-400 text-right">
                              <div>
                                {new Date(n.createdAt).toLocaleString()}
                              </div>
                              <div className="mt-2 flex items-center gap-2">
                                {!hasRead && (
                                  <button
                                    onClick={() => markAsRead(n._id)}
                                    className="text-xs px-2 py-1 rounded bg-white border border-blue-200 text-blue-700"
                                  >
                                    Mark read
                                  </button>
                                )}
                                <button
                                  onClick={() => deleteNotification(n._id)}
                                  className="text-xs px-2 py-1 rounded bg-white border border-gray-200 text-gray-600"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
