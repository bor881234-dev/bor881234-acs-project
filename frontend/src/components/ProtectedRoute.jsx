import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/States";

export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user === null) return <Spinner label="Preverjam prijavo…" />;
  if (!user) return <Navigate to="/prijava" replace state={{ from: location.pathname + location.search }} />;
  return children;
}
