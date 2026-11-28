import { User, Mail, Phone, MapPin, LogOut } from "lucide-react";
import { Panel } from "../../Dashboard";

const ProfileCard = ({ userData }) => {
  return (
    <Panel>
      <div className="flex items-center gap-3 pb-4 mb-4 border-b border-gray-200">
        <span className="h-12 w-12 shrink-0 rounded-full bg-blue-50 text-blue-700 inline-flex items-center justify-center">
          <User size={24} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-gray-900 truncate">
            {userData.fullName || userData.farmerProfile?.fullName}
          </h2>
          <p className="text-sm text-gray-600 capitalize">{userData.role}</p>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex items-center">
          <Mail className="text-gray-400 mr-3 shrink-0" size={18} aria-hidden="true" />
          <span className="text-gray-700 break-all">{userData.email}</span>
        </div>
        <div className="flex items-center">
          <Phone className="text-gray-400 mr-3 shrink-0" size={18} aria-hidden="true" />
          <span className="text-gray-700">{userData.phone}</span>
        </div>
        <div className="flex">
          <MapPin className="text-gray-400 mr-3 mt-0.5 flex-shrink-0" size={18} aria-hidden="true" />
          <div>
            <p className="text-gray-700">{userData.farmerProfile?.address}</p>
            <p className="text-gray-700">
              {userData.farmerProfile?.village}, {userData.farmerProfile?.city}
            </p>
            <p className="text-gray-700">
              {userData.farmerProfile?.state} - {userData.farmerProfile?.pincode}
            </p>
          </div>
        </div>
      </div>

      {/* Logout button */}
      <button
        type="button"
        onClick={() => {
          try {
            ["token", "user", "userId"].forEach((k) => localStorage.removeItem(k));
          } catch { /* storage unavailable */ }
          window.location.assign("/");
        }}
        className="w-full mt-5 min-h-[44px] border border-red-200 text-red-700 hover:bg-red-50 rounded-lg flex items-center justify-center transition-colors duration-150 text-sm font-medium"
      >
        <LogOut className="mr-2" size={18} aria-hidden="true" />
        Logout
      </button>
    </Panel>
  );
};

export default ProfileCard;
