import React, { useId, useState } from "react";
import { ArrowLeftCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import resources from "../resource";
import { apiFetch } from "../config/api";

const LoginPage = () => {
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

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
      setMessage("Server error");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 via-white to-blue-200 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg p-5 sm:p-8">
        <div className="flex items-center mb-6">
          <img
            src={resources.Logo.src}
            alt="PashuMitra logo"
            className="h-10 bg-cover"
          />
          <h1 className="text-3xl sm:text-4xl font-bold text-blue-600 ml-2">PashuMitra</h1>
        </div>
        <div className="mb-6 text-left">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Welcome back to <span className="text-blue-600">PashuMitra</span>
          </h2>
          <p className="text-gray-500 mt-1">
            Log in to access your animal healthcare dashboard
          </p>
        </div>

        <div className="flex justify-start mb-4">
          <a
            href="/"
            className="flex items-center min-h-[44px] text-blue-600 hover:underline font-medium"
          >
            <ArrowLeftCircle className="mr-1" size={18} />
            Back to Home
          </a>
        </div>

        {message && (
          <div
            role="alert"
            className={`text-sm mb-3 px-4 py-2 rounded ${
              message.toLowerCase().includes("invalid")
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {message}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            label="Email or Mobile Number"
            placeholder="you@example.com / 9876543210"
            value={emailOrPhone}
            onChange={(e) => setEmailOrPhone(e.target.value)}
          />
          <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 -mb-3 text-left">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full border rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            autoComplete="current-password"
          />

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold py-3 rounded-md transition-colors"
          >
            Log In
          </button>

          <div className="flex flex-wrap justify-between gap-x-4 text-sm mt-3">
            <a href="/forgot-password" className="text-blue-600 hover:underline inline-block py-2">
              Forgot Password?
            </a>
            <a href="/signup" className="text-blue-600 hover:underline inline-block py-2">
              Create Account
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

const Input = ({ label, placeholder, type = "text", value, onChange }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1 text-left">
        {label}
      </label>
      <input
        id={id}
        type={type}
        required
        autoComplete="username"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full border rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
    </div>
  );
};

export default LoginPage;
