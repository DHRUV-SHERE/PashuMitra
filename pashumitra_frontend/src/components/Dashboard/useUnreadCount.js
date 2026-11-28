import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../../config/api";

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

export function getUserId() {
  return getStoredUser()?._id || localStorage.getItem("userId") || null;
}

// Same endpoint the role headers used: /api/notifications/unreadCount/:id
export default function useUnreadCount(intervalMs = 30000) {
  const [count, setCount] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const id = getUserId();
        if (!id) return;
        const res = await axios.get(`${API_BASE_URL}/api/notifications/unreadCount/${id}`);
        if (!cancelled) setCount(res.data?.count || 0);
      } catch (err) {
        console.error("Error fetching unread notifications:", err);
      }
    };
    load();
    const t = setInterval(load, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [intervalMs, pathname]);

  return count;
}
