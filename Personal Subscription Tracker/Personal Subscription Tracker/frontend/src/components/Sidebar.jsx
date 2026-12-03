import { NavLink } from "react-router-dom";
import Brand from "./Brand";
import Icon from "./Icon";

export const navigation = [
    { title: "Dashboard", path: "/dashboard", icon: "grid" },
    { title: "Active Subscriptions", path: "/active-subscriptions", icon: "card" },
    { title: "Manage Subscriptions", path: "/manage-subscriptions", icon: "sliders" },
    { title: "Renewal Planner", path: "/renewal-planner", icon: "calendar" }
];

const Sidebar = ({ open, onClose }) => {
    return (
        <>
            <button
                className={`sidebar-backdrop ${open ? "visible" : ""}`}
                aria-label="Close navigation"
                onClick={onClose}
            />

            <aside className={`sidebar ${open ? "open" : ""}`}>
                <Brand />
                <span className="nav-label">WORKSPACE</span>

                <nav>
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}
                        >
                            <Icon name={item.icon} />
                            {item.title}
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-tip">
                        <Icon name="shield" />
                        <h3>A little more peace of mind.</h3>
                        <p>
                            Keep your services organized.
                            See your next renewal before it arrives.
                        </p>
                        <span>YOUR PERSONAL WORKSPACE</span>
                    </div>
                    <small>Smart Subscription Tracker</small>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;


