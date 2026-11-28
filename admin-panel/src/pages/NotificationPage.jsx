import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Bell, Send, Trash2 } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import { useConfirm } from "../lib/confirm-context";
import { errMsg, fmtDate, useAsync } from "../lib/utils";
import { Badge, EmptyState, ErrorState, Field, LoadingState, PageHeader, btnPrimary, card, inputCls } from "../components/ui";

const ROLES = [
  { value: "all", label: "All users" },
  { value: "farmers", label: "Farmers" },
  { value: "doctors", label: "Doctors" },
  { value: "stores", label: "Medical stores" },
];
const TYPES = [
  { value: "info", label: "Info" },
  { value: "consultation", label: "Consultation" },
  { value: "alert", label: "Alert" },
  { value: "important", label: "Important" },
];
const TONE = { info: "gray", consultation: "blue", alert: "amber", important: "red", medicine_order: "blue" };
const EMPTY = { role: "", title: "", message: "", type: "info" };

const NotificationsPage = () => {
  const confirm = useConfirm();
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const history = useAsync(
    () => axios.get(`${API_BASE_URL}/api/admin/notifications?limit=50`).then((r) => (Array.isArray(r.data) ? r.data : [])),
    []
  );

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const roleLabel = ROLES.find((r) => r.value === form.role)?.label;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.role || !form.title.trim() || !form.message.trim()) {
      toast.error("Choose recipients and fill in the title and message");
      return;
    }
    const ok = await confirm({
      title: "Send notification?",
      message: `This will be delivered to: ${roleLabel}. It cannot be recalled once sent.`,
      confirmLabel: "Send",
    });
    if (!ok) return;
    setSending(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/admin/notifications/send`, form);
      toast.success(res.data?.message || "Notification sent");
      setForm(EMPTY);
      history.reload();
    } catch (err) {
      toast.error(errMsg(err, "Failed to send notification"));
    } finally {
      setSending(false);
    }
  };

  const remove = async (n) => {
    const ok = await confirm({
      title: "Delete notification?",
      message: `"${n.title}" will be removed for all recipients.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/admin/notifications/${n._id}`);
      history.setData((prev) => (prev || []).filter((x) => x._id !== n._id));
      toast.success("Notification deleted");
    } catch (err) {
      toast.error(errMsg(err, "Failed to delete notification"));
    }
  };

  return (
    <div>
      <PageHeader title="Notifications" description="Broadcast a message to users by role, and review what has been sent." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className={`${card} space-y-5 p-6`} aria-labelledby="send-title">
          <h2 id="send-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            <Send className="h-5 w-5 text-blue-600" aria-hidden="true" /> Send notification
          </h2>
          <Field id="n-role" label="Send to">
            <select id="n-role" value={form.role} onChange={set("role")} className={inputCls} required>
              <option value="" disabled>Select recipients</option>
              {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </Field>
          <Field id="n-type" label="Type">
            <select id="n-type" value={form.type} onChange={set("type")} className={inputCls}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field id="n-title" label="Title">
            <input id="n-title" type="text" value={form.title} onChange={set("title")} maxLength={120} className={inputCls} placeholder="Short headline" required />
          </Field>
          <Field id="n-message" label="Message" hint={`${form.message.length}/500`}>
            <textarea id="n-message" value={form.message} onChange={set("message")} rows={4} maxLength={500} className={`${inputCls} resize-none`} placeholder="Write your message" required />
          </Field>
          <button type="submit" disabled={sending} className={`${btnPrimary} w-full`}>
            <Send className="h-4 w-4" aria-hidden="true" /> {sending ? "Sending..." : "Send notification"}
          </button>
        </form>

        <section className={card} aria-labelledby="hist-title">
          <div className="border-b border-gray-200 p-5">
            <h2 id="hist-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
              <Bell className="h-5 w-5 text-gray-500" aria-hidden="true" /> Sent notifications
            </h2>
          </div>
          {history.error ? (
            <ErrorState message={history.error} onRetry={history.reload} />
          ) : history.loading && !history.data ? (
            <LoadingState />
          ) : (history.data || []).length === 0 ? (
            <EmptyState>No notifications sent yet.</EmptyState>
          ) : (
            <ul className="max-h-[32rem] divide-y divide-gray-100 overflow-y-auto">
              {history.data.slice(0, 50).map((n) => (
                <li key={n._id} className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-gray-900">{n.title}</span>
                      <Badge tone={TONE[n.type] || "gray"}>{n.type}</Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">{n.message}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {fmtDate(n.createdAt)} - {n.userIds?.length ?? 0} recipients
                    </p>
                  </div>
                  <button type="button" onClick={() => remove(n)} aria-label={`Delete notification ${n.title}`} className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-700">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default NotificationsPage;
