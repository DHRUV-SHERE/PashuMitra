import { useState } from "react";
import { validators } from "../components/Common/formRules";
import { CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AuthShell, BackLink, Field, Alert, PrimaryButton } from "../components/Common/FormKit";
import PasswordInput from "../components/Common/PasswordInput";
import { apiFetch } from "../config/api";
import Seo from "../seo/Seo";
import { pageSeo } from "../seo/routes";

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await apiFetch("/api/users/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      // Check if response is OK first
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      // Try to parse JSON
      let data;
      try {
        data = await res.json();
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        throw new Error('Invalid response from server');
      }

      setMessage(data.message || "Verification code sent to your email");
      
      // Only proceed to next step if we got a successful response
      if (res.status === 200) {
        setStep(2);
      }

    } catch (err) {
      console.error("Error:", err);
      setMessage(err.message || "Failed to send verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async (e) => {
  e.preventDefault();
  
  // Validation
  if (newPassword !== confirmPassword) {
    setMessage("Passwords do not match");
    return;
  }

  if (newPassword.length < 8) {
    setMessage("Password must be at least 8 characters long");
    return;
  }

  if (code.length !== 6) {
    setMessage("Please enter a valid 6-digit code");
    return;
  }

  setLoading(true);
  setMessage("");

  try {
        const res = await apiFetch("/api/users/reset-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, code, newPassword }),
    });

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    let data;
    try {
      data = await res.json();
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      throw new Error('Invalid response from server');
    }

    if (res.status === 200) {
      setStep(3);
      setMessage("Password updated successfully!");
    } else {
      setMessage(data.message || "Failed to reset password");
    }
  } catch (err) {
    console.error("Error:", err);
    setMessage(err.message || "Server error. Please try again.");
  } finally {
    setLoading(false);
  }
};

  const resendCode = async () => {
    setLoading(true);
    setMessage("");
    
    try {
      const res = await apiFetch("/api/users/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      let data;
      try {
        data = await res.json();
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        throw new Error('Invalid response from server');
      }

      setMessage(data.message || "New verification code sent to your email");
    } catch (err) {
      console.error("Error:", err);
      setMessage(err.message || "Failed to resend code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const titles = {
    1: ["Reset your password", "Enter your email and we will send you a 6-digit verification code."],
    2: ["Enter verification code", "Check your email for the code, then choose a new password."],
    3: ["Password updated", "You can now log in with your new password."],
  };
  const isSuccess = /successfully|sent/i.test(message);

  return (
    <AuthShell>
      <Seo {...pageSeo("/forgot-password")} />
      <BackLink onClick={() => navigate(-1)}>Back</BackLink>
      <div className="mb-6 mt-2">
        <p className="mb-1 text-xs font-medium text-gray-600">Step {step} of 3</p>
        <h1 className="text-2xl font-semibold text-gray-900">{titles[step][0]}</h1>
        <p className="mt-1 text-sm text-gray-600">{titles[step][1]}</p>
      </div>

      <Alert message={message} tone={isSuccess ? "success" : "error"} />

      {step === 1 && (
        <form className="space-y-4" onSubmit={handleEmailSubmit}>
          <Field
            label="Email address"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
            validate={validators.email}
          />
          <PrimaryButton type="submit" loading={loading} loadingText="Sending...">
            Send Verification Code
          </PrimaryButton>
        </form>
      )}

      {step === 2 && (
        <form className="space-y-4" onSubmit={handleCodeSubmit}>
          <div>
            <Field
              label="Verification code"
              name="code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6-digit code"
            />
            <button
              type="button"
              onClick={resendCode}
              disabled={loading}
              className="min-h-[44px] text-sm font-medium text-blue-600 hover:underline disabled:opacity-50"
            >
              Resend code
            </button>
          </div>
          <PasswordInput
            label="New password"
            name="newPassword"
            showStrength
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            hint="At least 8 characters"
            validate={validators.password}
          />
          <PasswordInput
            label="Confirm password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            validate={(v) => (v && v !== newPassword ? "Passwords do not match" : "")}
          />
          <PrimaryButton type="submit" loading={loading} loadingText="Updating...">
            Reset Password
          </PrimaryButton>
        </form>
      )}

      {step === 3 && (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto text-green-600" size={48} aria-hidden="true" />
          <PrimaryButton type="button" onClick={() => navigate("/login")}>
            Go to Login
          </PrimaryButton>
        </div>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
