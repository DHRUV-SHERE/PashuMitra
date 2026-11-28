"use client";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PageHeader, Panel, StatCard, EmptyState, Skeleton } from "../../components/Dashboard";
import {
  Calendar,
  Clock,
  User,
  Pill,
  FileText,
  Stethoscope,
  CheckCircle,
  AlertCircle,
  Search,
  Download,
  Eye,
  X,
  FileDown,
} from "lucide-react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { PrescriptionService } from "../../hooks/Prescrition";
import { API_BASE_URL } from "../../config/api";
import useFarmerReviews from "../../components/Farmer/Reviews/useFarmerReviews";
import RateAction from "../../components/Farmer/Reviews/RateAction";

export default function FarmerConsultationHistory() {
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { mine: myReviews, reload: reloadReviews } = useFarmerReviews();

  const user = JSON.parse(localStorage.getItem("user"));
  const farmerId = user?._id;

  // Fetch consultation history
  const fetchConsultationHistory = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_BASE_URL}/api/consultations/farmer/${farmerId}`
      );
      // console.log("Consultations data:", response.data); // Debug log
      setConsultations(response.data || []);
    } catch (err) {
      console.error("Error fetching consultation history:", err);
      toast.error("Failed to load consultation history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (farmerId) {
      fetchConsultationHistory();
    }
  }, [farmerId]);

  // Fetch detailed consultation
  const fetchConsultationDetails = async (consultationId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/consultations/${consultationId}`
      );
      setSelectedConsultation(response.data);
      setShowDetailsModal(true);
    } catch (err) {
      console.error("Error fetching consultation details:", err);
      toast.error("Failed to load consultation details");
    }
  };

  // In your component, update the downloadPrescription function:
const downloadPrescription = async (consultation) => {
  try {
    // console.log("Consultation object:", consultation);
    
    // Check if consultation exists and has an ID
    if (!consultation) {
      toast.error("No consultation data available");
      return;
    }

    const consultationId = consultation._id || consultation.id;
    // console.log("Consultation ID:", consultationId);
    
    if (!consultationId) {
      toast.error("Invalid consultation data - missing ID");
      return;
    }

    // Show loading state
    toast.loading('Generating prescription...', { id: 'prescription' });
    
    // Use the backend service
    await PrescriptionService.downloadPrescription(consultationId);
    
    toast.success('Prescription downloaded successfully!', { id: 'prescription' });
  } catch (error) {
    console.error('Error downloading prescription:', error);
    toast.error(error.message || 'Failed to download prescription', { id: 'prescription' });
  }
};

  // Get doctor information - IMPROVED to handle various data structures
  const getDoctorInfo = (consultation) => {
    // console.log("Consultation data for doctor info:", consultation);

    // First check if we have doctorInfo from the backend
    if (
      consultation.doctorInfo &&
      consultation.doctorInfo.fullName !== "Doctor Not Available"
    ) {
      return {
        name: consultation.doctorInfo.fullName,
        specialization: consultation.doctorInfo.specialization,
      };
    }

    // Check if we have direct doctor data (from individual consultation fetch)
    if (
      consultation.doctorName &&
      consultation.doctorName !== "Unknown Doctor"
    ) {
      return {
        name: consultation.doctorName,
        specialization: consultation.doctorSpecialization || "General",
      };
    }

    // Final fallback
    return {
      name: "Doctor Not Available",
      specialization: "Unknown",
    };
  };

  // Filter consultations - UPDATED
  const filteredConsultations = consultations.filter((consultation) => {
    const doctorInfo = getDoctorInfo(consultation);
    const doctorName = doctorInfo.name.toLowerCase();

    const matchesSearch =
      doctorName.includes(searchTerm.toLowerCase()) ||
      consultation.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || consultation.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Get status display
  const getStatusDisplay = (status) => {
    switch (status) {
      case "completed":
        return {
          text: "Completed",
          color: "text-green-800",
          bgColor: "bg-green-100",
          icon: <CheckCircle className="w-4 h-4" />,
        };
      case "approved":
        return {
          text: "Active",
          color: "text-blue-800",
          bgColor: "bg-blue-100",
          icon: <Clock className="w-4 h-4" />,
        };
      case "pending":
        return {
          text: "Pending",
          color: "text-yellow-800",
          bgColor: "bg-yellow-100",
          icon: <Clock className="w-4 h-4" />,
        };
      case "follow_up":
        return {
          text: "Follow-up Required",
          color: "text-orange-800",
          bgColor: "bg-orange-100",
          icon: <AlertCircle className="w-4 h-4" />,
        };
      default:
        return {
          text: status || "Unknown",
          color: "text-gray-800",
          bgColor: "bg-gray-100",
          icon: <AlertCircle className="w-4 h-4" />,
        };
    }
  };

  // Consultation Details Modal - UPDATED to handle missing doctor data
  const ConsultationDetailsModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90dvh] overflow-y-auto">
        <div className="p-4 sm:p-5 border-b flex justify-between items-center">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Consultation Details
          </h2>
          <button
            onClick={() => setShowDetailsModal(false)}
            aria-label="Close"
            className="text-gray-500 hover:text-gray-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {selectedConsultation ? (
            <>
              {/* Doctor Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Doctor Information
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Doctor Name
                      </label>
                      <p className="text-gray-900">
                        {selectedConsultation.doctorName ||
                          "Doctor Not Available"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Specialization
                      </label>
                      <p className="text-gray-900">
                        {selectedConsultation.doctorSpecialization || "Unknown"}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Consultation Details
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Date & Time
                      </label>
                      <p className="text-gray-900">
                        {new Date(
                          selectedConsultation.date
                        ).toLocaleDateString()}{" "}
                        at {selectedConsultation.startTime}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Status
                      </label>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${
                          getStatusDisplay(selectedConsultation.status).bgColor
                        } ${
                          getStatusDisplay(selectedConsultation.status).color
                        }`}
                      >
                        {getStatusDisplay(selectedConsultation.status).icon}
                        {getStatusDisplay(selectedConsultation.status).text}
                      </span>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Duration
                      </label>
                      <p className="text-gray-900">
                        {selectedConsultation.consultationDuration || 0} minutes
                      </p>
                    </div>
                    {selectedConsultation.followUpDate && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Follow-up Date
                        </label>
                        <p className="text-gray-900">
                          {new Date(
                            selectedConsultation.followUpDate
                          ).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Medical Information */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Stethoscope className="w-5 h-5" />
                  Medical Information
                </h3>
                <div className="space-y-4">
                  {selectedConsultation.symptoms && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Symptoms Reported
                      </label>
                      <p className="text-gray-900 mt-1 bg-gray-50 p-3 rounded-lg">
                        {selectedConsultation.symptoms}
                      </p>
                    </div>
                  )}

                  {selectedConsultation.diagnosis && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Diagnosis
                      </label>
                      <p className="text-gray-900 mt-1 bg-blue-50 p-3 rounded-lg border border-blue-100">
                        {selectedConsultation.diagnosis}
                      </p>
                    </div>
                  )}

                  {selectedConsultation.consultationNotes && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Doctor's Notes
                      </label>
                      <p className="text-gray-900 mt-1 bg-gray-50 p-3 rounded-lg whitespace-pre-wrap">
                        {selectedConsultation.consultationNotes}
                      </p>
                    </div>
                  )}

                  {selectedConsultation.treatmentPlan && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Treatment Plan
                      </label>
                      <p className="text-gray-900 mt-1 bg-green-50 p-3 rounded-lg border border-green-100 whitespace-pre-wrap">
                        {selectedConsultation.treatmentPlan}
                      </p>
                    </div>
                  )}

                  {selectedConsultation.medicationsPrescribed &&
                    selectedConsultation.medicationsPrescribed.length > 0 && (
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                          <Pill className="w-4 h-4" />
                          Medications Prescribed
                        </label>
                        <div className="space-y-3">
                          {selectedConsultation.medicationsPrescribed.map(
                            (med, index) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4 bg-white shadow-sm"
                              >
                                <div className="flex items-center gap-2 mb-3">
                                  <Pill className="w-4 h-4 text-blue-500" />
                                  <span className="font-medium text-gray-900">
                                    {med.name || "Unnamed Medication"}
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                  <div>
                                    <span className="text-gray-600 font-medium">
                                      Dosage:
                                    </span>
                                    <p className="text-gray-900 mt-1">
                                      {med.dosage || "Not specified"}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="text-gray-600 font-medium">
                                      Duration:
                                    </span>
                                    <p className="text-gray-900 mt-1">
                                      {med.duration || "Not specified"}
                                    </p>
                                  </div>
                                  <div className="md:col-span-1">
                                    <span className="text-gray-600 font-medium">
                                      Instructions:
                                    </span>
                                    <p className="text-gray-900 mt-1">
                                      {med.instructions || "Not specified"}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  {selectedConsultation.recommendations && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Recommendations
                      </label>
                      <p className="text-gray-900 mt-1 bg-yellow-50 p-3 rounded-lg border border-yellow-100 whitespace-pre-wrap">
                        {selectedConsultation.recommendations}
                      </p>
                    </div>
                  )}

                  {selectedConsultation.nextSteps && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Next Steps
                      </label>
                      <p className="text-gray-900 mt-1 bg-purple-50 p-3 rounded-lg border border-purple-100 whitespace-pre-wrap">
                        {selectedConsultation.nextSteps}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No consultation data available.</p>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t bg-gray-50 flex flex-wrap gap-2 justify-between items-center">
          <button
            onClick={() => downloadPrescription(selectedConsultation)}
            className="px-5 min-h-[44px] bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-150 flex items-center gap-2"
          >
            <FileDown className="w-4 h-4" />
            Download Prescription
          </button>
          <button
            onClick={() => setShowDetailsModal(false)}
            className="px-5 min-h-[44px] text-gray-700 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-150"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  const countBy = (st) => consultations.filter((c) => c.status === st).length;
  const statusTabs = [
    { key: "all", label: "All", count: consultations.length },
    { key: "completed", label: "Completed", count: countBy("completed") },
    { key: "approved", label: "Active", count: countBy("approved") },
    { key: "pending", label: "Pending", count: countBy("pending") },
    { key: "follow_up", label: "Follow-up", count: countBy("follow_up") },
  ];

  const StatusPill = ({ status }) => {
    const d = getStatusDisplay(status);
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full whitespace-nowrap ${d.bgColor} ${d.color}`}>
        {d.icon}
        {d.text}
      </span>
    );
  };

  const rowActions = (consultation) => (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={(e) => {
          e.stopPropagation();
          fetchConsultationDetails(consultation._id);
        }}
        className="min-h-[44px] px-3 border border-gray-300 bg-white text-gray-800 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-150 flex items-center gap-2"
      >
        <Eye className="w-4 h-4" aria-hidden="true" />
        Details
      </button>
      {consultation.status === "completed" && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadPrescription(consultation);
          }}
          className="min-h-[44px] px-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-150 flex items-center gap-2"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Prescription
        </button>
      )}
      {consultation.status === "completed" && (
        <RateAction
          refModel="ConsultationRequest"
          refId={consultation._id}
          targetLabel={`Dr. ${getDoctorInfo(consultation).name}`}
          mine={myReviews}
          refresh={reloadReviews}
        />
      )}
    </div>
  );

  return (
    <div>
      {/* Modal */}
      {showDetailsModal && <ConsultationDetailsModal />}

      <PageHeader
        title="My Consultations"
        description="View your consultation history and prescriptions."
        actions={
          <Link
            to="/farmer/doctor-consult"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <Stethoscope className="w-4 h-4" aria-hidden="true" />
            New consultation
          </Link>
        }
      />

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        <StatCard icon={FileText} tone="blue" label="Total" value={loading ? "-" : consultations.length} />
        <StatCard icon={CheckCircle} tone="green" label="Completed" value={loading ? "-" : countBy("completed")} />
        <StatCard icon={Clock} tone="amber" label="Active or pending" value={loading ? "-" : countBy("approved") + countBy("pending")} />
        <StatCard icon={AlertCircle} tone="red" label="Follow-up required" value={loading ? "-" : countBy("follow_up")} />
      </div>

      <Panel padded={false}>
        {/* Toolbar */}
        <div className="flex flex-col gap-3 p-3 sm:px-5 border-b border-gray-200 xl:flex-row xl:items-center xl:justify-between">
          <div role="tablist" aria-label="Filter by status" className="flex gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1 self-start max-w-full">
            {statusTabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={statusFilter === t.key}
                onClick={() => setStatusFilter(t.key)}
                className={`shrink-0 min-h-[44px] px-3 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  statusFilter === t.key ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {t.label} <span className="text-xs text-gray-500">{t.count}</span>
              </button>
            ))}
          </div>
          <div className="relative xl:w-80">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search doctor or diagnosis"
              aria-label="Search consultations"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-4 space-y-3" aria-busy="true" aria-label="Loading consultations">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filteredConsultations.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={FileText}
              title={searchTerm || statusFilter !== "all" ? "No matching consultations" : "No consultations yet"}
              description={
                searchTerm || statusFilter !== "all"
                  ? "No consultations found matching your criteria."
                  : "You haven't had any consultations yet."
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <caption className="sr-only">Consultation history</caption>
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Doctor</th>
                    <th scope="col" className="px-3 py-3 font-medium">Date</th>
                    <th scope="col" className="px-3 py-3 font-medium">Diagnosis</th>
                    <th scope="col" className="px-3 py-3 font-medium">Status</th>
                    <th scope="col" className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredConsultations.map((consultation) => {
                    const doctorInfo = getDoctorInfo(consultation);
                    return (
                      <tr
                        key={consultation._id}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => fetchConsultationDetails(consultation._id)}
                      >
                        <td className="px-5 py-3">
                          <p className="font-medium text-gray-900">Dr. {doctorInfo.name}</p>
                          <p className="text-xs text-gray-500">{doctorInfo.specialization}</p>
                        </td>
                        <td className="px-3 py-3 text-gray-700 whitespace-nowrap">
                          {new Date(consultation.date).toLocaleDateString()}
                          {consultation.startTime && <span className="text-gray-500"> {consultation.startTime}</span>}
                        </td>
                        <td className="px-3 py-3 text-gray-700 max-w-[260px] truncate">{consultation.diagnosis || "-"}</td>
                        <td className="px-3 py-3"><StatusPill status={consultation.status} /></td>
                        <td className="px-5 py-3"><div className="flex justify-end">{rowActions(consultation)}</div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked rows */}
            <ul className="md:hidden divide-y divide-gray-100">
              {filteredConsultations.map((consultation) => {
                const doctorInfo = getDoctorInfo(consultation);
                return (
                  <li
                    key={consultation._id}
                    className="p-4 space-y-2"
                    onClick={() => fetchConsultationDetails(consultation._id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">Dr. {doctorInfo.name}</p>
                        <p className="text-xs text-gray-500">{doctorInfo.specialization}</p>
                      </div>
                      <StatusPill status={consultation.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" aria-hidden="true" />
                        {new Date(consultation.date).toLocaleDateString()}
                      </span>
                      {consultation.startTime && (
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" aria-hidden="true" />
                          {consultation.startTime}
                        </span>
                      )}
                    </div>
                    {consultation.diagnosis && (
                      <p className="text-sm text-gray-700 flex items-center gap-1.5">
                        <Stethoscope className="w-4 h-4 shrink-0 text-gray-500" aria-hidden="true" />
                        <span className="truncate">{consultation.diagnosis}</span>
                      </p>
                    )}
                    {rowActions(consultation)}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>
    </div>
  );
}
