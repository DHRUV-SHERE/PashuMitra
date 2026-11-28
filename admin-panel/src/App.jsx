import { lazy, Suspense, useState } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "react-hot-toast"
import LoginPage from "./pages/Login"
import ConfirmProvider from "./components/ConfirmProvider"
import { LoadingState } from "./components/ui"

const Layout = lazy(() => import("./pages/MainDashboardPage"))
const Dashboard = lazy(() => import("./pages/Dashboard"))
const FarmersPage = lazy(() => import("./pages/FarmerPage"))
const DoctorsPage = lazy(() => import("./pages/DoctorPage"))
const MedicalStoresPage = lazy(() => import("./pages/MedicalStorePage"))
const VerificationsPage = lazy(() => import("./pages/VerificationPage"))
const NotificationsPage = lazy(() => import("./pages/NotificationPage"))
const AdminOrders = lazy(() => import("./pages/AdminOrders"))
const MedicineVerificationPage = lazy(() => import("./pages/MedicineVerificationPage"))
const ModerationPage = lazy(() => import("./pages/ModerationPage"))
const MessagesPage = lazy(() => import("./pages/MessagesPage"))
const SettingsPage = lazy(() => import("./pages/SettingPage"))

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem("adminToken"))

  const handleLogin = (token) => {
    localStorage.setItem("adminToken", token)
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem("adminToken")
    setIsAuthenticated(false)
  }

  return (
    <ConfirmProvider>
      <Toaster position="bottom-right" />
      <Suspense fallback={<LoadingState label="Loading..." />}>
        <Routes>
          <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />}
          />
          {isAuthenticated ? (
            <Route element={<Layout onLogout={handleLogout} />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/users/farmers" element={<FarmersPage />} />
              <Route path="/users/doctors" element={<DoctorsPage />} />
              <Route path="/users/stores" element={<MedicalStoresPage />} />
              <Route path="/verifications" element={<VerificationsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/medicine-verifications" element={<MedicineVerificationPage />} />
              <Route path="/orders" element={<AdminOrders />} />
              <Route path="/moderation" element={<ModerationPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          ) : null}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ConfirmProvider>
  )
}
