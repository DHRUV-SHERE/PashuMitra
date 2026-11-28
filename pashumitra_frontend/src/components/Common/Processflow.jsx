import { Users, Stethoscope, Store, Shield } from "lucide-react";

const processSteps = [
  { icon: Users, title: "Farmers", description: "Register and search for medicines or request consultations" },
  { icon: Store, title: "Medical Stores", description: "Manage inventory and fulfil medicine orders efficiently" },
  { icon: Stethoscope, title: "Veterinary Doctors", description: "Provide expert consultation and medical advice remotely" },
  { icon: Shield, title: "Platform Admin", description: "Oversee operations, verify users, and maintain quality standards" },
];

export const ProcessFlow = () => (
  <section aria-labelledby="eco-title" className="bg-white py-16">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <h2 id="eco-title" className="mb-8 text-3xl font-bold text-gray-900">
        Platform ecosystem
      </h2>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {processSteps.map((step) => (
          <div key={step.title} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <step.icon size={22} aria-hidden="true" />
            </span>
            <h3 className="font-semibold text-gray-900">{step.title}</h3>
            <p className="mt-1 text-sm text-gray-600">{step.description}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default ProcessFlow;
