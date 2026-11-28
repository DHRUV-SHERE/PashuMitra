import { Link } from "react-router-dom";
import { Tractor, Stethoscope, Store, ArrowRight } from "lucide-react";
import { BackLink } from "../components/Common/FormKit";
import Seo from "../seo/Seo";
import { pageSeo } from "../seo/routes";

const roles = [
  {
    title: "Farmer",
    localTitle: "પશુપાલક",
    tagline: "સહેલાઇથી પશુ સંભાળની સુવિધા",
    description:
      "પશુધન માલિકો માટે જેઓ તેમના ઘરેથી જ પશુ આરોગ્ય, દવાના ઓર્ડર અને પરામર્શનું સંચાલન કરે છે.",
    icon: Tractor,
    path: "/signup/farmer",
  },
  {
    title: "Veterinary Doctor",
    tagline: "Serve animal health professionally",
    description:
      "For certified veterinarians to offer expert consultations, review patient records and contribute to animal wellness.",
    icon: Stethoscope,
    path: "/signup/doctor",
  },
  {
    title: "Medical Store",
    tagline: "Bring medicine to animal needs",
    description:
      "For pharmacy owners managing veterinary medicine inventory and fulfilling nearby orders and transport requests.",
    icon: Store,
    path: "/signup/store",
  },
];

const RoleSelector = () => (
  <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-14">
    <Seo {...pageSeo("/signup")} />
    <div className="mx-auto max-w-5xl">
      <BackLink />
      <h1 className="mt-2 text-3xl font-bold text-gray-900">
        How will you use PashuMitra?
      </h1>
      <p className="mt-2 text-gray-600">Choose your role to create the right account.</p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {roles.map((role) => (
          <Link
            key={role.path}
            to={role.path}
            className="group flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-colors hover:border-blue-600"
          >
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <role.icon size={24} aria-hidden="true" />
            </span>
            <h2 className="text-xl font-semibold text-gray-900">
              {role.title}
              {role.localTitle && (
                <span className="ml-2 text-base font-normal text-gray-600">
                  {role.localTitle}
                </span>
              )}
            </h2>
            <p className="mt-1 text-sm font-medium text-blue-700">{role.tagline}</p>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-gray-600">
              {role.description}
            </p>
            <span className="mt-5 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-blue-600 group-hover:underline">
              Sign up
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-8 text-sm text-gray-600">
        Already have an account?{" "}
        <Link to="/login" className="inline-block py-2 font-medium text-blue-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  </main>
);

export default RoleSelector;
