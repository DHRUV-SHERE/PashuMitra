import { useId, useState } from "react";
import { ArrowLeft, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import resources from "../../resource";

export const inputBase =
  "w-full min-h-[44px] rounded-lg border bg-white px-3 py-2 text-base sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-gray-50 disabled:text-gray-500";

/** Labelled input with hint and inline validation (shown after the field is left). */
export const Field = ({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  hint,
  validate,
  placeholder,
  autoComplete,
  minLength,
  inputMode,
  maxLength,
  className = "",
}) => {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const error = touched && validate ? validate(value) : "";
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required ? (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        ) : (
          <span className="font-normal text-gray-500"> (optional)</span>
        )}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={() => setTouched(true)}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy || undefined}
        className={`${inputBase} ${error ? "border-red-500" : "border-gray-300"}`}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-gray-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1 flex items-center gap-1 text-xs text-red-700">
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
};

export const SelectField = ({
  label,
  name,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  required = false,
  className = "",
}) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required ? (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        ) : (
          <span className="font-normal text-gray-500"> (optional)</span>
        )}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className={`${inputBase} border-gray-300`}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
};

export const FormSection = ({ title, children }) => (
  <fieldset className="min-w-0 border-0 p-0">
    <legend className="mb-3 border-b border-gray-200 pb-2 text-sm font-semibold uppercase tracking-wide text-gray-700 w-full">
      {title}
    </legend>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
  </fieldset>
);

export const Alert = ({ message, tone = "error" }) =>
  message ? (
    <div
      role="alert"
      className={`mb-4 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
        tone === "success"
          ? "border-green-200 bg-green-50 text-green-800"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {tone === "success" ? (
        <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
      )}
      <span>{message}</span>
    </div>
  ) : null;

export const PrimaryButton = ({ loading, loadingText, children, ...props }) => (
  <button
    {...props}
    disabled={loading || props.disabled}
    className={`inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${
      props.className || ""
    }`}
  >
    {loading && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
    {loading ? loadingText : children}
  </button>
);

/** Centered page shell used by Login, Signup and Forgot password. */
export const AuthShell = ({ children, wide = false }) => (
  <main className="flex min-h-screen flex-col items-center bg-gray-50 px-4 py-8 sm:py-12">
    <a
      href="/"
      className="mb-6 flex min-h-[44px] items-center gap-2 rounded-md text-lg font-semibold text-blue-600"
    >
      <img
        src={resources.LogoSmall.src}
        alt=""
        width="32"
        height="32"
        className="h-8 w-8 object-contain"
      />
      PashuMitra
    </a>
    <div
      className={`w-full rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8 ${
        wide ? "max-w-3xl" : "max-w-md"
      }`}
    >
      {children}
    </div>
  </main>
);

export const BackLink = ({ href = "/", onClick, children = "Back to home" }) => {
  const cls =
    "inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-blue-600 hover:underline";
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </button>
  ) : (
    <a href={href} className={cls}>
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </a>
  );
};
