"use client";

import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, User, Menu, X, LogOut } from "lucide-react";
import resources from "../../resource";
import axios from "axios";
import { API_BASE_URL } from "../../config/api";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const userId = localStorage.getItem("userId");

  const handleLogout = () => {
    setIsLoggingOut(true);
    setTimeout(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("userId");
      navigate("/");
    }, 600);
  };

  const fetchUnreadCount = async () => {
    try {
      if (!userId) return;
      const response = await axios.get(
        `${API_BASE_URL}/api/notifications/unreadCount/${userId}`
      );
      setUnreadCount(response.data.count);
    } catch (err) {
      console.error("Error fetching unread notifications:", err);
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  const isActivePath = (href) => {
    const path = location.pathname.toLowerCase().replace(/\/$/, "");
    return path === href.toLowerCase() || (href.endsWith("/home") && path === "/medicalstore");
  };

  const navItems = [
    { name: "Home", href: "/medicalstore/home" },
    { name: "Inventory", href: "/medicalstore/inventory" },
    { name: "Requests", href: "/medicalstore/requests" },
    { name: "Transfer", href: "/medicalstore/transfer" },
    { name: "Transport", href: "/medicalstore/transport" },
    { name: "Community Bank", href: "/medicalstore/communityBank" },
    { name: "Contact Us", href: "/medicalstore/contact" },
  ];

  return (
    <nav
      aria-label="Main"
      className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <h1 className="m-0">
<button type="button" onClick={() => navigate("/medicalstore/home")} className="text-lg sm:text-xl font-semibold text-blue-700 flex items-center gap-2 min-h-[44px] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <img src={resources.LogoSmall.src} alt="PashuMitra Logo" width="32" height="32" className="h-8 w-8" />
              <span className="hidden xl:inline">PashuMitra - Medical Store Portal</span>
              <span className="xl:hidden">Medical Store</span>
            </button>
</h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:block">
            <div className="ml-6 flex items-center space-x-1">
              {navItems.map((item) => {
                const isActive = isActivePath(item.href);
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.href)}
                    aria-current={isActive ? "page" : undefined}
                    className={`min-h-[44px] px-3 xl:px-4 rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-gray-700 hover:text-blue-700 hover:bg-blue-50"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right side icons */}
          <div className="hidden lg:flex items-center space-x-3">
            {/* Bell with dynamic unread count */}
            <button
              type="button"
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
              onClick={() => navigate("/medicalstore/notifications")}
              className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Bell className="h-6 w-6 text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center border-2 border-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* User Icon */}
            <button
 type="button"
 aria-label="Profile"
              onClick={() => navigate("/medicalstore/profile")}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <User className="h-6 w-6 text-gray-600" />
            </button>

            {/* Logout Button */}
            <>
              {!isLoggingOut && (
                <button
                  type="button"
                  className="flex items-center gap-2 min-h-[44px] px-4 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              )}
            </>
          </div>

          {/* Mobile menu button */}
          <div className="lg:hidden">
            <button
              type="button"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div
          id="mobile-nav"
          className={`lg:hidden bg-white border-t border-gray-200 ${isMenuOpen ? "" : "hidden"}`}
        >
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navItems.map((item) => {
              const isActive = isActivePath(item.href);
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    navigate(item.href);
                    setIsMenuOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`block w-full text-left min-h-[44px] px-4 py-3 rounded-lg text-base font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-gray-700 hover:text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {item.name}
                </button>
              );
            })}

            {/* Mobile Icons */}
            <div className="flex items-center space-x-4 px-4 py-3 border-t border-gray-200 mt-2">
              <button
 type="button"
 aria-label="Notifications"
                onClick={() => navigate("/medicalstore/notifications")}
                className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Bell className="h-6 w-6 text-gray-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center border-2 border-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              <button
 type="button"
 aria-label="Profile"
                onClick={() => navigate("/medicalstore/profile")}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <User className="h-6 w-6 text-gray-600" />
              </button>

              <button
                className="flex items-center gap-2 min-h-[44px] px-3 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}