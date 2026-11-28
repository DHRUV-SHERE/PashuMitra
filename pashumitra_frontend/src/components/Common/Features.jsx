import {
  Search,
  UserCheck,
  MapPin,
  Truck,
  Users,
  TrendingUp,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Medicine search",
    description:
      "Find which registered stores near you have the veterinary medicine you need.",
  },
  {
    icon: UserCheck,
    title: "Doctor consultation",
    description:
      "Chat with veterinary professionals for advice and guidance on your animals.",
  },
  {
    icon: MapPin,
    title: "Nearby stores",
    description: "Locate the closest medical stores on a map.",
  },
  {
    icon: Truck,
    title: "Transport requests",
    description:
      "Arrange medicine transport to remote farms when a store is out of stock.",
  },
  {
    icon: Users,
    title: "Community medicine bank",
    description:
      "Share and receive surplus medicines within the farming community.",
  },
  {
    icon: TrendingUp,
    title: "Stock planning",
    description:
      "Help stores prepare for seasonal demand with simple inventory insights.",
  },
];

export const FeaturesGrid = () => (
  <section aria-labelledby="features-title" className="bg-white py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <h2 id="features-title" className="text-3xl font-bold text-gray-900">
          What you can do
        </h2>
        <p className="mt-3 text-gray-600">
          Tools for every part of rural livestock healthcare, in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <div key={feature.title} className="flex gap-4">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <feature.icon size={22} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold text-gray-900">{feature.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                {feature.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesGrid;
