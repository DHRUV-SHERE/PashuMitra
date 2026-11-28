import { useCallback, useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import { api } from "../../config/api";
import { Panel, EmptyState, Skeleton } from "./ui";
import StarRating from "./StarRating";

/**
 * Shows rating summary + reviews.
 *  - targetUserId: show reviews about that user (GET /api/reviews/target/:id)
 *  - omit targetUserId (doctor/store viewing themselves): GET /api/reviews/received
 */
export default function ReviewsPanel({ targetUserId, title = "Ratings & reviews", className = "" }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const url = targetUserId ? `/api/reviews/target/${targetUserId}` : "/api/reviews/received";
      const res = await api.get(url, { params: { limit: 20 } });
      setData(res.data);
    } catch {
      setError("Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [targetUserId]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = data?.summary;
  const reviews = data?.reviews || [];

  return (
    <Panel title={title} className={className}>
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : error ? (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
          <button type="button" onClick={load} className="font-medium underline min-h-[44px] px-2">
            Retry
          </button>
        </div>
      ) : !summary || summary.count === 0 ? (
        <EmptyState icon={MessageSquare} title="No reviews yet" description="Reviews appear here after completed consultations or orders." />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="text-3xl font-semibold text-gray-900">{Number(summary.avg).toFixed(1)}</div>
            <div>
              <StarRating value={summary.avg} />
              <p className="text-sm text-gray-500">
                {summary.count} review{summary.count === 1 ? "" : "s"}
              </p>
            </div>
            <div className="ml-auto hidden w-48 space-y-1 sm:block" aria-hidden="true">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = summary.breakdown?.[n] || 0;
                const pct = summary.count ? (c / summary.count) * 100 : 0;
                return (
                  <div key={n} className="flex items-center gap-2 text-xs text-gray-500">
                    <span className="w-3">{n}</span>
                    <div className="h-1.5 flex-1 rounded-full bg-gray-100">
                      <div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-5 text-right">{c}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <ul className="divide-y divide-gray-100">
            {reviews.map((r) => (
              <li key={r._id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StarRating value={r.rating} size={14} />
                  <span className="text-sm font-medium text-gray-900">{r.reviewerName || "Farmer"}</span>
                  <span className="text-xs text-gray-500">{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
                {r.comment && <p className="mt-1 text-sm text-gray-700 break-words">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
