import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import { navigation } from "./Sidebar";
import Icon from "./Icon";
import ReminderCenter from "./ReminderCenter";

const Navbar = ({ onMenu }) => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const currentPage = navigation.find((item) => item.path === location.pathname);

    const signOut = async () => {
        setBusy(true);
        setError("");

        try {
            await logout();
            navigate("/login", { replace: true });
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <header className="app-header">
                <div className="header-title">
                    <button
                        className="menu-button"
                        onClick={onMenu}
                        aria-label="Open navigation"
                    >
                        <Icon name="menu" />
                    </button>
                    <span>
                        Workspace
                        <span className="breadcrumb">/</span>
                        <b>{currentPage?.title}</b>
                    </span>
                </div>

                <div className="profile">
                    <ReminderCenter />
                    <span className="avatar">
                        {user?.name?.charAt(0).toUpperCase()}
                    </span>

                    <div className="profile-info">
                        <strong>{user?.name}</strong>
                        <small>{user?.email}</small>
                    </div>

                    <button
                        className="logout-button"
                        onClick={signOut}
                        disabled={busy}
                    >
                        <Icon name="logout" size={18} />
                        <span>{busy ? "Signing out…" : "Log out"}</span>
                    </button>
                </div>
            </header>

            {error && (
                <div className="notice error" role="alert">
                    {error}
                </div>
            )}
        </>
    );
};

export default Navbar;


