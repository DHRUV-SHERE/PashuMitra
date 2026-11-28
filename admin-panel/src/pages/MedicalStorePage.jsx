import UserList from "../components/UserList";
import { fmtDate } from "../lib/utils";

const location = (p) => [p.city, p.state].filter(Boolean).join(", ") || "-";

const cfg = {
  role: "MedicalStore",
  profileKey: "storeProfile",
  title: "Medical stores",
  singular: "Store",
  plural: "Medical stores",
  description: "Registered medical stores. Stores sign up on their own; review verification status here.",
  searchHint: "city",
  nameOf: (u, p) => p.storeName || u.email,
  searchExtra: (u, p) => [p.ownerName, p.city, p.state, p.address, p.pincode].join(" "),
  columns: [
    { label: "Owner", cell: (u, p) => p.ownerName || "-", csv: (u, p) => p.ownerName },
    { label: "Location", cell: (u, p) => location(p), csv: (u, p) => location(p) },
    { label: "Established", cell: (u, p) => fmtDate(p.established), csv: (u, p) => fmtDate(p.established) },
  ],
};

export default function MedicalStoresPage() {
  return <UserList cfg={cfg} />;
}
