
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    FolderKanban,
    CheckSquare,
    Clock3,
    Receipt,
    Settings,
    X,
} from "lucide-react";

const navigation = [
    {
        label: "WORKSPACE",
        items: [
            { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
            { name: "Clients", path: "/clients", icon: Users },
            { name: "Projects", path: "/projects", icon: FolderKanban },
            { name: "Tasks", path: "/tasks", icon: CheckSquare },
        ],
    },
    {
        label: "BUSINESS",
        items: [
            { name: "Time Tracking", path: "/time", icon: Clock3 },
            { name: "Invoices", path: "/invoices", icon: Receipt },
        ],
    },
];

function sidebarLinkStyles(isActive) {
    return {
        color: isActive
            ? "var(--accent-foreground)"
            : "var(--muted)",

        background: isActive
            ? "var(--accent-soft)"
            : "transparent",

        borderColor: isActive
            ? "var(--brand)"
            : "transparent",

        boxShadow: isActive
            ? "inset 3px 0 0 var(--brand)"
            : "none",

        fontWeight: isActive ? 600 : 500,
    };
}

export default function Sidebar({ open, onClose }) {
    return (
        <>
            {/* Mobile Overlay */}
            {open && (
                <button
                    aria-label="Close sidebar overlay"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-black/60 lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r transition-transform duration-300 lg:translate-x-0 ${
                    open ? "translate-x-0" : "-translate-x-full"
                }`}
                style={{
                    background: "var(--sidebar)",
                    borderColor: "var(--sidebar-border)",
                    color: "var(--sidebar-foreground)",
                }}
            >
                {/* Brand */}
                <div
                    className="flex h-20 items-center justify-between border-b px-6"
                    style={{ borderColor: "var(--sidebar-border)" }}
                >
                    <NavLink
                        to="/dashboard"
                        onClick={onClose}
                        className="flex items-center gap-3"
                    >
                        <img
                            src="/favicon-source.png"
                            alt="FreelanceFlow"
                            className="h-10 w-10 shrink-0 rounded-lg object-contain"
                        />

                        <span className="text-xl font-bold tracking-tight">
                            Freelance
                            <span style={{ color: "var(--brand)" }}>
                                Flow
                            </span>
                        </span>
                    </NavLink>

                    <button
                        onClick={onClose}
                        className="lg:hidden"
                        style={{ color: "var(--muted)" }}
                        aria-label="Close navigation"
                    >
                        <X size={21} />
                    </button>
                </div>

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto px-4 py-7">
                    {navigation.map((group) => (
                        <div key={group.label} className="mb-8">
                            <p
                                className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em]"
                                style={{ color: "var(--muted)" }}
                            >
                                {group.label}
                            </p>

                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            onClick={onClose}
                                            className="group flex items-center gap-3 border px-3 py-3 text-sm transition-all duration-200 hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                                            style={({ isActive }) =>
                                                sidebarLinkStyles(isActive)
                                            }
                                        >
                                            <Icon size={18} />
                                            <span>{item.name}</span>
                                        </NavLink>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Bottom Section */}
                <div
                    className="border-t p-4"
                    style={{ borderColor: "var(--sidebar-border)" }}
                >
                    <NavLink
                        to="/settings"
                        end
                        onClick={onClose}
                        className="group flex items-center gap-3 border px-3 py-3 text-sm transition-all duration-200 hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                        style={({ isActive }) =>
                            sidebarLinkStyles(isActive)
                        }
                    >
                        <Settings size={18} />
                        <span>Settings</span>
                    </NavLink>

                    {/* Free Plan */}
                    <div
                        className="mt-4 border p-4"
                        style={{
                            borderColor: "var(--border)",
                            background: "var(--accent-soft)",
                        }}
                    >
                        <p
                            className="text-xs font-semibold tracking-wider"
                            style={{ color: "var(--brand)" }}
                        >
                            FREE PLAN
                        </p>

                        <p
                            className="mt-2 text-xs leading-relaxed"
                            style={{ color: "var(--muted)" }}
                        >
                            Upgrade your workspace when you're ready.
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
}
