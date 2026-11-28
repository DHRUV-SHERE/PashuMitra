import UserList from "../components/UserList";

const years = (p) => (Number.isFinite(Number(p.experience)) && p.experience !== null && p.experience !== undefined && p.experience !== "" ? `${p.experience} yrs` : "-");

const cfg = {
  role: "Doctor",
  profileKey: "doctorProfile",
  title: "Doctors",
  singular: "Doctor",
  plural: "Doctors",
  description: "Registered veterinary doctors. Doctors sign up on their own; review verification status here.",
  searchHint: "specialization",
  nameOf: (u, p) => p.fullName || u.email,
  searchExtra: (u, p) => [p.specialization, p.hospitalname, p.city].join(" "),
  columns: [
    { label: "Specialization", cell: (u, p) => p.specialization || "-", csv: (u, p) => p.specialization },
    { label: "Hospital", cell: (u, p) => p.hospitalname || "-", csv: (u, p) => p.hospitalname },
    { label: "Experience", cell: (u, p) => years(p), csv: (u, p) => years(p) },
  ],
};

export default function DoctorsPage() {
  return <UserList cfg={cfg} />;
}
