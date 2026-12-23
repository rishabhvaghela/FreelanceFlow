import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Activity,
    ArrowUpRight,
    BriefcaseBusiness,
    CircleDollarSign,
    Clock3,
    Plus,
    Users,
} from "lucide-react";

import { motion } from "framer-motion";
import StatCard from "../components/StatCard";
import api from "../services/api";
import toast from "../utils/toast.js";

const RevenueChart = lazy(() => import("../components/RevenueChart"));

const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

const getArray = (response, keys) => {
    const data = response?.data;

    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
        if (Array.isArray(data?.data?.[key])) return data.data[key];
    }

    if (Array.isArray(data?.data)) return data.data;

    return [];
};

const getId = (value) => {
    if (!value) return "";
    return String(value?._id || value);
};

const formatHours = (seconds) => {
    const hours = (Number(seconds) || 0) / 3600;

    return `${Number(hours.toFixed(1))}h`;
};

const formatRelativeTime = (dateValue) => {
    if (!dateValue) return "Recently";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Recently";

    const difference = date.getTime() - Date.now();
    const minutes = Math.round(difference / 60000);

    const formatter = new Intl.RelativeTimeFormat("en", {
        numeric: "auto",
    });

    if (Math.abs(minutes) < 60) {
        return formatter.format(minutes, "minute");
    }

    const hours = Math.round(minutes / 60);

    if (Math.abs(hours) < 24) {
        return formatter.format(hours, "hour");
    }

    const days = Math.round(hours / 24);

    if (Math.abs(days) < 30) {
        return formatter.format(days, "day");
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
    });
};

const getProjectName = (value) => {
    if (!value) return "Workspace";

    if (typeof value === "object") {
        return value.name || "Workspace";
    }

    return "Workspace";
};

export default function Dashboard() {
    const navigate = useNavigate();

    const [dashboardData, setDashboardData] = useState({
        clients: [],
        projects: [],
        tasks: [],
        timeEntries: [],
        invoices: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadDashboard = async () => {
            setLoading(true);
            setError("");

            const results = await Promise.allSettled([
                api.get("/clients"),
                api.get("/projects"),
                api.get("/tasks"),
                api.get("/time-entries"),
                api.get("/invoices"),
            ]);

            if (!isMounted) return;

            const [
                clientResult,
                projectResult,
                taskResult,
                timeResult,
                invoiceResult,
            ] = results;

            const clients =
                clientResult.status === "fulfilled"
                    ? getArray(clientResult.value, ["clients"])
                    : [];

            const projects =
                projectResult.status === "fulfilled"
                    ? getArray(projectResult.value, ["projects"])
                    : [];

            const tasks =
                taskResult.status === "fulfilled"
                    ? getArray(taskResult.value, ["tasks"])
                    : [];

            const timeEntries =
                timeResult.status === "fulfilled"
                    ? getArray(timeResult.value, [
                        "timeEntries",
                        "entries",
                    ])
                    : [];

            const invoices =
                invoiceResult.status === "fulfilled"
                    ? getArray(invoiceResult.value, ["invoices"])
                    : [];

            const failedRequests = results.filter(
                (result) => result.status === "rejected"
            ).length;

            if (failedRequests === results.length) {
                const message =
                    "Unable to load dashboard data. Please check your backend connection.";

                setError(message);
                toast.error("Dashboard loading failed", message);
            } else if (failedRequests > 0) {
                const message =
                    "Some dashboard information could not be loaded.";

                setError(message);
                toast.warning("Partial dashboard data", message);
            }

            setDashboardData({
                clients,
                projects,
                tasks,
                timeEntries,
                invoices,
            });

            setLoading(false);
        };

        loadDashboard();

        return () => {
            isMounted = false;
        };
    }, []);

    // Dashboard calculations
    const analytics = useMemo(() => {
        const {
            clients,
            projects,
            tasks,
            timeEntries,
            invoices,
        } = dashboardData;

        const now = new Date();

        const monthStart = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        const activeProjects = projects.filter(
            (project) => project.status === "in-progress"
        );

        const completedProjects = projects.filter(
            (project) => project.status === "completed"
        );

        const completedTasks = tasks.filter(
            (task) => task.status === "completed"
        );

        const pendingTasks = tasks.filter(
            (task) => task.status !== "completed"
        );

        // Completed time entries
        const completedEntries = timeEntries.filter(
            (entry) =>
                entry.status !== "running" &&
                Number(entry.duration) > 0
        );

        // Current month time entries
        const monthlyEntries = completedEntries.filter((entry) => {
            const date = new Date(entry.startTime);

            return (
                !Number.isNaN(date.getTime()) &&
                date >= monthStart &&
                date <= now
            );
        });

        const monthlySeconds = monthlyEntries.reduce(
            (total, entry) =>
                total + Number(entry.duration || 0),
            0
        );

        const totalBillableSeconds = completedEntries
            .filter((entry) => entry.billable)
            .reduce(
                (total, entry) =>
                    total + Number(entry.duration || 0),
                0
            );

        const totalTrackedSeconds = completedEntries.reduce(
            (total, entry) =>
                total + Number(entry.duration || 0),
            0
        );

        // Revenue from actual payments
        const totalRevenue = invoices.reduce((total, invoice) => {
            const paidAmount = Number(invoice.amountPaid || 0);

            if (paidAmount > 0) {
                return total + paidAmount;
            }

            if (invoice.status === "paid") {
                return total + Number(invoice.total || 0);
            }

            return total;
        }, 0);

        // Outstanding amount from sent and overdue invoices
        const pendingInvoices = invoices.filter((invoice) =>
            ["sent", "overdue"].includes(invoice.status)
        );

        const outstandingAmount = pendingInvoices.reduce(
            (total, invoice) => {
                const remaining =
                    Number(invoice.total || 0) -
                    Number(invoice.amountPaid || 0);

                return total + Math.max(remaining, 0);
            },
            0
        );

        // Revenue chart: last seven months
        const revenueData = Array.from({ length: 7 }, (_, index) => {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - (6 - index),
                1
            );

            return {
                month: date.toLocaleDateString("en-IN", {
                    month: "short",
                }),
                year: date.getFullYear(),
                revenue: 0,
            };
        });

        invoices.forEach((invoice) => {
            const paidAmount =
                Number(invoice.amountPaid || 0) ||
                (invoice.status === "paid"
                    ? Number(invoice.total || 0)
                    : 0);

            if (paidAmount <= 0) return;

            const paymentDate = new Date(
                invoice.paidAt ||
                invoice.updatedAt ||
                invoice.issueDate
            );

            if (Number.isNaN(paymentDate.getTime())) return;

            const matchingMonth = revenueData.find(
                (item) =>
                    item.month ===
                    paymentDate.toLocaleDateString("en-IN", {
                        month: "short",
                    }) &&
                    item.year === paymentDate.getFullYear()
            );

            if (matchingMonth) {
                matchingMonth.revenue += paidAmount;
            }
        });

        // Project progress derived from completed tasks
        const projectProgress = projects
            .filter((project) =>
                ["in-progress", "planning", "on-hold"].includes(
                    project.status
                )
            )
            .map((project) => {
                const projectTasks = tasks.filter(
                    (task) =>
                        getId(task.project) === getId(project._id)
                );

                const projectCompletedTasks = projectTasks.filter(
                    (task) => task.status === "completed"
                );

                const progress =
                    projectTasks.length > 0
                        ? Math.round(
                            (projectCompletedTasks.length /
                                projectTasks.length) *
                            100
                        )
                        : 0;

                return {
                    ...project,
                    progress,
                    taskCount: projectTasks.length,
                    completedTaskCount:
                        projectCompletedTasks.length,
                };
            })
            .slice(0, 4);

        // Recent activity from real database records
        const activities = [
            ...tasks.map((task) => ({
                id: `task-${task._id}`,
                title: task.title,
                description:
                    task.status === "completed"
                        ? "Task completed"
                        : "Task updated",
                date: task.updatedAt || task.createdAt,
                type: "task",
            })),

            ...invoices.map((invoice) => ({
                id: `invoice-${invoice._id}`,
                title: invoice.invoiceNumber || "Invoice",
                description:
                    invoice.status === "paid"
                        ? "Invoice payment received"
                        : "Invoice updated",
                date: invoice.updatedAt || invoice.createdAt,
                type: "invoice",
            })),

            ...completedEntries.map((entry) => ({
                id: `time-${entry._id}`,
                title:
                    entry.description ||
                    getProjectName(entry.project),
                description: "Time entry recorded",
                date: entry.endTime || entry.updatedAt,
                type: "time",
            })),
        ]
            .filter((activity) => activity.date)
            .sort(
                (a, b) =>
                    new Date(b.date).getTime() -
                    new Date(a.date).getTime()
            )
            .slice(0, 5);

        const billablePercentage =
            totalTrackedSeconds > 0
                ? Math.round(
                    (totalBillableSeconds /
                        totalTrackedSeconds) *
                    100
                )
                : 0;

        const completedPercentage =
            projects.length > 0
                ? Math.round(
                    (completedProjects.length / projects.length) *
                    100
                )
                : 0;

        const pendingPercentage =
            invoices.reduce(
                (total, invoice) =>
                    total + Number(invoice.total || 0),
                0
            ) > 0
                ? Math.min(
                    Math.round(
                        (outstandingAmount /
                            invoices.reduce(
                                (total, invoice) =>
                                    total +
                                    Number(invoice.total || 0),
                                0
                            )) *
                        100
                    ),
                    100
                )
                : 0;

        return {
            activeProjects,
            completedProjects,
            completedTasks,
            pendingTasks,
            monthlySeconds,
            totalBillableSeconds,
            totalTrackedSeconds,
            totalRevenue,
            outstandingAmount,
            pendingInvoices,
            revenueData,
            projectProgress,
            activities,
            billablePercentage,
            completedPercentage,
            pendingPercentage,
        };
    }, [dashboardData]);

    const {
        clients,
        projects,
        tasks,
    } = dashboardData;

    const {
        activeProjects,
        completedProjects,
        completedTasks,
        pendingTasks,
        monthlySeconds,
        totalBillableSeconds,
        totalTrackedSeconds,
        totalRevenue,
        outstandingAmount,
        pendingInvoices,
        revenueData,
        projectProgress,
        activities,
        billablePercentage,
        completedPercentage,
        pendingPercentage,
    } = analytics;

    const statCards = [
        {
            title: "Total Revenue",
            value: currency(totalRevenue),
            description: "Payments received",
            icon: CircleDollarSign,
            delay: 0.05,
        },
        {
            title: "Active Projects",
            value: activeProjects.length,
            description: "Projects currently in progress",
            icon: BriefcaseBusiness,
            delay: 0.1,
        },
        {
            title: "Total Clients",
            value: clients.length,
            description: "Clients in your workspace",
            icon: Users,
            delay: 0.15,
        },
        {
            title: "Hours Tracked",
            value: formatHours(monthlySeconds),
            description: "Tracked this month",
            icon: Clock3,
            delay: 0.2,
        },
    ];

    return (
        <div className="space-y-8">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p
                        className="text-sm"
                        style={{ color: "var(--muted)" }}
                    >
                        Your business at a glance
                    </p>

                    <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
                        Overview
                        <span style={{ color: "var(--accent)" }}>.</span>
                    </h1>
                </div>

                <button
                    onClick={() => navigate("/projects")}
                    className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[var(--brand-foreground)] transition-all duration-200 hover:brightness-110"
                    style={{
                        background: "var(--accent)",
                        boxShadow: "0 0 24px var(--glow)",
                    }}
                >
                    <Plus size={17} />
                    New Project
                </button>
            </div>

            {/* Loading and error messages */}
            {loading && (
                <div
                    className="glass-panel p-4 text-sm"
                    style={{ color: "var(--muted)" }}
                >
                    Loading your dashboard...
                </div>
            )}

            {!loading && error && (
                <div
                    className="border p-4 text-sm"
                    style={{
                        borderColor: "var(--border)",
                        color: "var(--muted)",
                        background: "var(--surface)",
                    }}
                >
                    {error}
                </div>
            )}

            {/* Statistics */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card) => (
                    <StatCard
                        key={card.title}
                        title={card.title}
                        value={loading ? "—" : card.value}
                        description={card.description}
                        icon={card.icon}
                        delay={card.delay}
                    />
                ))}
            </section>

            {/* Revenue and business snapshot */}
            <section className="grid gap-5 xl:grid-cols-3">

                {/* Revenue chart */}
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-panel p-5 md:p-7 xl:col-span-2"
                >
                    <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-semibold">
                                Revenue Overview
                            </h2>

                            <p
                                className="mt-1 text-xs"
                                style={{ color: "var(--muted)" }}
                            >
                                Monthly payments received
                            </p>
                        </div>

                        <span
                            className="border px-3 py-2 text-xs font-medium"
                            style={{
                                borderColor: "var(--border)",
                                background: "var(--accent-soft)",
                                color: "var(--accent)",
                            }}
                        >
                            Last 7 months
                        </span>
                    </div>

                    <div className="h-64 w-full">
                        <Suspense
                            fallback={
                                <div className="h-full flex items-center justify-center text-sm text-[var(--muted)]">
                                    Loading revenue chart...
                                </div>
                            }
                        >
                            <RevenueChart
                                data={revenueData}
                                currency={currency}
                            />
                        </Suspense>
                    </div>
                </motion.div>

                {/* Business snapshot */}
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="glass-panel p-5 md:p-7"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-semibold">
                                Business Snapshot
                            </h2>

                            <p
                                className="mt-1 text-xs"
                                style={{ color: "var(--muted)" }}
                            >
                                Workspace performance
                            </p>
                        </div>

                        <Activity
                            style={{ color: "var(--accent)" }}
                            size={20}
                        />
                    </div>

                    <div className="mt-8 space-y-6">

                        {/* Completed projects */}
                        <div>
                            <div className="flex justify-between gap-2 text-sm">
                                <span style={{ color: "var(--muted)" }}>
                                    Completed Projects
                                </span>

                                <span className="font-semibold">
                                    {completedProjects.length} / {projects.length}
                                </span>
                            </div>

                            <div className="mt-3 h-1.5 bg-[var(--surface-2)]">
                                <div
                                    className="h-full transition-all duration-500"
                                    style={{
                                        width: `${completedPercentage}%`,
                                        background: "var(--accent)",
                                    }}
                                />
                            </div>
                        </div>

                        {/* Billable hours */}
                        <div>
                            <div className="flex justify-between gap-2 text-sm">
                                <span style={{ color: "var(--muted)" }}>
                                    Billable Hours
                                </span>

                                <span className="font-semibold">
                                    {formatHours(totalBillableSeconds)}
                                </span>
                            </div>

                            <div className="mt-3 h-1.5 bg-[var(--surface-2)]">
                                <div
                                    className="h-full transition-all duration-500"
                                    style={{
                                        width: `${billablePercentage}%`,
                                        background: "var(--accent)",
                                    }}
                                />
                            </div>

                            <p
                                className="mt-2 text-[10px]"
                                style={{ color: "var(--muted)" }}
                            >
                                {billablePercentage}% of tracked time
                            </p>
                        </div>

                        {/* Pending invoices */}
                        <div>
                            <div className="flex justify-between gap-2 text-sm">
                                <span style={{ color: "var(--muted)" }}>
                                    Outstanding Invoices
                                </span>

                                <span className="font-semibold">
                                    {currency(outstandingAmount)}
                                </span>
                            </div>

                            <div className="mt-3 h-1.5 bg-[var(--surface-2)]">
                                <div
                                    className="h-full transition-all duration-500"
                                    style={{
                                        width: `${pendingPercentage}%`,
                                        background: "var(--accent)",
                                    }}
                                />
                            </div>

                            <p
                                className="mt-2 text-[10px]"
                                style={{ color: "var(--muted)" }}
                            >
                                {pendingInvoices.length} unpaid invoice(s)
                            </p>
                        </div>
                    </div>

                    <div
                        className="mt-9 border-t pt-5"
                        style={{ borderColor: "var(--border)" }}
                    >
                        <p
                            className="text-xs"
                            style={{ color: "var(--muted)" }}
                        >
                            Keep your business moving forward.
                        </p>

                        <p
                            className="mt-2 flex items-center gap-2 text-sm font-semibold"
                            style={{ color: "var(--accent)" }}
                        >
                            Stay productive
                            <ArrowUpRight size={15} />
                        </p>
                    </div>
                </motion.div>
            </section>

            {/* Projects and activity */}
            <section className="grid gap-5 xl:grid-cols-3">

                {/* Active projects */}
                <div className="glass-panel p-5 md:p-7 xl:col-span-2">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h2 className="font-semibold">
                                Active Projects
                            </h2>

                            <p
                                className="mt-1 text-xs"
                                style={{ color: "var(--muted)" }}
                            >
                                Progress calculated from completed tasks
                            </p>
                        </div>

                        <button
                            onClick={() => navigate("/projects")}
                            className="text-xs font-medium transition-opacity hover:opacity-70"
                            style={{ color: "var(--accent)" }}
                        >
                            View all
                        </button>
                    </div>

                    {projectProgress.length > 0 ? (
                        <div className="space-y-6">
                            {projectProgress.map((project) => (
                                <div key={project._id}>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">
                                                {project.name}
                                            </p>

                                            <p
                                                className="mt-1 text-xs"
                                                style={{
                                                    color: "var(--muted)",
                                                }}
                                            >
                                                {project.client?.companyName ||
                                                    project.client?.name ||
                                                    "Client"}
                                            </p>
                                        </div>

                                        <div className="text-right">
                                            <p
                                                className="text-sm font-semibold"
                                                style={{
                                                    color: "var(--accent)",
                                                }}
                                            >
                                                {project.progress}%
                                            </p>

                                            <p
                                                className="mt-1 text-[10px] capitalize"
                                                style={{
                                                    color: "var(--muted)",
                                                }}
                                            >
                                                {project.status.replace(
                                                    "-",
                                                    " "
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-3 h-1.5 bg-[var(--surface-2)]">
                                        <div
                                            className="h-full transition-all duration-500"
                                            style={{
                                                width: `${project.progress}%`,
                                                background: "var(--accent)",
                                            }}
                                        />
                                    </div>

                                    <p
                                        className="mt-2 text-[10px]"
                                        style={{ color: "var(--muted)" }}
                                    >
                                        {project.completedTaskCount} of{" "}
                                        {project.taskCount} tasks completed
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div
                            className="py-10 text-center text-sm"
                            style={{ color: "var(--muted)" }}
                        >
                            No active projects yet.
                            <button
                                onClick={() => navigate("/projects")}
                                className="ml-1 font-semibold"
                                style={{ color: "var(--accent)" }}
                            >
                                Create a project
                            </button>
                        </div>
                    )}
                </div>

                {/* Recent activity */}
                <div className="glass-panel p-5 md:p-7">
                    <h2 className="font-semibold">
                        Recent Activity
                    </h2>

                    <p
                        className="mt-1 text-xs"
                        style={{ color: "var(--muted)" }}
                    >
                        Latest workspace updates
                    </p>

                    {activities.length > 0 ? (
                        <div className="mt-7 space-y-6">
                            {activities.map((activity, index) => (
                                <div
                                    key={activity.id}
                                    className="flex gap-3"
                                >
                                    <div
                                        className="relative flex h-9 w-9 shrink-0 items-center justify-center border"
                                        style={{
                                            borderColor: "var(--border)",
                                            background: "var(--accent-soft)",
                                            color: "var(--accent)",
                                        }}
                                    >
                                        <Activity size={16} />

                                        {index !== activities.length - 1 && (
                                            <div
                                                className="absolute left-1/2 top-10 h-6 w-px"
                                                style={{
                                                    background:
                                                        "var(--border)",
                                                }}
                                            />
                                        )}
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">
                                            {activity.title}
                                        </p>

                                        <p
                                            className="mt-1 text-xs"
                                            style={{
                                                color: "var(--muted)",
                                            }}
                                        >
                                            {activity.description}
                                        </p>

                                        <p
                                            className="mt-2 text-[10px]"
                                            style={{
                                                color: "var(--muted)",
                                            }}
                                        >
                                            {formatRelativeTime(
                                                activity.date
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div
                            className="py-10 text-center text-sm"
                            style={{ color: "var(--muted)" }}
                        >
                            No recent activity available.
                        </div>
                    )}
                </div>
            </section>

            {/* Workspace summary */}
            {!loading && (
                <section className="grid gap-4 sm:grid-cols-2">
                    <div className="glass-panel p-5">
                        <p
                            className="text-xs"
                            style={{ color: "var(--muted)" }}
                        >
                            Tasks Overview
                        </p>

                        <div className="mt-3 flex items-end justify-between gap-3">
                            <h3 className="text-2xl font-semibold">
                                {completedTasks.length}{" "}
                                <span
                                    className="text-sm font-normal"
                                    style={{ color: "var(--muted)" }}
                                >
                                    / {tasks.length} completed
                                </span>
                            </h3>

                            <span
                                className="text-xs font-semibold"
                                style={{ color: "var(--accent)" }}
                            >
                                {pendingTasks.length} pending
                            </span>
                        </div>
                    </div>

                    <div className="glass-panel p-5">
                        <p
                            className="text-xs"
                            style={{ color: "var(--muted)" }}
                        >
                            Total Tracked Time
                        </p>

                        <div className="mt-3 flex items-end justify-between gap-3">
                            <h3 className="text-2xl font-semibold">
                                {formatHours(totalTrackedSeconds)}
                            </h3>

                            <span
                                className="text-xs font-semibold"
                                style={{ color: "var(--accent)" }}
                            >
                                {formatHours(monthlySeconds)} this month
                            </span>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}