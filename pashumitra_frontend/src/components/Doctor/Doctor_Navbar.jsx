import { Bell, MessageCircle, History, AlertCircle, User, Home, Contact, BarChart3 } from "lucide-react";
import DashboardShell from "../Dashboard/DashboardShell";

const config = {
  roleLabel: "Doctor Portal",
  homePath: "/doctor/home",
  notificationsPath: "/doctor/notifications",
  profilePath: "/doctor/Profile",
  nav: [
    { label: "Home", to: "/doctor/home", icon: Home, group: "Practice" },
    { label: "Consultations", to: "/doctor/consultations", icon: MessageCircle, group: "Practice" },
    { label: "Patient History", to: "/doctor/Patient_History", icon: History, group: "Practice" },
    { label: "Awareness", to: "/doctor/Awareness", icon: AlertCircle, group: "Resources" },
    { label: "Insights", to: "/doctor/insights", icon: BarChart3, group: "Practice" },
    { label: "Contact Us", to: "/doctor/Contact", icon: Contact, group: "Resources" },
    { label: "Notifications", to: "/doctor/notifications", icon: Bell, group: "Account", badge: true },
    { label: "Profile", to: "/doctor/Profile", icon: User, group: "Account" },
  ],
  fullBleedPaths: ["/doctor/consultations"],
};

export default function DoctorShell({ children }) {
  return <DashboardShell config={config}>{children}</DashboardShell>;
}
