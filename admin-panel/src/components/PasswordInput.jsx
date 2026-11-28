import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const baseInput =
  "h-11 w-full rounded-lg border bg-white pr-12 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2";

export default function PasswordInput({
  id,
  label,
  hint,
  error,
  icon: Icon,
  onKeyDown,
  onKeyUp,
  onBlur,
  className = "",
  ...inputProps
}) {
  const autoId = useId();
  const inputId = id || `pw-${autoId}`;
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);

  const trackCaps = (e) => {
    if (typeof e.getModifierState === "function") setCaps(e.getModifierState("CapsLock"));
  };

  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const capsId = `${inputId}-caps`;
  const described = [hint && hintId, caps && capsId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" aria-hidden="true" />}
        <input
          {...inputProps}
          id={inputId}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          onKeyDown={(e) => {
            trackCaps(e);
            onKeyDown?.(e);
          }}
          onKeyUp={(e) => {
            trackCaps(e);
            onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setCaps(false);
            onBlur?.(e);
          }}
          className={`${baseInput} ${Icon ? "pl-10" : "pl-3"} ${
            error ? "border-red-500 focus:border-red-600 focus:ring-red-600/30" : "border-gray-300 focus:border-blue-600 focus:ring-blue-600/30"
          } ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={inputId}
          className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
      {caps && (
        <p id={capsId} className="mt-1 text-xs font-medium text-amber-700">
          Caps Lock is on.
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-gray-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
