import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../../config/api";

const EditProfileModal = ({ userData, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    fullName: userData.fullName || userData.farmerProfile?.fullName || "",
    email: userData.email || "",
    phone: userData.phone || "",
    address: userData.farmerProfile?.address || "",
    village: userData.farmerProfile?.village || "",
    city: userData.farmerProfile?.city || "",
    state: userData.farmerProfile?.state || "",
    pincode: userData.farmerProfile?.pincode || "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/users/${userData._id}`,
        formData
      );
      onUpdate(res.data.user); // update parent with new data
      onClose(); // close modal
      toast.success("Profile updated successfully!", {
        duration: 4000,
        position: "bottom-right",
        style: {
          backgroundColor: "#4CAF50",
          color: "#fff",
          fontWeight: "bold",
          borderRadius: "8px",
        },
      });
    } catch (error) {
      console.error("Failed to update profile", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 rounded-xl shadow-lg w-full md:w-[500px] max-h-[90dvh] overflow-y-auto">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Edit profile</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            "fullName",
            "email",
            "phone",
            "address",
            "village",
            "city",
            "state",
            "pincode",
          ].map((field) => (
            <div key={field}>
              <label className="block text-sm font-medium text-gray-700 capitalize">
                {field}
              </label>
              <input
                name={field}
                value={formData[field]}
                onChange={handleChange}
                className="w-full min-h-[44px] border border-gray-300 rounded-lg px-3 mt-1 text-sm"
                required
              />
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 min-h-[44px] bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfileModal;
