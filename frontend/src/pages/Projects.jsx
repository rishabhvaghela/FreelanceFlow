
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
    Plus,
    Search,
    FolderKanban,
    Pencil,
    Trash2,
    X,
    CalendarDays,
    IndianRupee,
    LoaderCircle,
    Clock3,
    Building2,
} from "lucide-react";

import api from "../services/api";
import { useConfirmDialog } from "../context/useConfirmDialog";
import toast from "../utils/toast.js";

const emptyForm = {
    client: "",
    name: "",
    description: "",
    status: "planning",
    startDate: "",
    dueDate: "",
    budget: "",
    billingType: "fixed",
    hourlyRate: "",
};

const inputClass =
    "w-full border px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]";

const inputStyle = {
    background: "var(--surface-2)",
    borderColor: "var(--border)",
    color: "var(--text)",
};

const statusStyles = {
    planning: {
        label: "Planning",
        color: "#a78bfa",
        background: "rgba(167,139,250,0.12)",
    },
    "in-progress": {
        label: "In Progress",
        color: "#06b6d4",
        background: "rgba(6,182,212,0.12)",
    },
    "on-hold": {
        label: "On Hold",
        color: "#f59e0b",
        background: "rgba(245,158,11,0.12)",
    },
    completed: {
        label: "Completed",
        color: "#22c55e",
        background: "rgba(34,197,94,0.12)",
    },
};

export default function Projects() {
    const { confirm } = useConfirmDialog();
    const [projects, setProjects] = useState([]);
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState(null);
    const [form, setForm] = useState(emptyForm);

    useEffect(() => {
        let cancelled = false;

        const loadProjects = async () => {
            try {
                const [projectResponse, clientResponse] = await Promise.all([
                    api.get("/projects"),
                    api.get("/clients"),
                ]);

                if (!cancelled) {
                    setProjects(projectResponse.data.projects || []);
                    setClients(clientResponse.data.clients || []);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load projects. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void loadProjects();

        return () => {
            cancelled = true;
        };
    }, []);

    const filteredProjects = useMemo(() => {
        return projects.filter((project) => {
            const clientName =
                typeof project.client === "object"
                    ? project.client?.name || ""
                    : "";

            const matchesSearch = [
                project.name,
                project.description,
                clientName,
            ].some((value) => value?.toLowerCase().includes(search.toLowerCase()));

            const matchesStatus =
                filter === "all" || project.status === filter;

            return matchesSearch && matchesStatus;
        });
    }, [projects, search, filter]);

    const openCreateModal = () => {
        setEditingProject(null);
        setForm(emptyForm);
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (project) => {
        setEditingProject(project);

        setForm({
            client:
                typeof project.client === "object"
                    ? project.client?._id || ""
                    : project.client || "",
            name: project.name || "",
            description: project.description || "",
            status: project.status || "planning",
            startDate: project.startDate
                ? new Date(project.startDate).toISOString().slice(0, 10)
                : "",
            dueDate: project.dueDate
                ? new Date(project.dueDate).toISOString().slice(0, 10)
                : "",
            budget: project.budget ?? "",
            billingType: project.billingType || "fixed",
            hourlyRate: project.hourlyRate ?? "",
        });

        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;
        setModalOpen(false);
        setEditingProject(null);
        setForm(emptyForm);
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.client) {
            setError("Please select a client.");
            return;
        }

        if (!form.name.trim()) {
            setError("Project name is required.");
            return;
        }

        if (
            form.startDate &&
            form.dueDate &&
            new Date(form.dueDate) < new Date(form.startDate)
        ) {
            setError("Due date cannot be earlier than start date.");
            return;
        }

        const payload = {
            ...form,
            name: form.name.trim(),
            budget: Number(form.budget) || 0,
            hourlyRate: Number(form.hourlyRate) || 0,
            startDate: form.startDate || null,
            dueDate: form.dueDate || null,
        };

        try {
            setSaving(true);
            setError("");

            if (editingProject) {
                const response = await api.put(
                    `/projects/${editingProject._id}`,
                    payload
                );

                setProjects((current) =>
                    current.map((project) =>
                        project._id === editingProject._id
                            ? response.data.project
                            : project
                    )
                );
            } else {
                const response = await api.post("/projects", payload);
                setProjects((current) => [response.data.project, ...current]);
            }

            setModalOpen(false);
            setEditingProject(null);
            setForm(emptyForm);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save project. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };


    const handleDelete = async (project) => {
        const confirmed = await confirm({
            title: "Delete Project?",
            message: `Are you sure you want to delete "${project.name}"? This action cannot be undone.`,
            confirmText: "Delete Project",
            cancelText: "Keep Project",
            variant: "danger",
        });

        if (!confirmed) return;

        try {
            await api.delete(`/projects/${project._id}`);

            setProjects((current) =>
                current.filter((item) => item._id !== project._id)
            );

            toast.success(
                "Project deleted",
                `"${project.name}" has been removed successfully.`
            );
        } catch (err) {
            toast.error(
                "Unable to delete project",
                err.response?.data?.message || "Please try again."
            );
        }
    };


    const formatDate = (date) => {
        if (!date) return "Not set";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatMoney = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    const statusCounts = {
        all: projects.length,
        planning: projects.filter((p) => p.status === "planning").length,
        "in-progress": projects.filter((p) => p.status === "in-progress").length,
        "on-hold": projects.filter((p) => p.status === "on-hold").length,
        completed: projects.filter((p) => p.status === "completed").length,
    };

    return (
        <div className="space-y-6">
            {/* Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                        Organize and track your work
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">
                        Project Management
                    </h1>
                </div>

                <button
                    onClick={openCreateModal}
                    disabled={clients.length === 0}
                    className="flex items-center justify-center gap-2 px-5 py-3 text-sm text-[var(--brand-foreground)] font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{ background: "var(--accent)"}}
                >
                    <Plus size={18} />
                    New Project
                </button>
            </div>

            {/* Project statistics */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    { label: "Total Projects", value: statusCounts.all, icon: FolderKanban },
                    { label: "In Progress", value: statusCounts["in-progress"], icon: Clock3 },
                    { label: "Planning", value: statusCounts.planning, icon: CalendarDays },
                    { label: "Completed", value: statusCounts.completed, icon: Building2 },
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
                                <span className="text-xs" style={{ color: "var(--muted)" }}>
                                    {stat.label}
                                </span>
                                <Icon size={17} style={{ color: "var(--accent)" }} />
                            </div>
                            <p className="mt-3 text-2xl font-bold">{stat.value}</p>
                        </div>
                    );
                })}
            </div>

            {/* Search and filter */}
            <div
                className="flex flex-col gap-3 border p-4 sm:flex-row"
                style={{
                    background: "var(--surface)",
                    borderColor: "var(--border)",
                }}
            >
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: "var(--muted)" }}
                    />
                    <input
                        placeholder="Search projects or clients..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className={`${inputClass} pl-10`}
                        style={inputStyle}
                    />
                </div>

                <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    className={`${inputClass} sm:w-48`}
                    style={inputStyle}
                >
                    <option value="all">All Statuses</option>
                    <option value="planning">Planning</option>
                    <option value="in-progress">In Progress</option>
                    <option value="on-hold">On Hold</option>
                    <option value="completed">Completed</option>
                </select>
            </div>

            {/* Error */}
            {error && !modalOpen && (
                <div className="border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                    {error}
                </div>
            )}

            {/* Projects */}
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
            ) : clients.length === 0 ? (
                <div
                    className="flex min-h-64 flex-col items-center justify-center border p-6 text-center"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <Building2 size={32} style={{ color: "var(--accent)" }} />
                    <h3 className="mt-4 text-lg font-semibold">Add a client first</h3>
                    <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
                        Projects must be associated with an existing client.
                    </p>
                    <a
                        href="/clients"
                        className="mt-4 text-sm font-semibold"
                        style={{ color: "var(--accent)" }}
                    >
                        Go to Clients →
                    </a>
                </div>
            ) : filteredProjects.length === 0 ? (
                <div
                    className="flex min-h-64 flex-col items-center justify-center border p-6 text-center"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <FolderKanban size={32} style={{ color: "var(--accent)" }} />
                    <h3 className="mt-4 text-lg font-semibold">
                        {search || filter !== "all"
                            ? "No matching projects"
                            : "No projects yet"}
                    </h3>
                    <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
                        Create a project to start tracking your work.
                    </p>
                    {!search && filter === "all" && (
                        <button
                            onClick={openCreateModal}
                            className="mt-4 px-4 py-2 text-sm font-semibold"
                            style={{ background: "var(--accent)", color: "#07131c" }}
                        >
                            Create First Project
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredProjects.map((project, index) => {
                        const status =
                            statusStyles[project.status] || statusStyles.planning;

                        return (
                            <motion.div
                                key={project._id}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: index * 0.04 }}
                                className="border p-5"
                                style={{
                                    background: "var(--surface)",
                                    borderColor: "var(--border)",
                                }}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold">{project.name}</h3>
                                        <p
                                            className="mt-1 truncate text-xs"
                                            style={{ color: "var(--muted)" }}
                                        >
                                            {typeof project.client === "object"
                                                ? project.client?.name || "Client"
                                                : "Client"}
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

                                <p
                                    className="mt-4 min-h-10 text-sm"
                                    style={{ color: "var(--muted)" }}
                                >
                                    {project.description || "No project description provided."}
                                </p>

                                <div
                                    className="my-4 space-y-3 border-y py-4 text-xs"
                                    style={{ borderColor: "var(--border)" }}
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <span
                                            className="flex items-center gap-2"
                                            style={{ color: "var(--muted)" }}
                                        >
                                            <CalendarDays size={14} />
                                            Deadline
                                        </span>
                                        <span>{formatDate(project.dueDate)}</span>
                                    </div>

                                    <div className="flex items-center justify-between gap-3">
                                        <span
                                            className="flex items-center gap-2"
                                            style={{ color: "var(--muted)" }}
                                        >
                                            <IndianRupee size={14} />
                                            Budget
                                        </span>
                                        <span className="font-semibold">
                                            {formatMoney(project.budget)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-3">
                                        <span style={{ color: "var(--muted)" }}>
                                            Billing type
                                        </span>
                                        <span className="capitalize">
                                            {project.billingType || "fixed"}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                                        Start: {formatDate(project.startDate)}
                                    </span>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => openEditModal(project)}
                                            title="Edit project"
                                            className="flex h-9 w-9 items-center justify-center border transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                            style={{
                                                borderColor: "var(--border)",
                                                color: "var(--muted)",
                                            }}
                                        >
                                            <Pencil size={15} />
                                        </button>

                                        <button
                                            onClick={() => handleDelete(project)}
                                            title="Delete project"
                                            className="flex h-9 w-9 items-center justify-center border border-red-500/20 text-red-400 hover:bg-red-500/10"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}

            {/* Project modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeModal();
                    }}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 15, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto border p-6"
                        style={{
                            background: "var(--surface)",
                            borderColor: "var(--border)",
                        }}
                    >
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold">
                                    {editingProject ? "Edit Project" : "Create New Project"}
                                </h2>
                                <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                                    Configure your project details and budget.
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

                        {error && (
                            <div className="mb-4 border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="space-y-2 text-sm sm:col-span-2">
                                    <span className="font-medium">
                                        Select Client <span className="text-red-400">*</span>
                                    </span>
                                    <select
                                        name="client"
                                        value={form.client}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="">Choose a client</option>
                                        {clients.map((client) => (
                                            <option key={client._id} value={client._id}>
                                                {client.name}
                                                {client.company ? ` — ${client.company}` : ""}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="space-y-2 text-sm sm:col-span-2">
                                    <span className="font-medium">
                                        Project Name <span className="text-red-400">*</span>
                                    </span>
                                    <input
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        required
                                        maxLength={150}
                                        placeholder="e.g. Website Redesign"
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Project Status</span>
                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="planning">Planning</option>
                                        <option value="in-progress">In Progress</option>
                                        <option value="on-hold">On Hold</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Billing Type</span>
                                    <select
                                        name="billingType"
                                        value={form.billingType}
                                        onChange={handleChange}
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="fixed">Fixed Price</option>
                                        <option value="hourly">Hourly</option>
                                    </select>
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Start Date</span>
                                    <input
                                        type="date"
                                        name="startDate"
                                        value={form.startDate}
                                        onChange={handleChange}
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Due Date</span>
                                    <input
                                        type="date"
                                        name="dueDate"
                                        value={form.dueDate}
                                        onChange={handleChange}
                                        min={form.startDate || undefined}
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Project Budget (₹)</span>
                                    <input
                                        type="number"
                                        name="budget"
                                        value={form.budget}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        placeholder="e.g. 50000"
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Hourly Rate (₹)</span>
                                    <input
                                        type="number"
                                        name="hourlyRate"
                                        value={form.hourlyRate}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        placeholder="e.g. 1500"
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>
                            </div>

                            <label className="block space-y-2 text-sm">
                                <span className="font-medium">Description</span>
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    rows={3}
                                    maxLength={3000}
                                    placeholder="Describe the project..."
                                    className={inputClass}
                                    style={inputStyle}
                                />
                            </label>

                            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={saving}
                                    className="border px-5 py-3 text-sm"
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
                                    className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:opacity-60"
                                    style={{ background: "var(--accent)", color: "#07131c" }}
                                >
                                    {saving && (
                                        <LoaderCircle size={16} className="animate-spin" />
                                    )}
                                    {saving
                                        ? "Saving..."
                                        : editingProject
                                            ? "Update Project"
                                            : "Create Project"}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
