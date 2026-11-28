import { Bell, User, Home, Boxes, ClipboardList, ArrowLeftRight, BarChart3, Users, Phone } from "lucide-react";
import DashboardShell from "../Dashboard/DashboardShell";

const config = {
  roleLabel: "Medical Store",
  homePath: "/medicalstore/home",
  notificationsPath: "/medicalstore/notifications",
  profilePath: "/medicalstore/profile",
  nav: [
    { label: "Home", to: "/medicalstore/home", icon: Home, group: "Overview" },
    { label: "Inventory", to: "/medicalstore/inventory", icon: Boxes, group: "Store" },
    { label: "Requests", to: "/medicalstore/requests", icon: ClipboardList, group: "Store" },
    { label: "Transfer", to: "/medicalstore/transfer", icon: ArrowLeftRight, group: "Store" },
    { label: "Reports", to: "/medicalstore/reports", icon: BarChart3, group: "Store" },
    { label: "Community Bank", to: "/medicalstore/communityBank", icon: Users, group: "Community" },
    { label: "Contact Us", to: "/medicalstore/contact", icon: Phone, group: "Community" },
    { label: "Notifications", to: "/medicalstore/notifications", icon: Bell, group: "Account", badge: true },
    { label: "Profile", to: "/medicalstore/profile", icon: User, group: "Account" },
  ],
};

export default function MedicalShell({ children }) {
  return <DashboardShell config={config}>{children}</DashboardShell>;
}
