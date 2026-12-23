
import mongoose from "mongoose";

import Project from "../models/Project.js";
import Client from "../models/Client.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createNotification } from "./notificationController.js";

const allowedStatuses = [
    "planning",
    "in-progress",
    "on-hold",
    "completed",
];

const allowedBillingTypes = ["fixed", "hourly"];

// Validate project input and client ownership.
const validateProjectData = async (data, userId, isUpdate = false) => {
    if (!isUpdate || data.client !== undefined) {
        if (!data.client || !mongoose.Types.ObjectId.isValid(data.client)) {
            return "Please select a valid client.";
        }

        const client = await Client.findOne({
            _id: data.client,
            user: userId,
        });

        if (!client) {
            return "Selected client was not found.";
        }
    }

    if (!isUpdate || data.name !== undefined) {
        if (typeof data.name !== "string" || !data.name.trim()) {
            return "Project name is required.";
        }
    }

    if (
        data.status !== undefined &&
        !allowedStatuses.includes(data.status)
    ) {
        return "Invalid project status.";
    }

    if (
        data.billingType !== undefined &&
        !allowedBillingTypes.includes(data.billingType)
    ) {
        return "Invalid billing type.";
    }

    for (const field of ["budget", "hourlyRate"]) {
        if (data[field] !== undefined) {
            const value = Number(data[field]);

            if (!Number.isFinite(value) || value < 0) {
                return `${field} must be a valid non-negative number.`;
            }
        }
    }

    for (const field of ["startDate", "dueDate"]) {
        if (data[field] !== undefined && data[field] !== null && data[field] !== "") {
            if (Number.isNaN(new Date(data[field]).getTime())) {
                return `${field} must be a valid date.`;
            }
        }
    }

    const startDate =
        data.startDate !== undefined ? data.startDate : undefined;
    const dueDate =
        data.dueDate !== undefined ? data.dueDate : undefined;

    if (startDate && dueDate) {
        if (new Date(dueDate) < new Date(startDate)) {
            return "Due date cannot be earlier than start date.";
        }
    }

    return null;
};

// GET all projects for logged-in user.
export const getProjects = asyncHandler(async (req, res) => {
    const projects = await Project.find({ user: req.user._id })
        .populate("client", "name company email")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: projects.length,
        projects,
    });
});

// GET single project.
export const getProject = asyncHandler(async (req, res) => {
    const project = await Project.findOne({
        _id: req.params.id,
        user: req.user._id,
    }).populate("client", "name company email");

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found.",
        });
    }

    res.status(200).json({
        success: true,
        project,
    });
});

// CREATE project.
export const createProject = asyncHandler(async (req, res) => {
    const validationError = await validateProjectData(
        req.body,
        req.user._id
    );

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError,
        });
    }

    const {
        client,
        name,
        description,
        status,
        startDate,
        dueDate,
        budget,
        billingType,
        hourlyRate,
    } = req.body;

    const project = await Project.create({
        user: req.user._id,
        client,
        name: name.trim(),
        description,
        status,
        startDate: startDate || null,
        dueDate: dueDate || null,
        budget,
        billingType,
        hourlyRate,
    });

    await project.populate("client", "name company email");
    await createNotification(req.user._id, "Project created", `${project.name} was added to your workspace.`, "project", "/projects");

    res.status(201).json({
        success: true,
        message: "Project created successfully.",
        project,
    });
});

// UPDATE project.
export const updateProject = asyncHandler(async (req, res) => {
    const project = await Project.findOne({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found.",
        });
    }

    const validationError = await validateProjectData(
        req.body,
        req.user._id,
        true
    );

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError,
        });
    }

    const allowedFields = [
        "client",
        "name",
        "description",
        "status",
        "startDate",
        "dueDate",
        "budget",
        "billingType",
        "hourlyRate",
    ];

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
            if (field === "name") {
                project.name = req.body.name.trim();
            } else if (
                (field === "startDate" || field === "dueDate") &&
                !req.body[field]
            ) {
                project[field] = null;
            } else {
                project[field] = req.body[field];
            }
        }
    }

    if (
        project.startDate &&
        project.dueDate &&
        project.dueDate < project.startDate
    ) {
        return res.status(400).json({
            success: false,
            message: "Due date cannot be earlier than start date.",
        });
    }

    await project.save();
    await project.populate("client", "name company email");

    res.status(200).json({
        success: true,
        message: "Project updated successfully.",
        project,
    });
});

// DELETE project.
export const deleteProject = asyncHandler(async (req, res) => {
    const project = await Project.findOneAndDelete({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found.",
        });
    }

    res.status(200).json({
        success: true,
        message: "Project deleted successfully.",
    });
});
