
import Client from "../models/Client.js";
import asyncHandler from "../utils/asyncHandler.js";

// GET all clients belonging to the logged-in user
export const getClients = asyncHandler(async (req, res) => {
    const clients = await Client.find({ user: req.user._id })
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: clients.length,
        clients,
    });
});

// GET single client
export const getClient = asyncHandler(async (req, res) => {
    const client = await Client.findOne({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!client) {
        return res.status(404).json({
            success: false,
            message: "Client not found",
        });
    }

    res.status(200).json({
        success: true,
        client,
    });
});

// CREATE client
export const createClient = asyncHandler(async (req, res) => {
    const { name, email, company, phone, status, hourlyRate, notes } = req.body;

    if (!name?.trim()) {
        return res.status(400).json({
            success: false,
            message: "Client name is required",
        });
    }

    // Free plan allows maximum 2 clients
    if (req.user.plan !== "pro") {
        const clientCount = await Client.countDocuments({
            user: req.user._id,
        });

        if (clientCount >= 2) {
            return res.status(403).json({
                success: false,
                message: "Free plan allows only 2 clients. Upgrade to Pro for unlimited clients.",
                upgradeRequired: true,
            });
        }
    }

    const client = await Client.create({
        user: req.user._id,
        name,
        email,
        company,
        phone,
        status,
        hourlyRate,
        notes,
    });

    res.status(201).json({
        success: true,
        message: "Client created successfully",
        client,
    });
});

// UPDATE client
export const updateClient = asyncHandler(async (req, res) => {
    const allowedFields = [
        "name",
        "email",
        "company",
        "phone",
        "status",
        "hourlyRate",
        "notes",
    ];

    const updates = {};

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
            updates[field] = req.body[field];
        }
    }

    if (updates.name !== undefined && !updates.name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Client name cannot be empty",
        });
    }

    const client = await Client.findOneAndUpdate(
        {
            _id: req.params.id,
            user: req.user._id,
        },
        { $set: updates },
        {
            new: true,
            runValidators: true,
        }
    );

    if (!client) {
        return res.status(404).json({
            success: false,
            message: "Client not found",
        });
    }

    res.status(200).json({
        success: true,
        message: "Client updated successfully",
        client,
    });
});

// DELETE client
export const deleteClient = asyncHandler(async (req, res) => {
    const client = await Client.findOneAndDelete({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!client) {
        return res.status(404).json({
            success: false,
            message: "Client not found",
        });
    }

    res.status(200).json({
        success: true,
        message: "Client deleted successfully",
    });
});
