import { Umbrella, Sun, Snowflake, AlertTriangle, CheckCircle } from "lucide-react";
import FarmerDashboard from "../../components/Farmer/Dashboard/FarmerDashboard";

const seasonalGuides = [
  {
    id: 1,
    season: "Monsoon Season Animal Flu",
    icon: Umbrella,
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    iconColor: "text-blue-600",
    symptoms: [
      "Respiratory distress",
      "High fever",
      "Loss of appetite",
      "Excessive drooling",
    ],
    prevention: [
      "Keep animals in dry, well-ventilated shelters",
      "Provide clean, dry bedding",
      "Ensure proper drainage around animal areas",
      "Regular vaccination as per schedule",
      "Maintain hygiene and cleanliness",
    ],
  },
  {
    id: 2,
    season: "Summer Season Animal Health",
    icon: Sun,
    bgColor: "bg-orange-50",
    borderColor: "border-orange-200",
    iconColor: "text-orange-600",
    symptoms: [
      "Heat stress",
      "Dehydration",
      "Reduced milk production",
      "Panting",
      "Weakness",
    ],
    prevention: [
      "Provide adequate shade and ventilation",
      "Ensure continuous access to fresh water",
      "Feed during cooler hours of the day",
      "Use fans or cooling systems",
      "Monitor animals for heat stress signs",
    ],
  },
  {
    id: 3,
    season: "Winter Season Animal Care",
    icon: Snowflake,
    bgColor: "bg-cyan-50",
    borderColor: "border-cyan-200",
    iconColor: "text-cyan-600",
    symptoms: [
      "Cold stress",
      "Pneumonia",
      "Joint stiffness",
      "Reduced immunity",
      "Hypothermia",
    ],
    prevention: [
      "Provide warm, draft-free shelter",
      "Increase caloric intake for energy",
      "Use bedding for insulation",
      "Protect from cold winds",
      "Regular health monitoring",
    ],
  },
];


export default function FarmerCareHomepage() {
  return (
    <div className="min-h-screen bg-gray-50 pb-6">
      <FarmerDashboard />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4 mt-2">
        <h2 className="text-lg font-semibold text-gray-900">Season care guide</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {seasonalGuides.map((guide) => {
            const IconComponent = guide.icon;
            return (
              <div key={guide.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <span className={`w-10 h-10 rounded-lg flex items-center justify-center ${guide.bgColor}`}>
                    <IconComponent size={20} className={guide.iconColor} aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold text-gray-900">{guide.season}</h3>
                </div>
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-gray-900">Common symptoms</h4>
                  </div>
                  <ul className="space-y-1.5">
                    {guide.symptoms.map((x) => (
                      <li key={x} className="text-gray-700 text-sm flex items-start">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 mr-2 shrink-0"></span>
                        {x}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-green-600" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-gray-900">Prevention tips</h4>
                  </div>
                  <ul className="space-y-1.5">
                    {guide.prevention.map((x) => (
                      <li key={x} className="text-gray-700 text-sm flex items-start">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 mr-2 shrink-0"></span>
                        {x}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
