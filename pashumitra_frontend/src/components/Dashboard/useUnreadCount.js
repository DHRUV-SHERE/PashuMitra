import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { API_BASE_URL, getToken } from "../../config/api";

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

/* ---- Live notifications (one shared socket for the whole app) ---- */
let sharedSocket = null;
let subscribers = 0;
const listeners = new Set();

async function ensureSocket() {
  if (sharedSocket) return;
  const userId = getUserId();
  const token = getToken();
  if (!userId || !token) return;
  try {
    const { io } = await import("socket.io-client");
    if (sharedSocket) return;
    sharedSocket = io(API_BASE_URL, { auth: { token } });
    sharedSocket.on("connect", () => sharedSocket?.emit("joinUserRoom", userId));
    sharedSocket.on("notification", (payload) => {
      if (payload?.title) toast(payload.title, { id: payload.id || undefined });
      listeners.forEach((fn) => fn(payload));
      window.dispatchEvent(new CustomEvent("pm:notification", { detail: payload }));
    });
  } catch {
    sharedSocket = null; // fall back to polling only
  }
}

function releaseSocket() {
  if (subscribers === 0 && sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
}

// Unread count: loaded from /api/notifications/unreadCount/:id, bumped instantly by live events,
// with a slow poll as a safety net (e.g. when the socket is blocked).
export default function useUnreadCount(intervalMs = 120000) {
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

  useEffect(() => {
    const onLive = () => setCount((c) => c + 1);
    listeners.add(onLive);
    subscribers += 1;
    ensureSocket();
    return () => {
      listeners.delete(onLive);
      subscribers -= 1;
      releaseSocket();
    };
  }, []);

  return count;
}
