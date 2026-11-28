import { useState } from "react";
import { Star, Pencil, X } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../../config/api";
import { StarRating } from "../../Dashboard";
import { EDIT_WINDOW_MS } from "./useFarmerReviews";

function RateModal({ title, existing, refModel, refId, onClose, onSaved }) {
  const [rating, setRating] = useState(existing?.rating || 0);
  const [comment, setComment] = useState(existing?.comment || "");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error("Please choose a star rating.");
    setSaving(true);
    try {
      if (existing) {
        await api.put(`/api/reviews/${existing._id}`, { rating, comment: comment.trim() });
        toast.success("Rating updated.");
      } else {
        await api.post("/api/reviews", { refModel, refId, rating, comment: comment.trim() });
        toast.success("Thank you for your rating.");
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save your rating.");
      if (err.response?.status === 409) onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mb-4">
          <StarRating value={rating} onChange={setRating} size={32} label="Your rating" />
        </div>
        <label htmlFor="rate-comment" className="block text-sm font-medium text-gray-700 mb-1">
          Comment (optional)
        </label>
        <textarea
          id="rate-comment"
          value={comment}
          maxLength={500}
          rows={4}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Tell others about your experience"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-base sm:text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <p className="mt-1 text-xs text-gray-500 text-right">{comment.length}/500</p>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="min-h-[44px] px-4 rounded-lg border border-gray-300 text-sm font-medium text-gray-800 hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="min-h-[44px] px-4 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? "Saving..." : existing ? "Update rating" : "Submit rating"}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Shows "Rate" for an unreviewed completed item, or "Your rating" (editable within 7 days).
 * mine: map from useFarmerReviews; refresh: reload callback.
 */
export default function RateAction({ refModel, refId, targetLabel, mine, refresh, className = "" }) {
  const [open, setOpen] = useState(false);
  const existing = mine?.[`${refModel}:${refId}`];
  const editable = existing && Date.now() - new Date(existing.createdAt).getTime() < EDIT_WINDOW_MS;
  const title = existing ? `Your rating for ${targetLabel}` : `Rate ${targetLabel}`;

  return (
    <>
      {existing ? (
        <button
          type="button"
          disabled={!editable}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          aria-label={editable ? "Edit your rating" : "Your rating"}
          className={`min-h-[44px] px-3 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 ${editable ? "hover:bg-gray-50" : "cursor-default"} ${className}`}
        >
          <StarRating value={existing.rating} size={14} label="Your rating" />
          {editable && <Pencil className="w-3.5 h-3.5 text-gray-500" aria-hidden="true" />}
        </button>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className={`min-h-[44px] px-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 text-sm font-medium text-amber-900 hover:bg-amber-100 ${className}`}
        >
          <Star className="w-4 h-4" aria-hidden="true" />
          Rate
        </button>
      )}
      {open && (
        <RateModal
          title={title}
          existing={existing}
          refModel={refModel}
          refId={refId}
          onClose={() => setOpen(false)}
          onSaved={refresh}
        />
      )}
    </>
  );
}
