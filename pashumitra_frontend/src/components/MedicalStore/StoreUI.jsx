import { AlertTriangle } from "lucide-react";
import { StatusBadge as BaseBadge, Skeleton } from "../Dashboard";

// Shared dashboard primitives live in components/Dashboard; re-exported here for store pages.
export { PageHeader, Panel, Card, StatCard, EmptyState, DataTable, Skeleton } from "../Dashboard";

// Maps a status string to a tone: green = done/in stock, amber = pending/low,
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
    case "cancelled":
      return "gray";
    case "transferred":
    case "info":
      return "blue";
    default:
      return "gray";
  }
}

export function StatusBadge({ status, label, tone }) {
  return (
    <BaseBadge tone={tone || statusTone(status)}>
      <span className="capitalize">{label || status}</span>
    </BaseBadge>
  );
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div role="status" aria-label={label} className="space-y-3 py-2">
      <Skeleton className="h-4 w-1/3 animate-pulse" />
      <Skeleton className="h-10 w-full animate-pulse" />
      <Skeleton className="h-10 w-full animate-pulse" />
      <Skeleton className="h-10 w-full animate-pulse" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-2.5 mb-4">
      <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="text-sm flex-1">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-sm font-medium underline px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded">
          Retry
        </button>
      )}
    </div>
  );
}

const btn = "inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed";
export const primaryBtn = `${btn} bg-blue-600 text-white hover:bg-blue-700`;
export const secondaryBtn = `${btn} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
export const dangerBtn = `${btn} border border-red-200 bg-white text-red-700 hover:bg-red-50`;
// compact row-action button
export const rowBtn = "inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50";
export const inputCls = "h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

// Segmented tabs: tabs = [{key,label,count?}]
export function SegmentedTabs({ tabs, value, onChange, label = "Filter" }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={`h-7 px-3 rounded-md text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            value === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 text-xs text-gray-500">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
