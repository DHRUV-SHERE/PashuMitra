import React, { useState } from "react";
import { Home, Package, LayoutDashboard, Menu, X } from "lucide-react";
import resources from "../../resource";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <nav aria-label="Main" className="bg-white shadow-sm">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <div className="h-8 w-auto rounded-md flex items-center justify-center">
                <img
                  src={resources.Logo.src}
                  alt="PashuMitra logo"
                  className="h-8"
                />
              </div>
              <span className="ml-2 text-lg font-semibold  text-blue-600">
                PashuMitra
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:space-x-6">
            <div className="flex space-x-4">
              <a
                href="/"
                className="text-gray-600 hover:text-blue-600 px-3 py-2.5 rounded-md text-sm font-medium flex items-center"
              >
                <Home size={18} className="mr-1" />
                Home
              </a>
            </div>
            <div className="flex space-x-4">
              <a
                href="/about"
                className="text-gray-600 hover:text-blue-600 px-3 py-2.5 rounded-md text-sm font-medium flex items-center"
              >
                {/* <Home size={18} className="mr-1" /> */}
                About
              </a>
            </div>
            <div className="flex space-x-4">
              <a
                href="/contact"
                className="text-gray-600 hover:text-blue-600 px-3 py-2.5 rounded-md text-sm font-medium flex items-center"
              >
                {/* <Home size={18} className="mr-1" /> */}
                Contact Us
              </a>
            </div>
            <div className="flex items-center space-x-2">
              <a
                href="/login"
                className="text-gray-600 hover:text-blue-600 px-3 py-2.5 rounded-md text-sm font-medium"
              >
                Login
              </a>
              <a
                href="/signup"
                className="bg-blue-600 text-white px-4 py-2.5 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                Get Started
              </a>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center">
            <button
              type="button"
              onClick={toggleMenu}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
              className="inline-flex items-center justify-center p-2.5 rounded-md text-gray-600 hover:text-blue-600 hover:bg-gray-100"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div id="mobile-menu" className="md:hidden border-t border-gray-200">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {[
              { href: "/", label: "Home", icon: true },
              { href: "/about", label: "About" },
              { href: "/contact", label: "Contact Us" },
              { href: "/login", label: "Login" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-gray-700 hover:text-blue-600 hover:bg-gray-50 px-3 py-3 rounded-md text-base font-medium flex items-center min-h-[44px]"
              >
                {item.icon && <Home size={18} className="mr-2" aria-hidden="true" />}
                {item.label}
              </a>
            ))}
            <a
              href="/signup"
              className="bg-blue-600 text-white px-4 py-3 rounded-md text-base font-medium hover:bg-blue-700 flex items-center justify-center min-h-[44px]"
            >
              Get Started
            </a>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
