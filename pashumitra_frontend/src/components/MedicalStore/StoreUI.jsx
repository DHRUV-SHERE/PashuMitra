import { AlertTriangle, Loader2 } from "lucide-react";

const TONES = {
  green: "bg-green-50 text-green-700 border-green-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  gray: "bg-gray-50 text-gray-600 border-gray-200",
};

const ICON_TONES = {
  green: "bg-green-50 text-green-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-600",
  blue: "bg-blue-50 text-blue-600",
};

// Maps a status string to a consistent tone:
// green = done/approved/in stock, amber = pending/low stock,
// red = rejected/out of stock, blue = info (transferred etc.)
export function statusTone(status) {
  switch (String(status || "").toLowerCase()) {
    case "approved":
    case "accepted":
    case "completed":
    case "in stock":
    case "in-transit":
      return "green";
    case "pending":
    case "low stock":
      return "amber";
    case "rejected":
    case "out of stock":
      return "red";
    case "transferred":
    case "info":
      return "blue";
    default:
      return "gray";
  }
}

export function StatusBadge({ status, label, tone }) {
  const t = TONES[tone || statusTone(status)];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full border capitalize ${t}`}
    >
      {label || status}
    </span>
  );
}

export function PageContainer({ children }) {
  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {children}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div
      className={`bg-white rounded-xl border border-gray-200 p-5 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, tone = "blue", hint, onClick }) {
  const body = (
    <div className="flex items-center gap-4">
      <div
        className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${ICON_TONES[tone]}`}
      >
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-semibold text-gray-900">{value}</p>
        {hint && <p className="text-xs text-gray-500 truncate">{hint}</p>}
      </div>
    </div>
  );
  const cls =
    "bg-white rounded-xl border border-gray-200 p-5 shadow-sm block w-full text-left";
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${cls} hover:border-blue-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
      >
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 py-12 text-gray-500"
    >
      <Loader2 className="animate-spin" size={20} aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="text-center py-10 px-4">
      {Icon && (
        <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center">
          <Icon size={22} aria-hidden="true" />
        </div>
      )}
      <p className="font-medium text-gray-900">{title}</p>
      {text && <p className="text-sm text-gray-500 mt-1">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3"
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="text-sm flex-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-sm font-medium underline min-h-[44px] -my-3 px-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export const primaryBtn =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2";
export const secondaryBtn =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2";
