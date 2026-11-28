/** Lightweight CSS spinner (replaces the old 61 KiB GIF). Honors prefers-reduced-motion. */
const Spinner = ({ size = 40, label = "Loading", className = "" }) => (
  <span role="status" className={`inline-flex items-center justify-center ${className || "text-blue-600"}`}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="animate-spin motion-reduce:animate-pulse"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
    <span className="sr-only">{label}</span>
  </span>
);

export default Spinner;
