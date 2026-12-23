
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Restore the existing login session.
    useEffect(() => {
        const restoreSession = async () => {
            const token = localStorage.getItem("freelanceflow-token");

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const response = await api.get("/auth/me");
                setUser(response.data.user);
            } catch (error) {
                localStorage.removeItem("freelanceflow-token");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        restoreSession();
    }, []);

    // Login user.
    const login = useCallback(async (credentials) => {
        const response = await api.post("/auth/login", credentials);
        const { token, user } = response.data;

        localStorage.setItem("freelanceflow-token", token);
        setUser(user);

        return user;
    }, []);

    // Register new user.
    const register = useCallback(async (userData) => {
        const response = await api.post("/auth/register", userData);
        const { token, user } = response.data;

        localStorage.setItem("freelanceflow-token", token);
        setUser(user);

        return user;
    }, []);

    // Update authenticated user data across the application.
    const updateUser = useCallback((updatedUser) => {
        setUser((currentUser) => ({
            ...currentUser,
            ...updatedUser,
        }));
    }, []);

    // Logout user.
    const logout = useCallback(() => {
        localStorage.removeItem("freelanceflow-token");
        setUser(null);
    }, []);

    const value = {
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        updateUser,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to access authentication.
export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
};
