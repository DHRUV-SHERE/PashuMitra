import {
  Facebook,
  Twitter,
  Instagram,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import resources from "../resource";

const Footer = () => {
  return (
    <footer className="bg-white pt-16 pb-8">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Company Info */}
          <div>
            <div className="flex items-center mb-4">
              <div className="h-8 w-rounded-md flex items-center justify-center">
                  <img src={resources.Logo.src} alt="PashuMitra logo" className="h-8" />
              </div>
              <span className="ml-2 text-lg font-semibold text-gray-900">
                PashuMitra
              </span>
            </div>
            <p className="text-gray-600 text-sm mb-4">
              Transforming animal healthcare accessibility and management for
              rural communities and veterinary professionals.
            </p>
            <div className="flex space-x-4">
              <a href="#" aria-label="Facebook" className="text-gray-600 hover:text-blue-600 inline-flex p-2">
                <Facebook size={20} aria-hidden="true" />
              </a>
              <a href="#" aria-label="Twitter" className="text-gray-600 hover:text-blue-600 inline-flex p-2">
                <Twitter size={20} aria-hidden="true" />
              </a>
              <a href="#" aria-label="Instagram" className="text-gray-600 hover:text-blue-600 inline-flex p-2">
                <Instagram size={20} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-gray-900 font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Medicine Inventory
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Dashboard
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Expert Consultation
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Community Medicine Bank
                </a>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-gray-900 font-semibold mb-4">Resources</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Emergency Helpline
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Awareness Portal
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Health Articles
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  FAQs
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-gray-600 hover:text-blue-600 text-sm"
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-gray-900 font-semibold mb-4">Contact</h3>
            <ul className="space-y-3">
              <li className="flex">
                <MapPin
                  size={18}
                  className="text-blue-600 mr-2 flex-shrink-0"
                />
                <span className="text-gray-600 text-sm">
                  PashuMitra Headquarters
                  <br />
                  U.V. Patel College of Engineering - Ganpat University, Kherva,
                  <br />
                  Mehsana, Gujarat, India
                </span>
              </li>
              <li className="flex items-center">
                <Mail size={18} className="text-blue-600 mr-2 flex-shrink-0" />
                <a
                  href="mailto:info.hexcodebreaker@gmail.com"
                  className="text-gray-600 text-sm hover:text-blue-600"
                >
                  info.hexcodebreaker@gmail.com
                </a>
              </li>
              <li className="flex items-center">
                <Phone size={18} className="text-blue-600 mr-2 flex-shrink-0" />
                <a
                  href="tel:+919316846548"
                  className="text-gray-600 text-sm hover:text-blue-600"
                >
                  +91 93168 46548 (Project Query) <br />
                  +91 90238 97448 (Service Query) <br />
                  +91 70435 69445 (Interface Query)
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="pt-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-500 text-sm mb-4 md:mb-0">
            © 2023 PashuMitra. All rights reserved.
          </p>
          <div className="flex space-x-6">
            <a href="#" className="text-gray-500 hover:text-blue-600 text-sm">
              Privacy Policy
            </a>
            <a href="#" className="text-gray-500 hover:text-blue-600 text-sm">
              Terms of Service
            </a>
            <a href="#" className="text-gray-500 hover:text-blue-600 text-sm">
              Accessibility
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
