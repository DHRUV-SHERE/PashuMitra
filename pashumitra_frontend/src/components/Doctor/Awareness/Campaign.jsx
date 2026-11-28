"use client";

import { useState, useEffect } from "react";
import { Target, Calendar, Users, ArrowRight, Plus } from "lucide-react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { API_BASE_URL, api } from "../../../config/api";
import { Panel, EmptyState, StatusBadge, DataTable } from "../../Dashboard";
import { ConfirmDialog, errMsg, fmtDate } from "../common";
import CampaignRegistrations from "./CampaignRegistrations";

const CampaignsTab = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [doctorId, setDoctorId] = useState(null);
  const [doctorName, setDoctorName] = useState("");
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [history, setHistory] = useState([]);
  const [regsFor, setRegsFor] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    title: "",
    description: "",
    location: "",
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    organizerOrg: "",
    benefits: "",
    contact: "",
    campaignType: "awareness",
    animalType: "",
    selectedAnimals: [], // ✅ checkbox values
    maxParticipants: "",
  });

  // ✅ Fetch Doctor Info (Logged-in user)
  useEffect(() => {
    const fetchDoctor = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        if (!storedUser?._id) return;
        setDoctorId(storedUser._id);

        // Doctor details fetch करायचे असल्यास
        const res = await axios.get(
          `${API_BASE_URL}/api/users/${storedUser._id}`
        );
        setDoctorName(res.data.name);
      } catch (err) {
        console.error("Error fetching doctor", err);
      }
    };
    fetchDoctor();
  }, []);

  // ✅ Handle Checkbox Change
  const handleAnimalCheckbox = (animal) => {
    setNewCampaign((prev) => {
      const updated = prev.selectedAnimals.includes(animal)
        ? prev.selectedAnimals.filter((a) => a !== animal)
        : [...prev.selectedAnimals, animal];
      return { ...prev, selectedAnimals: updated };
    });
  };

  // Fetch my campaigns only (organizer = logged-in doctor)
  const loadCampaigns = async () => {
    try {
      const res = await api.get("/api/campaigns/mine");
      setCampaigns(res.data || []);
    } catch (err) {
      toast.error(errMsg(err, "Could not load your campaigns"));
    }
  };
  const loadHistory = async (id) => {
    if (!id) return;
    try {
      const res = await api.get(`/api/campaigns/history/${id}`);
      setHistory(res.data || []);
    } catch (err) {
      toast.error(errMsg(err, "Could not load past campaigns"));
    }
  };
  useEffect(() => {
    loadCampaigns();
  }, []);
  useEffect(() => {
    loadHistory(doctorId);
  }, [doctorId]);

  // ✅ Handle Create Campaign
  const handleCreateCampaign = async () => {
    if (
      !newCampaign.title ||
      !newCampaign.description ||
      !newCampaign.startDate
    ) {
      toast.error("Please fill in Title, Description, and Start Date.", {
        duration: 4000,
        position: "bottom-right",
        style: {
          backgroundColor: "#f44336", // red
          color: "#fff",
          fontWeight: "bold",
          borderRadius: "8px",
        },
      });
      return;
    }

    if (newCampaign.campaignType === "with_animals") {
      if (
        newCampaign.selectedAnimals.length === 0 &&
        !newCampaign.animalType.trim()
      ) {
        toast.error(
          "Please select at least one animal or enter a custom animal type.",
          {
            duration: 4000,
            position: "bottom-right",
            style: {
              backgroundColor: "#f44336",
              color: "#fff",
              fontWeight: "bold",
              borderRadius: "8px",
            },
          }
        );
        return;
      }
    }

    const payload = {
      ...newCampaign,
      organizerDoctor: doctorId,
      animalType:
        newCampaign.selectedAnimals.join(", ") || newCampaign.animalType,
    };

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/campaigns/create`,
        payload
      );
      if (res?.data) loadCampaigns();

      // Reset form
      setNewCampaign({
        title: "",
        description: "",
        location: "",
        startDate: "",
        endDate: "",
        startTime: "",
        endTime: "",
        organizerOrg: "",
        benefits: "",
        contact: "",
        campaignType: "awareness",
        animalType: "",
        selectedAnimals: [],
        maxParticipants: "",
      });
      setShowForm(false);

      // ✅ Success toast
      toast.success("Campaign created successfully!", {
        duration: 4000,
        position: "bottom-right",
        style: {
          backgroundColor: "#4CAF50", // green
          color: "#fff",
          fontWeight: "bold",
          borderRadius: "8px",
        },
      });
    } catch (err) {
      console.error("Error creating campaign", err);
      toast.error(errMsg(err, "Error saving campaign"), {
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">My campaigns</h2>
          <p className="text-sm text-gray-600">{campaigns.length} campaigns</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> {showForm ? "Close form" : "Create campaign"}
        </button>
      </div>

      {/* Create Campaign Form */}
      <>
        {showForm && (
          <Panel title="New campaign">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Campaign Title"
                value={newCampaign.title}
                onChange={(e) =>
                  setNewCampaign({ ...newCampaign, title: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Organization Name"
                value={newCampaign.organizerOrg}
                onChange={(e) =>
                  setNewCampaign({
                    ...newCampaign,
                    organizerOrg: e.target.value,
                  })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              <input
                type="text"
                placeholder="Location"
                value={newCampaign.location}
                onChange={(e) =>
                  setNewCampaign({ ...newCampaign, location: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Benefits"
                value={newCampaign.benefits}
                onChange={(e) =>
                  setNewCampaign({ ...newCampaign, benefits: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              {/* Dates with labels */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={newCampaign.startDate}
                  onChange={(e) =>
                    setNewCampaign({
                      ...newCampaign,
                      startDate: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={newCampaign.endDate}
                  onChange={(e) =>
                    setNewCampaign({ ...newCampaign, endDate: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Times with labels */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={newCampaign.startTime}
                  onChange={(e) =>
                    setNewCampaign({
                      ...newCampaign,
                      startTime: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  value={newCampaign.endTime}
                  onChange={(e) =>
                    setNewCampaign({ ...newCampaign, endTime: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <input
                type="text"
                placeholder="Contact Number"
                value={newCampaign.contact}
                onChange={(e) =>
                  setNewCampaign({ ...newCampaign, contact: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              {/* Campaign Type */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Campaign Type
                </label>
                <select
                  value={newCampaign.campaignType}
                  onChange={(e) =>
                    setNewCampaign({
                      ...newCampaign,
                      campaignType: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="awareness">Awareness</option>
                  <option value="with_animals">With Animals</option>
                </select>
              </div>

              {/* Animal Type Section - Visible only if with_animals */}
              {newCampaign.campaignType === "with_animals" && (
                <div className="md:col-span-2 mt-2">
                  <label className="block text-sm text-gray-600 mb-2">
                    Select Animal Type
                  </label>
                  <div className="flex gap-4 flex-wrap text-sm">
                    {["Cow", "Buffalo", "Goat", "Sheep"].map((animal) => (
                      <label
                        key={animal}
                        className="flex items-center space-x-2"
                      >
                        <input
                          type="checkbox"
                          checked={newCampaign.selectedAnimals.includes(animal)}
                          onChange={() => handleAnimalCheckbox(animal)}
                        />
                        <span>{animal}</span>
                      </label>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Other Animal (Optional)"
                    value={newCampaign.animalType}
                    onChange={(e) =>
                      setNewCampaign({
                        ...newCampaign,
                        animalType: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent mt-2"
                  />
                </div>
              )}

              <input
                type="number"
                placeholder="Max Participants (Optional)"
                value={newCampaign.maxParticipants}
                onChange={(e) =>
                  setNewCampaign({
                    ...newCampaign,
                    maxParticipants: e.target.value,
                  })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              <textarea
                placeholder="Campaign Details"
                value={newCampaign.description}
                onChange={(e) =>
                  setNewCampaign({
                    ...newCampaign,
                    description: e.target.value,
                  })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent md:col-span-2"
              />
            </div>

            <button
              onClick={handleCreateCampaign}
              className="mt-4 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              Save Campaign
            </button>
          </Panel>
        )}
      </>

      {/* Campaign List */}
      {campaigns.length === 0 && (
        <EmptyState
          icon={Target}
          title="No campaigns yet"
          description="Create a campaign to invite farmers to a vaccination drive or awareness camp."
        />
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
        {campaigns.map((campaign) => (
          <div
            key={campaign._id}
            className="p-4 rounded-xl border border-gray-200 shadow-sm bg-white"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-semibold text-gray-900">
                {campaign.title}
              </h3>
              {campaign.status && (
                <StatusBadge
                  tone={campaign.status === "ongoing" ? "green" : campaign.status === "upcoming" ? "blue" : "gray"}
                >
                  {campaign.status}
                </StatusBadge>
              )}
            </div>
            <p className="text-gray-600 text-sm mt-1">{campaign.description}</p>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mt-3">
              <span>
                <Calendar className="w-4 h-4 inline mr-1" />{" "}
                {new Date(campaign.startDate).toLocaleDateString()}{" "}
                <ArrowRight className="w-4 h-4 inline mx-1" aria-hidden="true" />{" "}
                {new Date(campaign.endDate).toLocaleDateString()}
              </span>
              <span>
                <Users className="w-4 h-4 inline mr-1" />{" "}
                {campaign.participants ?? 0}
                {campaign.maxParticipants ? ` / ${campaign.maxParticipants}` : ""} participants
              </span>
              <span>{campaign.registrationsCount ?? 0} registrations, {campaign.attendedCount ?? 0} attended</span>
              <span>Location: {campaign.location}</span>
              {campaign.organizerOrg && <span>Organizer: {campaign.organizerOrg}</span>}
              {doctorName && <span>Dr. {doctorName}</span>}
              {campaign.contact && <span>Contact: {campaign.contact}</span>}
              {campaign.benefits && <span>Benefits: {campaign.benefits}</span>}
              {campaign.animalType && <span>Animals: {campaign.animalType}</span>}
            </div>

            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${campaign.progress}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {campaign.progress}% Completed
              </p>
            </div>

            <button
              type="button"
              className="mt-3 inline-flex items-center min-h-[36px] text-sm font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
              onClick={async () => {
                setSelectedCampaign(campaign);
                setLoadingRegs(true);
                try {
                  const res = await axios.get(
                    `${API_BASE_URL}/api/campaigns/${campaign._id}/registrations`
                  );

                  // update registrations array
                  setRegistrations(res.data.registrations || []);

                  // update selected campaign with latest participants count
                  setSelectedCampaign((prev) => ({
                    ...prev,
                    participants: res.data.participants,
                  }));

                  // also update campaigns list so card count updates too
                  setCampaigns((prev) =>
                    prev.map((c) =>
                      c._id === campaign._id
                        ? { ...c, participants: res.data.participants }
                        : c
                    )
                  );
                } catch (err) {
                  toast.error("Failed to load registrations!", {
                    duration: 4000,
                    position: "bottom-right",
                    style: {
                      backgroundColor: "#f44336",
                      color: "#fff",
                      fontWeight: "bold",
                      borderRadius: "8px",
                    },
                  });
                } finally {
                  setLoadingRegs(false);
                }
              }}
            >
              Edit details <ArrowRight className="w-4 h-4 ml-1" />
            </button>
            <button
              type="button"
              onClick={() => setRegsFor(campaign)}
              className="mt-3 ml-4 inline-flex items-center min-h-[36px] text-sm font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              <Users className="w-4 h-4 mr-1" aria-hidden="true" /> Registrations
            </button>
            <button
              type="button"
              onClick={() => setConfirmDel(campaign)}
              className="mt-3 ml-4 inline-flex items-center min-h-[36px] text-sm font-medium text-red-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {/* Past campaigns */}
      <Panel
        title="Past campaigns"
        description="Campaigns that ended or were removed are kept here with a registrations summary."
        padded={false}
      >
        {history.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No past campaigns yet.</p>
        ) : (
          <DataTable caption="Past campaigns" className="border-0 shadow-none rounded-none">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                {["Campaign", "Dates", "Registered", "Attended", "Missed"].map((h) => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {history.map((h) => (
                <tr key={h._id}>
                  <td className="px-4 py-3 font-medium text-gray-900">{h.campaignData?.title || "Campaign"}</td>
                  <td className="px-4 py-3">
                    {fmtDate(h.campaignData?.startDate)} - {fmtDate(h.campaignData?.endDate)}
                  </td>
                  <td className="px-4 py-3">{h.registrationsSummary?.total ?? "-"}</td>
                  <td className="px-4 py-3">{h.registrationsSummary?.attended ?? "-"}</td>
                  <td className="px-4 py-3">{h.registrationsSummary?.missed ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Panel>

      {regsFor && (
        <CampaignRegistrations
          campaign={regsFor}
          onClose={() => setRegsFor(null)}
          onCounts={(c) =>
            setCampaigns((prev) => prev.map((x) => (x._id === regsFor._id ? { ...x, ...c } : x)))
          }
        />
      )}
      {confirmDel && (
        <ConfirmDialog
          title="Delete campaign"
          message={`Move "${confirmDel.title}" to history?`}
          confirmLabel="Delete campaign"
          busy={deleting}
          onCancel={() => setConfirmDel(null)}
          onConfirm={async () => {
            setDeleting(true);
            try {
              await api.delete(`/api/campaigns/${confirmDel._id}`);
              setCampaigns((prev) => prev.filter((c) => c._id !== confirmDel._id));
              toast.success("Campaign moved to history");
              setConfirmDel(null);
              setSelectedCampaign(null);
              loadHistory(doctorId);
            } catch (err) {
              toast.error(errMsg(err, "Delete failed"));
            } finally {
              setDeleting(false);
            }
          }}
        />
      )}
      {/* View / Edit Modal */}
      <>
        {selectedCampaign && (
          <div
            className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Edit campaign"
              className="bg-white rounded-xl shadow-lg p-5 w-full max-w-2xl overflow-y-auto max-h-[90vh]"
            >
              <h3 className="text-base font-semibold text-gray-900 mb-4">Edit campaign</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Title */}
                <input
                  type="text"
                  value={selectedCampaign.title}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      title: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Campaign Title"
                />

                {/* Organization */}
                <input
                  type="text"
                  value={selectedCampaign.organizerOrg || ""}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      organizerOrg: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Organization"
                />

                {/* Location */}
                <input
                  type="text"
                  value={selectedCampaign.location || ""}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      location: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Location"
                />

                {/* Benefits */}
                <input
                  type="text"
                  value={selectedCampaign.benefits || ""}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      benefits: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Benefits"
                />

                {/* Contact */}
                <input
                  type="text"
                  value={selectedCampaign.contact || ""}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      contact: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contact"
                />

                {/* Start / End Dates */}
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={selectedCampaign.startDate?.slice(0, 10) || ""}
                    onChange={(e) =>
                      setSelectedCampaign({
                        ...selectedCampaign,
                        startDate: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={selectedCampaign.endDate?.slice(0, 10) || ""}
                    onChange={(e) =>
                      setSelectedCampaign({
                        ...selectedCampaign,
                        endDate: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Start / End Time */}
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={selectedCampaign.startTime || ""}
                    onChange={(e) =>
                      setSelectedCampaign({
                        ...selectedCampaign,
                        startTime: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={selectedCampaign.endTime || ""}
                    onChange={(e) =>
                      setSelectedCampaign({
                        ...selectedCampaign,
                        endTime: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Campaign Type */}
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Campaign Type
                  </label>
                  <select
                    value={selectedCampaign.campaignType}
                    onChange={(e) =>
                      setSelectedCampaign({
                        ...selectedCampaign,
                        campaignType: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="awareness">Awareness</option>
                    <option value="with_animals">With Animals</option>
                  </select>
                </div>

                {/* Animal Section */}
                {selectedCampaign.campaignType === "with_animals" && (
                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-600 mb-2">
                      Animals
                    </label>
                    <div className="flex gap-4 flex-wrap text-sm">
                      {["Cow", "Buffalo", "Goat", "Sheep"].map((animal) => (
                        <label
                          key={animal}
                          className="flex items-center space-x-2"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCampaign.animalType
                              ?.split(", ")
                              ?.includes(animal)}
                            onChange={(e) => {
                              let current = selectedCampaign.animalType
                                ? selectedCampaign.animalType.split(", ")
                                : [];
                              if (e.target.checked) {
                                current.push(animal);
                              } else {
                                current = current.filter((a) => a !== animal);
                              }
                              setSelectedCampaign({
                                ...selectedCampaign,
                                animalType: current.join(", "),
                              });
                            }}
                          />
                          <span>{animal}</span>
                        </label>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Other Animal (Optional)"
                      value={selectedCampaign.animalType || ""}
                      onChange={(e) =>
                        setSelectedCampaign({
                          ...selectedCampaign,
                          animalType: e.target.value,
                        })
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent mt-2"
                    />
                  </div>
                )}

                {/* Max Participants */}
                <input
                  type="number"
                  value={selectedCampaign.maxParticipants || ""}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      maxParticipants: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Max Participants"
                />

                {/* Description */}
                <textarea
                  value={selectedCampaign.description}
                  onChange={(e) =>
                    setSelectedCampaign({
                      ...selectedCampaign,
                      description: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent md:col-span-2"
                  placeholder="Campaign Details"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-between mt-4">
                <button
                  className="px-4 py-2 border border-gray-300 bg-white text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
                  onClick={() => setSelectedCampaign(null)}
                >
                  Cancel
                </button>
                <div className="flex gap-2">
                  {/* Save */}
                  <button
                    className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                    onClick={async () => {
                      try {
                        const res = await axios.put(
                          `${API_BASE_URL}/api/campaigns/${selectedCampaign._id}`,
                          selectedCampaign
                        );
                        setCampaigns((prev) =>
                          prev.map((c) =>
                            c._id === res.data._id ? { ...c, ...res.data } : c
                          )
                        );
                        toast.success("Campaign updated successfully!", {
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
                      } catch (err) {
                        toast.error(errMsg(err, "Update failed!"), {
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
                    }}
                  >
                    Save
                  </button>
                  {/* Delete */}
                  <button
                    className="px-4 py-2 border border-red-200 bg-white text-red-700 text-sm font-medium rounded-lg hover:bg-red-50"
                    onClick={() => setConfirmDel(selectedCampaign)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    </div>
  );
};

export default CampaignsTab;
