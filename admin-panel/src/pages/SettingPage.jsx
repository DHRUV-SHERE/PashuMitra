/* global __APP_VERSION__ */
import { useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Activity, Download, KeyRound, RefreshCw, ShieldCheck, Trash2, UserPlus, UserRound } from "lucide-react";
import { API_BASE_URL } from "../config/api";
import { useConfirm } from "../lib/confirm-context";
import { downloadCsv, errMsg, fmtDate, useAsync } from "../lib/utils";
import PasswordInput from "../components/PasswordInput";
import { passwordStrength } from "../lib/passwordStrength";
import { Badge, ErrorState, Field, LoadingState, PageHeader, btnPrimary, btnSecondary, card, inputCls } from "../components/ui";

const MIN_PASSWORD = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TABS = [
  { id: "account", label: "Account", icon: UserRound },
  { id: "admins", label: "Admin accounts", icon: ShieldCheck },
  { id: "system", label: "System", icon: Activity },
];
const AUTH = `${API_BASE_URL}/api/admin/auth`;

const STRENGTH_TONE = ["", "text-red-700", "text-amber-700", "text-blue-700", "text-green-700"];
function strengthHint(pw) {
  const { level, label } = passwordStrength(pw);
  if (!level) return `At least ${MIN_PASSWORD} characters.`;
  return (
    <>
      At least {MIN_PASSWORD} characters. Strength: <span className={`font-medium ${STRENGTH_TONE[level]}`}>{label}</span>
    </>
  );
}

/* ---------------------------------- Account --------------------------------- */
function AccountTab() {
  const me = useAsync(() => axios.get(`${AUTH}/me`).then((r) => r.data.admin), []);
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setProblem("");
    if (form.next.length < MIN_PASSWORD) return setProblem(`New password must be at least ${MIN_PASSWORD} characters.`);
    if (form.next !== form.confirm) return setProblem("New password and confirmation do not match.");
    if (form.next === form.current) return setProblem("New password must be different from the current one.");
    setBusy(true);
    try {
      await axios.put(`${AUTH}/change-password`, { currentPassword: form.current, newPassword: form.next });
      toast.success("Password updated");
      setForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setProblem(errMsg(err, "Could not change password"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className={`${card} p-6`}>
        <h2 className="mb-1 text-lg font-semibold text-gray-900">Signed in as</h2>
        {me.error ? (
          <ErrorState message={me.error} onRetry={me.reload} />
        ) : me.loading ? (
          <LoadingState />
        ) : (
          <p className="text-gray-700">{me.data?.email}</p>
        )}
      </section>

      <form onSubmit={submit} className={`${card} max-w-xl space-y-4 p-6`} aria-labelledby="pw-title" aria-describedby={problem ? "pw-problem" : undefined}>
        <h2 id="pw-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <KeyRound className="h-5 w-5 text-blue-600" aria-hidden="true" /> Change password
        </h2>
        <PasswordInput id="pw-current" label="Current password" autoComplete="current-password" value={form.current} onChange={set("current")} required />
        <PasswordInput id="pw-new" label="New password" autoComplete="new-password" value={form.next} onChange={set("next")} required hint={strengthHint(form.next)} />
        <PasswordInput
          id="pw-confirm"
          label="Confirm new password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set("confirm")}
          required
          error={form.confirm && form.next !== form.confirm ? "Passwords do not match." : undefined}
          hint={form.confirm && form.next === form.confirm ? "Passwords match." : undefined}
        />
        {problem && (
          <p id="pw-problem" role="alert" className="text-sm text-red-700">
            {problem}
          </p>
        )}
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "Updating..." : "Update password"}
        </button>
      </form>
    </div>
  );
}

/* ------------------------------- Admin accounts ------------------------------ */
function AdminsTab() {
  const confirm = useConfirm();
  const me = useAsync(() => axios.get(`${AUTH}/me`).then((r) => r.data.admin), []);
  const list = useAsync(() => axios.get(`${AUTH}/list`).then((r) => r.data.admins || []), []);
  const [form, setForm] = useState({ email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const emailRef = useRef(null);

  const admins = list.data || [];
  const myEmail = (me.data?.email || "").toLowerCase();

  const create = async (e) => {
    e.preventDefault();
    setProblem("");
    const email = form.email.trim();
    if (!EMAIL_RE.test(email)) return setProblem("Enter a valid email address.");
    if (form.password.length < MIN_PASSWORD) return setProblem(`Password must be at least ${MIN_PASSWORD} characters.`);
    if (form.password !== form.confirm) return setProblem("Password and confirmation do not match.");
    setBusy(true);
    try {
      const res = await axios.post(`${AUTH}/create`, { email, password: form.password });
      toast.success(res.data?.message || "Admin created");
      setForm({ email: "", password: "", confirm: "" });
      list.reload();
      emailRef.current?.focus();
    } catch (err) {
      setProblem(errMsg(err, "Could not create admin"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (a) => {
    const ok = await confirm({
      title: "Remove admin?",
      message: `${a.email} will lose access to the admin panel immediately.`,
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await axios.delete(`${AUTH}/remove`, { data: { email: a.email } });
      toast.success(res.data?.message || "Admin removed");
      list.reload();
    } catch (err) {
      toast.error(errMsg(err, "Could not remove admin"));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className={card} aria-labelledby="admins-title">
        <div className="border-b border-gray-200 p-5">
          <h2 id="admins-title" className="text-lg font-semibold text-gray-900">
            Administrators
          </h2>
        </div>
        {list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : list.loading && !list.data ? (
          <LoadingState />
        ) : (
          <ul className="divide-y divide-gray-100">
            {admins.map((a) => {
              const isMe = a.email.toLowerCase() === myEmail;
              const last = admins.length <= 1;
              return (
                <li key={a._id || a.email} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-gray-800">{a.email}</span>
                    {isMe && <Badge tone="blue">You</Badge>}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(a)}
                    disabled={isMe || last}
                    title={isMe ? "You cannot remove your own account" : last ? "The last admin cannot be removed" : undefined}
                    aria-label={`Remove ${a.email}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <form onSubmit={create} className={`${card} space-y-4 self-start p-6`} aria-labelledby="add-admin-title" aria-describedby={problem ? "admin-problem" : undefined}>
        <h2 id="add-admin-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <UserPlus className="h-5 w-5 text-blue-600" aria-hidden="true" /> Add admin
        </h2>
        <Field id="new-admin-email" label="Email">
          <input id="new-admin-email" ref={emailRef} type="email" autoComplete="off" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputCls} required />
        </Field>
        <PasswordInput id="new-admin-password" label="Temporary password" autoComplete="new-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required hint={strengthHint(form.password)} />
        <PasswordInput
          id="new-admin-confirm"
          label="Confirm password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
          required
          error={form.confirm && form.password !== form.confirm ? "Passwords do not match." : undefined}
          hint={form.confirm && form.password === form.confirm ? "Passwords match." : "Ask them to change the password after signing in."}
        />
        {problem && (
          <p id="admin-problem" role="alert" className="text-sm text-red-700">
            {problem}
          </p>
        )}
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "Creating..." : "Create admin"}
        </button>
      </form>
    </div>
  );
}

/* ----------------------------------- System ---------------------------------- */
const probe = async (path) => {
  const started = performance.now();
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, ms: Math.round(performance.now() - started), body };
  } catch {
    return { ok: false, ms: null, body: {} };
  }
};

const EXPORTS = [
  { role: "Farmer", label: "Farmers", profile: "farmerProfile", name: (p) => p.fullName },
  { role: "Doctor", label: "Doctors", profile: "doctorProfile", name: (p) => p.fullName },
  { role: "MedicalStore", label: "Medical stores", profile: "storeProfile", name: (p) => p.storeName },
];

function SystemTab() {
  const status = useAsync(async () => {
    const [health, db, stats] = await Promise.all([
      probe("/api/health"),
      probe("/api/keepalive"),
      axios.get(`${API_BASE_URL}/api/admin/stats`).then((r) => r.data).catch(() => null),
    ]);
    return { health, db, stats, checkedAt: new Date() };
  }, []);
  const [exporting, setExporting] = useState(null);

  const exportUsers = async (x) => {
    setExporting(x.role);
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/users/${x.role}`);
      const rows = Array.isArray(data) ? data : [];
      downloadCsv(`${x.label.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`, [
        { label: "Name", value: (u) => x.name(u[x.profile] || {}) || u.email },
        { label: "Email", value: (u) => u.email },
        { label: "Phone", value: (u) => u.phone },
        { label: "Verification", value: (u) => u.verificationStatus },
        { label: "Joined", value: (u) => fmtDate(u.createdAt) },
      ], rows);
      toast.success(`Exported ${rows.length} ${x.label.toLowerCase()}`);
    } catch (err) {
      toast.error(errMsg(err, "Export failed"));
    } finally {
      setExporting(null);
    }
  };

  const d = status.data;
  const Row = ({ label, children }) => (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="text-sm font-medium text-gray-900">{children}</dd>
    </div>
  );
  const apiHost = (() => {
    try {
      return new URL(API_BASE_URL).host;
    } catch {
      return API_BASE_URL;
    }
  })();

  return (
    <div className="space-y-6">
      <section className={card} aria-labelledby="sys-title">
        <div className="flex items-center justify-between border-b border-gray-200 p-5">
          <h2 id="sys-title" className="text-lg font-semibold text-gray-900">
            Service status
          </h2>
          <button type="button" onClick={status.reload} disabled={status.loading} className={btnSecondary}>
            <RefreshCw className={`h-4 w-4 ${status.loading ? "animate-spin" : ""}`} aria-hidden="true" /> Re-check
          </button>
        </div>
        {status.error ? (
          <ErrorState message={status.error} onRetry={status.reload} />
        ) : !d ? (
          <LoadingState label="Checking services..." />
        ) : (
          <dl className="divide-y divide-gray-100 px-5">
            <Row label="Backend API">
              {d.health.ok ? <Badge tone="green">Online{d.health.ms != null ? ` (${d.health.ms} ms)` : ""}</Badge> : <Badge tone="red">Unreachable</Badge>}
            </Row>
            <Row label="Database">
              {d.db.ok ? <Badge tone="green">Connected</Badge> : d.health.ok ? <Badge tone="red">Down</Badge> : <Badge tone="gray">Unknown</Badge>}
            </Row>
            <Row label="Farmers">{d.stats?.totalFarmers ?? "-"}</Row>
            <Row label="Doctors">{d.stats?.totalDoctors ?? "-"}</Row>
            <Row label="Medical stores">{d.stats?.totalStores ?? "-"}</Row>
            <Row label="Pending verifications">{d.stats?.pendingVerifications ?? "-"}</Row>
            <Row label="API server">{apiHost}</Row>
            <Row label="Panel version">{__APP_VERSION__}</Row>
            <Row label="Environment">{import.meta.env.MODE}</Row>
            <Row label="Last checked">{d.checkedAt.toLocaleTimeString()}</Row>
          </dl>
        )}
      </section>

      <section className={`${card} p-6`} aria-labelledby="export-title">
        <h2 id="export-title" className="mb-1 text-lg font-semibold text-gray-900">
          Export users
        </h2>
        <p className="mb-4 text-sm text-gray-600">Download the current user lists as CSV files (name, email, phone, verification status, join date).</p>
        <div className="flex flex-wrap gap-3">
          {EXPORTS.map((x) => (
            <button key={x.role} type="button" onClick={() => exportUsers(x)} disabled={!!exporting} className={btnSecondary}>
              <Download className="h-4 w-4" aria-hidden="true" /> {exporting === x.role ? "Exporting..." : x.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------ Page ----------------------------------- */
const SettingsPage = () => {
  const [tab, setTab] = useState("account");
  const tabRefs = useRef({});

  const onKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = null;
    if (e.key === "ArrowRight") next = TABS[(i + 1) % TABS.length];
    else if (e.key === "ArrowLeft") next = TABS[(i - 1 + TABS.length) % TABS.length];
    if (next) {
      e.preventDefault();
      setTab(next.id);
      tabRefs.current[next.id]?.focus();
    }
  };

  return (
    <div>
      <PageHeader title="Settings" description="Your account, administrator access and system status." />

      <div role="tablist" aria-label="Settings sections" onKeyDown={onKeyDown} className="mb-6 flex gap-1 overflow-x-auto border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => (tabRefs.current[t.id] = el)}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium ${
              tab === t.id ? "border-blue-600 text-blue-700" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <t.icon className="h-4 w-4" aria-hidden="true" /> {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "account" && <AccountTab />}
        {tab === "admins" && <AdminsTab />}
        {tab === "system" && <SystemTab />}
      </div>
    </div>
  );
};

export default SettingsPage;
