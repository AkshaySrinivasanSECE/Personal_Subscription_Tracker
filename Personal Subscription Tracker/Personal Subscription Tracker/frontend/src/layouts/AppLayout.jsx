import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const AppLayout = () => {
    const [open, setOpen] = useState(false);

    return (
        <div className="app-shell">
            <Sidebar open={open} onClose={() => setOpen(false)} />

            <div className="app-main">
                <Navbar onMenu={() => setOpen(true)} />

                <main className="page-content">
                    <Outlet />

                    <footer className="page-footer">
                        <span>Smart Subscription Tracker</span>
                        <span>A clearer view of your recurring world.</span>
                    </footer>
                </main>
            </div>
        </div>
    );
};

export default AppLayout;

