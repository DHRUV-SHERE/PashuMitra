"use client"

import { Heart, Facebook, Twitter, MessageCircle, Youtube } from "lucide-react"

export default function Footer() {
  const quickLinks = ["Search Medicine", "Find Stores", "Consult Doctor", "Health Tips", "Community Bank"]

  const supportLinks = ["Help Center", "FAQ", "Contact Us", "Terms of Service", "Privacy Policy"]

  const socialLinks = [
    { name: "Facebook", icon: Facebook, href: "#" },
    { name: "Twitter", icon: Twitter, href: "#" },
    { name: "WhatsApp", icon: MessageCircle, href: "#" },
    { name: "YouTube", icon: Youtube, href: "#" },
  ]

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div
          >
            <h3 className="text-xl font-bold mb-4">PashuMitra</h3>
            <p className="text-gray-400 mb-4">
              Your trusted partner in livestock health and veterinary care. Connecting farmers with medicines, doctors,
              and community support.
            </p>
            <p className="text-sm text-gray-500">© 2025 PashuMitra. All rights reserved.</p>
          </div>

          {/* Quick Links */}
          <div
          >
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              {quickLinks.map((link, index) => (
                <li key={link}>
                  <a href="#" className="text-gray-400 hover:text-white transition-colors">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div
          >
            <h4 className="text-lg font-semibold mb-4">Support</h4>
            <ul className="space-y-2">
              {supportLinks.map((link, index) => (
                <li key={link}>
                  <a href="#" className="text-gray-400 hover:text-white transition-colors">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Emergency Contact */}
          <div
          >
            <h4 className="text-lg font-semibold mb-4">Emergency Contact</h4>
            <div className="space-y-2">
              <p className="text-sm font-medium">24/7 Veterinary Helpline</p>
              <p className="text-blue-400 font-bold text-lg">1800-VET-HELP</p>
              <p className="text-sm text-gray-400">General Support</p>
              <p className="text-gray-300">support@farmercare.com</p>
              <p className="text-gray-300">+91 98765 43210</p>
              <p className="text-xs text-gray-500 mt-2">Available in Hindi, English, Punjabi, Bengali, Tamil, Telugu</p>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div
          className="border-t border-gray-800 mt-8 pt-8"
        >
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <span className="text-sm text-gray-400">Made with</span>
              <div
              >
                <Heart className="h-4 w-4 text-red-500 fill-current" />
              </div>
              <span className="text-sm text-gray-400">for Indian farmers</span>
            </div>

            <div className="flex space-x-4">
              {socialLinks.map((social, index) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
