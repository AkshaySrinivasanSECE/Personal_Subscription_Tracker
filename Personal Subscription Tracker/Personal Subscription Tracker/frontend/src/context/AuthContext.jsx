import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState
} from "react";
import * as authService from "../services/authService";
import { errorMessage } from "../services/api";

export const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState("");
    const pendingCheck = useRef(null);

    const checkAuth = useCallback(() => {
        if (pendingCheck.current) {
            return pendingCheck.current;
        }

        setLoading(true);
        setAuthError("");

        // Reuse the request when StrictMode runs the effect twice.
        pendingCheck.current = authService.getCurrentUser()
            .then((data) => {
                setUser(data.user);
            })
            .catch((error) => {
                setUser(null);

                if (error.response?.status !== 401) {
                    setAuthError(errorMessage(error));
                }
            })
            .finally(() => {
                setLoading(false);
                pendingCheck.current = null;
            });

        return pendingCheck.current;
    }, []);

    useEffect(() => {
        // Remove old storage entries. The JWT now lives in an HttpOnly cookie.
        ["token", "user", "isLoggedIn"].forEach((key) => {
            localStorage.removeItem(key);
        });

        checkAuth();

        const clearUser = () => setUser(null);
        window.addEventListener("auth:unauthorized", clearUser);

        return () => {
            window.removeEventListener("auth:unauthorized", clearUser);
        };
    }, [checkAuth]);

    const login = async (data) => {
        const result = await authService.loginUser(data);
        setUser(result.user);
        setAuthError("");
    };

    const logout = async () => {
        await authService.logoutUser();
        setUser(null);
    };

    const value = {
        user,
        token: null,
        isAuthenticated: !!user,
        loading,
        authError,
        checkAuth,
        login,
        register: authService.registerUser,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

