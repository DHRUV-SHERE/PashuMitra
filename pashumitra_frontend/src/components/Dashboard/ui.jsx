import { Link } from "react-router-dom";

/**
 * Reusable dashboard building blocks.
 * Cards: bg-white rounded-xl border border-gray-200 shadow-sm.
 * Pages render directly inside the shell's padded, full-width <main>; do not add a max-w container.
 */

export function PageHeader({ title, description, actions, breadcrumbs }) {
  return (
    <div className="mb-6">
      {breadcrumbs?.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-2">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-gray-500">
            {breadcrumbs.map((b, i) => (
              <li key={`${b.label}-${i}`} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true">/</span>}
                {b.to ? (
                  <Link to={b.to} className="hover:text-gray-900 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-gray-700" aria-current="page">{b.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, description, actions, children, className = "", padded = true }) {
  return (
    <section className={`bg-white rounded-xl border border-gray-200 shadow-sm ${className}`}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-4 border-b border-gray-200">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-gray-600">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className={padded ? "p-4 sm:p-5" : ""}>{children}</div>
    </section>
  );
}

export const Card = Panel;

const toneClasses = {
  blue: "bg-blue-50 text-blue-700",
  green: "bg-green-50 text-green-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
  gray: "bg-gray-100 text-gray-700",
};

export function StatCard({ label, value, icon: Icon, tone = "blue", hint, to }) {
  const body = (
    <div className="flex items-center gap-4">
      {Icon && (
        <span className={`h-11 w-11 shrink-0 rounded-lg inline-flex items-center justify-center ${toneClasses[tone] || toneClasses.blue}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-gray-600 truncate">{label}</p>
        <p className="text-2xl font-semibold text-gray-900 leading-tight">{value}</p>
        {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
      </div>
    </div>
  );
  const base = "block bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5";
  return to ? (
    <Link
      to={to}
      className={`${base} hover:border-gray-300 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
    >
      {body}
    </Link>
  ) : (
    <div className={base}>{body}</div>
  );
}

const badgeTones = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  blue: "bg-blue-100 text-blue-800",
  gray: "bg-gray-100 text-gray-700",
};

export function StatusBadge({ tone = "gray", children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone] || badgeTones.gray}`}>
      {children}
    </span>
  );
}

/** Horizontal-scroll wrapper. Put a normal <table className="w-full text-sm"> inside. */
export function DataTable({ children, caption, className = "" }) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm text-left">
          {caption && <caption className="sr-only">{caption}</caption>}
          {children}
        </table>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12">
      {Icon && (
        <span className="mb-3 h-12 w-12 rounded-full bg-gray-100 text-gray-500 inline-flex items-center justify-center">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-gray-600">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }) {
  return <div aria-hidden="true" className={`rounded bg-gray-200 ${className}`} />;
}
