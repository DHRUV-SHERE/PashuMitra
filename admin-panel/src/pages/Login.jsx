import { API_BASE_URL } from "../config/api";
"use client";

import { useState } from "react";
import { MotionConfig } from "framer-motion";
import { Eye, EyeOff, Shield, User, Lock } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import resources from "../resource";

export default function LoginPage({ onLogin }) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        toast.error(data.message || "Invalid credentials");
      } else {
        toast.success("Login successful!");
        onLogin(data.token);
      }
    } catch (err) {
      console.error(err);
      toast.error("Server not reachable");
    } finally {
      setIsLoading(false);
    }
  };

  const inputCls =
    "h-11 w-full rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/30 focus:outline-none";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-gray-50 flex">
        <Toaster position="bottom-right" />

        {/* Brand panel */}
        <div className="hidden lg:flex lg:w-1/2 bg-blue-700 flex-col items-center justify-center p-12 text-white">
          <img
            src={resources.Illustration.src}
            alt=""
            className="w-3/5 max-w-sm h-auto mb-8 rounded-xl"
          />
          <div className="flex items-center gap-4">
            <img
              src={resources.Logo.src}
              alt="PashuMitra logo"
              className="w-14 h-14 object-contain bg-white rounded-full p-2"
            />
            <div>
              <h1 className="text-3xl font-semibold">PashuMitra</h1>
              <p className="text-lg text-blue-100">Admin Panel</p>
            </div>
          </div>
          <p className="text-base text-blue-100 max-w-md mt-6 text-center">
            Manage and monitor veterinary services, farmers, doctors, and
            medical stores in one platform.
          </p>
        </div>

        {/* Login form */}
        <main className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md">
            <div className="lg:hidden flex items-center justify-center gap-3 mb-6">
              <img src={resources.Logo.src} alt="" className="w-10 h-10 object-contain" />
              <span className="text-xl font-semibold text-gray-900">PashuMitra</span>
            </div>
            <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-6 sm:p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold text-gray-900">Admin sign in</h2>
                <p className="text-gray-600 mt-1 text-sm">
                  Use your administrator account to continue.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5" aria-busy={isLoading}>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" aria-hidden="true" />
                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      placeholder="admin@pashumitra.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`pl-10 pr-3 ${inputCls}`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" aria-hidden="true" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`pl-10 pr-11 ${inputCls}`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2 justify-center">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true"></span>
                      <span>Signing in...</span>
                    </span>
                  ) : (
                    "Sign in"
                  )}
                </button>
              </form>
            </div>
            <p className="mt-4 text-center text-xs text-gray-600 flex items-center justify-center gap-1.5">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              Authorized administrators only
            </p>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
