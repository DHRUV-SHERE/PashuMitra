import { useId, useState } from "react";
import { Eye, EyeOff, AlertCircle, TriangleAlert } from "lucide-react";
import { inputBase } from "./FormKit";
import { passwordStrength } from "./formRules";

const STRENGTH_STYLE = {
  1: { bar: "bg-red-500", text: "text-red-700" },
  2: { bar: "bg-amber-500", text: "text-amber-800" },
  3: { bar: "bg-green-600", text: "text-green-800" },
};

/**
 * Accessible password field with show/hide toggle, optional Caps Lock warning,
 * optional strength hint and inline validation (shown after blur).
 * Forwards remaining props (name, autoComplete, minLength, placeholder, ...) to the input.
 */
const PasswordInput = ({
  label = "Password",
  id: idProp,
  value,
  onChange,
  required = false,
  hint,
  error: errorProp,
  validate,
  showStrength = false,
  capsLockWarning = true,
  className = "",
  onBlur,
  onKeyUp,
  onKeyDown,
  "aria-describedby": ariaDescribedBy,
  ...rest
}) => {
  const autoId = useId();
  const id = idProp || autoId;
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);
  const [caps, setCaps] = useState(false);

  const error = errorProp || (touched && validate ? validate(value) : "");
  const strength = showStrength ? passwordStrength(value) : null;
  const describedBy =
    [
      ariaDescribedBy,
      hint && !error && `${id}-hint`,
      error && `${id}-err`,
      caps && capsLockWarning && `${id}-caps`,
      strength?.level && `${id}-strength`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const trackCaps = (e) => {
    if (capsLockWarning && typeof e.getModifierState === "function") {
      setCaps(e.getModifierState("CapsLock"));
    }
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      <div className="relative">
        <input
          {...rest}
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          required={required}
          onBlur={(e) => {
            setTouched(true);
            setCaps(false);
            onBlur?.(e);
          }}
          onKeyUp={(e) => {
            trackCaps(e);
            onKeyUp?.(e);
          }}
          onKeyDown={(e) => {
            trackCaps(e);
            onKeyDown?.(e);
          }}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`${inputBase} pr-12 ${error ? "border-red-500" : "border-gray-300"}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          onMouseDown={(e) => e.preventDefault()}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute right-0 top-0 flex h-full min-h-[44px] w-11 items-center justify-center rounded-r-lg text-gray-600 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
        >
          {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>

      {caps && capsLockWarning && (
        <p id={`${id}-caps`} className="mt-1 flex items-center gap-1 text-xs text-amber-800">
          <TriangleAlert size={14} aria-hidden="true" />
          Caps Lock is on
        </p>
      )}
      {strength?.level > 0 && (
        <div id={`${id}-strength`} className="mt-2">
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-1 flex-1 rounded-full ${
                  n <= strength.level ? STRENGTH_STYLE[strength.level].bar : "bg-gray-200"
                }`}
              />
            ))}
          </div>
          <p className={`mt-1 text-xs ${STRENGTH_STYLE[strength.level].text}`}>
            Password strength: {strength.label}
          </p>
        </div>
      )}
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

export default PasswordInput;
