import UserList from "../components/UserList";

const cfg = {
  role: "Farmer",
  profileKey: "farmerProfile",
  title: "Farmers",
  singular: "Farmer",
  plural: "Farmers",
  description: "Registered farmers. Farmers sign up on their own; use this list to review and remove accounts.",
  searchHint: "city",
  nameOf: (u, p) => p.fullName || u.email,
  searchExtra: (u, p) => [p.city, p.village, p.state, p.pincode].join(" "),
  columns: [
    { label: "Village", cell: (u, p) => p.village || "-", csv: (u, p) => p.village },
    { label: "City", cell: (u, p) => p.city || "-", csv: (u, p) => p.city },
    { label: "State", cell: (u, p) => p.state || "-", csv: (u, p) => p.state },
    { label: "Pin code", cell: (u, p) => p.pincode || "-", csv: (u, p) => p.pincode },
  ],
};

export default function FarmersPage() {
  return <UserList cfg={cfg} />;
}
