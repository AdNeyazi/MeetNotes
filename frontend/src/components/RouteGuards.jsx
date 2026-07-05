import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export const ProtectedRoute = ({ children }) => {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "loading") {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-slate-400"
        data-testid="auth-loading"
      >
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-blue-500 animate-spin" />
      </div>
    );
  }
  if (status === "guest") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
};

export const GuestOnly = ({ children }) => {
  const { status } = useAuth();
  if (status === "loading") return null;
  if (status === "authed") return <Navigate to="/" replace />;
  return children;
};
