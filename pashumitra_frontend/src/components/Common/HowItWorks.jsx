import { Link } from "react-router-dom";
import { Tractor, Stethoscope, Store, ArrowRight } from "lucide-react";

const roles = [
  {
    icon: Tractor,
    title: "Farmers",
    to: "/signup/farmer",
    cta: "Join as a farmer",
    steps: [
      "Search medicines at nearby stores",
      "Consult a verified veterinary doctor",
      "Order for delivery or pickup",
    ],
  },
  {
    icon: Stethoscope,
    title: "Veterinary doctors",
    to: "/signup/doctor",
    cta: "Join as a doctor",
    steps: [
      "Create a professional profile",
      "Answer consultation requests from farmers",
      "Share awareness articles",
    ],
  },
  {
    icon: Store,
    title: "Medical stores",
    to: "/signup/store",
    cta: "Join as a store",
    steps: [
      "List your medicine inventory",
      "Receive and fulfil farmer requests",
      "Arrange transport between stores",
    ],
  },
];

const HowItWorks = () => (
  <section aria-labelledby="how-title" className="border-t border-gray-200 bg-gray-50 py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <h2 id="how-title" className="text-3xl font-bold text-gray-900">
          How it works
        </h2>
        <p className="mt-3 text-gray-600">
          Pick your role, create an account, and start in three simple steps.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {roles.map((role) => (
          <div
            key={role.title}
            className="flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <role.icon size={22} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold text-gray-900">{role.title}</h3>
            </div>
            <ol className="mb-6 flex-1 space-y-3">
              {role.steps.map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-sm text-gray-700">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            <Link
              to={role.to}
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
            >
              {role.cta}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorks;
