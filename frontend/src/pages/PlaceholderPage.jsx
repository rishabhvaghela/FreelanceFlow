
import { motion } from "framer-motion";
import { Construction, Sparkles, ArrowLeft } from "lucide-react";
import { useLocation, Link } from "react-router-dom";

const pageInformation = {
    "/clients": {
        title: "Client Management",
        description: "Manage your clients, contact details and hourly rates.",
    },
    "/projects": {
        title: "Project Management",
        description: "Organize projects, budgets, deadlines and progress.",
    },
    "/tasks": {
        title: "Task Management",
        description: "Plan, prioritize and complete your project tasks.",
    },
    "/time": {
        title: "Time Tracking",
        description: "Track billable hours and monitor your productivity.",
    },
    "/invoices": {
        title: "Invoice Management",
        description: "Create professional invoices and track payments.",
    },
    "/settings": {
        title: "Workspace Settings",
        description: "Manage your account and workspace preferences.",
    },
};

export default function PlaceholderPage() {
    const location = useLocation();
    const page = pageInformation[location.pathname];

    return (
        <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative flex min-h-[65vh] flex-col items-center justify-center overflow-hidden px-5 text-center"
        >
            {/* Decorative cyan glow */}
            <div
                className="pointer-events-none absolute h-64 w-64 rounded-full blur-[100px]"
                style={{ background: "var(--glow)" }}
            />

            {/* Main icon */}
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative flex h-20 w-20 items-center justify-center border"
                style={{
                    borderColor: "var(--border)",
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                    boxShadow: "0 0 40px var(--glow)",
                }}
            >
                <Construction size={34} />
            </motion.div>

            {/* Status */}
            <div
                className="relative mt-7 flex items-center gap-2 text-xs font-semibold tracking-[0.2em]"
                style={{ color: "var(--accent)" }}
            >
                <Sparkles size={14} />
                UNDER DEVELOPMENT
            </div>

            {/* Heading */}
            <h1 className="relative mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
                {page?.title || "Workspace"}
                <span style={{ color: "var(--accent)" }}>.</span>
            </h1>

            {/* Description */}
            <p
                className="relative mt-3 max-w-md text-sm leading-7"
                style={{ color: "var(--muted)" }}
            >
                {page?.description}
            </p>

            {/* Information card */}
            <div
                className="relative mt-8 flex max-w-md items-center gap-3 border px-5 py-4 text-left"
                style={{
                    borderColor: "var(--border)",
                    background: "var(--surface)",
                }}
            >
                <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center"
                    style={{
                        background: "var(--accent-soft)",
                        color: "var(--accent)",
                    }}
                >
                    <Sparkles size={17} />
                </div>

                <p
                    className="text-xs leading-relaxed"
                    style={{ color: "var(--muted)" }}
                >
                    This module will be implemented in an upcoming development step.
                </p>
            </div>

            {/* Back to dashboard */}
            <Link
                to="/"
                className="relative mt-7 inline-flex items-center gap-2 text-sm font-medium transition-all hover:gap-3"
                style={{ color: "var(--accent)" }}
            >
                <ArrowLeft size={16} />
                Back to Dashboard
            </Link>
        </motion.section>
    );
}
