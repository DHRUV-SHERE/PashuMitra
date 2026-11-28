import { Link } from "react-router-dom";

const options = [
  { to: "/signup/farmer", label: "I am a farmer" },
  { to: "/signup/doctor", label: "I am a doctor" },
  { to: "/signup/store", label: "I run a medical store" },
];

const Roles = () => (
  <section aria-labelledby="join-title" className="bg-blue-600 py-14">
    <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
      <h2 id="join-title" className="text-2xl font-semibold text-white sm:text-3xl">
        Create your PashuMitra account
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-blue-50">
        Choose how you will use the platform. Sign-up takes only a few minutes.
      </p>
      <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
        {options.map((o) => (
          <Link
            key={o.to}
            to={o.to}
            className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-white px-6 py-3 font-semibold text-blue-700 hover:bg-blue-50"
          >
            {o.label}
          </Link>
        ))}
      </div>
    </div>
  </section>
);

export default Roles;
