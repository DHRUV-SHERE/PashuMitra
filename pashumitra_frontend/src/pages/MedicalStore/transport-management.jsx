"use client";

import { Truck, Construction, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import resources from "../../resource";

export default function TransportAcknowledgement() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white text-blue-600 px-4">
      {/* Animated Icon */}
      <div
        className="mb-6"
      >
        <Truck className="w-20 h-20 text-blue-600" />
      </div>

      {/* Heading */}
      <h1
        className="text-3xl md:text-4xl font-bold mb-3 text-center"
      >
        Transportation Feature Coming Soon!
      </h1>

      {/* Subtext */}
      <p
        className="text-center text-gray-600 max-w-xl mb-6"
      >
        We’re working on enabling real-time medical supply transportation services.
        This will allow verified medical stores to schedule and track deliveries
        seamlessly. Stay tuned — this feature will be available in future updates.
      </p>

      {/* Construction Icon + Message */}
      <div
        className="flex items-center gap-2 text-blue-600 font-semibold mb-8"
      >
        <Construction className="w-6 h-6" />
        <span>Currently under development</span>
      </div>

      {/* Optional Image Section */}
      <div
        className="rounded-2xl shadow-lg overflow-hidden border border-blue-100 bg-blue-50 p-4"
      >
        {/* Replace the src with your own image path */}
        <img
          src={resources.Trasportation.src}
          alt="Feature Preview"
          className="w-72 md:w-96 rounded-xl object-cover"
        />
      </div>
    </div>
  );
}
