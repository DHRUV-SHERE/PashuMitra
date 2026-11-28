import { ShieldCheck, Eye, Zap, Sprout } from "lucide-react";

const values = [
  { icon: ShieldCheck, title: "Trust", description: "Registered doctors and stores so you know who you are working with." },
  { icon: Eye, title: "Transparency", description: "Clear medicine availability and order status, with no middlemen." },
  { icon: Zap, title: "Speed", description: "Faster access to advice and medicine when animals need care." },
  { icon: Sprout, title: "Community", description: "Shared resources that help every farming household." },
];

export default function ImpactSection() {
  return (
    <section aria-labelledby="values-title" className="border-t border-gray-200 bg-gray-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 id="values-title" className="mb-10 text-3xl font-bold text-gray-900">
          What we stand for
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => (
            <div key={v.title} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <v.icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mb-1 font-semibold text-gray-900">{v.title}</h3>
              <p className="text-sm text-gray-600">{v.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
