import { useEffect, useState } from "react";
import axios from "axios";
import ProfileHeader from "../../components/Farmer/Profile/ProfileHeader";
import ProfileCard from "../../components/Farmer/Profile/ProfileCard";
import ProfileInformation from "../../components/Farmer/Profile/ProfileInformation";
import { Skeleton, AccountSettingsPanel } from "../../components/Dashboard";
import { API_BASE_URL } from "../../config/api";

const UserProfile = () => {
  const [userData, setUserData] = useState(null);
  const [verificationData, setVerificationData] = useState(null); // New
  const [tab, setTab] = useState("profile");
  const user = JSON.parse(localStorage.getItem("user"));

  const fetchUserData = async () => {
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/users/${user._id}`
      );
      setUserData(res.data);

      // Also fetch verification status
      const farmerId = res.data?.farmerProfile?._id;
      if (farmerId) {
        const vRes = await axios.get(
          `${API_BASE_URL}/api/farmer/varify/status/${farmerId}`
        );
        setVerificationData(vRes.data);
      }
    } catch (err) {
      console.error("Error fetching user/verification data", err);
    }
  };

  useEffect(() => {
    if (user && user._id) {
      fetchUserData();
    }
  }, []);

  if (!userData)
    return (
      <div aria-busy="true" aria-label="Loading profile">
        <Skeleton className="h-8 w-40 mb-2" />
        <Skeleton className="h-4 w-64 mb-6" />
        <div className="grid gap-4 lg:grid-cols-3 xl:grid-cols-12">
          <Skeleton className="h-64 lg:col-span-1 xl:col-span-4 rounded-xl" />
          <Skeleton className="h-96 lg:col-span-2 xl:col-span-8 rounded-xl" />
        </div>
      </div>
    );

  return (
    <div>
      <ProfileHeader
        userData={userData}
        verificationData={verificationData}
      />
      <div role="tablist" aria-label="Profile sections" className="mb-4 inline-flex rounded-lg bg-gray-100 p-1">
        {[
          ["profile", "Profile"],
          ["account", "Account"],
        ].map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`min-h-[44px] px-5 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              tab === key ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "profile" ? (
        <div className="grid gap-4 lg:grid-cols-3 xl:grid-cols-12 items-start">
          <div className="lg:col-span-1 xl:col-span-4">
            <ProfileCard userData={userData} />
          </div>
          <div className="lg:col-span-2 xl:col-span-8">
            <ProfileInformation
              userData={userData}
              onUserUpdate={fetchUserData} // important
            />
          </div>
        </div>
      ) : (
        <AccountSettingsPanel />
      )}
    </div>
  );
};

export default UserProfile;
