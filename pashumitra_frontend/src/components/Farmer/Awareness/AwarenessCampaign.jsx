"use client";
import React, { useState, useEffect } from "react";
import { Megaphone, Phone, MapPin, Calendar, Users } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { EmptyState, StatusBadge } from "../../Dashboard";
import MyCampaigns from "./MyCampaigns";
import resource from "../../../resource";
import { API_BASE_URL, api } from "../../../config/api";

export default function AwarenessCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [formData, setFormData] = useState({
    animalType: "",
    selectedAnimals: [],
    animalsCount: "",
    membersAttending: 1,
    remarks: "",
  });
  const [view, setView] = useState("browse");
  const [myRegs, setMyRegs] = useState([]);
  const [regsLoading, setRegsLoading] = useState(true);
  const registrations = myRegs.filter((r) => r.campaign?._id).map((r) => r.campaign._id);

  // Farmer registrations (includes registration ids needed for cancelling)
  const fetchRegs = async () => {
    try {
      const res = await api.get("/api/campaign-registrations/farmer/me");
      setMyRegs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load your registrations");
    } finally {
      setRegsLoading(false);
    }
  };

  // Active campaigns
  const fetchCampaigns = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/campaigns/active`);
      setCampaigns(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load campaigns");
    }
  };

  useEffect(() => {
    fetchRegs();
    fetchCampaigns();
  }, []);

  const refreshAll = () => {
    fetchRegs();
    fetchCampaigns();
  };

  // Handle checkbox change
  const toggleAnimal = (animal) => {
    setFormData((prev) => {
      const updated = prev.selectedAnimals.includes(animal)
        ? prev.selectedAnimals.filter((a) => a !== animal)
        : [...prev.selectedAnimals, animal];
      return { ...prev, selectedAnimals: updated };
    });
  };

  // Register Farmer
  const handleRegister = async () => {
    try {
      const farmer = JSON.parse(localStorage.getItem("user"));
      if (!farmer?._id) {
        toast.error("Please login as Farmer first!");
        return;
      }

      // Validation for with_animals campaigns
      if (selectedCampaign.campaignType === "with_animals") {
        if (
          formData.selectedAnimals.length === 0 &&
          !formData.animalType.trim()
        ) {
          toast.error(
            "Select at least one animal or enter custom animal type."
          );
          return;
        }
        if (!formData.animalsCount) {
          toast.error("Please enter number of animals.");
          return;
        }
      }

      const payload = {
        campaignId: selectedCampaign._id,
        farmerId: farmer._id,
        animalsCount: formData.animalsCount,
        membersAttending: formData.membersAttending,
        remarks: formData.remarks,
        animalType: formData.selectedAnimals.join(", ") || formData.animalType,
      };

      await axios.post(
        `${API_BASE_URL}/api/campaign-registrations/register`,
        payload
      );

      // Refresh registrations and seat counts from the server
      refreshAll();

      toast.success("Registered successfully!", {
        duration: 4000,
        position: "bottom-right",
        style: {
          backgroundColor: "#4CAF50",
          color: "#fff",
          fontWeight: "bold",
          borderRadius: "8px",
        },
      });

      setSelectedCampaign(null);
      setFormData({
        animalType: "",
        selectedAnimals: [],
        animalsCount: "",
        membersAttending: 1,
        remarks: "",
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed", {
        duration: 4000,
        position: "bottom-right",
        style: {
          backgroundColor: "#f44336",
          color: "#fff",
          fontWeight: "bold",
          borderRadius: "8px",
        },
      });
    }
  };

  const subTabs = [
    { key: "browse", label: "Active campaigns" },
    { key: "mine", label: `My campaigns (${myRegs.filter((r) => r.campaign).length})` },
  ];

  return (
    <div>
      <div role="tablist" aria-label="Campaign views" className="mb-4 inline-flex rounded-lg bg-gray-100 p-1">
        {subTabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={view === t.key}
            onClick={() => setView(t.key)}
            className={`min-h-[44px] px-4 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              view === t.key ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === "mine" && <MyCampaigns regs={myRegs} loading={regsLoading} onChanged={refreshAll} />}

      {view === "browse" && campaigns.length === 0 && (
        <EmptyState icon={Megaphone} title="No active campaigns" description="Health camps and awareness campaigns will appear here." />
      )}
      <div className={`grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4 ${view === "browse" ? "" : "hidden"}`}>
        {campaigns.map((camp) => (
          <div
            key={camp._id}
            className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col"
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-semibold text-gray-900">{camp.title}</h3>
              {camp.status && (
                <StatusBadge tone={camp.status === "ongoing" ? "green" : camp.status === "upcoming" ? "blue" : "gray"}>
                  {camp.status}
                </StatusBadge>
              )}

              {registrations.includes(camp._id) && (
                <div className="flex items-center gap-1 text-green-600 font-semibold text-sm">
                  <span>Registered</span>
                  <img
                    src={resource.customVerificationMark.src}
                    alt="Registered"
                    className="w-4 h-4"
                  />
                </div>
              )}
            </div>

            {/* Dates & Time */}
            <div className="flex flex-wrap gap-4 mb-3 text-gray-600 text-sm">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {new Date(camp.startDate).toLocaleDateString()} →{" "}
                {new Date(camp.endDate).toLocaleDateString()}
              </div>
              {camp.startTime && camp.endTime && (
                <div className="flex items-center gap-1">
                  {camp.startTime} - {camp.endTime}
                </div>
              )}
            </div>

            {/* Location */}
            {camp.location && (
              <div className="flex items-center gap-1 text-gray-700 mb-3">
                <MapPin className="w-4 h-4" /> {camp.location}
              </div>
            )}

            {/* Description */}
            {camp.description && (
              <p className="text-gray-700 mb-3">{camp.description}</p>
            )}

            {/* Extra Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600 mb-4">
              {(camp.organizerOrg || camp.organizerName) && (
                <p>
                  <b>Organizer:</b> {camp.organizerOrg || camp.organizerName}
                </p>
              )}
              {camp.contact && (
                <p>
                  <b>Contact:</b> {camp.contact}
                </p>
              )}
              {camp.benefits && (
                <p>
                  <b>Benefits:</b> {camp.benefits}
                </p>
              )}
              {camp.animalType && (
                <p>
                  <b>Animal Type:</b> {camp.animalType}
                </p>
              )}
              {camp.maxParticipants && (
                <p>
                  <b>Max Participants:</b> {camp.maxParticipants}
                </p>
              )}
            </div>

            {/* Register Button */}
            {!registrations.includes(camp._id) && (
              <button
                className="w-full min-h-[44px] mt-auto bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors duration-150"
                onClick={() => setSelectedCampaign(camp)}
              >
                Register
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Registration Modal */}
      <>
        {selectedCampaign && (
          <div
            className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4"
          >
            <div
              className="bg-white rounded-xl shadow-lg p-5 w-full max-w-lg max-h-[90dvh] overflow-y-auto"
            >
              <h3 className="text-base font-semibold mb-4 text-gray-900">
                Register for {selectedCampaign.title}
              </h3>

              {/* Show details */}
              <div className="text-sm text-gray-700 mb-4 space-y-1">
                <p>
                  <Calendar className="w-4 h-4 inline" />{" "}
                  {new Date(selectedCampaign.startDate).toLocaleDateString()} →{" "}
                  {new Date(selectedCampaign.endDate).toLocaleDateString()}
                </p>
                <p>Location: {selectedCampaign.location}</p>
                {selectedCampaign.organizerOrg && (
                  <p>Organizer: {selectedCampaign.organizerOrg}</p>
                )}
                {selectedCampaign.benefits && (
                  <p>Benefits: {selectedCampaign.benefits}</p>
                )}
                {selectedCampaign.contact && (
                  <p>Contact: {selectedCampaign.contact}</p>
                )}
              </div>

              {/* If with_animals campaign → show extra inputs */}
              {selectedCampaign.campaignType === "with_animals" && (
                <div className="mb-3">
                  <label className="block text-sm mb-1 text-gray-600">
                    Select Animal Type
                  </label>
                  <div className="flex gap-4 flex-wrap mb-2">
                    {selectedCampaign.animalType
                      ?.split(",")
                      .map((animal, idx) => (
                        <label key={idx} className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={formData.selectedAnimals.includes(
                              animal.trim()
                            )}
                            onChange={() => toggleAnimal(animal.trim())}
                          />
                          <span>{animal.trim()}</span>
                        </label>
                      ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Other Animal (Optional)"
                    value={formData.animalType}
                    onChange={(e) =>
                      setFormData({ ...formData, animalType: e.target.value })
                    }
                    className="border rounded-lg px-3 py-2 w-full"
                  />
                </div>
              )}

              {/* Animals Count */}
              {selectedCampaign.campaignType === "with_animals" && (
                <div className="mb-3">
                  <label className="block text-sm mb-1 text-gray-600">
                    No. of Animals
                  </label>
                  <input
                    type="number"
                    value={formData.animalsCount}
                    onChange={(e) =>
                      setFormData({ ...formData, animalsCount: e.target.value })
                    }
                    className="border rounded-lg px-3 py-2 w-full"
                  />
                </div>
              )}

              {/* Members Attending */}
              <div className="mb-3">
                <label className="block text-sm mb-1 text-gray-600">
                  Members Attending
                </label>
                <input
                  type="number"
                  value={formData.membersAttending}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      membersAttending: e.target.value,
                    })
                  }
                  className="border rounded-lg px-3 py-2 w-full"
                />
              </div>

              {/* Remarks */}
              <div className="mb-3">
                <label className="block text-sm mb-1 text-gray-600">
                  Remarks
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) =>
                    setFormData({ ...formData, remarks: e.target.value })
                  }
                  className="border rounded-lg px-3 py-2 w-full"
                  placeholder="Any special note..."
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => setSelectedCampaign(null)}
                  className="px-4 min-h-[44px] bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRegister}
                  className="px-4 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
                >
                  Confirm Registration
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    </div>
  );
}
