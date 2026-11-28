import { Link } from "react-router-dom";
import { Mail, Phone, MapPin } from "lucide-react";
import resources from "../resource";

const Footer = () => {
  return (
    <footer className="border-t border-gray-200 bg-white pb-8 pt-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <img
                src={resources.LogoSmall.src}
                alt=""
                width="32"
                height="32"
                loading="lazy"
                decoding="async"
                className="h-8 w-8 object-contain"
              />
              <span className="text-lg font-semibold text-gray-900">PashuMitra</span>
            </div>
            <p className="max-w-xs text-sm text-gray-600">
              Connecting farmers, veterinary doctors and medical stores for better
              livestock care in rural communities.
            </p>
          </div>

          <nav aria-label="Platform">
            <h2 className="mb-4 text-sm font-semibold text-gray-900">Platform</h2>
            <ul className="space-y-1 text-sm">
              {[
                ["/", "Home"],
                ["/about", "About"],
                ["/contact", "Contact Us"],
                ["/login", "Log in"],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="inline-block py-1.5 text-gray-600 hover:text-blue-600">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Sign up">
            <h2 className="mb-4 text-sm font-semibold text-gray-900">Join as</h2>
            <ul className="space-y-1 text-sm">
              {[
                ["/signup/farmer", "Farmer"],
                ["/signup/doctor", "Veterinary Doctor"],
                ["/signup/store", "Medical Store"],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="inline-block py-1.5 text-gray-600 hover:text-blue-600">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="mb-4 text-sm font-semibold text-gray-900">Contact</h2>
            <ul className="space-y-3 text-sm text-gray-600">
              <li className="flex">
                <MapPin size={18} className="mr-2 mt-0.5 flex-shrink-0 text-blue-600" aria-hidden="true" />
                <span>
                  U.V. Patel College of Engineering, Ganpat University, Kherva,
                  Mehsana, Gujarat, India
                </span>
              </li>
              <li className="flex items-center">
                <Mail size={18} className="mr-2 flex-shrink-0 text-blue-600" aria-hidden="true" />
                <a href="mailto:info.hexcodebreaker@gmail.com" className="break-all hover:text-blue-600">
                  info.hexcodebreaker@gmail.com
                </a>
              </li>
              <li className="flex items-center">
                <Phone size={18} className="mr-2 flex-shrink-0 text-blue-600" aria-hidden="true" />
                <a href="tel:+919316846548" className="hover:text-blue-600">
                  +91 93168 46548
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6 text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} PashuMitra. A student project at U.V. Patel College of Engineering.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
