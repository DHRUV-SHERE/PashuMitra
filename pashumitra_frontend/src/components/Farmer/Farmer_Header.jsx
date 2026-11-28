import {
  Bell,
  User,
  Home,
  Stethoscope,
  Pill,
  Package,
  Store,
  ClipboardList,
  Megaphone,
  Users,
  Phone,
  PawPrint,
} from "lucide-react";
import DashboardShell from "../Dashboard/DashboardShell";

const config = {
  roleLabel: "Farmer Portal",
  homePath: "/farmer/home",
  notificationsPath: "/farmer/notifications",
  profilePath: "/farmer/profile",
  nav: [
    { label: "Home", to: "/farmer/home", icon: Home, group: "Overview" },
    { label: "My Animals", to: "/farmer/animals", icon: PawPrint, group: "Animal care" },
    { label: "Consult Doctor", to: "/farmer/doctor-consult", icon: Stethoscope, group: "Animal care" },
    { label: "My Consultations", to: "/farmer/my-consultations", icon: ClipboardList, group: "Animal care" },
    { label: "Search Medicine", to: "/farmer/medicine-search", icon: Pill, group: "Medicines" },
    { label: "Nearby Stores", to: "/farmer/nearbystore", icon: Store, group: "Medicines" },
    { label: "My Orders", to: "/farmer/my-orders", icon: Package, group: "Medicines" },
    { label: "Awareness", to: "/farmer/awareness", icon: Megaphone, group: "Community" },
    { label: "Community Bank", to: "/farmer/community-bank", icon: Users, group: "Community" },
    { label: "Contact Us", to: "/farmer/contact", icon: Phone, group: "Community" },
    { label: "Notifications", to: "/farmer/notifications", icon: Bell, group: "Account", badge: true },
    { label: "Profile", to: "/farmer/profile", icon: User, group: "Account" },
  ],
  bottomNav: [
    { label: "Home", to: "/farmer/home", icon: Home },
    { label: "Doctor", to: "/farmer/doctor-consult", icon: Stethoscope },
    { label: "Medicine", to: "/farmer/medicine-search", icon: Pill },
    { label: "Orders", to: "/farmer/my-orders", icon: Package },
    { label: "Alerts", to: "/farmer/notifications", icon: Bell, badge: true },
  ],
  fullBleedPaths: ["/farmer/doctor-consult"],
};

export default function FarmerShell({ children }) {
  return <DashboardShell config={config}>{children}</DashboardShell>;
}
