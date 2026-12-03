import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const AuthLoading = () => {
    return (
        <div className="loading-screen">
            <span className="brand-mark">S</span>
            <p>Opening your workspace…</p>
        </div>
    );
};

const ProtectedRoute = () => {
    const { loading, isAuthenticated, authError, checkAuth } = useAuth();

    if (loading) {
        return <AuthLoading />;
    }

    if (authError) {
        return (
            <div className="loading-screen">
                <h2>Connection unavailable</h2>
                <p>{authError}</p>
                <button className="primary" onClick={checkAuth}>
                    Try again
                </button>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;

