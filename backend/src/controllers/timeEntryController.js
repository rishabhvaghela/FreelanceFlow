
import mongoose from "mongoose";

import TimeEntry from "../models/TimeEntry.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createNotification } from "./notificationController.js";

// Validate project ownership
const getOwnedProject = async (projectId, userId) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return null;
    }

    return Project.findOne({
        _id: projectId,
        user: userId,
    });
};

// Get all time entries
export const getTimeEntries = asyncHandler(async (req, res) => {
    const entries = await TimeEntry.find({
        user: req.user._id,
    })
        .populate("project", "name billingType budget hourlyRate")
        .populate("task", "title")
        .sort({ startTime: -1 });

    res.status(200).json({
        success: true,
        count: entries.length,
        entries,
    });
});

// Get currently running timer
export const getRunningTimer = asyncHandler(async (req, res) => {
    const entry = await TimeEntry.findOne({
        user: req.user._id,
        status: "running",
    })
        .populate("project", "name billingType hourlyRate")
        .populate("task", "title");

    res.status(200).json({
        success: true,
        entry,
    });
});

// Start timer
export const startTimer = asyncHandler(async (req, res) => {
    const { project, task, description, billable } = req.body;

    if (!project) {
        return res.status(400).json({
            success: false,
            message: "Please select a project.",
        });
    }

    const existingTimer = await TimeEntry.findOne({
        user: req.user._id,
        status: "running",
    });

    if (existingTimer) {
        return res.status(400).json({
            success: false,
            message: "You already have a running timer. Stop it first.",
        });
    }

    const selectedProject = await getOwnedProject(
        project,
        req.user._id
    );

    if (!selectedProject) {
        return res.status(404).json({
            success: false,
            message: "Project not found.",
        });
    }

    let selectedTask = null;

    if (task) {
        if (!mongoose.Types.ObjectId.isValid(task)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task.",
            });
        }

        selectedTask = await Task.findOne({
            _id: task,
            user: req.user._id,
            project: selectedProject._id,
        });

        if (!selectedTask) {
            return res.status(404).json({
                success: false,
                message: "Task not found in the selected project.",
            });
        }
    }

    try {
        const entry = await TimeEntry.create({
            user: req.user._id,
            project: selectedProject._id,
            task: selectedTask?._id || null,
            description: description || "",
            startTime: new Date(),
            hourlyRate: selectedProject.hourlyRate || 0,
            billable: billable !== false,
            status: "running",
            entryType: "timer",
        });

        const populatedEntry = await TimeEntry.findById(entry._id)
            .populate("project", "name billingType hourlyRate")
            .populate("task", "title");

        res.status(201).json({
            success: true,
            message: "Timer started successfully.",
            entry: populatedEntry,
        });
    } catch (error) {
        // Handles simultaneous start requests and unique index conflicts.
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A timer is already running. Stop it first.",
            });
        }

        throw error;
    }
});

// Stop running timer
export const stopTimer = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid time entry ID.",
        });
    }

    const entry = await TimeEntry.findOne({
        _id: id,
        user: req.user._id,
        status: "running",
    });

    if (!entry) {
        return res.status(404).json({
            success: false,
            message: "Running timer not found.",
        });
    }

    const endTime = new Date();

    const duration = Math.max(
        0,
        Math.floor(
            (endTime.getTime() - entry.startTime.getTime()) / 1000
        )
    );

    entry.endTime = endTime;
    entry.duration = duration;
    entry.status = "stopped";

    await entry.save();
    await createNotification(req.user._id, "Time entry saved", `Your ${entry.entryType === "timer" ? "timer session" : "time entry"} was saved successfully.`, "timer", "/time");

    await entry.populate([
        { path: "project", select: "name billingType hourlyRate" },
        { path: "task", select: "title" },
    ]);

    res.status(200).json({
        success: true,
        message: "Timer stopped successfully.",
        entry,
    });
});

// Create manual time entry
export const createManualEntry = asyncHandler(async (req, res) => {
    const {
        project,
        task,
        description,
        startTime,
        endTime,
        billable,
    } = req.body;

    if (!project || !startTime || !endTime) {
        return res.status(400).json({
            success: false,
            message: "Project, start time and end time are required.",
        });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide valid start and end times.",
        });
    }

    const selectedProject = await getOwnedProject(
        project,
        req.user._id
    );

    if (!selectedProject) {
        return res.status(404).json({
            success: false,
            message: "Project not found.",
        });
    }

    let selectedTask = null;

    if (task) {
        if (!mongoose.Types.ObjectId.isValid(task)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task.",
            });
        }

        selectedTask = await Task.findOne({
            _id: task,
            user: req.user._id,
            project: selectedProject._id,
        });

        if (!selectedTask) {
            return res.status(404).json({
                success: false,
                message: "Task not found in the selected project.",
            });
        }
    }

    const duration = Math.floor(
        (end.getTime() - start.getTime()) / 1000
    );

    const entry = await TimeEntry.create({
        user: req.user._id,
        project: selectedProject._id,
        task: selectedTask?._id || null,
        description: description || "",
        startTime: start,
        endTime: end,
        duration,
        hourlyRate: selectedProject.hourlyRate || 0,
        billable: billable !== false,
        status: "stopped",
        entryType: "manual",
    });

    const populatedEntry = await TimeEntry.findById(entry._id)
        .populate("project", "name billingType hourlyRate")
        .populate("task", "title");

    res.status(201).json({
        success: true,
        message: "Manual time entry created successfully.",
        entry: populatedEntry,
    });
});

// Delete time entry
export const deleteTimeEntry = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid time entry ID.",
        });
    }

    const entry = await TimeEntry.findOne({
        _id: id,
        user: req.user._id,
    });

    if (!entry) {
        return res.status(404).json({
            success: false,
            message: "Time entry not found.",
        });
    }

    if (entry.status === "running") {
        return res.status(400).json({
            success: false,
            message: "Stop the timer before deleting it.",
        });
    }

    await entry.deleteOne();

    res.status(200).json({
        success: true,
        message: "Time entry deleted successfully.",
    });
});
