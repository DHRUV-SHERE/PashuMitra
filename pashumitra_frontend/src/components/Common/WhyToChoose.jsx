import { ShieldCheck, Clock, Users, Lock } from "lucide-react";

const benefits = [
  {
    icon: ShieldCheck,
    title: "Verified professionals",
    description:
      "Doctors and medical stores register on the platform so farmers know who they are dealing with.",
  },
  {
    icon: Clock,
    title: "Timely access to medicine",
    description:
      "See availability before you travel, and request transport when a medicine is out of stock.",
  },
  {
    icon: Users,
    title: "Built for local communities",
    description:
      "Simple screens, local-language support and a community medicine bank for shared needs.",
  },
  {
    icon: Lock,
    title: "Your data stays private",
    description:
      "Accounts are password-protected and your consultation history is visible only to you.",
  },
];

export const WhyToChoose = () => (
  <section aria-labelledby="trust-title" className="border-t border-gray-200 bg-gray-50 py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <h2 id="trust-title" className="text-3xl font-bold text-gray-900">
          Why farmers and professionals trust PashuMitra
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {benefits.map((b) => (
          <div
            key={b.title}
            className="flex gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <b.icon size={22} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold text-gray-900">{b.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{b.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default WhyToChoose;
