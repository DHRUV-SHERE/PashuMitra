import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PasswordInput from "../components/Common/PasswordInput";
import { AuthShell, BackLink, Field, Alert, PrimaryButton } from "../components/Common/FormKit";
import { apiFetch } from "../config/api";
import Seo from "../seo/Seo";
import { pageSeo } from "../seo/routes";

const LoginPage = () => {
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const res = await apiFetch("/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: emailOrPhone, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.removeItem("token");
        if (data.token) localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("userId", data.user._id);
        const role = data.user.role.toLowerCase();
        console.log("Redirecting to: ", `/${role}/home`); // Log the redirection path
        navigate(`/${role}/home`); // Redirect after login
      } else {
        setMessage(data.message || "Invalid credentials");
      }
    } catch (err) {
      console.error("Login Error:", err);
      setMessage("Could not reach the server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Seo {...pageSeo("/login")} />
      <BackLink />
      <div className="mb-6 mt-2">
        <h1 className="text-2xl font-semibold text-gray-900">Log in to PashuMitra</h1>
        <p className="mt-1 text-sm text-gray-600">
          Access your animal healthcare dashboard.
        </p>
      </div>

      <Alert message={message}  />

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field
          label="Email or mobile number"
          name="emailOrPhone"
          value={emailOrPhone}
          onChange={(e) => setEmailOrPhone(e.target.value)}
          required
          autoComplete="username"
          placeholder="you@example.com or 9876543210"
        />
        <div>
          <PasswordInput
            label="Password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
          />
          <div className="mt-1 text-right">
            <a href="/forgot-password" className="inline-block py-2 text-sm font-medium text-blue-600 hover:underline">
              Forgot password?
            </a>
          </div>
        </div>

        <PrimaryButton type="submit" loading={loading} loadingText="Logging in...">
          Log In
        </PrimaryButton>

        <p className="pt-2 text-center text-sm text-gray-600">
          New to PashuMitra?{" "}
          <a href="/signup" className="inline-block py-2 font-medium text-blue-600 hover:underline">
            Create an account
          </a>
        </p>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
