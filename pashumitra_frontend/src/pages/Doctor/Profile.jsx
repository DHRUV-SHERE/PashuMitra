"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast"; // Make sure it's installed
import { Check, User, CalendarClock, Star, Settings } from "lucide-react";
import resources from "../../resource";
import { API_BASE_URL } from "../../config/api";
import { PageHeader, Panel, StatusBadge, Skeleton, ReviewsPanel, AccountSettingsPanel } from "../../components/Dashboard";

export default function ProfileSchedule() {
  const [tab, setTab] = useState(() => {
    try {
      const t = new URLSearchParams(window.location.search).get("tab");
      return ["profile", "schedule", "reviews", "account"].includes(t) ? t : "profile";
    } catch {
      return "profile";
    }
  });
  const [profile, setProfile] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [license, setLicense] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const vetSpecializations = [
    "General Veterinary Medicine",
    "Small Animal Medicine",
    "Large Animal Medicine",
    "Equine Medicine",
    "Canine and Feline Practice",
    "Food Animal Medicine",
    "Poultry Medicine",
    "Wildlife and Zoo Medicine",
    "Exotic Animal Medicine",
    "Veterinary Surgery",
    "Veterinary Internal Medicine",
    "Veterinary Dermatology",
    "Veterinary Ophthalmology",
    "Veterinary Dentistry",
    "Veterinary Anesthesiology",
    "Veterinary Radiology & Imaging",
    "Veterinary Pathology",
    "Veterinary Microbiology",
    "Veterinary Pharmacology",
    "Veterinary Parasitology",
    "Veterinary Public Health",
    "Veterinary Toxicology",
    "Veterinary Epidemiology",
    "Veterinary Oncology",
    "Veterinary Neurology",
    "Veterinary Nutrition",
    "Aquatic Animal Health",
    "Dairy Science",
    "Animal Reproduction & Gynecology",
    "Veterinary Emergency & Critical Care",
    "Veterinary Preventive Medicine",
    "Veterinary Biotechnology",
    "other",
  ];

  const user = JSON.parse(localStorage.getItem("user"));

  const fetchProfileAndSchedule = async () => {
    try {
      const userRes = await axios.get(
        `${API_BASE_URL}/api/users/${user._id}`
      );
      const userData = userRes.data;

      // ✅ Fetch live verification status
      let verificationStatus = "not_submitted";
      try {
        const verificationRes = await axios.get(
          `${API_BASE_URL}/api/verification/status/${user._id}?role=Doctor`
        );
        verificationStatus =
          verificationRes.data.verificationStatus || "pending";
      } catch (err) {
        console.warn(
          "Verification status not found, defaulting to not_submitted"
        );
      }

      setProfile({
        fullName: userData.doctorProfile?.fullName || "",
        specialization: userData.doctorProfile?.specialization || "",
        hospitalname: userData.doctorProfile?.hospitalname || "",
        experience: userData.doctorProfile?.experience || "",
        state: userData.doctorProfile?.state || "",
        city: userData.doctorProfile?.city || "",
        phone: userData.phone || "",
        email: userData.email || "",
        fee: userData.doctorProfile?.fee || 0,
        verificationStatus, // ✅ this now uses real-time value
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
        } else {
          console.error("Error fetching schedule:", err);
        }
      }

      const fallbackSchedule = {
        Monday: { available: true, startTime: "09:00", endTime: "17:00" },
        Tuesday: { available: true, startTime: "09:00", endTime: "17:00" },
        Wednesday: { available: true, startTime: "09:00", endTime: "17:00" },
        Thursday: { available: true, startTime: "09:00", endTime: "17:00" },
        Friday: { available: true, startTime: "09:00", endTime: "17:00" },
        Saturday: { available: true, startTime: "10:00", endTime: "14:00" },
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

  useEffect(() => {
    fetchProfileAndSchedule();
  }, [user._id]);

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
      console.error("Error updating schedule", err);
      toast.error(err.response?.data?.message || "Schedule update failed. Try again.");
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const payload = {
        phone: profile.phone,
        email: profile.email,
        fullName: profile.fullName,
        specialization: profile.specialization,
        hospitalname: profile.hospitalname,
        experience: profile.experience,
        state: profile.state,
        city: profile.city,
        fee: profile.fee,
        schedule,
      };

      await axios.put(`${API_BASE_URL}/api/users/${user._id}`, payload);

      const updatedUser = {
        ...user,
        doctorProfile: {
          ...(user.doctorProfile || {}),
          fullName: profile.fullName,
          specialization: profile.specialization,
          hospitalname: profile.hospitalname,
          experience: profile.experience,
          state: profile.state,
          city: profile.city,
          fee: profile.fee,
        },
        displayName: profile.fullName,
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));

      toast.success("Profile updated successfully");
    } catch (err) {
      console.error("Error updating profile", err);
      toast.error(err.response?.data?.message || "Update failed. Try again later.");
    }
  };

  const handleVerificationUpload = async (e) => {
    e.preventDefault();
    if (!file || !license) return toast.error("Fill all fields");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("role", "Doctor");
      formData.append("licenseNumber", license);

      await axios.post(
        `${API_BASE_URL}/api/verification/upload/${user._id}`,
        formData
      );

      toast.success("Verification uploaded successfully!");
      setFile(null);
      setLicense("");

      // ✅ Immediately fetch updated verification status
      const verificationRes = await axios.get(
        `${API_BASE_URL}/api/verification/status/${user._id}?role=Doctor`
      );
      setProfile((prev) => ({
        ...prev,
        verificationStatus:
          verificationRes.data.verificationStatus || "pending",
      }));
    } catch (err) {
      console.error("Upload error:", err);
      toast.error(err.response?.data?.message || "Upload failed. Try again later.");
    } finally {
      setIsUploading(false);
    }
  };

  if (loading || !profile || !schedule) {
    return (
      <>
        <PageHeader
          title="Profile & schedule"
          description="Manage your personal information, availability and verification."
        />
        <div className="grid gap-4 xl:grid-cols-12" aria-busy="true">
          <Skeleton className="h-96 w-full xl:col-span-4 animate-pulse" />
          <Skeleton className="h-96 w-full xl:col-span-5 animate-pulse" />
          <Skeleton className="h-96 w-full xl:col-span-3 animate-pulse" />
        </div>
      </>
    );
  }

  const inputCls =
    "w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const labelCls = "block text-sm font-medium text-gray-700 mb-1";
  const primaryBtn =
    "inline-flex items-center justify-center min-h-[36px] px-3 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-colors duration-150";

  const verificationTone =
    profile.verificationStatus === "approved"
      ? "green"
      : profile.verificationStatus === "pending"
      ? "amber"
      : profile.verificationStatus === "rejected"
      ? "red"
      : "gray";
  const verificationLabel =
    profile.verificationStatus === "approved"
      ? "Verified"
      : profile.verificationStatus === "pending"
      ? "Verification pending"
      : profile.verificationStatus === "rejected"
      ? "Verification rejected"
      : "Not verified";

  return (
    <>
      <PageHeader
        title="Profile & schedule"
        description="Manage your personal information, availability and verification."
        actions={
          <span className="inline-flex items-center gap-2">
            {profile.verificationStatus === "approved" && (
              <img
                src={resources.customVerificationMark.src}
                alt=""
                className="w-6 h-6"
              />
            )}
            <StatusBadge tone={verificationTone}>{verificationLabel}</StatusBadge>
          </span>
        }
      />

      <div
        role="tablist"
        aria-label="Profile sections"
        className="mb-4 inline-flex max-w-full overflow-x-auto gap-1 rounded-lg bg-gray-100 p-1"
      >
        {[
          { id: "profile", label: "Profile", icon: User },
          { id: "schedule", label: "Schedule & verification", icon: CalendarClock },
          { id: "reviews", label: "Ratings & reviews", icon: Star },
          { id: "account", label: "Account", icon: Settings },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap min-h-[36px] px-3 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              tab === t.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <t.icon className="w-4 h-4" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "reviews" && <ReviewsPanel />}
      {tab === "account" && <AccountSettingsPanel />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Personal Info */}
        {tab === "profile" && (
        <Panel
          title="Personal information"
          className="xl:col-span-6"
          actions={
            <button type="button" onClick={handleUpdateProfile} className={primaryBtn}>
              Update profile
            </button>
          }
        >
          <div className="space-y-3">
            {["fullName", "email", "phone", "experience"].map((field) => (
              <div key={field}>
                <label htmlFor={`profile-${field}`} className={`${labelCls} capitalize`}>
                  {field.replace(/([A-Z])/g, " $1")}
                </label>
                <input
                  id={`profile-${field}`}
                  type="text"
                  value={profile[field]}
                  onChange={(e) => handleProfileChange(field, e.target.value)}
                  className={inputCls}
                />
              </div>
            ))}

            <div>
              <label htmlFor="profile-specialization" className={labelCls}>
                Specialization
              </label>
              <select
                id="profile-specialization"
                value={profile.specialization}
                onChange={(e) =>
                  handleProfileChange("specialization", e.target.value)
                }
                className={inputCls}
              >
                <option value="">Select Specialization</option>
                {vetSpecializations.map((specialization) => (
                  <option key={specialization} value={specialization}>
                    {specialization}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-fee" className={labelCls}>
                Consultation fee (₹)
              </label>
              <input
                id="profile-fee"
                type="number"
                value={profile.fee}
                onChange={(e) => handleProfileChange("fee", e.target.value)}
                className={inputCls}
                min="0"
              />
            </div>
          </div>
        </Panel>
        )}

        {/* Weekly Schedule */}
        {tab === "schedule" && (
        <Panel
          title="Weekly schedule"
          description="Set the days and hours farmers can book you."
          className="xl:col-span-8"
          padded={false}
          actions={
            <button type="button" onClick={handleUpdateSchedule} className={primaryBtn}>
              Update schedule
            </button>
          }
        >
          <ul className="divide-y divide-gray-100">
            {Object.entries(schedule)
              .filter(([day]) =>
                [
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                  "Sunday",
                ].includes(day)
              )
              .map(([day, daySchedule]) => (
                <li
                  key={day}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 sm:px-5 py-3"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-4 sm:gap-6">
                    <span className="font-medium text-sm text-gray-900 w-24">
                      {day}
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={daySchedule.available}
                        onChange={(e) =>
                          handleScheduleChange(day, "available", e.target.checked)
                        }
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Available</span>
                    </label>
                  </div>

                  {daySchedule.available ? (
                    <div className="flex items-center gap-2 text-sm">
                      <input
                        type="time"
                        aria-label={`${day} start time`}
                        value={daySchedule.startTime}
                        onChange={(e) =>
                          handleScheduleChange(day, "startTime", e.target.value)
                        }
                        className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <span className="text-gray-500">to</span>
                      <input
                        type="time"
                        aria-label={`${day} end time`}
                        value={daySchedule.endTime}
                        onChange={(e) =>
                          handleScheduleChange(day, "endTime", e.target.value)
                        }
                        className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500">Unavailable</span>
                  )}
                </li>
              ))}
          </ul>
        </Panel>
        )}

        {/* Doctor Verification */}
        {tab === "schedule" && (
        <Panel title="Doctor verification" className="xl:col-span-4 h-fit">
          {["not_submitted", "rejected", ""].includes(
            profile.verificationStatus
          ) ? (
            <form onSubmit={handleVerificationUpload} className="space-y-4">
              <div>
                <label htmlFor="license-number" className={labelCls}>
                  License number
                </label>
                <input
                  id="license-number"
                  type="text"
                  placeholder="Enter your medical license number"
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>

              <div>
                <label htmlFor="license-file" className={labelCls}>
                  Upload license document
                </label>
                <div className="border-2 border-dashed border-gray-200 rounded-lg p-3 bg-gray-50">
                  <input
                    id="license-file"
                    type="file"
                    accept="image/*,.pdf"
                    className="w-full text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    onChange={(e) => setFile(e.target.files[0])}
                    required
                  />
                  <p className="text-gray-500 text-xs mt-2">
                    Supported formats: JPG, PNG, PDF (Max 5MB)
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className={`${primaryBtn} w-full gap-2 disabled:opacity-60`}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Uploading...
                  </>
                ) : (
                  "Submit for verification"
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {profile.verificationStatus === "pending" && (
                <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <span className="w-2.5 h-2.5 mt-1.5 rounded-full bg-amber-500 flex-shrink-0" aria-hidden="true"></span>
                  <div>
                    <p className="text-amber-800 text-sm font-medium">
                      Verification under review
                    </p>
                    <p className="text-amber-700 text-sm mt-1">
                      Your license document has been submitted and is currently
                      being reviewed by our team. You'll be notified once
                      verified.
                    </p>
                  </div>
                </div>
              )}
              {profile.verificationStatus === "approved" && (
                <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Check size={14} className="text-white" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-green-800 text-sm font-semibold">
                      Verification successful
                    </p>
                    <p className="text-green-700 text-sm">
                      Your medical license has been verified.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </Panel>
        )}
      </div>
    </>
  );
}
