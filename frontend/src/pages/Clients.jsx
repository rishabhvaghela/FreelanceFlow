
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
    Plus,
    Search,
    Users,
    Pencil,
    Trash2,
    X,
    Mail,
    Phone,
    IndianRupee,
    LoaderCircle,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/useAuth";
import { useConfirmDialog } from "../context/useConfirmDialog";
import toast from "../utils/toast.js";

const emptyForm = {
    name: "",
    email: "",
    company: "",
    phone: "",
    hourlyRate: "",
    status: "active",
    notes: "",
};

const inputClass =
    "w-full border px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]";

const inputStyle = {
    background: "var(--surface-2)",
    borderColor: "var(--border)",
    color: "var(--text)",
};

export default function Clients() {
    const { user } = useAuth();

    const { confirm } = useConfirmDialog();

    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingClient, setEditingClient] = useState(null);
    const [form, setForm] = useState(emptyForm);

    useEffect(() => {
        let cancelled = false;

        const loadClients = async () => {
            try {
                const response = await api.get("/clients");

                if (!cancelled) {
                    setClients(response.data.clients || []);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load clients. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void loadClients();

        return () => {
            cancelled = true;
        };
    }, []);

    const filteredClients = useMemo(() => {
        return clients.filter((client) => {
            const searchText = search.toLowerCase();

            const matchesSearch = [
                client.name,
                client.email,
                client.company,
                client.phone,
            ].some((value) => value?.toLowerCase().includes(searchText));

            const matchesStatus =
                filter === "all" || client.status === filter;

            return matchesSearch && matchesStatus;
        });
    }, [clients, search, filter]);

    const openCreateModal = () => {
        setEditingClient(null);
        setForm(emptyForm);
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (client) => {
        setEditingClient(client);
        setForm({
            name: client.name || "",
            email: client.email || "",
            company: client.company || "",
            phone: client.phone || "",
            hourlyRate: client.hourlyRate ?? "",
            status: client.status || "active",
            notes: client.notes || "",
        });
        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;
        setModalOpen(false);
        setEditingClient(null);
        setForm(emptyForm);
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.name.trim()) {
            setError("Client name is required.");
            return;
        }

        const payload = {
            ...form,
            name: form.name.trim(),
            hourlyRate: Number(form.hourlyRate) || 0,
        };

        try {
            setSaving(true);
            setError("");

            if (editingClient) {
                const response = await api.put(
                    `/clients/${editingClient._id}`,
                    payload
                );

                setClients((current) =>
                    current.map((client) =>
                        client._id === editingClient._id
                            ? response.data.client
                            : client
                    )
                );
            } else {
                const response = await api.post("/clients", payload);
                setClients((current) => [response.data.client, ...current]);
            }

            setModalOpen(false);
            setEditingClient(null);
            setForm(emptyForm);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to save client. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };


    const handleDelete = async (client) => {
        const confirmed = await confirm({
            title: "Delete Client?",
            message: `Are you sure you want to delete ${client.name}? This action cannot be undone.`,
            confirmText: "Delete Client",
            cancelText: "Keep Client",
            variant: "danger",
        });

        if (!confirmed) return;

        try {
            await api.delete(`/clients/${client._id}`);

            setClients((current) =>
                current.filter((item) => item._id !== client._id)
            );

            toast.success(
                "Client deleted",
                `${client.name} has been removed successfully.`
            );
        } catch (err) {
            toast.error(
                "Unable to delete client",
                err.response?.data?.message || "Please try again."
            );
        }
    };

    const isFreePlan = user?.plan !== "pro";
    const limitReached = isFreePlan && clients.length >= 2;

    return (
        <div className="space-y-6">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                        Manage your business relationships
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">
                        Your Clients
                    </h1>
                </div>

                <button
                    onClick={openCreateModal}
                    disabled={limitReached}
                    className="flex items-center justify-center gap-2 px-5 py-3 text-sm text-[var(--brand-foreground)] font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                        background: "var(--accent)"
                    }}
                    title={limitReached ? "Free plan client limit reached" : "Add client"}
                >
                    <Plus size={18} />
                    Add Client
                </button>
            </div>

            {/* Plan limit information */}
            <div
                className="flex flex-col justify-between gap-2 border p-4 sm:flex-row sm:items-center"
                style={{
                    background: "var(--surface)",
                    borderColor: "var(--border)",
                }}
            >
                <div className="flex items-center gap-3">
                    <Users size={20} style={{ color: "var(--accent)" }} />
                    <div>
                        <p className="text-sm font-semibold">
                            {isFreePlan ? "Free Plan" : "Pro Plan"}
                        </p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                            {isFreePlan
                                ? `${clients.length} of 2 client slots used`
                                : `${clients.length} clients added`}
                        </p>
                    </div>
                </div>

                {isFreePlan && (
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                        {limitReached
                            ? "Free plan limit reached. Upgrade to Pro for unlimited clients."
                            : `${2 - clients.length} client slot(s) remaining`}
                    </p>
                )}
            </div>

            {/* Search and filters */}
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
                        type="text"
                        placeholder="Search clients by name, email or company..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className={`${inputClass} pl-10`}
                        style={inputStyle}
                    />
                </div>

                <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    className={`${inputClass} sm:w-44`}
                    style={inputStyle}
                >
                    <option value="all">All Clients</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>
            </div>

            {/* Error message */}
            {error && !modalOpen && (
                <div className="border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                    {error}
                </div>
            )}

            {/* Client list */}
            {loading ? (
                <div
                    className="flex min-h-64 items-center justify-center border"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <LoaderCircle
                        className="animate-spin"
                        size={28}
                        style={{ color: "var(--accent)" }}
                    />
                </div>
            ) : filteredClients.length === 0 ? (
                <div
                    className="flex min-h-72 flex-col items-center justify-center border px-5 text-center"
                    style={{
                        background: "var(--surface)",
                        borderColor: "var(--border)",
                    }}
                >
                    <div
                        className="mb-4 flex h-14 w-14 items-center justify-center"
                        style={{
                            background: "var(--surface-2)",
                            color: "var(--accent)",
                        }}
                    >
                        <Users size={25} />
                    </div>

                    <h3 className="text-lg font-semibold">
                        {search || filter !== "all"
                            ? "No matching clients"
                            : "No clients added yet"}
                    </h3>

                    <p className="mt-2 max-w-sm text-sm" style={{ color: "var(--muted)" }}>
                        {search || filter !== "all"
                            ? "Try changing your search or filter."
                            : "Add your first client to start managing your business relationships."}
                    </p>

                    {!search && filter === "all" && !limitReached && (
                        <button
                            onClick={openCreateModal}
                            className="mt-5 flex items-center gap-2 px-4 py-2 text-sm font-semibold"
                            style={{ background: "var(--accent)", color: "#07131c" }}
                        >
                            <Plus size={16} />
                            Add Your First Client
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredClients.map((client, index) => (
                        <motion.div
                            key={client._id}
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
                                <div className="flex min-w-0 items-center gap-3">
                                    <div
                                        className="flex h-11 w-11 shrink-0 items-center justify-center text-sm font-bold"
                                        style={{
                                            background: "var(--surface-2)",
                                            color: "var(--accent)",
                                        }}
                                    >
                                        {client.name?.trim()?.charAt(0)?.toUpperCase() || "C"}
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold">{client.name}</h3>
                                        <p
                                            className="truncate text-xs"
                                            style={{ color: "var(--muted)" }}
                                        >
                                            {client.company || "Independent client"}
                                        </p>
                                    </div>
                                </div>

                                <span
                                    className="shrink-0 px-2 py-1 text-[10px] font-semibold uppercase"
                                    style={{
                                        background:
                                            client.status === "active"
                                                ? "rgba(34,197,94,0.12)"
                                                : "rgba(148,163,184,0.12)",
                                        color:
                                            client.status === "active" ? "#22c55e" : "var(--muted)",
                                    }}
                                >
                                    {client.status}
                                </span>
                            </div>

                            <div
                                className="my-5 space-y-3 border-y py-4 text-sm"
                                style={{ borderColor: "var(--border)" }}
                            >
                                <div className="flex items-center gap-3">
                                    <Mail size={15} style={{ color: "var(--muted)" }} />
                                    <span className="truncate" style={{ color: "var(--muted)" }}>
                                        {client.email || "No email added"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    <Phone size={15} style={{ color: "var(--muted)" }} />
                                    <span style={{ color: "var(--muted)" }}>
                                        {client.phone || "No phone added"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    <IndianRupee size={15} style={{ color: "var(--muted)" }} />
                                    <span style={{ color: "var(--muted)" }}>
                                        ₹{Number(client.hourlyRate || 0).toLocaleString("en-IN")} / hour
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <span
                                    className="text-xs"
                                    style={{ color: "var(--muted)" }}
                                >
                                    Added{" "}
                                    {client.createdAt
                                        ? new Date(client.createdAt).toLocaleDateString("en-IN")
                                        : "recently"}
                                </span>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => openEditModal(client)}
                                        className="flex h-9 w-9 items-center justify-center border transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                        style={{
                                            borderColor: "var(--border)",
                                            color: "var(--muted)",
                                        }}
                                        title="Edit client"
                                    >
                                        <Pencil size={15} />
                                    </button>

                                    <button
                                        onClick={() => handleDelete(client)}
                                        className="flex h-9 w-9 items-center justify-center border border-red-500/20 text-red-400 transition hover:bg-red-500/10"
                                        title="Delete client"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* Create / Edit modal */}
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
                                    {editingClient ? "Edit Client" : "Add New Client"}
                                </h2>
                                <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                                    Enter the client's contact and billing details.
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
                                aria-label="Close modal"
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
                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">
                                        Client Name <span className="text-red-400">*</span>
                                    </span>
                                    <input
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        placeholder="e.g. Alex Morgan"
                                        required
                                        maxLength={100}
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Company</span>
                                    <input
                                        name="company"
                                        value={form.company}
                                        onChange={handleChange}
                                        placeholder="Company name"
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Email Address</span>
                                    <input
                                        type="email"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="client@example.com"
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                </label>

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Phone Number</span>
                                    <input
                                        name="phone"
                                        value={form.phone}
                                        onChange={handleChange}
                                        placeholder="Phone number"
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

                                <label className="space-y-2 text-sm">
                                    <span className="font-medium">Status</span>
                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </label>
                            </div>

                            <label className="block space-y-2 text-sm">
                                <span className="font-medium">Notes</span>
                                <textarea
                                    name="notes"
                                    value={form.notes}
                                    onChange={handleChange}
                                    rows={3}
                                    maxLength={2000}
                                    placeholder="Additional details about this client..."
                                    className={inputClass}
                                    style={inputStyle}
                                />
                            </label>

                            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={saving}
                                    className="border px-5 py-3 text-sm font-medium"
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
                                    {saving && <LoaderCircle size={16} className="animate-spin" />}
                                    {saving
                                        ? "Saving..."
                                        : editingClient
                                            ? "Update Client"
                                            : "Save Client"}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
