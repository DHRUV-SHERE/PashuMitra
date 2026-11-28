"use client";

import { useEffect, useState, useRef } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Clock, Check, RefreshCw, Loader2, AlertTriangle } from "lucide-react";
import resources from "../../resource";
import { API_BASE_URL } from "../../config/api";
import {
  PageHeader, Panel, StatusBadge, LoadingState, SegmentedTabs,
  primaryBtn, secondaryBtn, inputCls,
} from "../../components/MedicalStore/StoreUI";
import { ReviewsPanel, AccountSettingsPanel } from "../../components/Dashboard";

export default function StoreProfileSchedule() {
  const [profile, setProfile] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [license, setLicense] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [tab, setTab] = useState("profile");
  const [rejectionReason, setRejectionReason] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));
  const pollingRef = useRef(null);

  // Function to fetch verification status only
  const fetchVerificationStatus = async () => {
    try {
      const verificationRes = await axios.get(
        `${API_BASE_URL}/api/verification/status/${user._id}?role=Store`
      );
      const verificationStatus = verificationRes.data.verificationStatus || "not_submitted";
      setRejectionReason(verificationStatus === "rejected" ? verificationRes.data.rejectionReason || "" : "");
      
      return verificationStatus;
    } catch (error) {
      console.warn("Error fetching verification status:", error);
      return "not_submitted";
    }
  };

  const fetchProfileAndSchedule = async () => {
    try {
      const userRes = await axios.get(
        `${API_BASE_URL}/api/users/${user._id}`
      );
      const userData = userRes.data;

      // Fetch initial verification status
      const verificationStatus = await fetchVerificationStatus();

      setProfile({
        storeName: userData.storeProfile?.storeName || "",
        ownerName: userData.storeProfile?.ownerName || "",
        address: userData.storeProfile?.address || "",
        city: userData.storeProfile?.city || "",
        state: userData.storeProfile?.state || "",
        phone: userData.phone || "",
        email: userData.email || "",
        licenseNumber: userData.storeProfile?.licenseNumber || "",
        verificationStatus,
      });

      let scheduleData;
      try {
        const scheduleRes = await axios.get(
          `${API_BASE_URL}/api/schedules/${user._id}`
        );
        scheduleData = scheduleRes.data;
      } catch (err) {
        if (err.response && err.response.status === 404) {
          scheduleData = null;
        }
      }

      const fallbackSchedule = {
        Monday: { available: true, startTime: "09:00", endTime: "21:00" },
        Tuesday: { available: true, startTime: "09:00", endTime: "21:00" },
        Wednesday: { available: true, startTime: "09:00", endTime: "21:00" },
        Thursday: { available: true, startTime: "09:00", endTime: "21:00" },
        Friday: { available: true, startTime: "09:00", endTime: "21:00" },
        Saturday: { available: true, startTime: "10:00", endTime: "19:00" },
        Sunday: { available: false, startTime: "", endTime: "" },
      };

      setSchedule({ ...fallbackSchedule, ...scheduleData });
    } catch (err) {
      console.error("Error fetching data", err);
      setSchedule(null);
    } finally {
      setLoading(false);
    }
  };

  // Start polling for verification status updates
  const startPolling = () => {
    if (pollingRef.current) return; // Already polling
    
    console.log("Starting verification status polling...");
    pollingRef.current = setInterval(async () => {
      try {
        const currentStatus = await fetchVerificationStatus();
        
        // Update profile if status changed
        setProfile(prev => {
          if (prev && prev.verificationStatus !== currentStatus) {
            console.log("Verification status updated:", currentStatus);
            
            // Show toast notification for status changes
            if (currentStatus === "approved") {
              toast.success("Your store has been verified!");
            } else if (currentStatus === "rejected") {
              toast.error("Verification rejected. Please check your documents.");
            }
            
            return { ...prev, verificationStatus: currentStatus };
          }
          return prev;
        });
      } catch (error) {
        console.warn("Polling error:", error);
      }
    }, 5000); // Check every 5 seconds
  };

  // Stop polling
  const stopPolling = () => {
    if (pollingRef.current) {
      console.log("Stopping verification status polling...");
      clearInterval(pollingRef.current);
      pollingRef.current = null;
      setIsPolling(false);
    }
  };

  // Manage polling based on verification status
  useEffect(() => {
    if (!profile?.verificationStatus) return;

    // Start polling when verification is pending
    if (profile.verificationStatus === 'pending' && !isPolling) {
      setIsPolling(true);
      startPolling();
    } 
    // Stop polling when verification is completed (approved or rejected)
    else if ((profile.verificationStatus === 'approved' || profile.verificationStatus === 'rejected') && isPolling) {
      stopPolling();
    }
  }, [profile?.verificationStatus, isPolling]);

  // Initial data fetch
  useEffect(() => {
    fetchProfileAndSchedule();
  }, [user._id]);

  // Cleanup polling on component unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, []);

  const handleProfileChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleScheduleChange = (day, field, value) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const handleUpdateSchedule = async () => {
    try {
      await axios.put(
        `${API_BASE_URL}/api/schedules/${user._id}`,
        schedule
      );
      toast.success("Schedule updated successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Schedule update failed. Try again.");
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const payload = {
        storeProfile: {
          storeName: profile.storeName,
          ownerName: profile.ownerName,
          address: profile.address,
          city: profile.city,
          state: profile.state,
          licenseNumber: profile.licenseNumber,
        },
      };

      await axios.put(`${API_BASE_URL}/api/users/${user._id}`, payload);

      const updatedUser = {
        ...user,
        storeProfile: payload.storeProfile,
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));

      toast.success("Store profile updated successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed. Try again later.");
    }
  };

  const handleLicenseUpload = async (e) => {
    e.preventDefault();
    if (!file || !license) return toast.error("Please fill all fields");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("role", "Store");
      formData.append("licenseNumber", license);

      await axios.post(
        `${API_BASE_URL}/api/verification/upload/${user._id}`,
        formData
      );

      toast.success("Store license uploaded successfully!");

      // Immediately update verification status after upload
      const newStatus = await fetchVerificationStatus();
      setProfile((prev) => ({
        ...prev,
        verificationStatus: newStatus,
      }));

      // Auto-start polling since status should now be "pending"
      if (newStatus === "pending" && !isPolling) {
        setIsPolling(true);
        startPolling();
      }

      setFile(null);
      setLicense("");
    } catch (err) {
      console.error("Upload error:", err);
      toast.error(err.response?.data?.message || "Upload failed. Try again later.");
    } finally {
      setIsUploading(false);
    }
  };

  // Manual refresh function (optional - you can add a refresh button)
  const handleManualRefresh = async () => {
    try {
      const newStatus = await fetchVerificationStatus();
      setProfile((prev) => ({
        ...prev,
        verificationStatus: newStatus,
      }));
      toast.success("Status refreshed!");
    } catch {
      toast.error("Failed to refresh status");
    }
  };

  if (loading || !profile || !schedule) {
    return (
      <>
        <PageHeader title="Profile and schedule" description="Manage your store information and business hours." />
        <Panel>
          <LoadingState label="Loading store profile" />
        </Panel>
      </>
    );
  }

  const labelCls = "block text-sm font-medium text-gray-700 mb-1";
  const readOnlyCls = "bg-gray-100 text-gray-600 cursor-not-allowed";
  const verifyTone = { approved: "green", pending: "amber", rejected: "red" }[profile.verificationStatus] || "gray";
  const verifyLabel =
    { approved: "Verified", pending: "In review", rejected: "Rejected" }[profile.verificationStatus] || "Not submitted";
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return (
    <>
      <PageHeader
        title="Profile and schedule"
        description="Manage your store information, license verification and business hours."
        actions={
          <>
            <StatusBadge tone={verifyTone}>{verifyLabel}</StatusBadge>
            <button type="button" onClick={handleManualRefresh} className={secondaryBtn}>
              <RefreshCw size={16} aria-hidden="true" />
              Refresh status
            </button>
          </>
        }
      />

      {isPolling && (
        <div role="status" className="mb-4 flex items-center gap-2 text-sm text-blue-700">
          <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" aria-hidden="true"></span>
          Auto-checking verification status...
        </div>
      )}

      <div className="mb-4 overflow-x-auto">
        <SegmentedTabs
          label="Profile sections"
          value={tab}
          onChange={setTab}
          tabs={[
            { key: "profile", label: "Profile" },
            { key: "schedule", label: "Schedule" },
            { key: "reviews", label: "Ratings & reviews" },
            { key: "account", label: "Account" },
          ]}
        />
      </div>

      {tab === "reviews" && <ReviewsPanel />}
      {tab === "account" && <AccountSettingsPanel />}

      {(tab === "profile" || tab === "schedule") && (
      <div className={`grid grid-cols-1 gap-4 ${tab === "profile" ? "xl:grid-cols-2" : ""}`}>
        {/* Store info */}
        {tab === "profile" && (
        <Panel
          className="xl:col-span-1"
          title="Store information"
          actions={
            profile.verificationStatus === "approved" ? (
              <span className="flex items-center gap-1">
                <img src={resources.customVerificationMark.src} alt="" className="w-6 h-6" />
                <span className="text-sm font-medium text-green-700">Verified</span>
              </span>
            ) : null
          }
        >
          <div className="space-y-3">
            {["storeName", "ownerName", "email", "phone"].map((field) => (
              <div key={field}>
                <label htmlFor={`store-${field}`} className={`${labelCls} capitalize`}>
                  {field.replace(/([A-Z])/g, " $1")}
                </label>
                <input
                  id={`store-${field}`}
                  type="text"
                  value={profile[field]}
                  onChange={(e) => handleProfileChange(field, e.target.value)}
                  readOnly={["email", "phone"].includes(field)}
                  className={`${inputCls} ${["email", "phone"].includes(field) ? readOnlyCls : ""}`}
                />
              </div>
            ))}

            <div>
              <label htmlFor="store-address" className={labelCls}>Address</label>
              <textarea
                id="store-address"
                rows={3}
                value={profile.address}
                onChange={(e) => handleProfileChange("address", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              ></textarea>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="store-city" className={labelCls}>City</label>
                <input
                  id="store-city"
                  type="text"
                  value={profile.city}
                  onChange={(e) => handleProfileChange("city", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="store-state" className={labelCls}>State</label>
                <input
                  id="store-state"
                  type="text"
                  value={profile.state}
                  onChange={(e) => handleProfileChange("state", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button type="button" onClick={handleUpdateProfile} className={primaryBtn}>
              Update store info
            </button>
          </div>
        </Panel>
        )}

        {/* Weekly schedule */}
        {tab === "schedule" && (
        <Panel
          className="xl:col-span-1"
          title="Weekly schedule"
          description="Days and hours your store is open"
          padded={false}
        >
          <ul className="divide-y divide-gray-100">
            {Object.entries(schedule)
              .filter(([day]) => !["_id", "userId", "__v"].includes(day) && days.includes(day))
              .map(([day, data]) => (
                <li
                  key={day}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 sm:px-5 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-sm text-gray-900 w-24">{day}</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={data.available}
                        onChange={(e) => handleScheduleChange(day, "available", e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Open</span>
                    </label>
                  </div>

                  {data.available ? (
                    <div className="flex items-center gap-2 text-sm">
                      <input
                        type="time"
                        aria-label={`${day} opening time`}
                        value={data.startTime}
                        onChange={(e) => handleScheduleChange(day, "startTime", e.target.value)}
                        className="h-8 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-gray-500">to</span>
                      <input
                        type="time"
                        aria-label={`${day} closing time`}
                        value={data.endTime}
                        onChange={(e) => handleScheduleChange(day, "endTime", e.target.value)}
                        className="h-8 rounded-md border border-gray-300 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500">Closed</span>
                  )}
                </li>
              ))}
          </ul>
          <div className="px-4 sm:px-5 py-3 border-t border-gray-200 flex justify-end">
            <button type="button" onClick={handleUpdateSchedule} className={primaryBtn}>
              Update business hours
            </button>
          </div>
        </Panel>
        )}

        {/* License verification */}
        {tab === "profile" && (
        <Panel
          className="xl:col-span-1 self-start"
          title="Store license"
          actions={<StatusBadge tone={verifyTone}>{verifyLabel}</StatusBadge>}
        >
          {profile.verificationStatus === "approved" ? (
            <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <Check size={16} className="text-green-700 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-green-800 font-medium text-sm">Verification successful</p>
                <p className="text-green-700 text-sm">Your store license has been verified by the admin.</p>
              </div>
            </div>
          ) : profile.verificationStatus === "pending" ? (
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <Clock size={16} className="text-amber-700 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-amber-800 font-medium text-sm">Verification in process</p>
                <p className="text-amber-700 text-sm mt-1">
                  Your store license has been submitted. Please wait for admin approval.{" "}
                  {isPolling && "(Auto-checking for updates...)"}
                </p>
              </div>
            </div>
          ) : profile.verificationStatus === "rejected" ? (
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertTriangle size={16} className="text-red-700 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-red-800 font-medium text-sm">Verification rejected</p>
                <p className="text-red-700 text-sm mt-1">
                  Your store license was rejected. Please upload correct documents and try again.
                </p>
                {rejectionReason && (
                  <p className="text-red-800 text-sm mt-2"><strong>Reason:</strong> {rejectionReason}</p>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleLicenseUpload} className="space-y-3">
              <div>
                <label htmlFor="store-license" className={labelCls}>License number</label>
                <input
                  id="store-license"
                  type="text"
                  placeholder="Enter your store license number"
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>

              <div>
                <label htmlFor="store-license-file" className={labelCls}>License document</label>
                <div className="border border-dashed border-gray-300 rounded-lg p-3 bg-gray-50">
                  <input
                    id="store-license-file"
                    type="file"
                    accept="image/*,.pdf"
                    className="w-full text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    onChange={(e) => setFile(e.target.files[0])}
                    required
                  />
                  <p className="text-gray-500 text-xs mt-2">Supported formats: JPG, PNG, PDF (Max 5MB)</p>
                </div>
              </div>

              <button type="submit" disabled={isUploading} className={`${primaryBtn} w-full`}>
                {isUploading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    Uploading...
                  </>
                ) : (
                  "Upload for verification"
                )}
              </button>
            </form>
          )}
        </Panel>
        )}
      </div>
      )}
    </>
  );
}
