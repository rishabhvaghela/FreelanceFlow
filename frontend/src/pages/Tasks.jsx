
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
    Plus,
    Search,
    CheckSquare,
    Pencil,
    Trash2,
    X,
    CalendarDays,
    LoaderCircle,
    Clock3,
    FolderKanban,
    AlertCircle,
    CircleCheck,
    Circle,
} from "lucide-react";

import api from "../services/api";
import { useConfirmDialog } from "../context/useConfirmDialog";
import toast from "../utils/toast.js";

const emptyForm = {
    title: "",
    project: "",
    description: "",
    status: "todo",
    priority: "medium",
    dueDate: "",
};

const inputClass =
    "w-full border px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]";

const inputStyle = {
    background: "var(--surface-2)",
    borderColor: "var(--border)",
    color: "var(--text)",
};

const statusStyles = {
    todo: {
        label: "To Do",
        color: "#94a3b8",
        background: "rgba(148,163,184,0.12)",
    },
    "in-progress": {
        label: "In Progress",
        color: "#06b6d4",
        background: "rgba(6,182,212,0.12)",
    },
    completed: {
        label: "Completed",
        color: "#22c55e",
        background: "rgba(34,197,94,0.12)",
    },
};

const priorityStyles = {
    low: {
        label: "Low",
        color: "#22c55e",
        background: "rgba(34,197,94,0.10)",
    },
    medium: {
        label: "Medium",
        color: "#f59e0b",
        background: "rgba(245,158,11,0.10)",
    },
    high: {
        label: "High",
        color: "#ef4444",
        background: "rgba(239,68,68,0.10)",
    },
};

export default function Tasks() {
    const { confirm } = useConfirmDialog();
    const [tasks, setTasks] = useState([]);
    const [projects, setProjects] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [priorityFilter, setPriorityFilter] = useState("all");
    const [projectFilter, setProjectFilter] = useState("all");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [form, setForm] = useState(emptyForm);

    // Load tasks and projects
    const loadData = async () => {
        try {
            setLoading(true);
            setError("");

            const [taskResponse, projectResponse] = await Promise.all([
                api.get("/tasks"),
                api.get("/projects"),
            ]);

            const taskData =
                taskResponse.data.tasks ||
                taskResponse.data.data ||
                [];

            // Projects API returns projects inside response.data.projects
            const projectData =
                projectResponse.data.projects ||
                projectResponse.data.data ||
                [];

            setTasks(Array.isArray(taskData) ? taskData : []);
            setProjects(Array.isArray(projectData) ? projectData : []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load tasks. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadInitialData = async () => {
            try {
                const [taskResponse, projectResponse] = await Promise.all([
                    api.get("/tasks"),
                    api.get("/projects"),
                ]);

                const taskData =
                    taskResponse.data.tasks ||
                    taskResponse.data.data ||
                    [];

                const projectData =
                    projectResponse.data.projects ||
                    projectResponse.data.data ||
                    [];

                if (!cancelled) {
                    setTasks(Array.isArray(taskData) ? taskData : []);
                    setProjects(Array.isArray(projectData) ? projectData : []);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load tasks. Please try again."
                    );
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

    // Search and filters
    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const projectName =
                typeof task.project === "object"
                    ? task.project?.name || ""
                    : "";

            const searchText = search.toLowerCase();

            const matchesSearch = [
                task.title,
                task.description,
                projectName,
            ].some((value) =>
                value?.toLowerCase().includes(searchText)
            );

            const matchesStatus =
                statusFilter === "all" ||
                task.status === statusFilter;

            const matchesPriority =
                priorityFilter === "all" ||
                task.priority === priorityFilter;

            const taskProjectId =
                typeof task.project === "object"
                    ? task.project?._id
                    : task.project;

            const matchesProject =
                projectFilter === "all" ||
                taskProjectId === projectFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesPriority &&
                matchesProject
            );
        });
    }, [
        tasks,
        search,
        statusFilter,
        priorityFilter,
        projectFilter,
    ]);

    // Statistics
    const stats = {
        total: tasks.length,
        todo: tasks.filter((task) => task.status === "todo").length,
        inProgress: tasks.filter(
            (task) => task.status === "in-progress"
        ).length,
        completed: tasks.filter(
            (task) => task.status === "completed"
        ).length,
    };

    // Modal handlers
    const openCreateModal = () => {
        setEditingTask(null);
        setForm(emptyForm);
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (task) => {
        setEditingTask(task);

        setForm({
            title: task.title || "",
            project:
                typeof task.project === "object"
                    ? task.project?._id || ""
                    : task.project || "",
            description: task.description || "",
            status: task.status || "todo",
            priority: task.priority || "medium",
            dueDate: task.dueDate
                ? new Date(task.dueDate).toISOString().slice(0, 10)
                : "",
        });

        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setEditingTask(null);
        setForm(emptyForm);
        setError("");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));
    };

    // Create and update task
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.title.trim()) {
            setError("Task title is required.");
            return;
        }

        if (!form.project) {
            setError("Please select a project.");
            return;
        }

        const payload = {
            ...form,
            title: form.title.trim(),
            dueDate: form.dueDate || null,
        };

        try {
            setSaving(true);
            setError("");

            if (editingTask) {
                const response = await api.put(
                    `/tasks/${editingTask._id}`,
                    payload
                );

                const updatedTask =
                    response.data.task ||
                    response.data.data;

                if (updatedTask) {
                    setTasks((current) =>
                        current.map((task) =>
                            task._id === editingTask._id
                                ? updatedTask
                                : task
                        )
                    );
                } else {
                    await loadData();
                }
            } else {
                const response = await api.post("/tasks", payload);

                const newTask =
                    response.data.task ||
                    response.data.data;

                if (newTask) {
                    setTasks((current) => [newTask, ...current]);
                } else {
                    await loadData();
                }
            }

            setModalOpen(false);
            setEditingTask(null);
            setForm(emptyForm);
            toast.success(
                editingTask ? "Task updated" : "Task created",
                editingTask
                    ? "Your task has been updated successfully."
                    : "Your new task has been created successfully."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save task. Please try again."
            );
            toast.error(
                "Unable to save task",
                err.response?.data?.message || "Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    // Quick status update
    const handleStatusChange = async (task, newStatus) => {
        const previousStatus = task.status;

        setTasks((current) =>
            current.map((item) =>
                item._id === task._id
                    ? { ...item, status: newStatus }
                    : item
            )
        );

        try {
            await api.put(`/tasks/${task._id}`, {
                status: newStatus,

            });
            toast.success(
                "Task status updated",
                `Status changed to ${statusStyles[newStatus]?.label || newStatus}.`
            );
        } catch (err) {
            setTasks((current) =>
                current.map((item) =>
                    item._id === task._id
                        ? { ...item, status: previousStatus }
                        : item
                )
            );

            setError(
                err.response?.data?.message ||
                "Unable to update task status."
            );
            toast.error(
                "Status update failed",
                err.response?.data?.message || "Please try again."
            );
        }
    };

    // Delete task
    // Delete task
    const handleDelete = async (task) => {
        const confirmed = await confirm({
            title: "Delete Task?",
            message: `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
            confirmText: "Delete Task",
            cancelText: "Keep Task",
            variant: "danger",
        });

        if (!confirmed) return;

        try {
            await api.delete(`/tasks/${task._id}`);

            setTasks((current) =>
                current.filter((item) => item._id !== task._id)
            );

            toast.success(
                "Task deleted",
                `"${task.title}" has been removed successfully.`
            );
        } catch (err) {
            toast.error(
                "Unable to delete task",
                err.response?.data?.message || "Please try again."
            );
        }
    };

    // Formatting helpers
    const formatDate = (date) => {
        if (!date) return "No deadline";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const isOverdue = (date, status) => {
        if (!date || status === "completed") return false;

        const due = new Date(date);
        due.setHours(23, 59, 59, 999);

        return due < new Date();
    };

    return (
        <div className="space-y-6">
            {/* Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p
                        className="text-sm"
                        style={{ color: "var(--muted)" }}
                    >
                        Plan, prioritize and track your work
                    </p>

                    <h1 className="mt-1 text-2xl font-bold tracking-tight">
                        Task Management
                    </h1>
                </div>

                <button
                    onClick={openCreateModal}
                    disabled={loading || projects.length === 0}
                    className="flex items-center justify-center gap-2 px-5 py-3 text-sm text-[var(--brand-foreground)] font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                        background: "var(--accent)"
                    }}
                >
                    <Plus size={18} />
                    Create Task
                </button>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                    {
                        label: "Total Tasks",
                        value: stats.total,
                        icon: CheckSquare,
                    },
                    {
                        label: "To Do",
                        value: stats.todo,
                        icon: Circle,
                    },
                    {
                        label: "In Progress",
                        value: stats.inProgress,
                        icon: Clock3,
                    },
                    {
                        label: "Completed",
                        value: stats.completed,
                        icon: CircleCheck,
                    },
                ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="border p-4"
                            style={{
                                background: "var(--surface)",
                                borderColor: "var(--border)",
                            }}
                        >
                            <div className="flex items-center justify-between">
                                <span
                                    className="text-xs"
                                    style={{ color: "var(--muted)" }}
                                >
                                    {stat.label}
                                </span>

                                <Icon
                                    size={17}
                                    style={{ color: "var(--accent)" }}
                                />
                            </div>

                            <p className="mt-3 text-2xl font-bold">
                                {stat.value}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Search and filters */}
            <div
                className="grid gap-3 border p-4 sm:grid-cols-2 xl:grid-cols-4"
                style={{
                    background: "var(--surface)",
                    borderColor: "var(--border)",
                }}
            >
                <div className="relative sm:col-span-2 xl:col-span-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: "var(--muted)" }}
                    />

                    <input
                        placeholder="Search tasks..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className={`${inputClass} pl-10`}
                        style={inputStyle}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                    className={inputClass}
                    style={inputStyle}
                >
                    <option value="all">All Statuses</option>
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                </select>

                <select
                    value={priorityFilter}
                    onChange={(event) =>
                        setPriorityFilter(event.target.value)
                    }
                    className={inputClass}
                    style={inputStyle}
                >
                    <option value="all">All Priorities</option>
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                </select>

                <select
                    value={projectFilter}
                    onChange={(event) =>
                        setProjectFilter(event.target.value)
                    }
                    className={inputClass}
                    style={inputStyle}
                >
                    <option value="all">All Projects</option>

                    {projects.map((project) => (
                        <option key={project._id} value={project._id}>
                            {project.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Error message */}
            {error && !modalOpen && (
                <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                </div>
            )}

            {/* Task list */}
            {loading ? (
                <div
                    className="flex min-h-64 items-center justify-center border"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <LoaderCircle
                        size={28}
                        className="animate-spin"
                        style={{ color: "var(--accent)" }}
                    />
                </div>
            ) : projects.length === 0 ? (
                <div
                    className="flex min-h-64 flex-col items-center justify-center border p-6 text-center"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <FolderKanban
                        size={34}
                        style={{ color: "var(--accent)" }}
                    />

                    <h3 className="mt-4 text-lg font-semibold">
                        Create a project first
                    </h3>

                    <p
                        className="mt-2 max-w-sm text-sm"
                        style={{ color: "var(--muted)" }}
                    >
                        Tasks must belong to a project. Create a project
                        before adding tasks.
                    </p>

                    <a
                        href="/projects"
                        className="mt-4 text-sm font-semibold"
                        style={{ color: "var(--accent)" }}
                    >
                        Go to Projects →
                    </a>
                </div>
            ) : filteredTasks.length === 0 ? (
                <div
                    className="flex min-h-64 flex-col items-center justify-center border p-6 text-center"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <CheckSquare
                        size={34}
                        style={{ color: "var(--accent)" }}
                    />

                    <h3 className="mt-4 text-lg font-semibold">
                        {search ||
                            statusFilter !== "all" ||
                            priorityFilter !== "all" ||
                            projectFilter !== "all"
                            ? "No matching tasks"
                            : "No tasks yet"}
                    </h3>

                    <p
                        className="mt-2 text-sm"
                        style={{ color: "var(--muted)" }}
                    >
                        Create a task to organize your project work.
                    </p>

                    {!search &&
                        statusFilter === "all" &&
                        priorityFilter === "all" &&
                        projectFilter === "all" && (
                            <button
                                onClick={openCreateModal}
                                className="mt-4 px-4 py-2 text-sm font-semibold transition hover:opacity-90"
                                style={{
                                    background: "var(--accent)",
                                    color: "#07131c",
                                }}
                            >
                                Create First Task
                            </button>
                        )}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredTasks.map((task, index) => {
                        const status =
                            statusStyles[task.status] ||
                            statusStyles.todo;

                        const priority =
                            priorityStyles[task.priority] ||
                            priorityStyles.medium;

                        const projectName =
                            typeof task.project === "object"
                                ? task.project?.name || "Project"
                                : "Project";

                        const overdue = isOverdue(
                            task.dueDate,
                            task.status
                        );

                        return (
                            <motion.div
                                key={task._id}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.25,
                                    delay: index * 0.035,
                                }}
                                className="border p-5"
                                style={{
                                    background: "var(--surface)",
                                    borderColor: "var(--border)",
                                }}
                            >
                                {/* Card heading */}
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="break-words font-semibold">
                                            {task.title}
                                        </h3>

                                        <p
                                            className="mt-1 flex items-center gap-1.5 truncate text-xs"
                                            style={{ color: "var(--muted)" }}
                                        >
                                            <FolderKanban size={13} />
                                            {projectName}
                                        </p>
                                    </div>

                                    <span
                                        className="shrink-0 px-2 py-1 text-[10px] font-semibold"
                                        style={{
                                            color: status.color,
                                            background: status.background,
                                        }}
                                    >
                                        {status.label}
                                    </span>
                                </div>

                                {/* Description */}
                                <p
                                    className="mt-4 min-h-10 text-sm"
                                    style={{ color: "var(--muted)" }}
                                >
                                    {task.description ||
                                        "No task description provided."}
                                </p>

                                {/* Priority and deadline */}
                                <div
                                    className="my-4 space-y-3 border-y py-4 text-xs"
                                    style={{ borderColor: "var(--border)" }}
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <span
                                            style={{ color: "var(--muted)" }}
                                        >
                                            Priority
                                        </span>

                                        <span
                                            className="px-2 py-1 font-semibold"
                                            style={{
                                                color: priority.color,
                                                background: priority.background,
                                            }}
                                        >
                                            {priority.label}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-3">
                                        <span
                                            className="flex items-center gap-2"
                                            style={{ color: "var(--muted)" }}
                                        >
                                            <CalendarDays size={14} />
                                            Due date
                                        </span>

                                        <span
                                            className={
                                                overdue
                                                    ? "font-semibold text-red-400"
                                                    : ""
                                            }
                                        >
                                            {overdue ? "Overdue · " : ""}
                                            {formatDate(task.dueDate)}
                                        </span>
                                    </div>
                                </div>

                                {/* Quick status update */}
                                <div className="mb-4">
                                    <label
                                        className="mb-2 block text-xs font-medium"
                                        style={{ color: "var(--muted)" }}
                                    >
                                        Update Status
                                    </label>

                                    <select
                                        value={task.status}
                                        onChange={(event) =>
                                            handleStatusChange(
                                                task,
                                                event.target.value
                                            )
                                        }
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="todo">To Do</option>
                                        <option value="in-progress">
                                            In Progress
                                        </option>
                                        <option value="completed">
                                            Completed
                                        </option>
                                    </select>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => openEditModal(task)}
                                        title="Edit task"
                                        className="flex h-9 w-9 items-center justify-center border transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                        style={{
                                            borderColor: "var(--border)",
                                            color: "var(--muted)",
                                        }}
                                    >
                                        <Pencil size={15} />
                                    </button>

                                    <button
                                        onClick={() => handleDelete(task)}
                                        title="Delete task"
                                        className="flex h-9 w-9 items-center justify-center border border-red-500/20 text-red-400 transition hover:bg-red-500/10"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}

            {/* Create/Edit modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
                    style={{ background: "rgba(0,0,0,0.70)" }}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 15, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto border p-6"
                        style={{
                            background: "var(--surface)",
                            borderColor: "var(--border)",
                        }}
                    >
                        {/* Modal heading */}
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold">
                                    {editingTask
                                        ? "Edit Task"
                                        : "Create New Task"}
                                </h2>

                                <p
                                    className="mt-1 text-xs"
                                    style={{ color: "var(--muted)" }}
                                >
                                    Add task details and set its priority.
                                </p>
                            </div>

                            <button
                                onClick={closeModal}
                                disabled={saving}
                                className="flex h-9 w-9 items-center justify-center border"
                                style={{
                                    borderColor: "var(--border)",
                                    color: "var(--muted)",
                                }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal error */}
                        {error && (
                            <div className="mb-4 flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        {/* Task form */}
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4"
                        >
                            <label className="block space-y-2 text-sm">
                                <span className="font-medium">
                                    Task Title{" "}
                                    <span className="text-red-400">*</span>
                                </span>

                                <input
                                    type="text"
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    required
                                    maxLength={150}
                                    placeholder="e.g. Design homepage"
                                    className={inputClass}
                                    style={inputStyle}
                                />
                            </label>

                            <label className="block space-y-2 text-sm">
                                <span className="font-medium">
                                    Select Project{" "}
                                    <span className="text-red-400">*</span>
                                </span>

                                <select
                                    name="project"
                                    value={form.project}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                    style={inputStyle}
                                >
                                    <option value="">
                                        Choose a project
                                    </option>

                                    {projects.map((project) => (
                                        <option
                                            key={project._id}
                                            value={project._id}
                                        >
                                            {project.name}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">
                                        Task Status
                                    </span>

                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="todo">To Do</option>
                                        <option value="in-progress">
                                            In Progress
                                        </option>
                                        <option value="completed">
                                            Completed
                                        </option>
                                    </select>
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">
                                        Priority
                                    </span>

                                    <select
                                        name="priority"
                                        value={form.priority}
                                        onChange={handleChange}
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </label>
                            </div>

                            <label className="block space-y-2 text-sm">
                                <span className="font-medium">
                                    Due Date
                                </span>

                                <input
                                    type="date"
                                    name="dueDate"
                                    value={form.dueDate}
                                    onChange={handleChange}
                                    className={inputClass}
                                    style={inputStyle}
                                />
                            </label>

                            <label className="block space-y-2 text-sm">
                                <span className="font-medium">
                                    Description
                                </span>

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    rows={4}
                                    maxLength={2000}
                                    placeholder="Describe what needs to be done..."
                                    className={inputClass}
                                    style={inputStyle}
                                />
                            </label>

                            {/* Form actions */}
                            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={saving}
                                    className="border px-5 py-3 text-sm transition hover:border-[var(--accent)]"
                                    style={{
                                        borderColor: "var(--border)",
                                        color: "var(--muted)",
                                    }}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
                                    style={{
                                        background: "var(--accent)",
                                        color: "#07131c",
                                    }}
                                >
                                    {saving && (
                                        <LoaderCircle
                                            size={16}
                                            className="animate-spin"
                                        />
                                    )}

                                    {saving
                                        ? "Saving..."
                                        : editingTask
                                            ? "Update Task"
                                            : "Create Task"}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
