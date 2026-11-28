import { NavLink } from "react-router-dom";
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import resources from "../../resource";

const ring =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1";

function groupNav(nav) {
  const groups = [];
  nav.forEach((item) => {
    const key = item.group || "";
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, items: [] };
      groups.push(g);
    }
    g.items.push(item);
  });
  return groups;
}

export default function Sidebar({
  id,
  roleLabel,
  homePath,
  nav,
  collapsed,
  isDesktop,
  open,
  onClose,
  onToggleCollapsed,
  user,
  unreadCount,
  onLogout,
  loggingOut,
  closeRef,
}) {
  const rail = collapsed && isDesktop;
  const groups = groupNav(nav);
  const hidden = !isDesktop && !open;

  return (
    <>
      {!isDesktop && open && (
        <div className="fixed inset-0 z-40 bg-gray-900/50" aria-hidden="true" onClick={onClose} />
      )}
      <aside
        id={id}
        inert={hidden}
        aria-label={`${roleLabel} sidebar`}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-gray-200 transition-[transform,width] duration-150 motion-reduce:transition-none ${
          rail ? "w-[72px]" : "w-64"
        } ${hidden ? "-translate-x-full" : "translate-x-0"} lg:translate-x-0`}
      >
        {/* Brand */}
        <div
          className={`flex items-center h-14 shrink-0 border-b border-gray-200 ${
            rail ? "justify-center px-2" : "px-4 gap-3"
          }`}
        >
          <NavLink
            to={homePath}
            title="PashuMitra"
            aria-label={`PashuMitra ${roleLabel} home`}
            className={`flex items-center gap-3 min-w-0 rounded-lg min-h-[44px] ${ring}`}
          >
            <img src={resources.LogoSmall.src} alt="" width="32" height="32" className="h-8 w-8 shrink-0" />
            {!rail && (
              <span className="min-w-0 leading-tight">
                <span className="block text-sm font-semibold text-gray-900 truncate">PashuMitra</span>
                <span className="block text-xs text-gray-500 truncate">{roleLabel}</span>
              </span>
            )}
          </NavLink>
          {!isDesktop && (
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className={`ml-auto min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 transition-colors duration-150 ${ring}`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav aria-label={`${roleLabel} navigation`} className="flex-1 overflow-y-auto py-3 px-3">
          {groups.map((g, gi) => (
            <div key={g.key || gi} className={gi > 0 ? "mt-4" : ""}>
              {g.key &&
                (rail ? (
                  gi > 0 && <div className="mx-2 mb-2 border-t border-gray-200" aria-hidden="true" />
                ) : (
                  <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    {g.key}
                  </p>
                ))}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const Icon = item.icon;
                  const badge = item.badge ? unreadCount : 0;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        title={rail ? item.label : undefined}
                        aria-label={rail ? item.label : undefined}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors duration-150 ${ring} ${
                            rail ? "justify-center px-0" : "px-3"
                          } ${
                            isActive
                              ? "bg-blue-50 text-blue-700 font-semibold"
                              : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-5 w-5 shrink-0 ${isActive ? "text-blue-600" : "text-gray-500"}`}
                              aria-hidden="true"
                            />
                            {!rail && <span className="truncate flex-1">{item.label}</span>}
                            {badge > 0 && (
                              <span
                                className={
                                  rail
                                    ? "absolute top-1.5 right-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"
                                    : "ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-semibold inline-flex items-center justify-center"
                                }
                              >
                                {!rail && (badge > 9 ? "9+" : badge)}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom: collapse, user, logout */}
        <div className="shrink-0 border-t border-gray-200 p-3 space-y-2">
          {isDesktop && (
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
              title={rail ? "Expand sidebar" : "Collapse sidebar"}
              className={`flex items-center gap-3 w-full min-h-[44px] rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors duration-150 ${ring} ${
                rail ? "justify-center" : "px-3"
              }`}
            >
              {rail ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <>
                  <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
                  Collapse
                </>
              )}
            </button>
          )}
          <div
            className={`flex items-center gap-3 rounded-lg bg-gray-50 border border-gray-200 ${
              rail ? "justify-center p-1.5" : "p-2.5"
            }`}
            title={rail ? user.name : undefined}
          >
            <span
              className="h-9 w-9 shrink-0 rounded-full bg-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center"
              aria-hidden="true"
            >
              {user.initial}
            </span>
            {!rail && (
              <span className="min-w-0 leading-tight">
                <span className="block text-sm font-medium text-gray-900 truncate">{user.name}</span>
                <span className="block text-xs text-gray-500 truncate">{roleLabel}</span>
              </span>
            )}
          </div>
          {!loggingOut && (
            <button
              type="button"
              onClick={onLogout}
              title={rail ? "Logout" : undefined}
              aria-label="Logout"
              className={`flex items-center gap-3 w-full min-h-[44px] rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                rail ? "justify-center" : "px-3"
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
              {!rail && "Logout"}
            </button>
          )}
          {!rail && <p className="px-1 text-[11px] text-gray-500">PashuMitra &middot; Livestock care network</p>}
        </div>
      </aside>
    </>
  );
}
