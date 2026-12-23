
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div
            className="min-h-screen"
            style={{ background: "var(--bg)", color: "var(--text)" }}
        >
            <Sidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="min-h-screen lg:pl-64">
                <Topbar onMenuClick={() => setSidebarOpen(true)} />

                <main className="relative min-h-[calc(100vh-80px)] overflow-hidden p-5 md:p-8">

                    {/* Decorative cyan ambient glow */}
                    <div
                        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full blur-[120px]"
                        style={{ background: "var(--glow)" }}
                    />

                    {/* Secondary ambient glow */}
                    <div
                        className="pointer-events-none absolute -bottom-40 -left-40 h-80 w-80 rounded-full blur-[120px]"
                        style={{
                            background: "var(--accent-soft)",
                        }}
                    />

                    {/* Dashboard content */}
                    <div className="relative z-10 mx-auto w-full max-w-[1600px]">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
