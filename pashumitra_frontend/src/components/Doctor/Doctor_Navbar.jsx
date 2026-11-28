"use client";

import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Bell,
  MessageCircle,
  History,
  AlertCircle,
  User,
  Home,
  LogOut,
  Menu,
  X,
  Contact,
} from "lucide-react";
import axios from "axios";
import resources from "../../resource";
import { API_BASE_URL } from "../../config/api";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = [
    { name: "Home", icon: Home, path: "/doctor/home" },
    {
      name: "Consultations",
      icon: MessageCircle,
      path: "/doctor/consultations",
    },
    { name: "Patient History", icon: History, path: "/doctor/Patient_History" },
    { name: "Awareness", icon: AlertCircle, path: "/doctor/Awareness" },
    { name: "Contact Us", icon: Contact, path: "/doctor/Contact" },
    { name: "Profile", icon: User, path: "/doctor/Profile" },
  ];

  const handleLogout = () => {
    setIsLoggingOut(true);
    setTimeout(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("userId");
      navigate("/");
    }, 600);
  };

  // Fetch unread notifications count
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const storedId = localStorage.getItem("userId");
        if (!storedId) return;

        const res = await axios.get(
          `${API_BASE_URL}/api/notifications/unreadCount/${storedId}`
        );

        setUnreadCount(res.data.count || 0);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header
      className="bg-white shadow-sm border-b border-gray-200 w-full z-50 sticky top-0"
    >
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div
            className="flex items-center"
          >
            <h1 className="m-0">
<button type="button" onClick={() => navigate("/doctor/home")} className="text-xl font-bold text-blue-700 flex items-center gap-2 min-h-[44px]">
              <img
                src={resources.LogoSmall.src}
                alt="PashuMitra Logo"
                className="h-8 w-8" width="32" height="32"
              />
              <span className="hidden sm:inline">PashuMitra - Doctor Portal</span>
              <span className="sm:hidden">Doctor Portal</span>
            </button>
</h1>
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Main" className="hidden lg:flex space-x-1">
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                aria-current={location.pathname === item.path ? "page" : undefined}
                className={`flex items-center min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  location.pathname === item.path
                    ? "bg-blue-600 text-white"
                    : "text-gray-700 hover:text-blue-700 hover:bg-blue-50"
                }`}
              >
                <item.icon className="w-4 h-4 mr-2" />
                {item.name}
              </button>
            ))}
          </nav>

          {/* Right Section */}
          <div className="flex items-center space-x-3">
            {/* Notification Bell */}
            <button
 type="button"
 aria-label="Notifications"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
              onClick={() => navigate("/doctor/notifications")}
            >
              <Bell className="w-6 h-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-5 px-1 text-xs font-bold flex items-center justify-center bg-red-500 text-white rounded-full border-2 border-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Logout for Desktop */}
            <>
              {!isLoggingOut && (
                <button
                  className="hidden lg:flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              )}
            </>

            {/* Mobile Menu Button */}
            <button
              type="button"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <>
          {isMobileMenuOpen && (
            <nav
              aria-label="Mobile"
              className="lg:hidden bg-white border-t border-gray-200"
            >
              <div className="flex flex-col p-4 space-y-2">
                {navItems.map((item) => (
                  <button
                    key={item.name}
                    onClick={() => {
                      navigate(item.path);
                      setIsMobileMenuOpen(false);
                    }}
                    aria-current={location.pathname === item.path ? "page" : undefined}
                    className={`flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      location.pathname === item.path
                        ? "bg-blue-600 text-white"
                        : "text-gray-700 hover:text-blue-700 hover:bg-blue-50"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.name}
                  </button>
                ))}

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors mt-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </nav>
          )}
        </>
      </div>
    </header>
  );
}