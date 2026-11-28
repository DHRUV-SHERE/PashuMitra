import { lazy } from "react";
import { Route } from "react-router-dom";
import PageSuspense from "./PageSuspense";
import ProtectedRoute from "../../pages/Routes/ProtectedRoutes";
const DoctorLayout = lazy(() => import("../../pages/Layouts/DoctorLayout"));
const HomeDoctor = lazy(() => import("../../pages/Doctor/Home_Doctor"));
const Consultations = lazy(() => import("../../pages/Doctor/Consultations"));
const PatientHistory = lazy(() => import("../Doctor/Patient_History"));
const AwarenessContributions = lazy(() => import("../Doctor/Awareness"));
const Insights = lazy(() => import("../Doctor/Insights"));
const ProfileSchedule = lazy(() => import("../Doctor/Profile"));
const ContactUs = lazy(() => import("../ContactUsForm"));
const Notification = lazy(() => import("../../pages/Doctor/Notification"));

const DoctorRoutes = (
  <Route element={<ProtectedRoute role="Doctor" />}>
    <Route path="/doctor" element={<DoctorLayout />}>
      <Route element={<PageSuspense />}>
        <Route index element={<HomeDoctor />} />  
        <Route path="home" element={<HomeDoctor />} />  
        <Route path="consultations" element={<Consultations />} />  
        <Route path="Patient_History" element={<PatientHistory />} />  
        <Route path="Awareness" element={<AwarenessContributions />} />  
        <Route path="insights" element={<Insights />} />
        <Route path="Profile" element={<ProfileSchedule />} />  
        <Route path="Contact" element={<ContactUs />} />  
        <Route path="notifications" element={<Notification />} />
      </Route>
    </Route>
  </Route>
);

export default DoctorRoutes;
