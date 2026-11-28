import { Navigate, Outlet } from "react-router-dom";
import { clearAuth } from "../../config/api";

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

const ProtectedRoute = ({ role }) => {
  const user = readUser();
  const token = localStorage.getItem("token");

  // Not logged in (no user or no token) -> login
  if (!user || !token) {
    clearAuth();
    return <Navigate to="/login" replace />;
  }

  // Logged in but wrong portal -> send to their own portal (or login if role unknown)
  if (role && user.role !== role) {
    const ownHome = user.role ? `/${String(user.role).toLowerCase()}/home` : "/login";
    return <Navigate to={ownHome} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
