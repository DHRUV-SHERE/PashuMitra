import { lazy } from "react";
import { Route, Navigate } from "react-router-dom";
import PageSuspense from "./PageSuspense";
import ProtectedRoute from "../../pages/Routes/ProtectedRoutes";
const MedicalLayout = lazy(() => import("../../pages/Layouts/MedicalStoreLayout"));
const MedicalHome = lazy(() => import("../MedicalStore/dashboard"));
const InventoryManagement = lazy(() => import("../MedicalStore/inventory-management"));
const MedicineRequests = lazy(() => import("../MedicalStore/medicine-requests"));
const TransferManagement = lazy(() => import("../MedicalStore/transfer-management"));
const Reports = lazy(() => import("../MedicalStore/reports"));
const CommunityMedicineBank = lazy(() => import("../MedicalStore/community-medicine-bank"));
const StoreProfileSettings = lazy(() => import("../MedicalStore/store-profile-settings"));
const StoreNotificationsPage = lazy(() => import("../MedicalStore/store-notification"));
const ContactUs = lazy(() => import("../ContactUsForm"));

const MedicalStoreRoutes = (
  <Route element={<ProtectedRoute role="MedicalStore" />}>
    <Route path="/medicalstore" element={<MedicalLayout />}>
      <Route element={<PageSuspense />}>
        <Route index element={<MedicalHome />} />
  
        <Route path="home" element={<MedicalHome />} />
  
        <Route path="inventory" element={<InventoryManagement />} />
  
        <Route path="Requests" element={<MedicineRequests />} />
  
        <Route path="Transfer" element={<TransferManagement />} />
  
        <Route path="reports" element={<Reports />} />
        <Route path="Transport" element={<Navigate to="/medicalstore/home" replace />} />
  
        <Route path="communityBank" element={<CommunityMedicineBank />} />
  
        <Route path="Profile" element={<StoreProfileSettings />} />
  
        <Route path="Contact" element={<ContactUs />} />
  
        <Route path="notifications" element={<StoreNotificationsPage />} />
      </Route>
    </Route>
  </Route>
);

export default MedicalStoreRoutes;
