import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import useUnreadCount, { getStoredUser } from "./useUnreadCount";

const STORAGE_KEY = "pm_sidebar_collapsed";
const SIDEBAR_ID = "dashboard-sidebar";
const DESKTOP_QUERY = "(min-width: 1024px)";

function useIsDesktop() {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(DESKTOP_QUERY).matches : true
  );
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return matches;
}

function readCollapsed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

const norm = (p) => p.toLowerCase().replace(/\/+$/, "");

/**
 * config: {
 *   roleLabel, homePath, notificationsPath, profilePath,
 *   nav: [{ label, to, icon, group?, badge? }],
 *   bottomNav?: [{ label, to, icon, badge? }]   // phone tab bar (hidden on lg+)
 *   fullBleedPaths?: string[]                   // pages that own the whole content area (chat views)
 * }
 */
export default function DashboardShell({ config, children }) {
  const { roleLabel, homePath, notificationsPath, profilePath, nav, bottomNav, fullBleedPaths = [] } = config;
  const location = useLocation();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const unreadCount = useUnreadCount();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuButtonRef = useRef(null);
  const closeRef = useRef(null);
  const wasOpen = useRef(false);

  const stored = getStoredUser();
  const name = stored?.name || stored?.fullName || stored?.storeName || stored?.email || "Account";
  const user = { name, initial: (String(name).trim()[0] || "A").toUpperCase() };

  const path = norm(location.pathname);
  const current =
    nav.find((i) => norm(i.to) === path) ||
    (path === norm(homePath.replace(/\/home$/, "")) ? nav[0] : null);
  const title = current?.label || roleLabel;
  const fullBleed = fullBleedPaths.some((p) => norm(p) === path);

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });

  // close drawer on navigation
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isDesktop) setDrawerOpen(false);
  }, [isDesktop]);

  // Escape, focus management, scroll lock while drawer is open
  useEffect(() => {
    if (!drawerOpen) {
      if (wasOpen.current) menuButtonRef.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const handleLogout = useCallback(() => {
    setLoggingOut(true);
    setTimeout(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("userId");
      navigate("/");
    }, 600);
  }, [navigate]);

  const rail = collapsed && isDesktop;

  // Safety net so legacy pages using min-h-screen / h-screen fit under the 56px top bar.
  const legacy = fullBleed
    ? bottomNav
      ? "[&_.min-h-screen]:min-h-0 [&_.h-screen]:h-[calc(100dvh-7.5rem)] lg:[&_.h-screen]:h-[calc(100dvh-3.5rem)]"
      : "[&_.min-h-screen]:min-h-0 [&_.h-screen]:h-[calc(100dvh-3.5rem)]"
    : "[&_.min-h-screen]:min-h-0";
  const mainPad = fullBleed
    ? bottomNav
      ? "p-0 pb-16 lg:pb-0"
      : "p-0"
    : bottomNav
      ? "p-4 sm:p-6 pb-24 lg:pb-6"
      : "p-4 sm:p-6";

  return (
    <div className="min-h-screen bg-gray-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-blue-700 focus:shadow-lg focus:ring-2 focus:ring-blue-500"
      >
        Skip to content
      </a>
      <Sidebar
        id={SIDEBAR_ID}
        roleLabel={roleLabel}
        homePath={homePath}
        nav={nav}
        collapsed={collapsed}
        isDesktop={isDesktop}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onToggleCollapsed={toggleCollapsed}
        user={user}
        unreadCount={unreadCount}
        onLogout={handleLogout}
        loggingOut={loggingOut}
        closeRef={closeRef}
      />
      <div
        className={`transition-[padding] duration-150 motion-reduce:transition-none ${
          rail ? "lg:pl-[72px]" : "lg:pl-64"
        }`}
      >
        <TopBar
          roleLabel={roleLabel}
          title={title}
          isDesktop={isDesktop}
          menuOpen={drawerOpen}
          sidebarId={SIDEBAR_ID}
          onOpenMenu={() => setDrawerOpen(true)}
          menuButtonRef={menuButtonRef}
          notificationsPath={notificationsPath}
          profilePath={profilePath}
          unreadCount={unreadCount}
          user={user}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
        <main
          id="main-content"
          tabIndex={-1}
          style={{ minHeight: "calc(100dvh - 3.5rem)" }}
          className={`w-full bg-gray-50 focus:outline-none ${mainPad} ${legacy}`}
        >
          {children}
        </main>
      </div>

      {bottomNav && (
        <nav
          aria-label="Quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200 grid"
          style={{ gridTemplateColumns: `repeat(${bottomNav.length}, minmax(0, 1fr))` }}
        >
          {bottomNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                    isActive ? "text-blue-700" : "text-gray-600"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {item.label}
                    {item.badge && unreadCount > 0 && (
                      <span className="absolute top-1.5 left-1/2 ml-2 bg-red-500 text-white text-[10px] rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute top-0 inset-x-4 h-0.5 bg-blue-600 rounded-b" aria-hidden="true" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
}
