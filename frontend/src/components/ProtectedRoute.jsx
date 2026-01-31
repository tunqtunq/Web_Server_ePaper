import { Navigate } from "react-router";
import { isAuthenticated } from "@/lib/auth";

const ProtectedRoute = ({ children }) => {
  return isAuthenticated() ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;