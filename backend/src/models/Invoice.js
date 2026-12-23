
import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
    {
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500,
        },
        quantity: {
            type: Number,
            required: true,
            min: 0.01,
            default: 1,
        },
        rate: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        amount: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
    },
    { _id: true }
);

const invoiceSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        client: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true,
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null,
        },

        invoiceNumber: {
            type: String,
            required: true,
            trim: true,
        },

        issueDate: {
            type: Date,
            required: true,
            default: Date.now,
        },

        dueDate: {
            type: Date,
            required: true,
        },

        items: {
            type: [invoiceItemSchema],
            validate: {
                validator: (items) => items.length > 0,
                message: "Invoice must contain at least one item.",
            },
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        taxRate: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
        },

        taxAmount: {
            type: Number,
            min: 0,
            default: 0,
        },

        total: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        amountPaid: {
            type: Number,
            min: 0,
            default: 0,
        },

        status: {
            type: String,
            enum: ["draft", "sent", "paid", "overdue"],
            default: "draft",
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: "",
        },

        terms: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: "",
        },

        paidAt: {
            type: Date,
            default: null,
        },

        timeEntries: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "TimeEntry",
            },
        ],
    },
    { timestamps: true }
);

invoiceSchema.index(
    { user: 1, invoiceNumber: 1 },
    { unique: true }
);

invoiceSchema.index({ user: 1, status: 1 });
invoiceSchema.index({ user: 1, issueDate: -1 });
invoiceSchema.index({ user: 1, client: 1 });

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
