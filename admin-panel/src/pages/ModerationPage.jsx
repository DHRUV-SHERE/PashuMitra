import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { EyeOff, Eye, RefreshCw, Star, Trash2 } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import { useConfirm } from "../lib/confirm-context";
import { errMsg, fmtDate, useAsync } from "../lib/utils";
import ReasonModal from "../components/ReasonModal";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, btnDanger, btnSecondary, card, inputCls, thCls } from "../components/ui";

const PAGE_SIZE = 20;
const TABS = [
  { key: "posts", label: "Posts", singular: "post" },
  { key: "docs", label: "Documents", singular: "document" },
  { key: "campaigns", label: "Campaigns", singular: "campaign" },
  { key: "reviews", label: "Reviews", singular: "review" },
];
const VIS = [
  { value: "all", label: "All" },
  { value: "false", label: "Visible" },
  { value: "true", label: "Hidden" },
];

const engagement = (tab, i) => {
  if (tab === "posts") return `${i.likesCount ?? 0} likes, ${i.commentsCount ?? 0} comments`;
  if (tab === "docs") return `${i.views ?? 0} views, ${i.downloads ?? 0} downloads`;
  const max = i.maxParticipants ? ` / ${i.maxParticipants}` : "";
  return `${i.registrationsCount ?? i.participants ?? 0}${max} registrations`;
};

export default function ModerationPage() {
  const confirm = useConfirm();
  const [tab, setTab] = useState("posts");
  const [page, setPage] = useState(1);
  const [vis, setVis] = useState("all");
  const [hiding, setHiding] = useState(null);

  const { data, error, reload, setData } = useAsync(async () => {
    const params = { page, limit: PAGE_SIZE };
    if (tab !== "reviews" && vis !== "all") params.hidden = vis;
    const r = await axios.get(`${API_BASE_URL}/api/admin/moderation/${tab}`, { params });
    const rows = Array.isArray(r.data) ? r.data : [];
    const header = Number(r.headers?.["x-total-count"]);
    return { tab, rows, total: Number.isFinite(header) ? header : (page - 1) * PAGE_SIZE + rows.length };
  }, [tab, page, vis]);

  const cur = TABS.find((t) => t.key === tab);
  const fresh = data && data.tab === tab;
  const rows = fresh ? data.rows : [];
  const total = fresh ? data.total : 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isReviews = tab === "reviews";

  const switchTab = (k) => {
    setTab(k);
    setPage(1);
    setVis("all");
  };

  const patchRow = (id, patch) => setData((d) => (d ? { ...d, rows: d.rows.map((r) => (r._id === id ? { ...r, ...patch } : r)) } : d));

  const hide = async (reason) => {
    try {
      await axios.patch(`${API_BASE_URL}/api/admin/moderation/${tab}/${hiding._id}/hide`, { reason });
      toast.success(`Hidden; the author was notified`);
      patchRow(hiding._id, { isHidden: true, hiddenReason: reason });
      setHiding(null);
    } catch (err) {
      toast.error(errMsg(err, "Failed to hide"));
    }
  };

  const unhide = async (item) => {
    try {
      await axios.patch(`${API_BASE_URL}/api/admin/moderation/${tab}/${item._id}/unhide`);
      toast.success("Restored");
      patchRow(item._id, { isHidden: false, hiddenReason: "" });
    } catch (err) {
      toast.error(errMsg(err, "Failed to unhide"));
    }
  };

  const remove = async (item) => {
    const ok = await confirm({
      title: `Delete ${cur.singular}?`,
      message: isReviews
        ? "This review will be permanently deleted and the rating of the reviewed user will be recalculated."
        : `"${item.title}" will be permanently deleted. The author will be notified. This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/admin/moderation/${tab}/${item._id}`);
      toast.success("Deleted");
      setData((d) => (d ? { ...d, rows: d.rows.filter((r) => r._id !== item._id), total: Math.max(0, d.total - 1) } : d));
    } catch (err) {
      toast.error(errMsg(err, "Failed to delete"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Moderation"
        description="Hide or remove posts, documents, campaigns and reviews. Authors are notified of every action."
        actions={
          <button type="button" onClick={reload} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Content type" className="inline-flex flex-wrap gap-1 rounded-lg border border-gray-200 bg-white p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`mod-tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls="mod-panel"
              onClick={() => switchTab(t.key)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === t.key ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-gray-100"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {!isReviews && (
          <select aria-label="Filter by visibility" value={vis} onChange={(e) => { setVis(e.target.value); setPage(1); }} className={`${inputCls} sm:w-40`}>
            {VIS.map((v) => (
              <option key={v.value} value={v.value}>{v.label}</option>
            ))}
          </select>
        )}
      </div>

      <div className={card} id="mod-panel" role="tabpanel" aria-labelledby={`mod-tab-${tab}`}>
        {error && !fresh ? (
          <ErrorState message={`Could not load ${cur.label.toLowerCase()}. ${error}`} onRetry={reload} />
        ) : !fresh ? (
          <LoadingState label={`Loading ${cur.label.toLowerCase()}...`} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">{cur.label}</caption>
                <thead className="bg-gray-50">
                  <tr>
                    {isReviews ? (
                      <>
                        <th scope="col" className={thCls}>Rating</th>
                        <th scope="col" className={thCls}>Comment</th>
                        <th scope="col" className={thCls}>Reviewer</th>
                      </>
                    ) : (
                      <>
                        <th scope="col" className={thCls}>Title</th>
                        <th scope="col" className={thCls}>Author</th>
                        <th scope="col" className={thCls}>Engagement</th>
                        <th scope="col" className={thCls}>Status</th>
                      </>
                    )}
                    <th scope="col" className={thCls}>Date</th>
                    <th scope="col" className={thCls}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-0">
                        <EmptyState>{vis !== "all" && !isReviews ? "Nothing matches this filter." : `No ${cur.label.toLowerCase()} yet.`}</EmptyState>
                      </td>
                    </tr>
                  )}
                  {rows.map((i) =>
                    isReviews ? (
                      <tr key={i._id} className="border-b border-gray-100 align-top hover:bg-gray-50">
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex items-center gap-1 font-medium text-gray-900">
                            <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                            {i.rating}
                            <span className="sr-only"> out of 5</span>
                          </span>
                        </td>
                        <td className="max-w-md px-4 py-3 text-gray-700">{i.comment || <span className="text-gray-500">No comment</span>}</td>
                        <td className="px-4 py-3">
                          <div className="text-gray-900">{i.reviewerName || "User"}</div>
                          <div className="text-xs text-gray-500">
                            for {i.targetName || "User"}
                            {i.targetRole ? ` (${i.targetRole})` : ""}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(i.createdAt)}</td>
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => remove(i)} className={btnDanger} aria-label={`Delete review by ${i.reviewerName || "user"}`}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                          </button>
                        </td>
                      </tr>
                    ) : (
                      <tr key={i._id} className="border-b border-gray-100 align-top hover:bg-gray-50">
                        <td className="max-w-xs px-4 py-3 font-medium text-gray-900">
                          <div className="line-clamp-2">{i.title || "Untitled"}</div>
                          {i.status && <div className="text-xs font-normal capitalize text-gray-500">{i.status}</div>}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{i.authorName}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-600">{engagement(tab, i)}</td>
                        <td className="px-4 py-3">
                          {i.isHidden ? <Badge tone="red">Hidden</Badge> : <Badge tone="green">Visible</Badge>}
                          {i.isHidden && i.hiddenReason && <div className="mt-1 max-w-[14rem] text-xs text-gray-500">{i.hiddenReason}</div>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(i.createdAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex gap-2">
                            {i.isHidden ? (
                              <button type="button" onClick={() => unhide(i)} className={btnSecondary} aria-label={`Unhide ${i.title}`}>
                                <Eye className="h-4 w-4" aria-hidden="true" /> Unhide
                              </button>
                            ) : (
                              <button type="button" onClick={() => setHiding(i)} className={btnSecondary} aria-label={`Hide ${i.title}`}>
                                <EyeOff className="h-4 w-4" aria-hidden="true" /> Hide
                              </button>
                            )}
                            <button type="button" onClick={() => remove(i)} className={btnDanger} aria-label={`Delete ${i.title}`}>
                              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={pages} total={total} pageSize={PAGE_SIZE} onPage={setPage} />
          </>
        )}
      </div>

      <ReasonModal
        open={!!hiding}
        onClose={() => setHiding(null)}
        onSubmit={hide}
        title={`Hide ${cur.singular}`}
        description={hiding ? `"${hiding.title}" will be hidden from users. The reason is shown to the author.` : ""}
        submitLabel="Hide"
        danger
      />
    </div>
  );
}
