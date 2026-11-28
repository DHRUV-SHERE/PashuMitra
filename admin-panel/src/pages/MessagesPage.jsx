import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { CheckCircle, Mail, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import { useConfirm } from "../lib/confirm-context";
import { errMsg, useAsync } from "../lib/utils";
import ReasonModal from "../components/ReasonModal";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, btnDanger, btnSecondary, card, inputCls } from "../components/ui";

const PAGE_SIZE = 20;
const FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
];
const fmtDateTime = (d) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? "-" : t.toLocaleString();
};

export default function MessagesPage() {
  const confirm = useConfirm();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState(null);

  const { data, loading, error, reload, setData } = useAsync(
    () =>
      axios
        .get(`${API_BASE_URL}/api/admin/queries`, { params: { page, limit: PAGE_SIZE, ...(status ? { status } : {}) } })
        .then((r) => ({ rows: r.data?.data || [], total: r.data?.total || 0 })),
    [status, page]
  );
  const rows = data?.rows || [];
  const total = data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const applyUpdate = (doc) => {
    if (status && doc.status !== status) {
      setData((d) => ({ rows: d.rows.filter((r) => r._id !== doc._id), total: Math.max(0, d.total - 1) }));
    } else {
      setData((d) => ({ ...d, rows: d.rows.map((r) => (r._id === doc._id ? doc : r)) }));
    }
  };

  const resolve = async (note) => {
    try {
      const r = await axios.patch(`${API_BASE_URL}/api/admin/queries/${resolving._id}`, { status: "resolved", adminNote: note });
      toast.success("Marked as resolved");
      applyUpdate(r.data.data);
      setResolving(null);
    } catch (err) {
      toast.error(errMsg(err, "Failed to update message"));
    }
  };

  const reopen = async (m) => {
    try {
      const r = await axios.patch(`${API_BASE_URL}/api/admin/queries/${m._id}`, { status: "pending" });
      toast.success("Message reopened");
      applyUpdate(r.data.data);
    } catch (err) {
      toast.error(errMsg(err, "Failed to update message"));
    }
  };

  const remove = async (m) => {
    const ok = await confirm({ title: "Delete message?", message: `The message from ${m.name} will be permanently deleted.`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/admin/queries/${m._id}`);
      toast.success("Message deleted");
      setData((d) => ({ rows: d.rows.filter((r) => r._id !== m._id), total: Math.max(0, d.total - 1) }));
    } catch (err) {
      toast.error(errMsg(err, "Failed to delete message"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        description="Contact form messages sent by visitors and users."
        actions={
          <button type="button" onClick={reload} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </button>
        }
      />

      <div className="mb-4">
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputCls} sm:w-44`}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      <div className={card}>
        {error && !data ? (
          <ErrorState message={`Could not load messages. ${error}`} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingState label="Loading messages..." />
        ) : rows.length === 0 ? (
          <EmptyState>{status ? `No ${status} messages.` : "No messages yet."}</EmptyState>
        ) : (
          <>
            <ul>
              {rows.map((m) => (
                <li key={m._id} className="border-b border-gray-100 p-4 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="break-words font-medium text-gray-900">{m.subject}</h2>
                      <p className="text-sm text-gray-600">
                        {m.name} &middot; {m.email}
                        {m.phone ? ` · ${m.phone}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <time dateTime={m.createdAt}>{fmtDateTime(m.createdAt)}</time>
                      <Badge tone={m.status === "resolved" ? "green" : "amber"}>{m.status === "resolved" ? "Resolved" : "Pending"}</Badge>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-800">{m.message}</p>
                  {m.adminNote && (
                    <p className="mt-2 rounded-lg bg-gray-50 p-2 text-sm text-gray-600">
                      <span className="font-medium text-gray-700">Admin note: </span>
                      {m.adminNote}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className={btnSecondary}>
                      <Mail className="h-4 w-4" aria-hidden="true" /> Reply
                    </a>
                    {m.status === "resolved" ? (
                      <button type="button" onClick={() => reopen(m)} className={btnSecondary}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reopen
                      </button>
                    ) : (
                      <button type="button" onClick={() => setResolving(m)} className={btnSecondary}>
                        <CheckCircle className="h-4 w-4" aria-hidden="true" /> Mark resolved
                      </button>
                    )}
                    <button type="button" onClick={() => remove(m)} className={btnDanger} aria-label={`Delete message from ${m.name}`}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={page} pages={pages} total={total} pageSize={PAGE_SIZE} onPage={setPage} />
          </>
        )}
      </div>

      <ReasonModal
        open={!!resolving}
        onClose={() => setResolving(null)}
        onSubmit={resolve}
        title="Mark as resolved"
        description={resolving ? `Message from ${resolving.name}: ${resolving.subject}` : ""}
        label="Admin note (optional)"
        submitLabel="Mark resolved"
        required={false}
        maxLength={1000}
        initial={resolving?.adminNote || ""}
      />
    </div>
  );
}
