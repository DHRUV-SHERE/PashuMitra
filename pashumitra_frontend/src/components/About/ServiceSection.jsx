import {
  PackageCheck,
  MessageCircleHeart,
  Truck,
  PhoneCall,
  CalendarClock,
  HandHeart,
} from "lucide-react";

const services = [
  { icon: PackageCheck, title: "Medicine inventory", description: "Check availability of veterinary medicines across nearby stores." },
  { icon: Truck, title: "Medicine transport", description: "Request transport of medicines from alternate nearby stores." },
  { icon: MessageCircleHeart, title: "Expert consultation", description: "Chat with veterinary doctors for emergencies and guidance." },
  { icon: PhoneCall, title: "Emergency helpline", description: "Get immediate contact support for animal-related emergencies." },
  { icon: CalendarClock, title: "Predictive supply", description: "Forecast medicine demand based on seasonal diseases." },
  { icon: HandHeart, title: "Community medicine bank", description: "Receive donated medicines from NGOs and government initiatives." },
];

export default function ServicesSection() {
  return (
    <section aria-labelledby="services-title" className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 id="services-title" className="mb-10 text-3xl font-bold text-gray-900">
          What services does PashuMitra offer?
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <div
              key={service.title}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <service.icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mb-1 font-semibold text-gray-900">{service.title}</h3>
              <p className="text-sm text-gray-600">{service.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
