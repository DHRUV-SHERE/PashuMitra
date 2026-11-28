"use client";

import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, User, Menu, X, LogOut, Home, Stethoscope, Pill, Package, Store, ClipboardList, Megaphone, Users, Phone } from "lucide-react";
import resources from "../../resource";
import axios from "axios";
import { API_BASE_URL } from "../../config/api";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch notifications & unread count
  const fetchNotifications = async () => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      if (!storedUser?._id) return;

      const [countRes, notesRes] = await Promise.all([
        axios.get(
          `${API_BASE_URL}/api/notifications/unreadCount/${storedUser._id}`
        ),
        axios.get(`${API_BASE_URL}/api/notifications/${storedUser._id}`),
      ]);

      setUnreadCount(countRes.data.count || 0);
      setNotifications(notesRes.data || []);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleLogout = () => {
    setIsLoggingOut(true);
    setTimeout(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("userId");
      navigate("/");
    }, 600);
  };

  const navItems = [
    { name: "Home", href: "/farmer/home", icon: Home },
    { name: "Search Medicine", href: "/farmer/medicine-search", icon: Pill },
    { name: "Nearby Stores", href: "/farmer/nearbystore", icon: Store },
    { name: "Consult Doctor", href: "/farmer/doctor-consult", icon: Stethoscope },
    { name: "My Consultations", href: "/farmer/my-consultations", icon: ClipboardList },
    { name: "My Orders", href: "/farmer/my-orders", icon: Package },
    { name: "Awareness", href: "/farmer/awareness", icon: Megaphone },
    { name: "Community Bank", href: "/farmer/community-bank", icon: Users },
    { name: "Contact Us", href: "/farmer/contact", icon: Phone },
  ];

  const bottomItems = [
    { name: "Home", href: "/farmer/home", icon: Home },
    { name: "Doctor", href: "/farmer/doctor-consult", icon: Stethoscope },
    { name: "Medicine", href: "/farmer/medicine-search", icon: Pill },
    { name: "Orders", href: "/farmer/my-orders", icon: Package },
    { name: "Alerts", href: "/farmer/notifications", icon: Bell, badge: unreadCount },
  ];

  return (
    <>
    <nav
      aria-label="Main"
      className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <h1 className="m-0">
<button type="button" onClick={() => navigate("/farmer/home")} className="font-bold text-blue-700 flex items-center gap-2 text-base sm:text-xl min-h-[44px]">
              <img
                src={resources.LogoSmall.src}
                alt="PashuMitra Logo"
                className="h-8 w-8"
              />
              <span className="hidden sm:inline">PashuMitra - Farmer Portal</span>
              <span className="sm:hidden">Farmer Portal</span>
            </button>
</h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden xl:block">
            <div className="ml-6 flex items-center space-x-0.5">
              {navItems.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.href)}
                    className={`px-3 py-2 min-h-[44px] rounded-lg text-sm font-medium transition-colors duration-150 ${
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
          <div className="hidden xl:flex items-center space-x-3">
            <button
              type="button"
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
              onClick={() => navigate("/farmer/notifications")}
              className="relative p-2.5 min-h-[44px] min-w-[44px] rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors"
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
              onClick={() => navigate("/farmer/profile")}
              className="p-2.5 min-h-[44px] min-w-[44px] rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors"
            >
              <User className="h-6 w-6 text-gray-600" />
            </button>

            {/* Logout Button */}
            <>
              {!isLoggingOut && (
                <button
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              )}
            </>
          </div>

          {/* Mobile menu button */}
          <div className="xl:hidden">
            <button
              type="button"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="inline-flex items-center justify-center p-2.5 min-h-[44px] min-w-[44px] rounded-lg text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
            >
              {isMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div
          id="mobile-nav"
          className={`xl:hidden bg-white border-t border-gray-200 ${isMenuOpen ? "" : "hidden"}`}
        >
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    navigate(item.href);
                    setIsMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 w-full text-left px-4 py-3 min-h-[48px] rounded-lg text-base font-medium transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-gray-700 hover:text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.name}
                </button>
              );
            })}
            {/* Icons in mobile view */}
            <div className="flex items-center space-x-4 px-4 py-3 border-t border-gray-200 mt-2">
              <button
 type="button"
 aria-label="Notifications"
                onClick={() => {
                  navigate("/farmer/notifications");
                  setIsMenuOpen(false);
                }}
                className="relative p-2.5 min-h-[44px] min-w-[44px] rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors"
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
                onClick={() => {
                  navigate("/farmer/profile");
                  setIsMenuOpen(false);
                }}
                className="p-2.5 min-h-[44px] min-w-[44px] rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors"
              >
                <User className="h-6 w-6 text-gray-600" />
              </button>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
    <nav
      aria-label="Quick navigation"
      className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 grid grid-cols-5"
    >
      {bottomItems.map((item) => {
        const isActive = location.pathname === item.href;
        return (
          <button
            key={item.name}
            type="button"
            onClick={() => navigate(item.href)}
            aria-current={isActive ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-xs font-medium ${
              isActive ? "text-blue-700" : "text-gray-600"
            }`}
          >
            <item.icon className="h-5 w-5" aria-hidden="true" />
            {item.name}
            {item.badge > 0 && (
              <span className="absolute top-1.5 left-1/2 ml-2 bg-red-500 text-white text-[10px] rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                {item.badge > 9 ? "9+" : item.badge}
              </span>
            )}
            {isActive && <span className="absolute top-0 inset-x-4 h-0.5 bg-blue-600 rounded-b" />}
          </button>
        );
      })}
    </nav>
    </>
  );
}