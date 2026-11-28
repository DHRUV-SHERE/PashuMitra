import { useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Download, Eye, FileText, CheckCircle, XCircle } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import Modal from "../components/Modal";
import { Field, btnPrimary, btnSecondary, inputCls } from "../components/ui";
import { errMsg, fmtDate } from "../lib/utils";

const safeUrl = (u) => (typeof u === "string" && /^https?:\/\//i.test(u) ? u : null);
const first = (v) => (Array.isArray(v) ? v[0] : v) || {};

const Row = ({ label, children }) => (
  <div>
    <span className="font-medium text-gray-700">{label}: </span>
    <span className="text-gray-600">{children || "N/A"}</span>
  </div>
);

const VerificationDetailsModal = ({ isOpen, onClose, verification, onStatusChange }) => {
  const [action, setAction] = useState(null); // "approve" | "reject"
  const [viewing, setViewing] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const reasonRef = useRef(null);

  if (!verification) return null;

  const status = verification.verificationStatus;
  const name = verification.fullName || verification.storeName || verification.user?.email;
  const role = verification.user?.role;
  const docUrl = safeUrl(verification.verificationDocument?.url);
  const isPdf = docUrl ? /\.pdf(\?|$)/i.test(docUrl) : false;
  const filename = docUrl ? decodeURIComponent(docUrl.split("?")[0].split("/").pop() || "document") : "";
  const doctor = first(verification.doctor);
  const farmer = first(verification.farmer);

  const submit = async (kind) => {
    setBusy(true);
    try {
      const url = `${API_BASE_URL}/api/admin/verification/${verification._id}/${kind}`;
      const res = kind === "approve" ? await axios.put(url) : await axios.put(url, { reason: reason.trim() });
      toast.success(`${name} ${kind === "approve" ? "approved" : "rejected"}`);
      setAction(null);
      setReason("");
      onClose();
      onStatusChange?.(res.data.verification);
    } catch (err) {
      toast.error(errMsg(err, `Failed to ${kind} verification`));
    } finally {
      setBusy(false);
    }
  };

  const banner =
    status === "approved" ? (
      <div className="mb-5 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
        <CheckCircle className="h-5 w-5" aria-hidden="true" /> This request was approved{verification.updatedAt ? ` on ${fmtDate(verification.updatedAt)}` : ""}.
      </div>
    ) : status === "rejected" ? (
      <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
        <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          This request was rejected{verification.reviewedAt || verification.updatedAt ? ` on ${fmtDate(verification.reviewedAt || verification.updatedAt)}` : ""}.
          {verification.rejectionReason && <div className="mt-0.5"><span className="font-medium">Reason: </span>{verification.rejectionReason}</div>}
        </div>
      </div>
    ) : null;

  return (
    <>
      <Modal open={isOpen} onClose={onClose} size="lg" title={`Verification: ${name}`} description="Review user information and the uploaded document.">
        {banner}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 text-base font-semibold text-gray-900">Personal information</h3>
            <div className="space-y-2 text-sm">
              <Row label="Name">{name}</Row>
              <Row label="Role">{role}</Row>
              <Row label="Email">{verification.user?.email}</Row>
              <Row label="Phone">{verification.user?.phone}</Row>
            </div>
          </div>
          <div>
            <h3 className="mb-3 text-base font-semibold text-gray-900">Additional details</h3>
            <div className="space-y-2 text-sm">
              {role === "Doctor" && (
                <>
                  <Row label="License number">{verification.licenseNumber}</Row>
                  <Row label="Specialization">{doctor.specialization}</Row>
                  <Row label="Experience">{doctor.experience != null ? `${doctor.experience} years` : ""}</Row>
                </>
              )}
              {role === "MedicalStore" && (
                <>
                  <Row label="Store name">{verification.storeName}</Row>
                  <Row label="License number">{verification.licenseNumber}</Row>
                </>
              )}
              {role === "Farmer" && (
                <>
                  <Row label="Full name">{verification.fullName}</Row>
                  <Row label="Village / state">{farmer.village || farmer.state}</Row>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="mb-3 text-base font-semibold text-gray-900">Uploaded document</h3>
          {docUrl ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
                <span className="truncate text-sm text-gray-700">{filename}</span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setViewing(true)} className={btnSecondary}>
                  <Eye className="h-4 w-4" aria-hidden="true" /> View
                </button>
                <a href={docUrl} target="_blank" rel="noopener noreferrer" download className={btnSecondary}>
                  <Download className="h-4 w-4" aria-hidden="true" /> Open / download
                </a>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No document was uploaded.</p>
          )}
        </div>

        {status === "pending" && (
          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={() => setAction("approve")} className={`${btnPrimary} flex-1 py-2.5`}>
              <CheckCircle className="h-4 w-4" aria-hidden="true" /> Approve
            </button>
            <button type="button" disabled={busy} onClick={() => setAction("reject")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
              <XCircle className="h-4 w-4" aria-hidden="true" /> Reject
            </button>
          </div>
        )}
      </Modal>

      <Modal open={viewing && !!docUrl} onClose={() => setViewing(false)} size="lg" title="Uploaded document">
        <div className="flex h-[60vh] items-center justify-center bg-gray-50">
          {isPdf ? (
            <iframe src={docUrl} title="Verification document" className="h-full w-full" />
          ) : (
            <img src={docUrl} alt="Verification document" className="max-h-full max-w-full object-contain" />
          )}
        </div>
      </Modal>

      <Modal open={action === "approve"} onClose={() => !busy && setAction(null)} size="sm" title="Approve verification" description={`Approve ${name}? They will be marked as verified.`}>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => setAction(null)} disabled={busy} className={btnSecondary}>Cancel</button>
          <button type="button" onClick={() => submit("approve")} disabled={busy} className={btnPrimary}>{busy ? "Approving..." : "Approve"}</button>
        </div>
      </Modal>

      <Modal open={action === "reject"} onClose={() => !busy && setAction(null)} size="sm" title="Reject verification" description="Give a short reason for rejecting this request." initialFocusRef={reasonRef}>
        <Field id="reject-reason" label="Reason">
          <textarea id="reject-reason" ref={reasonRef} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} className={`${inputCls} resize-none`} placeholder="Reason for rejection" />
        </Field>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={() => setAction(null)} disabled={busy} className={btnSecondary}>Cancel</button>
          <button
            type="button"
            onClick={() => (reason.trim() ? submit("reject") : toast.error("Please provide a rejection reason"))}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {busy ? "Rejecting..." : "Reject"}
          </button>
        </div>
      </Modal>
    </>
  );
};

export default VerificationDetailsModal;
