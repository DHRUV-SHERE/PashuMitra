import { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

const FarmerSignup = lazy(() => import("./pages/Farmer/Signup_Farmer"));
const RoleSelector = lazy(() => import("./pages/RoleSelector"));
const LoginForm = lazy(() => import("./pages/Login"));
const About = lazy(() => import("./pages/About"));
import Home from "./pages/Home";
const ContactUs = lazy(() => import("./pages/ContactUs"));
const DoctorSignup = lazy(() => import("./pages/Doctor/Signup_Doctor"));
const MedicalSignup = lazy(() => import("./pages/MedicalStore/medical_signup"));
import doctorRoutes from "./pages/Routes/Doctor_Routes";
import FarmerRoutes from "./pages/Routes/Farmer_Routes";
import MedicalStoreRoutes from "./pages/Routes/MedicalStore_Routes";
import LoadingScreen from "./pages/Layouts/Loader"; 
const ForgotPassword = lazy(() => import("./pages/FotgotPassword"));
const ErrorPage = lazy(() => import("./pages/ErrorPage"));

function App() {
  return (
    <>
      <Toaster position="bottom-right" />
      <Router>
        <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/login" element={<LoginForm />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/signup" element={<RoleSelector />} />
          <Route path="/signup/farmer" element={<FarmerSignup />} />
          <Route path="/signup/doctor" element={<DoctorSignup />} />
          <Route path="/signup/store" element={<MedicalSignup />} />

          {doctorRoutes}
          {FarmerRoutes}
          {MedicalStoreRoutes}
          <Route path="*" element={<ErrorPage />} />
        </Routes>
        </Suspense>
      </Router>
    </>
  );
}

export default App;
