
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Menu,
    Moon,
    Sun,
    Bell,
    ChevronDown,
    LogOut,
    User,
} from "lucide-react";

import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const pageNames = {
    "/": "Dashboard",
    "/clients": "Clients",
    "/projects": "Projects",
    "/tasks": "Tasks",
    "/time": "Time Tracking",
    "/invoices": "Invoices",
    "/settings": "Settings",
};

export default function Topbar({ onMenuClick }) {
    const { theme, toggleTheme } = useTheme();
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [runningTimer, setRunningTimer] = useState(null);
    const [clockNow, setClockNow] = useState(0);

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const [notificationResponse, timerResponse] = await Promise.all([
                    api.get("/notifications"),
                    api.get("/time-entries/running"),
                ]);
                if (!active) return;
                const preferences = (() => { try { return JSON.parse(localStorage.getItem("freelanceflow-notifications") || "{}"); } catch { return {}; } })();
                const enabled = { task: preferences.taskReminders !== false, project: preferences.projectUpdates !== false, invoice: preferences.invoiceUpdates !== false, timer: preferences.projectUpdates !== false, system: true };
                const visibleNotifications = (notificationResponse.data.notifications || []).filter((item) => enabled[item.type] !== false);
                setNotifications(visibleNotifications);
                setUnreadCount(visibleNotifications.filter((item) => !item.readAt).length);
                setRunningTimer(timerResponse.data.entry || null);
            } catch {
                // The workspace remains usable if a background refresh fails.
            }
        };
        load();
        const refresh = window.setInterval(load, 30000);
        const clock = window.setInterval(() => setClockNow(Date.now()), 1000);
        return () => { active = false; window.clearInterval(refresh); window.clearInterval(clock); };
    }, []);

    const formatElapsed = (start) => {
        const seconds = Math.max(0, Math.floor((clockNow - new Date(start).getTime()) / 1000));
        const hours = String(Math.floor(seconds / 3600)).padStart(2, "0");
        const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
        const remainder = String(seconds % 60).padStart(2, "0");
        return `${hours}:${minutes}:${remainder}`;
    };

    const markRead = async (item) => {
        if (!item.readAt) {
            try {
                await api.patch(`/notifications/${item._id}/read`);
                setNotifications((current) => current.map((n) => n._id === item._id ? { ...n, readAt: new Date().toISOString() } : n));
                setUnreadCount((count) => Math.max(0, count - 1));
            } catch { /* keep the item visible if request fails */ }
        }
        if (item.link) navigate(item.link);
        setNotificationsOpen(false);
    };

    const markAllRead = async () => {
        try {
            await api.patch("/notifications/read-all");
            setNotifications((current) => current.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
            setUnreadCount(0);
        } catch { /* keep current unread state */ }
    };

    const pageName = pageNames[location.pathname] || "Workspace";

    const initials = (user?.name || "User")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <header
            className="sticky top-0 z-30 flex h-20 items-center justify-between border-b px-5 md:px-8"
            style={{
                background: "var(--surface)",
                borderColor: "var(--border)",
            }}
        >
            {/* Left section */}
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="transition-colors hover:text-[var(--accent)] lg:hidden"
                    style={{ color: "var(--muted)" }}
                    aria-label="Open navigation"
                >
                    <Menu size={23} />
                </button>

                <div>
                    <p className="text-lg font-semibold tracking-tight">{pageName}</p>
                    <p className="hidden text-xs sm:block" style={{ color: "var(--muted)" }}>
                        Welcome to your workspace
                    </p>
                </div>
            </div>

            {/* Right section */}
            <div className="flex items-center gap-2 md:gap-4">
                {/* Theme toggle */}
                <button
                    onClick={toggleTheme}
                    aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                    title="Toggle theme"
                    className="flex h-10 w-10 items-center justify-center border transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    style={{
                        color: "var(--muted)",
                        borderColor: "var(--border)",
                        background: "var(--surface-2)",
                    }}
                >
                    {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
                </button>

                {runningTimer && (
                    <button type="button" onClick={() => navigate("/time")} className="hidden items-center gap-2 border px-3 py-2 text-xs font-semibold sm:flex" style={{ borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-soft)" }} title="Open running timer">
                        <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: "var(--accent)" }} />
                        {formatElapsed(runningTimer.startTime)}
                    </button>
                )}

                {/* Notifications */}
                <div className="relative">
                    <button
                        onClick={() => {
                            setNotificationsOpen((value) => !value);
                            setProfileOpen(false);
                        }}
                        aria-label="Notifications"
                        aria-expanded={notificationsOpen}
                        className="relative flex h-10 w-10 items-center justify-center border transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        style={{
                            color: "var(--muted)",
                            borderColor: "var(--border)",
                            background: "var(--surface-2)",
                        }}
                    >
                        <Bell size={19} />
                        {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold" style={{ background: "var(--accent)", color: "#07131c" }}>{unreadCount > 9 ? "9+" : unreadCount}</span>}
                    </button>

                    {notificationsOpen && (
                        <div
                            className="absolute right-0 top-12 z-50 w-64 border p-4 shadow-xl"
                            style={{
                                background: "var(--surface)",
                                borderColor: "var(--border)",
                            }}
                        >
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <p className="text-sm font-semibold">Notifications</p>
                                {unreadCount > 0 && <button onClick={markAllRead} className="text-[11px] font-semibold" style={{ color: "var(--accent)" }}>Mark all read</button>}
                            </div>
                            <div className="max-h-80 space-y-1 overflow-y-auto">
                                {notifications.length === 0 ? <p className="py-3 text-xs" style={{ color: "var(--muted)" }}>You're all caught up. New workspace activity will appear here.</p> : notifications.slice(0, 12).map((item) => (
                                    <button key={item._id} onClick={() => markRead(item)} className="block w-full border-b px-2 py-3 text-left last:border-0" style={{ borderColor: "var(--border)", background: item.readAt ? "transparent" : "var(--accent-soft)" }}>
                                        <span className="flex items-center gap-2 text-xs font-semibold">{!item.readAt && <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }} />}{item.title}</span>
                                        <span className="mt-1 block text-[11px] leading-4" style={{ color: "var(--muted)" }}>{item.message}</span>
                                        <span className="mt-1 block text-[10px]" style={{ color: "var(--muted)" }}>{new Date(item.createdAt).toLocaleString()}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* User profile dropdown */}
                <div className="relative border-l pl-3 sm:pl-4" style={{ borderColor: "var(--border)" }}>
                    <button
                        onClick={() => {
                            setProfileOpen((value) => !value);
                            setNotificationsOpen(false);
                        }}
                        aria-label="User profile menu"
                        aria-expanded={profileOpen}
                        className="flex items-center gap-2 text-left"
                    >
                        <div
                            className="flex h-9 w-9 items-center justify-center text-sm font-bold"
                            style={{
                                background: "var(--accent-soft)",
                                color: "var(--accent)",
                            }}
                        >
                            {initials}
                        </div>

                        <div className="hidden md:block max-w-36">
                            <p className="text-xs font-semibold truncate">
                                {user?.name || "Freelancer"}
                            </p>
                            <p className="text-[10px]" style={{ color: "var(--muted)" }}>
                                {user?.plan === "pro" ? "Pro Account" : "Free Account"}
                            </p>
                        </div>

                        <ChevronDown size={15} style={{ color: "var(--muted)" }} />
                    </button>

                    {profileOpen && (
                        <div
                            className="absolute right-0 top-12 z-50 w-64 border shadow-xl"
                            style={{
                                background: "var(--surface)",
                                borderColor: "var(--border)",
                            }}
                        >
                            <div className="p-4 border-b" style={{ borderColor: "var(--border)" }}>
                                <p className="text-sm font-semibold truncate">
                                    {user?.name || "Freelancer"}
                                </p>
                                <p className="text-xs mt-1 truncate" style={{ color: "var(--muted)" }}>
                                    {user?.email || ""}
                                </p>
                                <p className="text-xs mt-2" style={{ color: "var(--accent)" }}>
                                    {user?.plan === "pro" ? "Pro Plan" : "Free Plan"}
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setProfileOpen(false);
                                    navigate("/settings");
                                }}
                                className="flex w-full items-center gap-3 p-4 text-sm hover:bg-[var(--surface-2)]"
                            >
                                <User size={17} />
                                Account Settings
                            </button>

                            <button
                                onClick={handleLogout}
                                className="flex w-full items-center gap-3 p-4 text-sm text-red-400 hover:bg-red-500/10"
                            >
                                <LogOut size={17} />
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
