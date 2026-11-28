import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { btnSecondary, btnDanger } from "./animalUtils";

/** Accessible modal: Escape closes, focus moves in, backdrop click closes. */
export function Modal({ title, onClose, children, wide = false, labelledBy = "modal-title" }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const first = ref.current?.querySelector("input, select, textarea, button:not([data-close])");
    first?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`w-full ${wide ? "sm:max-w-2xl" : "sm:max-w-md"} bg-white rounded-t-2xl sm:rounded-xl shadow-lg max-h-[92dvh] overflow-y-auto`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-white px-4 sm:px-5 pt-4 pb-3 border-b border-gray-200">
          <h3 id={labelledBy} className="text-base font-semibold text-gray-900">{title}</h3>
          <button type="button" data-close onClick={onClose} aria-label="Close" className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = "Delete", busy, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} labelledBy="confirm-title">
      <p className="text-sm text-gray-700">{message}</p>
      <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button type="button" onClick={onClose} className={btnSecondary}>Keep it</button>
        <button type="button" disabled={busy} onClick={onConfirm} className={btnDanger}>
          {busy ? "Please wait..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Field({ id, label, hint, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-800 mb-1">
        {label}
        {required && <span className="text-red-600" aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
