import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function CTASection() {
  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-xl border border-gray-200 bg-blue-50 p-8 text-center md:p-10">
          <h2 className="mb-3 text-2xl font-semibold text-gray-900 sm:text-3xl">
            Ready to get started?
          </h2>
          <p className="mx-auto mb-6 max-w-xl text-gray-700">
            Create a free account as a farmer, doctor or medical store and start
            using PashuMitra today.
          </p>
          <Link
            to="/signup"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Get Started
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
