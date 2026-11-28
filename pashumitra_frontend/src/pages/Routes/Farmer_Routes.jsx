import { lazy } from "react";
import { Route } from "react-router-dom";
import PageSuspense from "./PageSuspense";
import ProtectedRoute from "../../pages/Routes/ProtectedRoutes";
const FarmerLayout = lazy(() => import("../../pages/Layouts/FarmerLayout"));
const FarmerHome = lazy(() => import("../../pages/Farmer/Home_Farmer"));
const MedicineSearch = lazy(() => import("../../pages/Farmer/MedicineSearch_Farmer"));
const NearByStore = lazy(() => import("../../pages/Farmer/NearByStore_Farmer"));
const ConsultDoctor = lazy(() => import("../Farmer/ConsultToDoctor_Farmer"));
const Awareness = lazy(() => import("../Farmer/Awareness_Farmer"));
const CommunityMedicineBank = lazy(() => import("../Farmer/ComunityMedicineBank_Farmer"));
const UserProfile = lazy(() => import("../Farmer/UserProfile_Farmer"));
const Contact = lazy(() => import("../ContactUsForm"));
const ConsultationHistory = lazy(() => import("../Farmer/ConsultationHistory_Farmer"));
const FarmerNotificationsPage = lazy(() => import("../Farmer/Notification_Farmer"));
const MyAnimals = lazy(() => import("../Farmer/MyAnimals_Farmer"));
const FarmerOrders = lazy(() => import("../Farmer/MyOrder_Farmer"));

const FarmerRoutes = (
  <Route element={<ProtectedRoute role="Farmer" />}>
    <Route path="/farmer" element={<FarmerLayout />}>
      <Route element={<PageSuspense />}>
        <Route index element={<FarmerHome />} />  
        <Route path="home" element={<FarmerHome />} />  
        <Route path="medicine-search" element={<MedicineSearch />} />  
        <Route path="nearbystore" element={<NearByStore />} />  
        <Route path="doctor-consult" element={<ConsultDoctor />} />  
        <Route path="awareness" element={<Awareness />} />  
        <Route path="community-bank" element={<CommunityMedicineBank />} />  
        <Route path="my-consultations" element={<ConsultationHistory />} />  
        <Route path="contact" element={<Contact />} />  
        <Route path="profile" element={<UserProfile />} />  
        <Route path="animals" element={<MyAnimals />} />
        <Route path="my-orders" element={<FarmerOrders />} />  
        <Route path="notifications" element={<FarmerNotificationsPage />} />
      </Route>
    </Route>
  </Route>
);

export default FarmerRoutes;
