import { useState, useEffect } from "react";
import { Edit, Check } from "lucide-react";
import EditProfileModal from "./EditProfile";
import axios from "axios";
import toast from "react-hot-toast"; // for better user feedback
import resources from "../../../resource";
import { API_BASE_URL } from "../../../config/api";
import { Panel } from "../../Dashboard";

const ProfileInformation = ({ userData, onUserUpdate }) => {
  const [showModal, setShowModal] = useState(false);
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState("not_submitted");
  const [isVerified, setIsVerified] = useState(false);

  // Fetch verification status based on User._id (and role comes from userData.role)
  const fetchVerificationStatus = async () => {
    if (!userData?._id || !userData?.role) return;

    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/verification/status/${userData._id}?role=${userData.role}`
      );
      setVerificationStatus(res.data.verificationStatus);
      setIsVerified(res.data.isVerified);
    } catch (err) {
      console.error("Failed to fetch verification status", err);
    }
  };

  useEffect(() => {
    fetchVerificationStatus(); // runs once on mount
  }, [userData?._id, userData?.role]);

  // Upload verification document
  const handleVerificationUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Please select a file");

    const formData = new FormData();
    formData.append("document", file);
    formData.append("role", userData.role);

    try {
      setIsUploading(true);
      await axios.post(
        `${API_BASE_URL}/api/verification/upload/${userData._id}`,
        formData
      );
      toast.success("Verification document submitted!");

      setFile(null); // clear file input

      await fetchVerificationStatus(); // fetch updated status immediately
      await onUserUpdate(); // refresh parent if needed
    } catch (err) {
      console.error(err);
      toast.error("Failed to upload document");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Panel
        title="Profile information"
        actions={
          <button
            className="bg-blue-600 hover:bg-blue-700 text-white min-h-[44px] px-4 rounded-lg flex items-center text-sm font-medium transition-colors duration-150"
            onClick={() => setShowModal(true)}
          >
            <Edit className="mr-2" size={16} aria-hidden="true" />
            Edit Profile
          </button>
        }
      >

        {showModal && (
          <EditProfileModal
            userData={userData}
            onClose={() => setShowModal(false)}
            onUpdate={onUserUpdate}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoField label="Email" value={userData.email} />
          <InfoField label="Phone Number" value={userData.phone} />
          <InfoField
            label="Full Name"
            value={userData.fullName || userData.farmerProfile?.fullName}
          />
          <InfoField label="Address" value={userData.farmerProfile?.address} />
          <InfoField label="Village" value={userData.farmerProfile?.village} />
          <InfoField
            label="City/District"
            value={userData.farmerProfile?.city}
          />
          <InfoField label="State" value={userData.farmerProfile?.state} />
          <InfoField label="Pin-Code" value={userData.farmerProfile?.pincode} />
        </div>
      </Panel>

      {/* Verification Section */}
<Panel title={`${userData.role} verification`}>
  <div className="mb-4 flex flex-wrap items-center gap-3">
    {isVerified && (
      <span className="text-green-700 text-xs font-semibold bg-green-50 px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-green-200">
        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
        Verified
      </span>
    )}
  </div>

  {verificationStatus === "not_submitted" || verificationStatus === "rejected" ? (
    <form className="space-y-4 max-w-xl" onSubmit={handleVerificationUpload}>
      <label className="block w-full cursor-pointer">
        <span className="text-gray-800 text-sm font-medium mb-2 block">Upload Document</span>
        <div className="flex items-center justify-between min-h-[44px] border-2 border-dashed border-gray-200 rounded-lg px-4 py-2 hover:border-blue-400 hover:bg-blue-50 transition-colors duration-150 bg-gray-50">
          <span className={`text-sm truncate max-w-[70%] ${file?.name ? "text-gray-900 font-medium" : "text-gray-500"}`}>
            {file?.name || "Choose an image or PDF..."}
          </span>
          <div className="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Browse
          </div>
          <input
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0])}
          />
        </div>
      </label>

      <button
        type="submit"
        disabled={isUploading}
        className="flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] bg-blue-600 text-white px-5 rounded-lg hover:bg-blue-700 transition-colors duration-150 disabled:opacity-50 text-sm font-medium"
      >
        {isUploading ? (
          <>
            <img
              src={resources.CustomLoader.src}
              alt="Loading"
              className="w-5 h-5 animate-spin"
            />
            Uploading...
          </>
        ) : (
          "Submit for Verification"
        )}
      </button>
    </form>
  ) : (
    <div className="text-sm space-y-3">
      {verificationStatus === "pending" && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <span className="w-2.5 h-2.5 mt-1.5 rounded-full bg-amber-500 flex-shrink-0" aria-hidden="true"></span>
          <div>
            <p className="text-amber-800 font-medium">Verification Under Review</p>
            <p className="text-amber-700 mt-1">Your document has been submitted and is currently being reviewed by our team.</p>
          </div>
        </div>
      )}
      {verificationStatus === "approved" && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
            <Check className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-green-800 font-semibold">Verification Successful</p>
            <p className="text-green-700 text-sm mt-0.5">Your account has been verified.</p>
          </div>
        </div>
      )}
    </div>
  )}
</Panel>
    </div>
  );
};

const InfoField = ({ label, value }) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 min-h-[40px] break-words">
        {value}
      </div>
    </div>
  );
};

export default ProfileInformation;
