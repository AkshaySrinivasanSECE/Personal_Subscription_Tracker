import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthLoading } from "./ProtectedRoute";

const PublicRoute = () => {
    const { loading, isAuthenticated } = useAuth();

    if (loading) {
        return <AuthLoading />;
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default PublicRoute;

