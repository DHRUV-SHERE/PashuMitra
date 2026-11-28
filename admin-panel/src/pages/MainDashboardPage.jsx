import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LogOut,
  LayoutDashboard,
  Users,
  Tractor,
  Stethoscope,
  ListOrdered,
  Store,
  Shield,
  Bell,
  Settings,
  Menu,
  ChevronDown,
  ChevronRight,
  BadgeCheck,
  ShieldAlert,
  MessageSquare,
} from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../config/api";
import resources from "../resource";

const isDesktop = () => typeof window === "undefined" || window.innerWidth >= 1024;

const topItems = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/dashboard" },
  { icon: Shield, label: "Verifications", to: "/verifications" },
  { icon: Bell, label: "Notifications", to: "/notifications" },
  { icon: BadgeCheck, label: "Medicine Verifications", to: "/medicine-verifications" },
  { icon: ListOrdered, label: "Orders", to: "/orders" },
  { icon: ShieldAlert, label: "Moderation", to: "/moderation" },
  { icon: MessageSquare, label: "Messages", to: "/messages", badge: true },
  { icon: Settings, label: "Settings", to: "/settings" },
];

const userItems = [
  { icon: Tractor, label: "Farmers", to: "/users/farmers" },
  { icon: Stethoscope, label: "Doctors", to: "/users/doctors" },
  { icon: Store, label: "Medical Stores", to: "/users/stores" },
];

const linkCls = ({ isActive }) =>
  `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors border ${
    isActive ? "bg-blue-50 text-blue-700 border-blue-200" : "text-gray-700 hover:bg-gray-100 border-transparent"
  }`;

const AdminDashboard = ({ onLogout }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(isDesktop);
  const [usersOpen, setUsersOpen] = useState(() => location.pathname.startsWith("/users"));

  const [openMsgs, setOpenMsgs] = useState(0);
  // Open contact-message count for the sidebar badge (refreshed on navigation)
  useEffect(() => {
    let alive = true;
    axios
      .get(`${API_BASE_URL}/api/admin/queries`, { params: { status: "pending", limit: 1 } })
      .then((r) => alive && setOpenMsgs(Number(r.data?.total) || 0))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [location.pathname]);

  // Close the drawer after navigating on small screens; reset scroll
  useEffect(() => {
    if (!isDesktop()) setSidebarOpen(false);
    document.getElementById("main-content")?.scrollTo?.(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname.startsWith("/users")) setUsersOpen(true);
  }, [location.pathname]);

  return (
    <div className="flex h-screen bg-gray-50">
      {sidebarOpen && (
        <aside
          className="fixed left-0 top-0 z-50 h-full w-72 max-w-[85vw] shrink-0 border-r border-gray-200 bg-white lg:relative"
          aria-label="Sidebar"
        >
          <div className="flex h-full flex-col overflow-y-auto">
            <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">
              <img src={resources.Logo.src} alt="PashuMitra logo" width="40" height="40" className="h-10 w-10 object-contain" />
              <div>
                <h2 className="font-semibold text-gray-900">PashuMitra</h2>
                <p className="text-sm text-gray-500">Admin Panel</p>
              </div>
            </div>

            <nav className="flex-1 p-3" aria-label="Main navigation">
              <ul className="space-y-1">
                <li>
                  <NavLink to={topItems[0].to} className={linkCls}>
                    <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                    <span className="font-medium">Dashboard</span>
                  </NavLink>
                </li>
                <li>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left text-gray-700 transition-colors hover:bg-gray-100"
                    aria-expanded={usersOpen}
                    aria-controls="users-submenu"
                    onClick={() => setUsersOpen((v) => !v)}
                  >
                    <Users className="h-5 w-5" aria-hidden="true" />
                    <span className="flex-1 font-medium">Users</span>
                    {usersOpen ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                  {usersOpen && (
                    <ul id="users-submenu" className="mt-1 space-y-1">
                      {userItems.map((it) => (
                        <li key={it.to}>
                          <NavLink to={it.to} className={(s) => `${linkCls(s)} pl-8 !py-2`}>
                            <it.icon className="h-4 w-4" aria-hidden="true" />
                            <span className="text-sm font-medium">{it.label}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
                {topItems.slice(1).map((it) => (
                  <li key={it.to}>
                    <NavLink to={it.to} className={linkCls}>
                      <it.icon className="h-5 w-5" aria-hidden="true" />
                      <span className="flex-1 font-medium">{it.label}</span>
                      {it.badge && openMsgs > 0 && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          {openMsgs}<span className="sr-only"> open</span>
                        </span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </aside>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="border-b border-gray-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="rounded-lg p-2 transition-colors hover:bg-gray-100"
                aria-label="Toggle navigation menu"
                aria-expanded={sidebarOpen}
              >
                <Menu className="h-5 w-5 text-gray-600" aria-hidden="true" />
              </button>
              <span className="hidden font-semibold text-gray-900 sm:inline">PashuMitra Admin</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 hover:text-red-900"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {sidebarOpen && (
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  );
};

export default AdminDashboard;
