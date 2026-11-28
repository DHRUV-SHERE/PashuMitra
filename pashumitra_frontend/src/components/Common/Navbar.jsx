import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import resources from "../../resource";

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact Us" },
];

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useLocation();

  const linkClass = (to) =>
    `rounded-md px-3 py-2.5 text-sm font-medium ${
      pathname === to
        ? "text-blue-600"
        : "text-gray-600 hover:text-blue-600"
    }`;

  return (
    <nav aria-label="Main" className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex min-h-[44px] items-center gap-2">
            <img
              src={resources.LogoSmall.src}
              alt=""
              width="32"
              height="32"
              className="h-8 w-8 object-contain"
            />
            <span className="text-lg font-semibold text-blue-600">PashuMitra</span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                aria-current={pathname === l.to ? "page" : undefined}
                className={linkClass(l.to)}
              >
                {l.label}
              </Link>
            ))}
            <Link to="/login" className={linkClass("/login")}>
              Log in
            </Link>
            <Link
              to="/signup"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 hover:text-blue-600 md:hidden"
          >
            {isMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div id="mobile-menu" className="border-t border-gray-200 md:hidden">
          <div className="space-y-1 px-4 pb-4 pt-2">
            {[...links, { to: "/login", label: "Log in" }].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-md px-3 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-600"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/signup"
              onClick={() => setIsMenuOpen(false)}
              className="flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-4 text-base font-semibold text-white hover:bg-blue-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
