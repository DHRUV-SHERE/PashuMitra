import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import resources from "../../resource";

export default function HeroSection() {
  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="text-4xl font-bold leading-tight text-gray-900 sm:text-5xl">
            Empowering farmers with <span className="text-blue-600">digital care</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600">
            PashuMitra is a student-built web platform that helps farmers in India
            reach veterinary doctors and medicines directly, bridging the gap
            between technology and agriculture.
          </p>
          <Link
            to="/contact"
            className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Get in touch
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="overflow-hidden rounded-xl border border-gray-200">
          <img
            src={resources.About.src}
            alt="Farmers and technology working together"
            width="1200"
            height="800"
            decoding="async"
            className="aspect-[3/2] w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
