import axios from "axios";

const api = axios.create({
    baseURL: (import.meta.env.VITE_API_URL || "http://localhost:5000") + "/api",
    withCredentials: true,
    timeout: 10000
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && error.config?.url !== "/auth/login") {
            window.dispatchEvent(new Event("auth:unauthorized"));
        }

        return Promise.reject(error);
    }
);

export const errorMessage = (error) => {
    return (
        error.response?.data?.message ||
        "Unable to reach the server. Please check your connection and try again."
    );
};

export default api;
