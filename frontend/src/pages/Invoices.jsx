import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Plus,
    Search,
    FileText,
    IndianRupee,
    Clock3,
    CheckCircle2,
    AlertCircle,
    Download,
    Eye,
    Pencil,
    Trash2,
    X,
    LoaderCircle,
    Building2,
    CreditCard,
} from "lucide-react";
import { createPortal } from "react-dom";

import api from "../services/api";
import { useConfirmDialog } from "../context/useConfirmDialog";
import toast from "../utils/toast.js";

const today = new Date().toISOString().split("T")[0];

const emptyItem = {
    description: "",
    quantity: 1,
    rate: 0,
};

const emptyForm = {
    client: "",
    project: "",
    issueDate: today,
    dueDate: "",
    taxRate: 0,
    notes: "",
    terms: "",
    items: [{ ...emptyItem }],
};

const currency = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(amount || 0));

const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const statusStyles = {
    draft: "bg-[var(--surface-2)] text-[var(--muted)] border-[var(--border)]",
    sent: "bg-cyan-500/10 text-[var(--brand)] border-cyan-500/20",
    paid: "bg-green-500/10 text-green-500 border-green-500/20",
    overdue: "bg-red-500/10 text-red-500 border-red-500/20",
};

const inputClass =
    "block w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15 disabled:cursor-not-allowed disabled:opacity-50";

const labelClass =
    "mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]";

function SectionHeading({ title, description, eyebrow }) {
    return (
        <div className="min-w-0">
            {eyebrow && (
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--brand)] sm:text-xs">
                    {eyebrow}
                </p>
            )}

            <h2 className="text-lg font-bold tracking-tight text-[var(--text)] sm:text-xl">
                {title}
            </h2>

            {description && (
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                    {description}
                </p>
            )}
        </div>
    );
}

function StatCard({ stat, index }) {
    const Icon = stat.icon;

    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            className="glass-panel group min-w-0 p-5 transition duration-300 hover:-translate-y-1 hover:border-[var(--brand)]/40 sm:p-6"
        >
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                    {stat.label}
                </p>

                <div
                    className={`shrink-0 rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] p-2.5 ${stat.color}`}
                >
                    <Icon size={18} />
                </div>
            </div>

            <h3 className="mt-5 break-words text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
                {stat.value}
            </h3>
        </motion.div>
    );
}

export default function Invoices() {
    const { confirm } = useConfirmDialog();

    const [invoices, setInvoices] = useState([]);
    const [clients, setClients] = useState([]);
    const [projects, setProjects] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [showModal, setShowModal] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState(null);
    const [viewingInvoice, setViewingInvoice] = useState(null);

    const [form, setForm] = useState({ ...emptyForm });
    const [error, setError] = useState("");

    // Fetch invoices, clients and projects
    const fetchData = async () => {
        try {
            const [
                invoiceResponse,
                clientResponse,
                projectResponse,
            ] = await Promise.all([
                api.get("/invoices"),
                api.get("/clients"),
                api.get("/projects"),
            ]);

            setInvoices(invoiceResponse.data.invoices || []);
            setClients(clientResponse.data.clients || []);
            setProjects(projectResponse.data.projects || []);
        } catch (err) {
            toast.error(
                "Unable to load invoices",
                err.response?.data?.message || "Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadInitialData = async () => {
            try {
                const [
                    invoiceResponse,
                    clientResponse,
                    projectResponse,
                ] = await Promise.all([
                    api.get("/invoices"),
                    api.get("/clients"),
                    api.get("/projects"),
                ]);

                if (!cancelled) {
                    setInvoices(invoiceResponse.data.invoices || []);
                    setClients(clientResponse.data.clients || []);
                    setProjects(projectResponse.data.projects || []);
                }
            } catch (err) {
                if (!cancelled) {
                    toast.error(
                        "Unable to load invoices",
                        err.response?.data?.message || "Please try again."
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

    // Search and status filtering
    const filteredInvoices = useMemo(() => {
        return invoices.filter((invoice) => {
            const clientName = invoice.client?.name || "";
            const invoiceNumber = invoice.invoiceNumber || "";

            const matchesSearch =
                invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
                clientName.toLowerCase().includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "all" ||
                invoice.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [invoices, search, statusFilter]);

    // Dashboard statistics
    const stats = useMemo(() => {
        const totalRevenue = invoices
            .filter((invoice) => invoice.status === "paid")
            .reduce(
                (sum, invoice) => sum + Number(invoice.total || 0),
                0
            );

        const outstanding = invoices
            .filter((invoice) =>
                ["sent", "overdue"].includes(invoice.status)
            )
            .reduce(
                (sum, invoice) =>
                    sum +
                    Math.max(
                        Number(invoice.total || 0) -
                        Number(invoice.amountPaid || 0),
                        0
                    ),
                0
            );

        return {
            totalRevenue,
            outstanding,
            draftCount: invoices.filter(
                (invoice) => invoice.status === "draft"
            ).length,
            overdueCount: invoices.filter(
                (invoice) => invoice.status === "overdue"
            ).length,
        };
    }, [invoices]);

    const selectedProjects = projects.filter(
        (project) =>
            String(project.client?._id || project.client) ===
            String(form.client)
    );

    // Invoice calculations
    const subtotal = form.items.reduce(
        (sum, item) =>
            sum +
            Number(item.quantity || 0) *
            Number(item.rate || 0),
        0
    );

    const taxAmount =
        subtotal * (Number(form.taxRate || 0) / 100);

    const total = subtotal + taxAmount;

    // Open create modal
    const openCreateModal = () => {
        setEditingInvoice(null);

        setForm({
            ...emptyForm,
            items: [{ ...emptyItem }],
        });

        setError("");
        setShowModal(true);
    };

    // Open edit modal
    const openEditModal = (invoice) => {
        if (invoice.status === "paid") {
            toast.warning(
                "Cannot edit invoice",
                "Paid invoices cannot be edited."
            );
            return;
        }

        setEditingInvoice(invoice);

        setForm({
            client: invoice.client?._id || invoice.client || "",
            project: invoice.project?._id || invoice.project || "",

            issueDate: invoice.issueDate
                ? new Date(invoice.issueDate).toISOString().split("T")[0]
                : today,

            dueDate: invoice.dueDate
                ? new Date(invoice.dueDate).toISOString().split("T")[0]
                : "",

            taxRate: invoice.taxRate || 0,
            notes: invoice.notes || "",
            terms: invoice.terms || "",

            items: invoice.items?.length
                ? invoice.items.map((item) => ({
                    description: item.description || "",
                    quantity: item.quantity || 1,
                    rate: item.rate || 0,
                }))
                : [{ ...emptyItem }],
        });

        setError("");
        setShowModal(true);
    };

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const updateItem = (index, field, value) => {
        setForm((previous) => ({
            ...previous,
            items: previous.items.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            ),
        }));
    };

    const addItem = () => {
        setForm((previous) => ({
            ...previous,
            items: [...previous.items, { ...emptyItem }],
        }));
    };

    const removeItem = (index) => {
        if (form.items.length === 1) return;

        setForm((previous) => ({
            ...previous,
            items: previous.items.filter(
                (_, itemIndex) => itemIndex !== index
            ),
        }));
    };

    // Create or update invoice
    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!form.client) {
            setError("Please select a client.");
            return;
        }

        if (!form.dueDate) {
            setError("Please select a due date.");
            return;
        }

        if (
            form.items.some(
                (item) =>
                    !item.description.trim() ||
                    Number(item.quantity) <= 0 ||
                    Number(item.rate) < 0
            )
        ) {
            setError("Please enter valid invoice items.");
            return;
        }

        if (total <= 0) {
            setError("Invoice total must be greater than zero.");
            return;
        }

        const payload = {
            client: form.client,
            project: form.project || null,
            issueDate: form.issueDate,
            dueDate: form.dueDate,
            taxRate: Number(form.taxRate),
            notes: form.notes,
            terms: form.terms,

            items: form.items.map((item) => ({
                description: item.description.trim(),
                quantity: Number(item.quantity),
                rate: Number(item.rate),
            })),
        };

        try {
            setSaving(true);

            if (editingInvoice) {
                await api.put(
                    `/invoices/${editingInvoice._id}`,
                    payload
                );

                toast.success(
                    "Invoice updated",
                    "Your invoice has been updated successfully."
                );
            } else {
                await api.post("/invoices", payload);

                toast.success(
                    "Invoice created",
                    "Your new invoice has been created successfully."
                );
            }

            setShowModal(false);
            setEditingInvoice(null);

            await fetchData();
        } catch (err) {
            toast.error(
                "Unable to save invoice",
                err.response?.data?.message || "Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    // Mark invoice as paid
    const handleMarkPaid = async (invoice) => {
        if (invoice.status === "paid") return;

        const confirmed = await confirm({
            title: "Mark Invoice as Paid?",
            message: `Are you sure you want to mark invoice ${invoice.invoiceNumber} as paid?`,
            confirmText: "Mark as Paid",
            cancelText: "Cancel",
            variant: "info",
        });

        if (!confirmed) return;

        try {
            await api.patch(`/invoices/${invoice._id}/paid`);

            toast.success(
                "Invoice marked as paid",
                `${invoice.invoiceNumber} payment status has been updated.`
            );

            await fetchData();
        } catch (err) {
            toast.error(
                "Payment update failed",
                err.response?.data?.message ||
                "Unable to update payment status."
            );
        }
    };

    // Delete invoice
    const handleDelete = async (invoice) => {
        if (invoice.status === "paid") {
            toast.warning(
                "Cannot delete invoice",
                "Paid invoices cannot be deleted."
            );
            return;
        }

        const confirmed = await confirm({
            title: "Delete Invoice?",
            message: `Are you sure you want to delete invoice ${invoice.invoiceNumber}? This action cannot be undone.`,
            confirmText: "Delete Invoice",
            cancelText: "Keep Invoice",
            variant: "danger",
        });

        if (!confirmed) return;

        try {
            await api.delete(`/invoices/${invoice._id}`);

            toast.success(
                "Invoice deleted",
                `${invoice.invoiceNumber} has been deleted successfully.`
            );

            await fetchData();
        } catch (err) {
            toast.error(
                "Unable to delete invoice",
                err.response?.data?.message || "Please try again."
            );
        }
    };

    // Download invoice PDF
    const handleDownloadPDF = async (invoice) => {
        try {
            const response = await api.get(
                `/invoices/${invoice._id}/pdf`,
                { responseType: "blob" }
            );

            const blob = new Blob([response.data], {
                type: "application/pdf",
            });

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = `${invoice.invoiceNumber}.pdf`;

            document.body.appendChild(link);
            link.click();

            toast.success(
                "PDF downloaded",
                `${invoice.invoiceNumber} has been downloaded successfully.`
            );

            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            if (err.response?.status === 403) {
                toast.warning(
                    "Pro feature",
                    "PDF invoicing is available on the Pro plan. Please upgrade your plan."
                );
            } else {
                toast.error(
                    "Download failed",
                    "Unable to download invoice PDF. Please try again."
                );
            }
        }
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingInvoice(null);
        setError("");
    };

    const statCards = [
        {
            label: "Total Revenue",
            value: currency(stats.totalRevenue),
            icon: IndianRupee,
            color: "text-green-500",
        },
        {
            label: "Outstanding",
            value: currency(stats.outstanding),
            icon: Clock3,
            color: "text-[var(--brand)]",
        },
        {
            label: "Draft Invoices",
            value: stats.draftCount,
            icon: FileText,
            color: "text-[var(--muted)]",
        },
        {
            label: "Overdue Invoices",
            value: stats.overdueCount,
            icon: AlertCircle,
            color: "text-red-500",
        },
    ];

    return (
        <div className="relative z-10 min-w-0 space-y-7 text-[var(--text)] sm:space-y-8">

            {/* Page Header */}
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--brand)] sm:text-xs">
                        Financial Management
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Invoices
                    </h1>

                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
                        Create invoices, track payments and manage your freelance revenue.
                    </p>
                </div>

                <button
                    onClick={openCreateModal}
                    className="inline-flex w-full shrink-0 items-center justify-center gap-2 bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-[var(--brand-foreground)] shadow-lg shadow-cyan-500/20 transition duration-200 hover:brightness-110 sm:w-auto"
                >
                    <Plus size={18} />
                    Create Invoice
                </button>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((stat, index) => (
                    <StatCard
                        key={stat.label}
                        stat={stat}
                        index={index}
                    />
                ))}
            </div>

            {/* Invoice List */}
            <section className="glass-panel min-w-0 overflow-hidden">

                <div className="flex min-w-0 flex-col gap-4 border-b border-[var(--border)] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                        <h2 className="text-lg font-semibold tracking-tight text-[var(--text)]">
                            All Invoices
                        </h2>

                        <p className="mt-1 text-xs text-[var(--muted)]">
                            {filteredInvoices.length} invoice(s) found
                        </p>
                    </div>

                    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_160px] lg:w-auto lg:min-w-[420px]">
                        <div className="relative min-w-0">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                            />

                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search invoice or client..."
                                className={`${inputClass} pl-10`}
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className={inputClass}
                        >
                            <option value="all">All Status</option>
                            <option value="draft">Draft</option>
                            <option value="sent">Sent</option>
                            <option value="paid">Paid</option>
                            <option value="overdue">Overdue</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="flex min-h-64 items-center justify-center">
                        <LoaderCircle
                            className="animate-spin text-[var(--brand)]"
                            size={30}
                        />
                    </div>
                ) : filteredInvoices.length === 0 ? (
                    <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
                        <div className="mb-4 rounded-2xl bg-[var(--accent-soft)] p-5 text-[var(--brand)]">
                            <FileText size={30} />
                        </div>

                        <h3 className="text-lg font-semibold">
                            No invoices found
                        </h3>

                        <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">
                            Create your first invoice to start tracking your freelance payments.
                        </p>

                        <button
                            onClick={openCreateModal}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                        >
                            <Plus size={17} />
                            Create Invoice
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left">
                            <thead className="bg-[var(--surface-2)] text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                                <tr>
                                    <th className="whitespace-nowrap px-5 py-4">Invoice</th>
                                    <th className="whitespace-nowrap px-5 py-4">Client</th>
                                    <th className="whitespace-nowrap px-5 py-4">Issue Date</th>
                                    <th className="whitespace-nowrap px-5 py-4">Due Date</th>
                                    <th className="whitespace-nowrap px-5 py-4">Amount</th>
                                    <th className="whitespace-nowrap px-5 py-4">Status</th>
                                    <th className="whitespace-nowrap px-5 py-4 text-right">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[var(--border)]/70">
                                {filteredInvoices.map((invoice) => (
                                    <tr
                                        key={invoice._id}
                                        className="transition-colors hover:bg-[var(--accent-soft)]/50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-semibold">
                                                {invoice.invoiceNumber}
                                            </p>

                                            <p className="mt-1 text-xs text-[var(--muted)]">
                                                {invoice.project?.name || "General work"}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2">
                                                <Building2
                                                    size={16}
                                                    className="shrink-0 text-[var(--brand)]"
                                                />

                                                <span className="text-sm">
                                                    {invoice.client?.name || "Unknown client"}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-[var(--muted)]">
                                            {formatDate(invoice.issueDate)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-[var(--muted)]">
                                            {formatDate(invoice.dueDate)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 font-semibold">
                                            {currency(invoice.total)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyles[invoice.status] || statusStyles.draft
                                                    }`}
                                            >
                                                {invoice.status}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    title="View invoice"
                                                    onClick={() => setViewingInvoice(invoice)}
                                                    className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--brand)]"
                                                >
                                                    <Eye size={17} />
                                                </button>

                                                <button
                                                    title="Edit invoice"
                                                    onClick={() => openEditModal(invoice)}
                                                    className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--brand)]"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                {invoice.status !== "paid" && (
                                                    <button
                                                        title="Mark as paid"
                                                        onClick={() => handleMarkPaid(invoice)}
                                                        className="rounded-lg p-2 text-green-500 transition hover:bg-green-500/10"
                                                    >
                                                        <CheckCircle2 size={17} />
                                                    </button>
                                                )}

                                                <button
                                                    title="Download PDF (Pro)"
                                                    onClick={() => handleDownloadPDF(invoice)}
                                                    className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--brand)]"
                                                >
                                                    <Download size={17} />
                                                </button>

                                                <button
                                                    title="Delete invoice"
                                                    onClick={() => handleDelete(invoice)}
                                                    className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-red-500/10 hover:text-red-500"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Create / Edit Invoice Modal */}
            {showModal && createPortal(
                <AnimatePresence>
                    {showModal && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/65 p-2 backdrop-blur-sm sm:p-4"
                            onMouseDown={(e) => {
                                if (e.target === e.currentTarget) closeModal();
                            }}
                        >
                            <motion.div
                                initial={{ opacity: 0, y: 20, scale: 0.99 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.99 }}
                                transition={{ duration: 0.2 }}
                                className="glass-panel my-auto flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden shadow-2xl"
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                {/* Modal Header */}
                                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 py-4 sm:px-6">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="hidden shrink-0 rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--brand)] sm:block">
                                            <FileText size={21} />
                                        </div>

                                        <div className="min-w-0">
                                            <h2 className="truncate text-lg font-bold sm:text-xl">
                                                {editingInvoice ? "Edit Invoice" : "Create Invoice"}
                                            </h2>

                                            <p className="mt-1 text-xs text-[var(--muted)]">
                                                Add billing details and invoice items.
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        aria-label="Close invoice form"
                                        className="shrink-0 rounded-xl p-2 text-[var(--muted)] transition hover:bg-[var(--accent-soft)]"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                {/* Invoice Form */}
                                <form
                                    onSubmit={handleSubmit}
                                    className="min-h-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden p-4 sm:p-6"
                                >
                                    {error && (
                                        <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500">
                                            <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                            <span className="min-w-0 break-words">{error}</span>
                                        </div>
                                    )}

                                    {/* Billing Details */}
                                    <section className="space-y-4">
                                        <SectionHeading
                                            title="Billing Details"
                                            description="Choose the client and set invoice dates."
                                        />

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div className="min-w-0">
                                                <label className={labelClass}>Client *</label>

                                                <select
                                                    required
                                                    value={form.client}
                                                    onChange={(e) => {
                                                        updateField("client", e.target.value);
                                                        updateField("project", "");
                                                    }}
                                                    className={inputClass}
                                                >
                                                    <option value="">Select client</option>

                                                    {clients.map((client) => (
                                                        <option key={client._id} value={client._id}>
                                                            {client.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="min-w-0">
                                                <label className={labelClass}>Project (Optional)</label>

                                                <select
                                                    value={form.project}
                                                    onChange={(e) => updateField("project", e.target.value)}
                                                    className={inputClass}
                                                    disabled={!form.client}
                                                >
                                                    <option value="">No project selected</option>

                                                    {selectedProjects.map((project) => (
                                                        <option key={project._id} value={project._id}>
                                                            {project.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="min-w-0">
                                                <label className={labelClass}>Issue Date *</label>

                                                <input
                                                    type="date"
                                                    required
                                                    value={form.issueDate}
                                                    onChange={(e) => updateField("issueDate", e.target.value)}
                                                    className={inputClass}
                                                />
                                            </div>

                                            <div className="min-w-0">
                                                <label className={labelClass}>Due Date *</label>

                                                <input
                                                    type="date"
                                                    required
                                                    min={form.issueDate}
                                                    value={form.dueDate}
                                                    onChange={(e) => updateField("dueDate", e.target.value)}
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                    </section>

                                    <div className="border-t border-[var(--border)]" />

                                    {/* Invoice Items */}
                                    <section className="space-y-4">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <SectionHeading
                                                title="Invoice Items"
                                                description="Add services, quantity and pricing."
                                            />

                                            <button
                                                type="button"
                                                onClick={addItem}
                                                className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-[var(--brand)]/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--brand)] transition hover:brightness-110"
                                            >
                                                <Plus size={15} />
                                                Add Item
                                            </button>
                                        </div>

                                        <div className="space-y-3">
                                            {form.items.map((item, index) => (
                                                <div
                                                    key={index}
                                                    className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:grid-cols-12 sm:gap-2"
                                                >
                                                    <div className="min-w-0 sm:col-span-5">
                                                        <label className={labelClass}>Description</label>

                                                        <input
                                                            required
                                                            value={item.description}
                                                            onChange={(e) => updateItem(index, "description", e.target.value)}
                                                            placeholder="e.g. Website development"
                                                            className={inputClass}
                                                        />
                                                    </div>

                                                    <div className="min-w-0 sm:col-span-2">
                                                        <label className={labelClass}>Quantity</label>

                                                        <input
                                                            required
                                                            type="number"
                                                            min="0.01"
                                                            step="0.01"
                                                            value={item.quantity}
                                                            onChange={(e) => updateItem(index, "quantity", e.target.value)}
                                                            className={inputClass}
                                                        />
                                                    </div>

                                                    <div className="min-w-0 sm:col-span-2">
                                                        <label className={labelClass}>Rate (₹)</label>

                                                        <input
                                                            required
                                                            type="number"
                                                            min="0"
                                                            step="0.01"
                                                            value={item.rate}
                                                            onChange={(e) => updateItem(index, "rate", e.target.value)}
                                                            className={inputClass}
                                                        />
                                                    </div>

                                                    <div className="flex min-w-0 items-end justify-between gap-3 sm:col-span-3 sm:flex-col sm:items-stretch sm:justify-end">
                                                        <div className="min-w-0">
                                                            <label className={labelClass}>Amount</label>

                                                            <p className="break-words text-sm font-bold text-[var(--text)]">
                                                                {currency(
                                                                    Number(item.quantity || 0) *
                                                                    Number(item.rate || 0)
                                                                )}
                                                            </p>
                                                        </div>

                                                        {form.items.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => removeItem(index)}
                                                                title="Remove item"
                                                                className="shrink-0 rounded-lg p-2 text-red-500 transition hover:bg-red-500/10"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>

                                    <div className="border-t border-[var(--border)]" />

                                    {/* Additional Details */}
                                    <section className="space-y-4">
                                        <SectionHeading
                                            title="Additional Details"
                                            description="Set tax, add notes and review the invoice total."
                                        />

                                        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                                            <div className="min-w-0 space-y-4">
                                                <div>
                                                    <label className={labelClass}>Tax Rate (%)</label>

                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="100"
                                                        step="0.01"
                                                        value={form.taxRate}
                                                        onChange={(e) => updateField("taxRate", e.target.value)}
                                                        className={inputClass}
                                                    />
                                                </div>

                                                <div>
                                                    <label className={labelClass}>Notes</label>

                                                    <textarea
                                                        rows="3"
                                                        value={form.notes}
                                                        onChange={(e) => updateField("notes", e.target.value)}
                                                        placeholder="Additional invoice notes..."
                                                        className={`${inputClass} resize-y`}
                                                    />
                                                </div>

                                                <div>
                                                    <label className={labelClass}>Terms & Conditions</label>

                                                    <textarea
                                                        rows="3"
                                                        value={form.terms}
                                                        onChange={(e) => updateField("terms", e.target.value)}
                                                        placeholder="Payment terms..."
                                                        className={`${inputClass} resize-y`}
                                                    />
                                                </div>
                                            </div>

                                            {/* Invoice Summary */}
                                            <div className="h-fit min-w-0 rounded-2xl border border-[var(--brand)]/20 bg-[var(--accent-soft)]/40 p-4 sm:p-5">
                                                <div className="mb-4 flex items-center gap-2">
                                                    <div className="rounded-lg bg-[var(--accent-soft)] p-2 text-[var(--brand)]">
                                                        <IndianRupee size={17} />
                                                    </div>

                                                    <h3 className="font-semibold">
                                                        Invoice Summary
                                                    </h3>
                                                </div>

                                                <div className="space-y-3 text-sm">
                                                    <div className="flex justify-between gap-3 text-[var(--muted)]">
                                                        <span>Subtotal</span>

                                                        <span className="font-medium text-[var(--text)]">
                                                            {currency(subtotal)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between gap-3 text-[var(--muted)]">
                                                        <span>
                                                            Tax ({Number(form.taxRate || 0)}%)
                                                        </span>

                                                        <span className="font-medium text-[var(--text)]">
                                                            {currency(taxAmount)}
                                                        </span>
                                                    </div>

                                                    <div className="border-t border-[var(--brand)]/20 pt-4">
                                                        <div className="flex items-center justify-between gap-3">
                                                            <span className="font-bold">
                                                                Total Amount
                                                            </span>

                                                            <span className="break-words text-xl font-bold text-[var(--brand)]">
                                                                {currency(total)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Form Actions */}
                                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-[var(--border)] pt-5 sm:flex-row">
                                        <button
                                            type="button"
                                            onClick={closeModal}
                                            disabled={saving}
                                            className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--accent-soft)] disabled:opacity-50"
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {saving && (
                                                <LoaderCircle size={17} className="animate-spin" />
                                            )}

                                            {editingInvoice ? "Update Invoice" : "Create Invoice"}
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body
            )}

            {/* Invoice Details Modal */}
            <AnimatePresence>
                {viewingInvoice && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-4"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) {
                                setViewingInvoice(null);
                            }
                        }}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 20 }}
                            className="glass-panel my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto p-4 shadow-2xl sm:p-6"
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">
                                        Invoice Details
                                    </p>

                                    <h2 className="mt-2 break-words text-xl font-bold sm:text-2xl">
                                        {viewingInvoice.invoiceNumber}
                                    </h2>
                                </div>

                                <button
                                    onClick={() => setViewingInvoice(null)}
                                    className="shrink-0 rounded-xl p-2 text-[var(--muted)] transition hover:bg-[var(--accent-soft)]"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="min-w-0 rounded-xl bg-[var(--surface-2)] p-4">
                                    <p className="text-xs text-[var(--muted)]">
                                        Client
                                    </p>

                                    <p className="mt-2 break-words font-semibold">
                                        {viewingInvoice.client?.name || "Unknown"}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-[var(--surface-2)] p-4">
                                    <p className="text-xs text-[var(--muted)]">
                                        Status
                                    </p>

                                    <span
                                        className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyles[viewingInvoice.status] || statusStyles.draft
                                            }`}
                                    >
                                        {viewingInvoice.status}
                                    </span>
                                </div>

                                <div>
                                    <p className="text-xs text-[var(--muted)]">
                                        Issue Date
                                    </p>

                                    <p className="mt-1 text-sm font-medium">
                                        {formatDate(viewingInvoice.issueDate)}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-[var(--muted)]">
                                        Due Date
                                    </p>

                                    <p className="mt-1 text-sm font-medium">
                                        {formatDate(viewingInvoice.dueDate)}
                                    </p>
                                </div>
                            </div>

                            {/* Invoice Items */}
                            <div className="mt-6">
                                <h3 className="mb-3 font-semibold">
                                    Items
                                </h3>

                                <div className="space-y-3">
                                    {viewingInvoice.items?.map((item, index) => (
                                        <div
                                            key={item._id || index}
                                            className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <p className="break-words font-medium">
                                                    {item.description}
                                                </p>

                                                <p className="mt-1 text-xs text-[var(--muted)]">
                                                    {item.quantity} × {currency(item.rate)}
                                                </p>
                                            </div>

                                            <p className="shrink-0 font-semibold">
                                                {currency(item.amount)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Invoice Total */}
                            <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-[var(--muted)]">
                                        Subtotal
                                    </span>

                                    <span>
                                        {currency(viewingInvoice.subtotal)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-[var(--muted)]">
                                        Tax ({viewingInvoice.taxRate}%)
                                    </span>

                                    <span>
                                        {currency(viewingInvoice.taxAmount)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3 pt-2 text-lg font-bold">
                                    <span>Total</span>

                                    <span className="text-[var(--brand)]">
                                        {currency(viewingInvoice.total)}
                                    </span>
                                </div>
                            </div>

                            {/* Modal Actions */}
                            <div className="mt-6 flex flex-col justify-end gap-2 sm:flex-row sm:flex-wrap">
                                <button
                                    onClick={() => {
                                        setViewingInvoice(null);
                                        handleDownloadPDF(viewingInvoice);
                                    }}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--brand)]/50 hover:text-[var(--brand)]"
                                >
                                    <Download size={16} />
                                    Download PDF
                                </button>

                                {viewingInvoice.status !== "paid" && (
                                    <button
                                        onClick={() => {
                                            setViewingInvoice(null);
                                            handleMarkPaid(viewingInvoice);
                                        }}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                                    >
                                        <CreditCard size={16} />
                                        Mark as Paid
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}