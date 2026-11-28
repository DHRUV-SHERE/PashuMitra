import { useEffect, useId, useRef, useState } from "react";
import Modal from "./Modal";
import { Field, btnSecondary, inputCls } from "./ui";

/**
 * Modal asking for a text value. onSubmit(text) may be async; the dialog stays open while it runs.
 * required: blocks empty submit. submitClass: button style.
 */
export default function ReasonModal({ open, onClose, onSubmit, title, description, label = "Reason", submitLabel = "Submit", required = true, danger = false, initial = "", maxLength = 500 }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const id = useId();

  useEffect(() => {
    if (open) setText(initial);
  }, [open, initial]);

  const go = async (e) => {
    e.preventDefault();
    if (required && !text.trim()) return;
    setBusy(true);
    try {
      await onSubmit(text.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={() => !busy && onClose()} size="sm" title={title} description={description} initialFocusRef={ref}>
      <form onSubmit={go}>
        <Field id={id} label={label}>
          <textarea id={id} ref={ref} value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={maxLength} required={required} className={`${inputCls} resize-none`} />
        </Field>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={btnSecondary}>Cancel</button>
          <button
            type="submit"
            disabled={busy || (required && !text.trim())}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${danger ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`}
          >
            {busy ? "Working..." : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
