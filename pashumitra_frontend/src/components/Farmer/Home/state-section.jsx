"use client"

import { Users, Pill, MapPin, Heart } from "lucide-react"

const stats = [
  {
    icon: Users,
    number: "500+",
    label: "Registered Farmers",
  },
  {
    icon: Pill,
    number: "200+",
    label: "Available Medicines",
  },
  {
    icon: MapPin,
    number: "50+",
    label: "Partner Stores",
  },
  {
    icon: Heart,
    number: "1000+",
    label: "Animals Helped",
  },
]

export default function StatsSection() {
  return (
    <section className="bg-gradient-to-r from-blue-500 to-teal-400 py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => {
            const IconComponent = stat.icon
            return (
              <div
                key={index}
                className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-6 text-center text-white hover:bg-white/20 transition-all duration-300"
              >
                <div
                  className="flex justify-center mb-4"
                >
                  <IconComponent className="w-8 h-8" />
                </div>
                <div
                  className="text-3xl font-bold mb-2"
                >
                  {stat.number}
                </div>
                <div className="text-sm opacity-90">{stat.label}</div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
