import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, ChevronDown, LogOut, Menu, User } from "lucide-react";

const ring =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1";

export default function TopBar({
  roleLabel,
  title,
  isDesktop,
  menuOpen,
  sidebarId,
  onOpenMenu,
  menuButtonRef,
  notificationsPath,
  profilePath,
  unreadCount,
  user,
  onLogout,
  loggingOut,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!profileOpen) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setProfileOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-30 h-14 bg-white border-b border-gray-200 flex items-center gap-2 px-3 sm:px-6">
      {!isDesktop && (
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls={sidebarId}
          className={`min-h-[44px] min-w-[44px] -ml-1 inline-flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 transition-colors duration-150 ${ring}`}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-2 text-sm min-w-0">
          <li className="hidden sm:block text-gray-500 truncate">{roleLabel}</li>
          <li className="hidden sm:block text-gray-300" aria-hidden="true">
            /
          </li>
          <li className="font-semibold text-gray-900 truncate" aria-current="page">
            {title}
          </li>
        </ol>
      </nav>

      <Link
        to={notificationsPath}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className={`relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors duration-150 ${ring}`}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[11px] font-semibold inline-flex items-center justify-center border-2 border-white box-content">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Link>

      <div className="relative" ref={wrapRef}>
        <button
          type="button"
          onClick={() => setProfileOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={profileOpen}
          aria-label="Account menu"
          className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg px-1.5 hover:bg-gray-100 transition-colors duration-150 ${ring}`}
        >
          <span
            className="h-8 w-8 rounded-full bg-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center"
            aria-hidden="true"
          >
            {user.initial}
          </span>
          <span className="hidden md:block max-w-[140px] truncate text-sm font-medium text-gray-700">
            {user.name}
          </span>
          <ChevronDown className="hidden md:block h-4 w-4 text-gray-500" aria-hidden="true" />
        </button>
        {profileOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-gray-200 bg-white shadow-lg p-1.5 z-40"
          >
            <div className="px-3 py-2 border-b border-gray-100 mb-1">
              <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
              <p className="text-xs text-gray-500">{roleLabel}</p>
            </div>
            <Link
              role="menuitem"
              to={profilePath}
              onClick={() => setProfileOpen(false)}
              className={`flex items-center gap-2 min-h-[44px] px-3 rounded-lg text-sm text-gray-700 hover:bg-gray-100 ${ring}`}
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Profile
            </Link>
            {!loggingOut && (
              <button
                role="menuitem"
                type="button"
                onClick={onLogout}
                className="flex items-center gap-2 w-full min-h-[44px] px-3 rounded-lg text-sm text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
