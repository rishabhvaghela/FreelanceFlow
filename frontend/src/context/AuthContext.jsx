
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { AuthContext } from "./auth-context";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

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
            } catch {
                localStorage.removeItem("freelanceflow-token");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        void restoreSession();
    }, []);

    const login = useCallback(async (credentials) => {
        const response = await api.post("/auth/login", credentials);
        const { token, user } = response.data;

        localStorage.setItem("freelanceflow-token", token);
        setUser(user);

        return user;
    }, []);

    const register = useCallback(async (userData) => {
        const response = await api.post("/auth/register", userData);
        const { token, user } = response.data;

        localStorage.setItem("freelanceflow-token", token);
        setUser(user);

        return user;
    }, []);

    const updateUser = useCallback((updatedUser) => {
        setUser((currentUser) => ({
            ...currentUser,
            ...updatedUser,
        }));
    }, []);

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
