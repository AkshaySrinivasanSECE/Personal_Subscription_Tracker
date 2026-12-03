import { useNavigate } from "react-router-dom";

const NotFoundPage = () => {
    const navigate = useNavigate();

    return (
        <div className="loading-screen">
            <span className="eyebrow">404</span>
            <h1>Page not found</h1>
            <p>The page you are looking for does not exist.</p>
            <button
                className="primary"
                onClick={() => navigate("/dashboard")}
            >
                Back to workspace
            </button>
        </div>
    );
};

export default NotFoundPage;

