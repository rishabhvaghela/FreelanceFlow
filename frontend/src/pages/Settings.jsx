
import { useState } from "react";
import { motion } from "framer-motion";
import {
    UserRound,
    ShieldCheck,
    Palette,
    Bell,
    CreditCard,
    SlidersHorizontal,
    Save,
    LockKeyhole,
    CheckCircle2,
    AlertCircle,
    Moon,
    Sun,
    Monitor,
    BriefcaseBusiness,
    CalendarDays,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const sections = [
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "security", label: "Security", icon: ShieldCheck },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "subscription", label: "Subscription", icon: CreditCard },
    { id: "workspace", label: "Workspace", icon: SlidersHorizontal },
];

const loadPreferences = (key, defaults) => {
    try {
        const saved = localStorage.getItem(key);
        return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
        return defaults;
    }
};

const defaultNotifications = {
    taskReminders: true,
    projectUpdates: true,
    invoiceUpdates: true,
    deadlineAlerts: true,
};

const defaultWorkspace = {
    currency: "INR",
    dateFormat: "DD/MM/YYYY",
    weekStart: "Monday",
};

function SectionHeading({ eyebrow, title, description }) {
    return (
        <div className="mb-7">
            <p
                className="mb-2 text-[10px] font-bold tracking-[0.2em]"
                style={{ color: "var(--accent)" }}
            >
                {eyebrow}
            </p>

            <h2 className="text-2xl font-semibold tracking-tight">
                {title}
            </h2>

            <p
                className="mt-2 text-sm leading-6"
                style={{ color: "var(--muted)" }}
            >
                {description}
            </p>
        </div>
    );
}

function SettingsCard({ children }) {
    return (
        <div
            className="border p-5 sm:p-6"
            style={{
                background: "var(--surface)",
                borderColor: "var(--border)",
            }}
        >
            {children}
        </div>
    );
}

function Field({ label, value, onChange, type = "text", placeholder, disabled = false }) {
    return (
        <label className="block">
            <span
                className="mb-2 block text-xs font-semibold"
                style={{ color: "var(--muted)" }}
            >
                {label}
            </span>

            <input
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                disabled={disabled}
                className="theme-input w-full px-4 py-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            />
        </label>
    );
}

function PreferenceRow({ title, description, checked, onChange }) {
    return (
        <div
            className="flex items-center justify-between gap-4 border-b py-4 last:border-b-0"
            style={{ borderColor: "var(--border)" }}
        >
            <div>
                <p className="text-sm font-medium">{title}</p>
                <p
                    className="mt-1 text-xs leading-5"
                    style={{ color: "var(--muted)" }}
                >
                    {description}
                </p>
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className="relative h-6 w-11 shrink-0 transition-colors"
                style={{
                    background: checked ? "var(--accent)" : "var(--surface-2)",
                    border: "1px solid var(--border)",
                }}
            >
                <span
                    className="absolute top-[3px] h-4 w-4 transition-all"
                    style={{
                        left: checked ? "23px" : "3px",
                        background: checked ? "#07131c" : "var(--muted)",
                    }}
                />
            </button>
        </div>
    );
}

export default function Settings() {
    const { user, updateUser, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const [activeSection, setActiveSection] = useState("profile");

    const [profile, setProfile] = useState({
        name: user?.name || "",
        email: user?.email || "",
    });

    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [notifications, setNotifications] = useState(() =>
        loadPreferences("freelanceflow-notifications", defaultNotifications)
    );

    const [workspace, setWorkspace] = useState(() =>
        loadPreferences("freelanceflow-workspace", defaultWorkspace)
    );

    const [profileLoading, setProfileLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [upgradeLoading, setUpgradeLoading] = useState(false);
    const [sampleLoading, setSampleLoading] = useState(false);

    const [profileMessage, setProfileMessage] = useState(null);
    const [passwordMessage, setPasswordMessage] = useState(null);

    const [preferencesMessage, setPreferencesMessage] = useState("");

    const showMessage = (setter, type, text) => {
        setter({ type, text });
    };

    const handleProfileSubmit = async (event) => {
        event.preventDefault();
        setProfileMessage(null);

        if (!profile.name.trim() || !profile.email.trim()) {
            showMessage(setProfileMessage, "error", "Name and email are required.");
            return;
        }

        setProfileLoading(true);

        try {
            const response = await api.patch("/auth/profile", {
                name: profile.name.trim(),
                email: profile.email.trim(),
            });

            updateUser(response.data.user);

            showMessage(
                setProfileMessage,
                "success",
                "Your profile has been updated successfully."
            );
        } catch (error) {
            showMessage(
                setProfileMessage,
                "error",
                error.response?.data?.message || "Unable to update your profile."
            );
        } finally {
            setProfileLoading(false);
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();
        setPasswordMessage(null);

        if (
            !passwords.currentPassword ||
            !passwords.newPassword ||
            !passwords.confirmPassword
        ) {
            showMessage(
                setPasswordMessage,
                "error",
                "Please complete all password fields."
            );
            return;
        }

        if (passwords.newPassword.length < 8) {
            showMessage(
                setPasswordMessage,
                "error",
                "New password must contain at least 8 characters."
            );
            return;
        }

        if (passwords.newPassword !== passwords.confirmPassword) {
            showMessage(
                setPasswordMessage,
                "error",
                "New password and confirmation do not match."
            );
            return;
        }

        if (passwords.currentPassword === passwords.newPassword) {
            showMessage(
                setPasswordMessage,
                "error",
                "New password must be different from your current password."
            );
            return;
        }

        setPasswordLoading(true);

        try {
            await api.patch("/auth/change-password", {
                currentPassword: passwords.currentPassword,
                newPassword: passwords.newPassword,
            });

            setPasswords({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });

            logout();

            navigate("/login", {
                replace: true,
                state: {
                    message: "Password changed successfully. Please log in again.",
                },
            });
        } catch (error) {
            showMessage(
                setPasswordMessage,
                "error",
                error.response?.data?.message || "Unable to change your password."
            );
        } finally {
            setPasswordLoading(false);
        }
    };

    const updateNotification = (key, value) => {
        const updated = { ...notifications, [key]: value };

        setNotifications(updated);
        localStorage.setItem(
            "freelanceflow-notifications",
            JSON.stringify(updated)
        );
        setPreferencesMessage("Notification preferences saved.");
    };

    const updateWorkspace = (key, value) => {
        const updated = { ...workspace, [key]: value };

        setWorkspace(updated);
        localStorage.setItem(
            "freelanceflow-workspace",
            JSON.stringify(updated)
        );
        setPreferencesMessage("Workspace preferences saved.");
    };


    const handleDemoUpgrade = async () => {
        setUpgradeLoading(true);
        try {
            const response = await api.post("/auth/demo-upgrade");
            updateUser(response.data.user);
            setPreferencesMessage("Demo Pro access activated. No payment was charged.");
        } catch (error) {
            setPreferencesMessage(error.response?.data?.message || "Unable to activate demo Pro access.");
        } finally {
            setUpgradeLoading(false);
        }
    };

    const handleLoadSampleData = async () => {
        setSampleLoading(true);
        try {
            const response = await api.post("/sample-data/load");
            setPreferencesMessage(`${response.data.message} Refresh Dashboard, Clients, Projects and Tasks to view it.`);
        } catch (error) {
            setPreferencesMessage(error.response?.data?.message || "Unable to load sample data.");
        } finally {
            setSampleLoading(false);
        }
    };

    const formattedDate = user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString()
        : "Not available";

    const renderSection = () => {
        switch (activeSection) {
            case "profile":
                return (
                    <>
                        <SectionHeading
                            eyebrow="ACCOUNT SETTINGS"
                            title="Your Profile"
                            description="Manage your personal information and account identity."
                        />

                        <SettingsCard>
                            <div className="mb-7 flex items-center gap-4">
                                <div
                                    className="flex h-16 w-16 items-center justify-center text-2xl font-bold"
                                    style={{
                                        background: "var(--accent-soft)",
                                        color: "var(--accent)",
                                        border: "1px solid var(--border)",
                                    }}
                                >
                                    {(user?.name || "U").charAt(0).toUpperCase()}
                                </div>

                                <div>
                                    <h3 className="font-semibold">
                                        {user?.name || "Freelancer"}
                                    </h3>
                                    <p
                                        className="mt-1 text-xs"
                                        style={{ color: "var(--muted)" }}
                                    >
                                        Member since {formattedDate}
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={handleProfileSubmit} className="space-y-5">
                                <Field
                                    label="Full name"
                                    value={profile.name}
                                    onChange={(e) =>
                                        setProfile({ ...profile, name: e.target.value })
                                    }
                                    placeholder="Enter your full name"
                                />

                                <Field
                                    label="Email address"
                                    type="email"
                                    value={profile.email}
                                    onChange={(e) =>
                                        setProfile({ ...profile, email: e.target.value })
                                    }
                                    placeholder="Enter your email"
                                />

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                    <div className="flex-1">
                                        {profileMessage && (
                                            <p
                                                className="flex items-center gap-2 text-xs"
                                                style={{
                                                    color: profileMessage.type === "success"
                                                        ? "#16a34a"
                                                        : "#ef4444",
                                                }}
                                            >
                                                {profileMessage.type === "success"
                                                    ? <CheckCircle2 size={15} />
                                                    : <AlertCircle size={15} />}
                                                {profileMessage.text}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={profileLoading}
                                        className="theme-primary-btn flex items-center gap-2 px-5 py-3 text-sm font-semibold"
                                    >
                                        <Save size={16} />
                                        {profileLoading ? "Saving..." : "Save changes"}
                                    </button>
                                </div>
                            </form>
                        </SettingsCard>

                        <div
                            className="mt-5 flex items-start gap-3 border p-4"
                            style={{
                                borderColor: "var(--border)",
                                background: "var(--accent-soft)",
                            }}
                        >
                            <LockKeyhole
                                size={18}
                                style={{ color: "var(--accent)" }}
                            />
                            <p
                                className="text-xs leading-5"
                                style={{ color: "var(--muted)" }}
                            >
                                Your account information is securely associated with
                                your authenticated FreelanceFlow account.
                            </p>
                        </div>
                    </>
                );

            case "security":
                return (
                    <>
                        <SectionHeading
                            eyebrow="ACCOUNT SECURITY"
                            title="Password & Security"
                            description="Keep your account protected with a strong password."
                        />

                        <SettingsCard>
                            <div className="mb-6 flex items-center gap-3">
                                <div
                                    className="flex h-11 w-11 items-center justify-center"
                                    style={{
                                        background: "var(--accent-soft)",
                                        color: "var(--accent)",
                                    }}
                                >
                                    <ShieldCheck size={22} />
                                </div>

                                <div>
                                    <h3 className="font-semibold">Change password</h3>
                                    <p
                                        className="mt-1 text-xs"
                                        style={{ color: "var(--muted)" }}
                                    >
                                        Use at least 8 characters.
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={handlePasswordSubmit} className="space-y-5">
                                <Field
                                    label="Current password"
                                    type="password"
                                    value={passwords.currentPassword}
                                    onChange={(e) =>
                                        setPasswords({
                                            ...passwords,
                                            currentPassword: e.target.value,
                                        })
                                    }
                                    placeholder="Enter current password"
                                />

                                <Field
                                    label="New password"
                                    type="password"
                                    value={passwords.newPassword}
                                    onChange={(e) =>
                                        setPasswords({
                                            ...passwords,
                                            newPassword: e.target.value,
                                        })
                                    }
                                    placeholder="Enter new password"
                                />

                                <Field
                                    label="Confirm new password"
                                    type="password"
                                    value={passwords.confirmPassword}
                                    onChange={(e) =>
                                        setPasswords({
                                            ...passwords,
                                            confirmPassword: e.target.value,
                                        })
                                    }
                                    placeholder="Confirm new password"
                                />

                                {passwordMessage && (
                                    <p
                                        className="flex items-center gap-2 text-xs"
                                        style={{
                                            color: passwordMessage.type === "success"
                                                ? "#16a34a"
                                                : "#ef4444",
                                        }}
                                    >
                                        <AlertCircle size={15} />
                                        {passwordMessage.text}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={passwordLoading}
                                    className="theme-primary-btn flex items-center gap-2 px-5 py-3 text-sm font-semibold"
                                >
                                    <LockKeyhole size={16} />
                                    {passwordLoading ? "Updating..." : "Update password"}
                                </button>
                            </form>
                        </SettingsCard>

                        <div
                            className="mt-5 border p-4"
                            style={{
                                background: "var(--surface)",
                                borderColor: "var(--border)",
                            }}
                        >
                            <p className="text-sm font-semibold">Session protection</p>
                            <p
                                className="mt-2 text-xs leading-5"
                                style={{ color: "var(--muted)" }}
                            >
                                Changing your password signs out your current session.
                                You will need to log in again using your new password.
                            </p>
                        </div>
                    </>
                );

            case "appearance":
                return (
                    <>
                        <SectionHeading
                            eyebrow="PERSONALIZATION"
                            title="Appearance"
                            description="Choose how FreelanceFlow looks on your device."
                        />

                        <SettingsCard>
                            <h3 className="mb-2 font-semibold">Interface theme</h3>
                            <p
                                className="mb-6 text-xs"
                                style={{ color: "var(--muted)" }}
                            >
                                Your preference is saved automatically.
                            </p>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {[
                                    {
                                        id: "dark",
                                        label: "Dark mode",
                                        icon: Moon,
                                        description: "Deep navy workspace",
                                    },
                                    {
                                        id: "light",
                                        label: "Light mode",
                                        icon: Sun,
                                        description: "Clean and bright workspace",
                                    },
                                ].map((option) => {
                                    const Icon = option.icon;
                                    const selected = theme === option.id;

                                    return (
                                        <button
                                            key={option.id}
                                            type="button"
                                            onClick={() => {
                                                if (theme !== option.id) toggleTheme();
                                            }}
                                            className="border p-5 text-left transition-all"
                                            style={{
                                                borderColor: selected
                                                    ? "var(--accent)"
                                                    : "var(--border)",
                                                background: selected
                                                    ? "var(--accent-soft)"
                                                    : "var(--bg)",
                                            }}
                                        >
                                            <div className="flex items-center justify-between">
                                                <Icon
                                                    size={23}
                                                    style={{ color: "var(--accent)" }}
                                                />
                                                {selected && (
                                                    <CheckCircle2
                                                        size={18}
                                                        style={{ color: "var(--accent)" }}
                                                    />
                                                )}
                                            </div>

                                            <p className="mt-5 text-sm font-semibold">
                                                {option.label}
                                            </p>

                                            <p
                                                className="mt-1 text-xs"
                                                style={{ color: "var(--muted)" }}
                                            >
                                                {option.description}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        </SettingsCard>
                    </>
                );

            case "notifications":
                return (
                    <>
                        <SectionHeading
                            eyebrow="PREFERENCES"
                            title="Notifications"
                            description="Choose which activity reminders you want to enable."
                        />

                        <SettingsCard>
                            <div className="mb-5">
                                <h3 className="font-semibold">Activity preferences</h3>
                                <p
                                    className="mt-1 text-xs"
                                    style={{ color: "var(--muted)" }}
                                >
                                    Choose which activity types appear in your in-app notification centre.
                                </p>
                            </div>

                            <PreferenceRow
                                title="Task reminders"
                                description="Reminders for pending tasks."
                                checked={notifications.taskReminders}
                                onChange={(value) =>
                                    updateNotification("taskReminders", value)
                                }
                            />

                            <PreferenceRow
                                title="Project updates"
                                description="Updates related to your projects."
                                checked={notifications.projectUpdates}
                                onChange={(value) =>
                                    updateNotification("projectUpdates", value)
                                }
                            />

                            <PreferenceRow
                                title="Invoice updates"
                                description="Payment and invoice status reminders."
                                checked={notifications.invoiceUpdates}
                                onChange={(value) =>
                                    updateNotification("invoiceUpdates", value)
                                }
                            />

                            <PreferenceRow
                                title="Deadline alerts"
                                description="Alerts for approaching project deadlines."
                                checked={notifications.deadlineAlerts}
                                onChange={(value) =>
                                    updateNotification("deadlineAlerts", value)
                                }
                            />

                            {preferencesMessage && (
                                <p
                                    className="mt-5 flex items-center gap-2 text-xs"
                                    style={{ color: "var(--accent)" }}
                                >
                                    <CheckCircle2 size={15} />
                                    {preferencesMessage}
                                </p>
                            )}
                        </SettingsCard>

                        <p
                            className="mt-4 text-xs leading-5"
                            style={{ color: "var(--muted)" }}
                        >
                            In-app notifications are generated for supported workspace events. Email and browser push delivery are not included in this build.
                        </p>
                    </>
                );

            case "subscription":
                return (
                    <>
                        <SectionHeading
                            eyebrow="BILLING & PLAN"
                            title="Your Subscription"
                            description="View your current FreelanceFlow plan and available features."
                        />

                        <SettingsCard>
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <p
                                        className="text-xs font-bold tracking-[0.18em]"
                                        style={{ color: "var(--accent)" }}
                                    >
                                        CURRENT PLAN
                                    </p>

                                    <h3 className="mt-3 text-3xl font-bold capitalize">
                                        {user?.plan || "Free"}
                                    </h3>

                                    <p
                                        className="mt-2 text-xs"
                                        style={{ color: "var(--muted)" }}
                                    >
                                        Your current workspace subscription.
                                    </p>
                                </div>

                                <div
                                    className="flex h-12 w-12 items-center justify-center"
                                    style={{
                                        background: "var(--accent-soft)",
                                        color: "var(--accent)",
                                    }}
                                >
                                    <BriefcaseBusiness size={24} />
                                </div>
                            </div>

                            <div
                                className="my-6 border-t"
                                style={{ borderColor: "var(--border)" }}
                            />

                            <h4 className="mb-4 text-sm font-semibold">
                                Plan features
                            </h4>

                            <div className="space-y-4">
                                {[
                                    "Client and project management",
                                    "Task management",
                                    "Time tracking",
                                    "Invoice management",
                                    user?.plan === "pro"
                                        ? "PDF invoice downloads"
                                        : "PDF invoice downloads require Pro",
                                ].map((feature) => (
                                    <div
                                        key={feature}
                                        className="flex items-center gap-3 text-sm"
                                    >
                                        <CheckCircle2
                                            size={17}
                                            style={{ color: "var(--accent)" }}
                                        />
                                        {feature}
                                    </div>
                                ))}
                            </div>

                            {user?.plan !== "pro" && (
                                <div
                                    className="mt-7 border p-4"
                                    style={{
                                        background: "var(--accent-soft)",
                                        borderColor: "var(--border)",
                                    }}
                                >
                                    <p className="text-sm font-semibold">
                                        Explore FreelanceFlow Pro
                                    </p>
                                    <p
                                        className="mt-2 text-xs leading-5"
                                        style={{ color: "var(--muted)" }}
                                    >
                                        Pro includes unlimited clients and PDF invoice
                                        downloads.
                                    </p>
                                    <button type="button" onClick={handleDemoUpgrade} disabled={upgradeLoading} className="mt-4 px-4 py-3 text-xs font-bold disabled:opacity-60" style={{ background: "var(--accent)", color: "#07131c" }}>
                                        {upgradeLoading ? "Activating..." : "Activate Pro demo"}
                                    </button>
                                    <p className="mt-2 text-[11px] leading-5" style={{ color: "var(--muted)" }}>Demo activation only. No payment is collected or processed.</p>
                                </div>
                            )}
                        </SettingsCard>
                    </>
                );

            case "workspace":
                return (
                    <>
                        <SectionHeading
                            eyebrow="WORKSPACE CONFIGURATION"
                            title="Workspace Preferences"
                            description="Configure how dates and financial values are displayed."
                        />

                        <SettingsCard>
                            <div className="space-y-6">
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Currency display
                                    </span>

                                    <select
                                        value={workspace.currency}
                                        onChange={(e) =>
                                            updateWorkspace("currency", e.target.value)
                                        }
                                        className="theme-input w-full px-4 py-3 text-sm"
                                    >
                                        <option value="INR">INR — Indian Rupee (₹)</option>
                                        <option value="USD">USD — US Dollar ($)</option>
                                        <option value="EUR">EUR — Euro (€)</option>
                                        <option value="GBP">GBP — British Pound (£)</option>
                                    </select>
                                </label>

                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Date format
                                    </span>

                                    <select
                                        value={workspace.dateFormat}
                                        onChange={(e) =>
                                            updateWorkspace("dateFormat", e.target.value)
                                        }
                                        className="theme-input w-full px-4 py-3 text-sm"
                                    >
                                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                                    </select>
                                </label>

                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Week starts on
                                    </span>

                                    <select
                                        value={workspace.weekStart}
                                        onChange={(e) =>
                                            updateWorkspace("weekStart", e.target.value)
                                        }
                                        className="theme-input w-full px-4 py-3 text-sm"
                                    >
                                        <option value="Monday">Monday</option>
                                        <option value="Sunday">Sunday</option>
                                    </select>
                                </label>
                            </div>

                            {preferencesMessage && (
                                <p
                                    className="mt-5 flex items-center gap-2 text-xs"
                                    style={{ color: "var(--accent)" }}
                                >
                                    <CheckCircle2 size={15} />
                                    {preferencesMessage}
                                </p>
                            )}
                        </SettingsCard>

                        <SettingsCard>
                            <h3 className="font-semibold">Demo workspace data</h3>
                            <p className="mt-2 text-xs leading-5" style={{ color: "var(--muted)" }}>Load realistic sample clients, projects, tasks, time entries and an invoice for evaluation. This action is available only when your workspace has no clients.</p>
                            <button type="button" onClick={handleLoadSampleData} disabled={sampleLoading} className="mt-4 px-4 py-3 text-xs font-bold disabled:opacity-60" style={{ background: "var(--accent)", color: "#07131c" }}>{sampleLoading ? "Loading sample data..." : "Load sample data"}</button>
                            {preferencesMessage && <p className="mt-3 text-xs" style={{ color: "var(--accent)" }}>{preferencesMessage}</p>}
                        </SettingsCard>

                        <div
                            className="mt-5 flex items-start gap-3 border p-4"
                            style={{
                                borderColor: "var(--border)",
                                background: "var(--surface)",
                            }}
                        >
                            <CalendarDays
                                size={19}
                                style={{ color: "var(--accent)" }}
                            />
                            <p
                                className="text-xs leading-5"
                                style={{ color: "var(--muted)" }}
                            >
                                These preferences are currently stored locally.
                                Existing invoice and dashboard calculations are not
                                automatically converted by changing the currency setting.
                            </p>
                        </div>
                    </>
                );

            default:
                return null;
        }
    };

    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto w-full max-w-7xl pb-10"
        >
            {/* Page heading */}
            <div className="mb-8">
                <div
                    className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.18em]"
                    style={{ color: "var(--accent)" }}
                >
                    <SlidersHorizontal size={15} />
                    CONTROL CENTER
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            Settings
                            <span style={{ color: "var(--accent)" }}>.</span>
                        </h1>

                        <p
                            className="mt-2 text-sm"
                            style={{ color: "var(--muted)" }}
                        >
                            Manage your account, preferences and workspace.
                        </p>
                    </div>

                    <div
                        className="flex items-center gap-2 border px-3 py-2 text-xs"
                        style={{
                            borderColor: "var(--border)",
                            background: "var(--surface)",
                        }}
                    >
                        <Monitor size={15} style={{ color: "var(--accent)" }} />
                        <span className="capitalize">{theme} mode</span>
                    </div>
                </div>
            </div>

            {/* Settings layout */}
            <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
                {/* Navigation */}
                <aside
                    className="border p-3"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <p
                        className="mb-3 px-3 pt-2 text-[10px] font-bold tracking-[0.18em]"
                        style={{ color: "var(--muted)" }}
                    >
                        GENERAL SETTINGS
                    </p>

                    <nav className="grid grid-cols-2 gap-1 lg:grid-cols-1">
                        {sections.map((section) => {
                            const Icon = section.icon;
                            const active = activeSection === section.id;

                            return (
                                <button
                                    key={section.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveSection(section.id);
                                        setPreferencesMessage("");
                                    }}
                                    className="flex items-center gap-3 border px-3 py-3 text-left text-sm transition-all"
                                    style={{
                                        color: active
                                            ? "var(--accent-foreground)"
                                            : "var(--muted)",

                                        background: active
                                            ? "var(--accent-soft)"
                                            : "transparent",

                                        borderColor: active
                                            ? "var(--brand)"
                                            : "transparent",

                                        boxShadow: active
                                            ? "inset 3px 0 0 var(--brand)"
                                            : "none",

                                        fontWeight: active ? 600 : 500,
                                    }}
                                >
                                    <Icon size={17} />
                                    <span className="font-medium">
                                        {section.label}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>

                    <div
                        className="mt-5 hidden border-t px-3 pt-5 lg:block"
                        style={{ borderColor: "var(--border)" }}
                    >
                        <p
                            className="text-[10px] font-bold tracking-[0.15em]"
                            style={{ color: "var(--muted)" }}
                        >
                            SIGNED IN AS
                        </p>

                        <p className="mt-2 truncate text-sm font-semibold">
                            {user?.name}
                        </p>

                        <p
                            className="mt-1 truncate text-xs"
                            style={{ color: "var(--muted)" }}
                        >
                            {user?.email}
                        </p>
                    </div>
                </aside>

                {/* Active section */}
                <main
                    className="min-w-0"
                    key={activeSection}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25 }}
                    >
                        {renderSection()}
                    </motion.div>
                </main>
            </div>
        </motion.section>
    );
}
