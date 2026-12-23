
import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import Client from "../models/Client.js";
import Project from "../models/Project.js";
import TimeEntry from "../models/TimeEntry.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createNotification } from "./notificationController.js";

// Generate invoice number
const generateInvoiceNumber = async (userId) => {
    const year = new Date().getFullYear();

    const count = await Invoice.countDocuments({
        user: userId,
        invoiceNumber: new RegExp(`^FF-${year}-`),
    });

    return `FF-${year}-${String(count + 1).padStart(4, "0")}`;
};

// Calculate invoice totals
const calculateTotals = (items, taxRate = 0) => {
    const subtotal = items.reduce(
        (total, item) => total + Number(item.quantity) * Number(item.rate),
        0
    );

    const roundedSubtotal = Number(subtotal.toFixed(2));
    const taxAmount = Number(
        ((roundedSubtotal * Number(taxRate)) / 100).toFixed(2)
    );

    return {
        subtotal: roundedSubtotal,
        taxAmount,
        total: Number((roundedSubtotal + taxAmount).toFixed(2)),
    };
};


// Return billable, stopped time entries that have not yet been linked to an invoice.
export const getUnbilledTimeEntries = asyncHandler(async (req, res) => {
    const { client, project, from, to } = req.query;
    const query = { user: req.user._id, status: "stopped", billable: true };
    if (project) {
        if (!mongoose.isValidObjectId(project)) return res.status(400).json({ success: false, message: "Invalid project ID." });
        const ownedProject = await Project.findOne({ _id: project, user: req.user._id });
        if (!ownedProject) return res.status(404).json({ success: false, message: "Project not found." });
        query.project = project;
    }
    if (client) {
        if (!mongoose.isValidObjectId(client)) return res.status(400).json({ success: false, message: "Invalid client ID." });
        const ownedClient = await Client.findOne({ _id: client, user: req.user._id });
        if (!ownedClient) return res.status(404).json({ success: false, message: "Client not found." });
        const clientProjects = await Project.find({ user: req.user._id, client }).select("_id");
        query.project = { $in: clientProjects.map((item) => item._id) };
    }
    if (from || to) {
        query.startTime = {};
        if (from) { const date = new Date(from); if (Number.isNaN(date.getTime())) return res.status(400).json({ success: false, message: "Invalid start date." }); query.startTime.$gte = date; }
        if (to) { const date = new Date(to); if (Number.isNaN(date.getTime())) return res.status(400).json({ success: false, message: "Invalid end date." }); date.setHours(23,59,59,999); query.startTime.$lte = date; }
    }
    const entries = await TimeEntry.find(query).populate("project", "name client hourlyRate").populate("task", "title").sort({ startTime: -1 });
    const invoices = await Invoice.find({ user: req.user._id, timeEntries: { $in: entries.map((entry) => entry._id) } }).select("timeEntries");
    const invoicedIds = new Set(invoices.flatMap((invoice) => invoice.timeEntries.map(String)));
    const unbilled = entries.filter((entry) => !invoicedIds.has(String(entry._id)));
    return res.status(200).json({ success: true, count: unbilled.length, entries: unbilled });
});

// Get all invoices
export const getInvoices = asyncHandler(async (req, res) => {
    await Invoice.updateMany(
        {
            user: req.user._id,
            status: "sent",
            dueDate: { $lt: new Date() },
        },
        { $set: { status: "overdue" } }
    );

    const invoices = await Invoice.find({ user: req.user._id })
        .populate("client", "name email company")
        .populate("project", "name")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: invoices.length,
        invoices,
    });
});

// Get single invoice
export const getInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
        });
    }

    const invoice = await Invoice.findOne({
        _id: req.params.id,
        user: req.user._id,
    })
        .populate("client", "name email company phone")
        .populate("project", "name")
        .populate("timeEntries");

    if (!invoice) {
        return res.status(404).json({
            success: false,
            message: "Invoice not found.",
        });
    }

    res.status(200).json({
        success: true,
        invoice,
    });
});

// Create invoice
export const createInvoice = asyncHandler(async (req, res) => {
    const {
        client,
        project,
        issueDate,
        dueDate,
        items,
        timeEntries,
        taxRate = 0,
        notes = "",
        terms = "",
    } = req.body;

    if (!client || !dueDate) {
        return res.status(400).json({
            success: false,
            message: "Client and due date are required.",
        });
    }

    if (!mongoose.isValidObjectId(client)) {
        return res.status(400).json({
            success: false,
            message: "Invalid client ID.",
        });
    }

    const clientExists = await Client.findOne({
        _id: client,
        user: req.user._id,
    });

    if (!clientExists) {
        return res.status(404).json({
            success: false,
            message: "Client not found.",
        });
    }

    let projectExists = null;

    if (project) {
        if (!mongoose.isValidObjectId(project)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID.",
            });
        }

        projectExists = await Project.findOne({
            _id: project,
            user: req.user._id,
            client,
        });

        if (!projectExists) {
            return res.status(400).json({
                success: false,
                message: "Project does not belong to this client.",
            });
        }
    }

    const parsedDueDate = new Date(dueDate);
    const parsedIssueDate = issueDate ? new Date(issueDate) : new Date();

    if (
        Number.isNaN(parsedDueDate.getTime()) ||
        Number.isNaN(parsedIssueDate.getTime()) ||
        parsedDueDate < parsedIssueDate
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide valid invoice dates.",
        });
    }

    const parsedTaxRate = Number(taxRate);

    if (
        !Number.isFinite(parsedTaxRate) ||
        parsedTaxRate < 0 ||
        parsedTaxRate > 100
    ) {
        return res.status(400).json({
            success: false,
            message: "Tax rate must be between 0 and 100.",
        });
    }

    let invoiceItems = [];
    let linkedTimeEntries = [];

    // Generate invoice items from selected time entries
    if (Array.isArray(timeEntries) && timeEntries.length > 0) {
        const uniqueIds = [...new Set(timeEntries.map(String))];

        if (!uniqueIds.every((id) => mongoose.isValidObjectId(id))) {
            return res.status(400).json({
                success: false,
                message: "One or more time entry IDs are invalid.",
            });
        }

        linkedTimeEntries = await TimeEntry.find({
            _id: { $in: uniqueIds },
            user: req.user._id,
            status: "stopped",
            billable: true,
        });

        if (linkedTimeEntries.length !== uniqueIds.length) {
            return res.status(400).json({
                success: false,
                message: "Some selected time entries are invalid or not billable.",
            });
        }

        if (
            project &&
            linkedTimeEntries.some(
                (entry) => String(entry.project) !== String(project)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Selected time entries must belong to the selected project.",
            });
        }

        const alreadyInvoiced = await Invoice.exists({
            user: req.user._id,
            timeEntries: { $in: uniqueIds },
        });

        if (alreadyInvoiced) {
            return res.status(400).json({
                success: false,
                message: "One or more time entries have already been invoiced.",
            });
        }

        invoiceItems = linkedTimeEntries.map((entry) => {
            const quantity = Number(
                (Number(entry.duration) / 3600).toFixed(2)
            );

            const rate = Number(entry.hourlyRate || 0);

            return {
                description: entry.description || "Freelance work",
                quantity: Math.max(quantity, 0.01),
                rate,
                amount: Number((Math.max(quantity, 0.01) * rate).toFixed(2)),
            };
        });
    } else if (Array.isArray(items) && items.length > 0) {
        invoiceItems = items.map((item) => ({
            description: String(item.description || "").trim(),
            quantity: Number(item.quantity),
            rate: Number(item.rate),
            amount: Number(
                (Number(item.quantity) * Number(item.rate)).toFixed(2)
            ),
        }));

        const invalidItem = invoiceItems.some(
            (item) =>
                !item.description ||
                !Number.isFinite(item.quantity) ||
                !Number.isFinite(item.rate) ||
                item.quantity <= 0 ||
                item.rate < 0
        );

        if (invalidItem) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid invoice items.",
            });
        }
    } else {
        return res.status(400).json({
            success: false,
            message: "At least one invoice item or time entry is required.",
        });
    }

    const totals = calculateTotals(invoiceItems, parsedTaxRate);
    const invoiceNumber = await generateInvoiceNumber(req.user._id);

    const invoice = await Invoice.create({
        user: req.user._id,
        client,
        project: project || null,
        invoiceNumber,
        issueDate: parsedIssueDate,
        dueDate: parsedDueDate,
        items: invoiceItems,
        ...totals,
        taxRate: parsedTaxRate,
        notes,
        terms,
        timeEntries: linkedTimeEntries.map((entry) => entry._id),
        status: "draft",
    });

    await createNotification(req.user._id, "Invoice created", `${invoice.invoiceNumber} has been created.`, "invoice", "/invoices");

    const populatedInvoice = await Invoice.findById(invoice._id)
        .populate("client", "name email company")
        .populate("project", "name");

    res.status(201).json({
        success: true,
        message: "Invoice created successfully.",
        invoice: populatedInvoice,
    });
});

// Update invoice
export const updateInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
        });
    }

    const invoice = await Invoice.findOne({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!invoice) {
        return res.status(404).json({
            success: false,
            message: "Invoice not found.",
        });
    }

    if (invoice.status === "paid") {
        return res.status(400).json({
            success: false,
            message: "Paid invoices cannot be edited.",
        });
    }

    const { client, project, issueDate, dueDate, items, taxRate, notes, terms } =
        req.body;

    if (client !== undefined) {
        if (!mongoose.isValidObjectId(client)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID.",
            });
        }

        const clientExists = await Client.findOne({
            _id: client,
            user: req.user._id,
        });

        if (!clientExists) {
            return res.status(404).json({
                success: false,
                message: "Client not found.",
            });
        }

        invoice.client = client;
    }

    if (project !== undefined) {
        if (project === null || project === "") {
            invoice.project = null;
        } else {
            const projectExists = await Project.findOne({
                _id: project,
                user: req.user._id,
                client: invoice.client,
            });

            if (!projectExists) {
                return res.status(400).json({
                    success: false,
                    message: "Project does not belong to this client.",
                });
            }

            invoice.project = project;
        }
    }

    if (issueDate !== undefined) invoice.issueDate = new Date(issueDate);
    if (dueDate !== undefined) invoice.dueDate = new Date(dueDate);

    if (
        Number.isNaN(invoice.issueDate.getTime()) ||
        Number.isNaN(invoice.dueDate.getTime()) ||
        invoice.dueDate < invoice.issueDate
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide valid invoice dates.",
        });
    }

    if (items !== undefined) {
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invoice must contain at least one item.",
            });
        }

        const updatedItems = items.map((item) => ({
            description: String(item.description || "").trim(),
            quantity: Number(item.quantity),
            rate: Number(item.rate),
            amount: Number(
                (Number(item.quantity) * Number(item.rate)).toFixed(2)
            ),
        }));

        if (
            updatedItems.some(
                (item) =>
                    !item.description ||
                    !Number.isFinite(item.quantity) ||
                    !Number.isFinite(item.rate) ||
                    item.quantity <= 0 ||
                    item.rate < 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid invoice items.",
            });
        }

        invoice.items = updatedItems;
    }

    if (taxRate !== undefined) {
        const parsedTaxRate = Number(taxRate);

        if (
            !Number.isFinite(parsedTaxRate) ||
            parsedTaxRate < 0 ||
            parsedTaxRate > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Tax rate must be between 0 and 100.",
            });
        }

        invoice.taxRate = parsedTaxRate;
    }

    if (notes !== undefined) invoice.notes = notes;
    if (terms !== undefined) invoice.terms = terms;

    const totals = calculateTotals(invoice.items, invoice.taxRate);

    invoice.subtotal = totals.subtotal;
    invoice.taxAmount = totals.taxAmount;
    invoice.total = totals.total;

    invoice.status = invoice.status === "overdue" ? "sent" : invoice.status;

    await invoice.save();

    res.status(200).json({
        success: true,
        message: "Invoice updated successfully.",
        invoice,
    });
});

// Delete invoice
export const deleteInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
        });
    }

    const invoice = await Invoice.findOne({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!invoice) {
        return res.status(404).json({
            success: false,
            message: "Invoice not found.",
        });
    }

    if (invoice.status === "paid") {
        return res.status(400).json({
            success: false,
            message: "Paid invoices cannot be deleted.",
        });
    }

    await invoice.deleteOne();

    res.status(200).json({
        success: true,
        message: "Invoice deleted successfully.",
    });
});

// Mark invoice as paid
export const markInvoicePaid = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
        });
    }

    const invoice = await Invoice.findOne({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!invoice) {
        return res.status(404).json({
            success: false,
            message: "Invoice not found.",
        });
    }

    if (invoice.status === "paid") {
        return res.status(400).json({
            success: false,
            message: "Invoice is already marked as paid.",
        });
    }

    invoice.amountPaid = invoice.total;
    invoice.status = "paid";
    invoice.paidAt = new Date();

    await invoice.save();
    await createNotification(req.user._id, "Invoice paid", `${invoice.invoiceNumber} was marked as paid.`, "invoice", "/invoices");

    res.status(200).json({
        success: true,
        message: "Invoice marked as paid.",
        invoice,
    });
});
