import { useState } from "react";
import toast from "react-hot-toast";
import { KeyRound, UserX } from "lucide-react";
import { api, clearAuth } from "../../config/api";
import { Panel } from "./ui";

const inputCls =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600 sm:text-sm min-h-[44px]";

/** Change password + deactivate account. Works for every role (uses /api/users/* endpoints). */
export default function AccountSettingsPanel() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [deactPassword, setDeactPassword] = useState("");
  const [deactivating, setDeactivating] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const changePassword = async (e) => {
    e.preventDefault();
    if (form.newPassword.length < 8) return toast.error("New password must be at least 8 characters.");
    if (form.newPassword !== form.confirm) return toast.error("New passwords do not match.");
    if (form.newPassword === form.currentPassword) return toast.error("New password must be different.");
    setSaving(true);
    try {
      await api.post("/api/users/change-password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success("Password updated.");
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not change password.");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (e) => {
    e.preventDefault();
    if (!deactPassword) return toast.error("Enter your password to confirm.");
    setDeactivating(true);
    try {
      await api.post("/api/users/deactivate-account", { password: deactPassword });
      toast.success("Account deactivated.");
      clearAuth();
      window.location.assign("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not deactivate account.");
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="space-y-4">
      <Panel title="Change password" description="Use at least 8 characters.">
        <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-3" noValidate>
          <div>
            <label htmlFor="acc-current" className="mb-1 block text-sm font-medium text-gray-700">Current password</label>
            <input id="acc-current" type="password" autoComplete="current-password" className={inputCls} value={form.currentPassword} onChange={set("currentPassword")} required />
          </div>
          <div>
            <label htmlFor="acc-new" className="mb-1 block text-sm font-medium text-gray-700">New password</label>
            <input id="acc-new" type="password" autoComplete="new-password" minLength={8} className={inputCls} value={form.newPassword} onChange={set("newPassword")} required />
          </div>
          <div>
            <label htmlFor="acc-confirm" className="mb-1 block text-sm font-medium text-gray-700">Confirm new password</label>
            <input id="acc-confirm" type="password" autoComplete="new-password" className={inputCls} value={form.confirm} onChange={set("confirm")} required />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
              <KeyRound size={16} aria-hidden="true" />
              {saving ? "Saving..." : "Update password"}
            </button>
          </div>
        </form>
      </Panel>

      <Panel title="Deactivate account" description="You will be signed out and will not be able to log in again. Contact the admin to restore access.">
        {!showDeactivate ? (
          <button type="button" onClick={() => setShowDeactivate(true)} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-red-200 px-4 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">
            <UserX size={16} aria-hidden="true" />
            Deactivate my account
          </button>
        ) : (
          <form onSubmit={deactivate} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="sm:w-72">
              <label htmlFor="acc-deact" className="mb-1 block text-sm font-medium text-gray-700">Confirm with your password</label>
              <input id="acc-deact" type="password" autoComplete="current-password" className={inputCls} value={deactPassword} onChange={(e) => setDeactPassword(e.target.value)} required />
            </div>
            <button type="submit" disabled={deactivating} className="min-h-[44px] rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2">
              {deactivating ? "Deactivating..." : "Yes, deactivate"}
            </button>
            <button type="button" onClick={() => { setShowDeactivate(false); setDeactPassword(""); }} className="min-h-[44px] rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
          </form>
        )}
      </Panel>
    </div>
  );
}
