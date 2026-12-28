
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
    Play,
    Square,
    Clock3,
    Timer,
    Plus,
    Trash2,
    Search,
    CircleDollarSign,
    LoaderCircle,
    X,
    Receipt,
} from "lucide-react";

import api from "../services/api";
import { useConfirmDialog } from "../context/useConfirmDialog";
import toast from "../utils/toast.js";

const formatDuration = (seconds = 0) => {
    const safeSeconds = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const secs = safeSeconds % 60;

    return [hours, minutes, secs]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");
};

const getDuration = (entry) => {
    if (!entry) return 0;

    if (entry.status === "running") {
        return Math.max(
            0,
            Math.floor((Date.now() - new Date(entry.startTime).getTime()) / 1000)
        );
    }

    return Number(entry.duration || 0);
};

const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatHours = (seconds = 0) =>
    `${(Number(seconds || 0) / 3600).toFixed(2)}h`;

const getLocalDateTime = () => {
    const date = new Date();
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
};

const emptyManualForm = {
    project: "",
    task: "",
    description: "",
    startTime: "",
    endTime: "",
    billable: true,
};

export default function TimeTracking() {
    const { confirm } = useConfirmDialog();
    const [entries, setEntries] = useState([]);
    const [projects, setProjects] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [runningTimer, setRunningTimer] = useState(null);

    const [selectedProject, setSelectedProject] = useState("");
    const [selectedTask, setSelectedTask] = useState("");
    const [description, setDescription] = useState("");
    const [billable, setBillable] = useState(true);

    const [elapsed, setElapsed] = useState(0);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const [showManualModal, setShowManualModal] = useState(false);
    const [manualForm, setManualForm] = useState(emptyManualForm);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const getErrorMessage = (err) =>
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Something went wrong.";

    const loadData = useCallback(async () => {
        try {
            setError("");

            const [entryResponse, timerResponse, projectResponse, taskResponse] =
                await Promise.all([
                    api.get("/time-entries"),
                    api.get("/time-entries/running"),
                    api.get("/projects"),
                    api.get("/tasks"),
                ]);

            const entryData =
                entryResponse.data.entries ||
                entryResponse.data.timeEntries ||
                entryResponse.data.data ||
                [];

            const projectData =
                projectResponse.data.projects ||
                projectResponse.data.data ||
                [];

            const taskData =
                taskResponse.data.tasks ||
                taskResponse.data.data ||
                [];

            const timerData =
                timerResponse.data.entry ||
                timerResponse.data.timer ||
                timerResponse.data.timeEntry ||
                null;

            setEntries(Array.isArray(entryData) ? entryData : []);
            setProjects(Array.isArray(projectData) ? projectData : []);
            setTasks(Array.isArray(taskData) ? taskData : []);
            setRunningTimer(timerData);

            if (timerData) {
                setElapsed(getDuration(timerData));
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        const loadInitialData = async () => {
            try {
                setError("");

                const [
                    entryResponse,
                    timerResponse,
                    projectResponse,
                    taskResponse,
                ] = await Promise.all([
                    api.get("/time-entries"),
                    api.get("/time-entries/running"),
                    api.get("/projects"),
                    api.get("/tasks"),
                ]);

                const entryData =
                    entryResponse.data.entries ||
                    entryResponse.data.timeEntries ||
                    entryResponse.data.data ||
                    [];

                const projectData =
                    projectResponse.data.projects ||
                    projectResponse.data.data ||
                    [];

                const taskData =
                    taskResponse.data.tasks ||
                    taskResponse.data.data ||
                    [];

                const timerData =
                    timerResponse.data.entry ||
                    timerResponse.data.timer ||
                    timerResponse.data.timeEntry ||
                    null;

                if (!cancelled) {
                    setEntries(Array.isArray(entryData) ? entryData : []);
                    setProjects(Array.isArray(projectData) ? projectData : []);
                    setTasks(Array.isArray(taskData) ? taskData : []);
                    setRunningTimer(timerData);

                    if (timerData) {
                        setElapsed(getDuration(timerData));
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void loadInitialData();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            if (runningTimer) {
                setElapsed(getDuration(runningTimer));
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [runningTimer]);

    const availableTasks = useMemo(
        () =>
            tasks.filter((task) => {
                const projectId =
                    task.project?._id || task.project?.id || task.project;

                return String(projectId) === String(selectedProject);
            }),
        [tasks, selectedProject]
    );

    const handleStartTimer = async () => {
        if (!selectedProject) {
            toast.warning(
                "Project required",
                "Please select a project before starting the timer."
            );
            return;
        }

        try {
            setActionLoading(true);
            setError("");
            setSuccess("");

            const payload = {
                project: selectedProject,
                description: description.trim(),
                billable,
            };

            if (selectedTask) payload.task = selectedTask;

            const response = await api.post("/time-entries/start", payload);

            const newEntry =
                response.data.entry ||
                response.data.timer ||
                response.data.timeEntry;

            if (newEntry) {
                setRunningTimer(newEntry);
                setElapsed(0);
            }

            setDescription("");
            setSelectedTask("");
            toast.success(
                "Timer started",
                "Your work session is now being tracked."
            );

            await loadData();
        } catch (err) {
            setError(getErrorMessage(err));
            toast.error("Unable to start timer", getErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    const handleStopTimer = async () => {
        if (!runningTimer?._id) return;

        try {
            setActionLoading(true);
            setError("");
            setSuccess("");

            await api.post(`/time-entries/stop/${runningTimer._id}`);

            setRunningTimer(null);
            setElapsed(0);
            toast.success(
                "Timer stopped",
                "Your time entry has been saved successfully."
            );

            await loadData();
        } catch (err) {
            setError(getErrorMessage(err));
            toast.error("Unable to stop timer", getErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    const openManualModal = () => {
        setManualForm({
            ...emptyManualForm,
            project: projects[0]?._id || "",
            startTime: getLocalDateTime(),
            endTime: getLocalDateTime(),
        });
        setShowManualModal(true);
    };

    const handleManualSubmit = async (event) => {
        event.preventDefault();

        if (!manualForm.project) {
            setError("Please select a project.");
            return;
        }

        if (!manualForm.startTime || !manualForm.endTime) {
            setError("Please enter both start and end times.");
            return;
        }

        if (
            new Date(manualForm.endTime).getTime() <=
            new Date(manualForm.startTime).getTime()
        ) {
            setError("End time must be later than start time.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const payload = {
                project: manualForm.project,
                description: manualForm.description.trim(),
                startTime: new Date(manualForm.startTime).toISOString(),
                endTime: new Date(manualForm.endTime).toISOString(),
                billable: manualForm.billable,
            };

            if (manualForm.task) payload.task = manualForm.task;

            await api.post("/time-entries/manual", payload);

            setShowManualModal(false);
            setManualForm(emptyManualForm);
            toast.success(
                "Manual entry added",
                "Your work hours have been recorded successfully."
            );

            await loadData();
        } catch (err) {
            setError(getErrorMessage(err));
            toast.error("Unable to save manual entry", getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (entryId) => {
        const confirmed = await confirm({
            title: "Delete Time Entry?",
            message: "Are you sure you want to delete this time entry? This action cannot be undone.",
            confirmText: "Delete Entry",
            cancelText: "Keep Entry",
            variant: "danger",
        });

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.delete(`/time-entries/${entryId}`);

            toast.success(
                "Time entry deleted",
                "The time entry has been removed successfully."
            );

            await loadData();
        } catch (err) {
            toast.error(
                "Unable to delete time entry",
                getErrorMessage(err)
            );
        }
    };

    const filteredEntries = useMemo(() => {
        return entries.filter((entry) => {
            const projectName = entry.project?.name || "";
            const taskName = entry.task?.title || "";
            const text = `${entry.description || ""} ${projectName} ${taskName}`;

            const matchesSearch = text
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesFilter =
                filter === "all" ||
                (filter === "billable" && entry.billable) ||
                (filter === "non-billable" && !entry.billable) ||
                (filter === "manual" && entry.entryType === "manual") ||
                (filter === "timer" && entry.entryType === "timer");

            return matchesSearch && matchesFilter;
        });
    }, [entries, search, filter]);

    const completedEntries = useMemo(
        () => entries.filter((entry) => entry.status === "stopped"),
        [entries]
    );

    const totalSeconds = completedEntries.reduce(
        (total, entry) => total + Number(entry.duration || 0),
        0
    );

    const billableSeconds = completedEntries
        .filter((entry) => entry.billable)
        .reduce((total, entry) => total + Number(entry.duration || 0), 0);

    const totalEarnings = completedEntries.reduce((total, entry) => {
        if (!entry.billable) return total;

        return (
            total +
            (Number(entry.duration || 0) / 3600) *
            Number(entry.hourlyRate || 0)
        );
    }, 0);

    const runningProject = runningTimer?.project;
    const runningProjectName =
        runningProject?.name || "Current project";

    const runningTaskName =
        runningTimer?.task?.title || "";

    const currency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(amount || 0);

    const cardStyle = {
        background: "var(--surface, #10232e)",
        border: "1px solid var(--border, rgba(103,232,249,.10))",
        borderRadius: "16px",
    };

    const inputStyle = {
        width: "100%",
        padding: "12px 14px",
        borderRadius: "10px",
        border: "1px solid var(--border, rgba(103,232,249,.15))",
        background: "var(--surface-2, #16313e)",
        color: "var(--text, #f0fdff)",
        outline: "none",
        fontSize: "14px",
    };

    const primaryButton = {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "11px 17px",
        border: "none",
        background: "var(--accent)",
        color: "var(--brand-foreground)",
        cursor: "pointer",
        
    };

    const mutedButton = {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "10px 14px",
        border: "1px solid var(--border, rgba(103,232,249,.15))",
        borderRadius: "10px",
        background: "var(--surface-2, #16313e)",
        color: "var(--text, #f0fdff)",
        fontWeight: 600,
        cursor: "pointer",
    };

    const projectAnalytics = useMemo(() => {
        return projects.map((project) => {
            const projectEntries = completedEntries.filter(
                (entry) =>
                    String(entry.project?._id || entry.project) ===
                    String(project._id)
            );

            const trackedSeconds = projectEntries.reduce(
                (total, entry) => total + Number(entry.duration || 0),
                0
            );

            const billableAmount = projectEntries.reduce(
                (total, entry) => {
                    if (!entry.billable) return total;

                    return (
                        total +
                        (Number(entry.duration || 0) / 3600) *
                        Number(entry.hourlyRate || 0)
                    );
                },
                0
            );

            const budget = Number(project.budget || 0);
            const budgetUsed = billableAmount;

            const budgetPercentage =
                budget > 0
                    ? Math.min((budgetUsed / budget) * 100, 100)
                    : 0;

            return {
                ...project,
                trackedSeconds,
                billableAmount,
                budgetUsed,
                budgetPercentage,
            };
        });
    }, [projects, completedEntries]);

    const statCards = [
        {
            label: "Total Tracked",
            value: formatHours(totalSeconds),
            icon: Clock3,
            detail: `${completedEntries.length} completed entries`,
        },
        {
            label: "Billable Hours",
            value: formatHours(billableSeconds),
            icon: Receipt,
            detail: "Ready for invoicing",
        },
        {
            label: "Estimated Earnings",
            value: currency(totalEarnings),
            icon: CircleDollarSign,
            detail: "From billable entries",
        },
        {
            label: "Active Timer",
            value: runningTimer ? formatDuration(elapsed) : "00:00:00",
            icon: Timer,
            detail: runningTimer ? runningProjectName : "No timer running",
        },
    ];

    if (loading) {
        return (
            <div
                style={{
                    minHeight: "60vh",
                    display: "grid",
                    placeItems: "center",
                    color: "var(--text, #f0fdff)",
                }}
            >
                <LoaderCircle size={30} className="animate-spin" />
            </div>
        );
    }

    return (
        <div
            style={{
                color: "var(--text, #f0fdff)",
                padding: "clamp(16px, 3vw, 30px)",
                maxWidth: "1500px",
                margin: "0 auto",
            }}
        >
            {/* Header */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "16px",
                    marginBottom: "26px",
                }}
            >
                <div>
                    <div
                        style={{
                            color: "var(--accent, #06b6d4)",
                            fontSize: "12px",
                            fontWeight: 700,
                            letterSpacing: "2px",
                            marginBottom: "8px",
                        }}
                    >
                        PRODUCTIVITY / TIME MANAGEMENT
                    </div>

                    <h1
                        style={{
                            fontSize: "clamp(25px, 4vw, 34px)",
                            fontWeight: 800,
                            margin: 0,
                            letterSpacing: "-1px",
                        }}
                    >
                        Time Tracking
                    </h1>

                    <p
                        style={{
                            color: "var(--muted, #94aeb9)",
                            marginTop: "8px",
                            fontSize: "14px",
                        }}
                    >
                        Track your work, manage billable hours and monitor earnings.
                    </p>
                </div>

                <button style={primaryButton} onClick={openManualModal} >
                    <Plus size={17} />
                    Add Manual Entry
                </button>
            </div>

            {/* Alerts */}
            {error && (
                <div
                    style={{
                        padding: "13px 16px",
                        borderRadius: "10px",
                        background: "rgba(239,68,68,.10)",
                        border: "1px solid rgba(239,68,68,.25)",
                        color: "#ef7777",
                        marginBottom: "16px",
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "12px",
                    }}
                >
                    {error}
                    <button onClick={() => setError("")}>
                        <X size={17} />
                    </button>
                </div>
            )}

            {success && (
                <div
                    style={{
                        padding: "13px 16px",
                        borderRadius: "10px",
                        background: "rgba(6,182,212,.10)",
                        border: "1px solid rgba(6,182,212,.25)",
                        color: "var(--highlight, #67e8f9)",
                        marginBottom: "16px",
                    }}
                >
                    {success}
                </div>
            )}

            {/* Statistics */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                    gap: "15px",
                    marginBottom: "24px",
                }}
            >
                {statCards.map((stat, index) => {
                    const Icon = stat.icon;

                    return (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.06 }}
                            style={{ ...cardStyle, padding: "20px" }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                }}
                            >
                                <span
                                    style={{
                                        color: "var(--muted, #94aeb9)",
                                        fontSize: "13px",
                                    }}
                                >
                                    {stat.label}
                                </span>

                                <div
                                    style={{
                                        width: "38px",
                                        height: "38px",
                                        borderRadius: "11px",
                                        display: "grid",
                                        placeItems: "center",
                                        background: "rgba(6,182,212,.12)",
                                        color: "var(--accent, #06b6d4)",
                                    }}
                                >
                                    <Icon size={19} />
                                </div>
                            </div>

                            <div
                                style={{
                                    fontSize: "25px",
                                    fontWeight: 800,
                                    marginTop: "15px",
                                    letterSpacing: "-.5px",
                                }}
                            >
                                {stat.value}
                            </div>

                            <div
                                style={{
                                    color: "var(--muted, #94aeb9)",
                                    fontSize: "12px",
                                    marginTop: "6px",
                                }}
                            >
                                {stat.detail}
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {/* Stopwatch */}
            <div
                style={{
                    ...cardStyle,
                    padding: "clamp(20px, 4vw, 30px)",
                    marginBottom: "24px",
                    position: "relative",
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        position: "absolute",
                        width: "220px",
                        height: "220px",
                        borderRadius: "50%",
                        background: "rgba(6,182,212,.07)",
                        filter: "blur(50px)",
                        right: "-60px",
                        top: "-100px",
                        pointerEvents: "none",
                    }}
                />

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "15px",
                        marginBottom: "24px",
                        position: "relative",
                    }}
                >
                    <div>
                        <h2 style={{ fontSize: "19px", fontWeight: 750, margin: 0 }}>
                            Stopwatch
                        </h2>
                        <p
                            style={{
                                color: "var(--muted, #94aeb9)",
                                fontSize: "13px",
                                marginTop: "6px",
                            }}
                        >
                            Start tracking your next work session.
                        </p>
                    </div>

                    {runningTimer && (
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "7px",
                                color: "#22c55e",
                                fontSize: "12px",
                                fontWeight: 700,
                                padding: "7px 11px",
                                borderRadius: "20px",
                                background: "rgba(34,197,94,.10)",
                            }}
                        >
                            <span
                                style={{
                                    width: "7px",
                                    height: "7px",
                                    borderRadius: "50%",
                                    background: "#22c55e",
                                }}
                            />
                            TIMER RUNNING
                        </span>
                    )}
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                        gap: "18px",
                        position: "relative",
                    }}
                >
                    <div>
                        <label style={labelStyle}>Select Project</label>
                        <select
                            style={inputStyle}
                            value={selectedProject}
                            disabled={!!runningTimer}
                            onChange={(e) => {
                                setSelectedProject(e.target.value);
                                setSelectedTask("");
                            }}
                        >
                            <option value="">Choose a project</option>
                            {projects.map((project) => (
                                <option key={project._id} value={project._id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label style={labelStyle}>Select Task (Optional)</label>
                        <select
                            style={inputStyle}
                            value={selectedTask}
                            disabled={!!runningTimer || !selectedProject}
                            onChange={(e) => setSelectedTask(e.target.value)}
                        >
                            <option value="">No specific task</option>
                            {availableTasks.map((task) => (
                                <option key={task._id} value={task._id}>
                                    {task.title}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label style={labelStyle}>Work Description</label>
                        <input
                            style={inputStyle}
                            value={description}
                            disabled={!!runningTimer}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="What are you working on?"
                        />
                    </div>

                    <div>
                        <label style={labelStyle}>Billing Type</label>
                        <select
                            style={inputStyle}
                            value={billable ? "true" : "false"}
                            disabled={!!runningTimer}
                            onChange={(e) => setBillable(e.target.value === "true")}
                        >
                            <option value="true">Billable</option>
                            <option value="false">Non-billable</option>
                        </select>
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        flexDirection: "column",
                        gap: "18px",
                        padding: "32px 10px 8px",
                        position: "relative",
                    }}
                >
                    <div
                        style={{
                            fontSize: "clamp(42px, 8vw, 68px)",
                            fontWeight: 800,
                            fontVariantNumeric: "tabular-nums",
                            letterSpacing: "2px",
                            color: runningTimer
                                ? "var(--highlight, #67e8f9)"
                                : "var(--text, #f0fdff)",
                        }}
                    >
                        {formatDuration(runningTimer ? elapsed : 0)}
                    </div>

                    {runningTimer && (
                        <div
                            style={{
                                color: "var(--muted, #94aeb9)",
                                fontSize: "13px",
                                textAlign: "center",
                            }}
                        >
                            Tracking: {runningProjectName}
                            {runningTaskName ? ` / ${runningTaskName}` : ""}
                        </div>
                    )}

                    {runningTimer ? (
                        <button
                            style={{
                                ...primaryButton,
                                background: "#ef4444",
                                color: "#ffffff",
                                minWidth: "150px",
                            }}
                            onClick={handleStopTimer}
                            disabled={actionLoading}
                        >
                            {actionLoading ? (
                                <LoaderCircle size={18} className="animate-spin" />
                            ) : (
                                <Square size={17} fill="currentColor" />
                            )}
                            Stop Timer
                        </button>
                    ) : (
                        <button
                            style={{
                                ...primaryButton,
                                minWidth: "150px",
                                opacity: actionLoading ? 0.7 : 1,
                            }}
                            onClick={handleStartTimer}
                            disabled={actionLoading || projects.length === 0}
                        >
                            {actionLoading ? (
                                <LoaderCircle size={18} className="animate-spin" />
                            ) : (
                                <Play size={18} fill="currentColor" />
                            )}
                            Start Timer
                        </button>
                    )}

                    {projects.length === 0 && (
                        <p
                            style={{
                                color: "var(--muted, #94aeb9)",
                                fontSize: "12px",
                            }}
                        >
                            Create a project before starting a timer.
                        </p>
                    )}
                </div>
            </div>


            {/* Project Budget Analytics */}
            <div style={{ ...cardStyle, padding: "22px", marginBottom: "24px" }}>
                <div style={{ marginBottom: "20px" }}>
                    <h2 style={{ fontSize: "19px", fontWeight: 750, margin: 0 }}>
                        Project Budget Analytics
                    </h2>
                    <p style={{
                        color: "var(--muted, #94aeb9)",
                        fontSize: "13px",
                        marginTop: "6px"
                    }}>
                        Monitor billable earnings against each project's budget.
                    </p>
                </div>

                {projectAnalytics.length === 0 ? (
                    <p style={{ color: "var(--muted, #94aeb9)", fontSize: "13px" }}>
                        No projects available.
                    </p>
                ) : (
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                        gap: "15px"
                    }}>
                        {projectAnalytics.map((project) => (
                            <div
                                key={project._id}
                                style={{
                                    background: "var(--surface-2, #16313e)",
                                    border: "1px solid var(--border, rgba(103,232,249,.10))",
                                    borderRadius: "12px",
                                    padding: "17px"
                                }}
                            >
                                <h3 style={{ fontWeight: 700, fontSize: "15px" }}>
                                    {project.name}
                                </h3>

                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginTop: "15px",
                                    fontSize: "12px",
                                    color: "var(--muted, #94aeb9)"
                                }}>
                                    <span>Tracked Time</span>
                                    <strong style={{ color: "var(--text, #f0fdff)" }}>
                                        {formatHours(project.trackedSeconds)}
                                    </strong>
                                </div>

                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginTop: "10px",
                                    fontSize: "12px",
                                    color: "var(--muted, #94aeb9)"
                                }}>
                                    <span>Billable Earnings</span>
                                    <strong style={{ color: "var(--highlight, #67e8f9)" }}>
                                        {currency(project.billableAmount)}
                                    </strong>
                                </div>

                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginTop: "10px",
                                    fontSize: "12px",
                                    color: "var(--muted, #94aeb9)"
                                }}>
                                    <span>Project Budget</span>
                                    <strong style={{ color: "var(--text, #f0fdff)" }}>
                                        {currency(project.budget)}
                                    </strong>
                                </div>

                                <div style={{
                                    height: "8px",
                                    background: "var(--surface, #10232e)",
                                    borderRadius: "20px",
                                    overflow: "hidden",
                                    marginTop: "15px"
                                }}>
                                    <div style={{
                                        height: "100%",
                                        width: `${project.budgetPercentage}%`,
                                        background: project.budgetPercentage >= 90
                                            ? "#ef4444"
                                            : "var(--accent, #06b6d4)",
                                        borderRadius: "20px",
                                        transition: "width .3s ease"
                                    }} />
                                </div>

                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginTop: "8px",
                                    fontSize: "11px",
                                    color: "var(--muted, #94aeb9)"
                                }}>
                                    <span>Budget consumed</span>
                                    <strong>{project.budgetPercentage.toFixed(1)}%</strong>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>


            {/* Entries */}
            <div style={{ ...cardStyle, padding: "22px" }}>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "15px",
                        marginBottom: "20px",
                    }}
                >
                    <div>
                        <h2 style={{ fontSize: "19px", fontWeight: 750, margin: 0 }}>
                            Time Entries
                        </h2>
                        <p
                            style={{
                                color: "var(--muted, #94aeb9)",
                                fontSize: "13px",
                                marginTop: "5px",
                            }}
                        >
                            Your recorded work sessions.
                        </p>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            gap: "10px",
                            flexWrap: "wrap",
                        }}
                    >
                        <div style={{ position: "relative", minWidth: "190px" }}>
                            <Search
                                size={16}
                                style={{
                                    position: "absolute",
                                    left: "11px",
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    color: "var(--muted, #94aeb9)",
                                }}
                            />
                            <input
                                style={{ ...inputStyle, paddingLeft: "34px" }}
                                placeholder="Search entries..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <select
                            style={{ ...inputStyle, width: "auto", minWidth: "145px" }}
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        >
                            <option value="all">All entries</option>
                            <option value="billable">Billable</option>
                            <option value="non-billable">Non-billable</option>
                            <option value="manual">Manual</option>
                            <option value="timer">Timer</option>
                        </select>
                    </div>
                </div>

                {filteredEntries.length === 0 ? (
                    <div
                        style={{
                            textAlign: "center",
                            padding: "55px 15px",
                            color: "var(--muted, #94aeb9)",
                        }}
                    >
                        <Clock3
                            size={38}
                            style={{ margin: "0 auto 12px", opacity: 0.5 }}
                        />
                        <h3
                            style={{
                                color: "var(--text, #f0fdff)",
                                fontWeight: 700,
                                marginBottom: "7px",
                            }}
                        >
                            No time entries found
                        </h3>
                        <p style={{ fontSize: "13px" }}>
                            Start a timer or add a manual entry to see your work history.
                        </p>
                    </div>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                minWidth: "750px",
                                textAlign: "left",
                            }}
                        >
                            <thead>
                                <tr
                                    style={{
                                        color: "var(--muted, #94aeb9)",
                                        fontSize: "12px",
                                        borderBottom:
                                            "1px solid var(--border, rgba(103,232,249,.12))",
                                    }}
                                >
                                    {[
                                        "DESCRIPTION",
                                        "PROJECT / TASK",
                                        "DATE",
                                        "DURATION",
                                        "TYPE",
                                        "BILLING",
                                        "",
                                    ].map((heading) => (
                                        <th
                                            key={heading}
                                            style={{
                                                padding: "13px 12px",
                                                fontWeight: 700,
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {filteredEntries.map((entry) => (
                                    <tr
                                        key={entry._id}
                                        style={{
                                            borderBottom:
                                                "1px solid var(--border, rgba(103,232,249,.08))",
                                        }}
                                    >
                                        <td style={cellStyle}>
                                            <div style={{ fontWeight: 650 }}>
                                                {entry.description || "Work session"}
                                            </div>
                                        </td>

                                        <td style={cellStyle}>
                                            <div style={{ fontWeight: 600 }}>
                                                {entry.project?.name || "Project"}
                                            </div>
                                            <div
                                                style={{
                                                    fontSize: "11px",
                                                    color: "var(--muted, #94aeb9)",
                                                    marginTop: "4px",
                                                }}
                                            >
                                                {entry.task?.title || "No task"}
                                            </div>
                                        </td>

                                        <td style={cellStyle}>
                                            {formatDate(entry.startTime)}
                                        </td>

                                        <td style={{ ...cellStyle, fontWeight: 700 }}>
                                            {formatHours(entry.duration)}
                                        </td>

                                        <td style={cellStyle}>
                                            <span style={pillStyle}>
                                                {entry.entryType === "manual" ? "Manual" : "Timer"}
                                            </span>
                                        </td>

                                        <td style={cellStyle}>
                                            <span
                                                style={{
                                                    ...pillStyle,
                                                    color: entry.billable ? "#22c55e" : "#94aeb9",
                                                }}
                                            >
                                                {entry.billable ? "Billable" : "Non-billable"}
                                            </span>
                                        </td>

                                        <td style={cellStyle}>
                                            <button
                                                onClick={() => handleDelete(entry._id)}
                                                title="Delete entry"
                                                style={{
                                                    border: "none",
                                                    background: "transparent",
                                                    color: "#ef7777",
                                                    cursor: "pointer",
                                                    padding: "6px",
                                                }}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Manual Entry Modal */}
            {showManualModal && (
                <div
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) setShowManualModal(false);
                    }}
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 1000,
                        background: "rgba(0,0,0,.65)",
                        display: "grid",
                        placeItems: "center",
                        padding: "16px",
                    }}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 15, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        style={{
                            ...cardStyle,
                            width: "100%",
                            maxWidth: "560px",
                            maxHeight: "90vh",
                            overflowY: "auto",
                            padding: "24px",
                            background: "var(--surface, #10232e)",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "22px",
                            }}
                        >
                            <div>
                                <h2 style={{ fontSize: "20px", fontWeight: 750 }}>
                                    Add Manual Entry
                                </h2>
                                <p
                                    style={{
                                        color: "var(--muted, #94aeb9)",
                                        fontSize: "13px",
                                        marginTop: "5px",
                                    }}
                                >
                                    Record work completed outside the timer.
                                </p>
                            </div>

                            <button
                                onClick={() => setShowManualModal(false)}
                                style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "var(--text, #f0fdff)",
                                    cursor: "pointer",
                                }}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleManualSubmit}>
                            <div style={formGroupStyle}>
                                <label style={labelStyle}>Project *</label>
                                <select
                                    required
                                    style={inputStyle}
                                    value={manualForm.project}
                                    onChange={(e) =>
                                        setManualForm({
                                            ...manualForm,
                                            project: e.target.value,
                                            task: "",
                                        })
                                    }
                                >
                                    <option value="">Select project</option>
                                    {projects.map((project) => (
                                        <option key={project._id} value={project._id}>
                                            {project.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div style={formGroupStyle}>
                                <label style={labelStyle}>Task (Optional)</label>
                                <select
                                    style={inputStyle}
                                    value={manualForm.task}
                                    onChange={(e) =>
                                        setManualForm({
                                            ...manualForm,
                                            task: e.target.value,
                                        })
                                    }
                                >
                                    <option value="">No specific task</option>
                                    {tasks
                                        .filter((task) => {
                                            const projectId =
                                                task.project?._id ||
                                                task.project?.id ||
                                                task.project;

                                            return (
                                                String(projectId) === String(manualForm.project)
                                            );
                                        })
                                        .map((task) => (
                                            <option key={task._id} value={task._id}>
                                                {task.title}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div style={formGroupStyle}>
                                <label style={labelStyle}>Description</label>
                                <input
                                    style={inputStyle}
                                    value={manualForm.description}
                                    onChange={(e) =>
                                        setManualForm({
                                            ...manualForm,
                                            description: e.target.value,
                                        })
                                    }
                                    placeholder="Describe the work completed"
                                    maxLength={500}
                                />
                            </div>

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: "12px",
                                }}
                            >
                                <div style={formGroupStyle}>
                                    <label style={labelStyle}>Start Time *</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        style={inputStyle}
                                        value={manualForm.startTime}
                                        onChange={(e) =>
                                            setManualForm({
                                                ...manualForm,
                                                startTime: e.target.value,
                                            })
                                        }
                                    />
                                </div>

                                <div style={formGroupStyle}>
                                    <label style={labelStyle}>End Time *</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        style={inputStyle}
                                        value={manualForm.endTime}
                                        onChange={(e) =>
                                            setManualForm({
                                                ...manualForm,
                                                endTime: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                            </div>

                            <div
                                style={{
                                    ...formGroupStyle,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                }}
                            >
                                <input
                                    id="manualBillable"
                                    type="checkbox"
                                    checked={manualForm.billable}
                                    onChange={(e) =>
                                        setManualForm({
                                            ...manualForm,
                                            billable: e.target.checked,
                                        })
                                    }
                                />
                                <label
                                    htmlFor="manualBillable"
                                    style={{
                                        fontSize: "13px",
                                        color: "var(--text, #f0fdff)",
                                    }}
                                >
                                    This is billable work
                                </label>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    gap: "10px",
                                    marginTop: "22px",
                                }}
                            >
                                <button
                                    type="button"
                                    style={mutedButton}
                                    onClick={() => setShowManualModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    style={primaryButton}
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <LoaderCircle size={17} className="animate-spin" />
                                    ) : (
                                        <Plus size={17} />
                                    )}
                                    Save Entry
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
}

const labelStyle = {
    display: "block",
    color: "var(--muted, #94aeb9)",
    fontSize: "12px",
    fontWeight: 650,
    marginBottom: "8px",
};

const cellStyle = {
    padding: "15px 12px",
    fontSize: "13px",
    whiteSpace: "nowrap",
};

const pillStyle = {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: "20px",
    background: "var(--surface-2, #16313e)",
    fontSize: "11px",
    fontWeight: 650,
};

const formGroupStyle = {
    marginBottom: "17px",
};
