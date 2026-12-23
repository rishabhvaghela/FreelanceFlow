
import mongoose from "mongoose";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createNotification } from "./notificationController.js";

const allowedStatuses = ["todo", "in-progress", "completed"];
const allowedPriorities = ["low", "medium", "high"];

const populateTask = (query) =>
    query.populate({
        path: "project",
        select: "name client",
        populate: {
            path: "client",
            select: "name",
        },
    });

const validateProject = async (projectId, userId) => {
    if (!mongoose.isValidObjectId(projectId)) {
        throw new Error("Invalid project ID");
    }

    const project = await Project.findOne({
        _id: projectId,
        user: userId,
    });

    if (!project) {
        throw new Error("Selected project not found");
    }

    return project;
};

const validateTaskData = (data) => {
    if (data.title !== undefined && !data.title.trim()) {
        throw new Error("Task title is required");
    }

    if (data.status && !allowedStatuses.includes(data.status)) {
        throw new Error("Invalid task status");
    }

    if (data.priority && !allowedPriorities.includes(data.priority)) {
        throw new Error("Invalid task priority");
    }

    if (
        data.dueDate &&
        Number.isNaN(new Date(data.dueDate).getTime())
    ) {
        throw new Error("Invalid due date");
    }
};

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
export const getTasks = asyncHandler(async (req, res) => {
    const tasks = await populateTask(
        Task.find({ user: req.user._id }).sort({ createdAt: -1 })
    );

    res.status(200).json({
        success: true,
        count: tasks.length,
        data: tasks,
    });
});

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
export const getTask = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid task ID",
        });
    }

    const task = await populateTask(
        Task.findOne({
            _id: req.params.id,
            user: req.user._id,
        })
    );

    if (!task) {
        return res.status(404).json({
            success: false,
            message: "Task not found",
        });
    }

    res.status(200).json({
        success: true,
        data: task,
    });
});

// @desc    Create task
// @route   POST /api/tasks
// @access  Private
export const createTask = asyncHandler(async (req, res) => {
    validateTaskData(req.body);

    const { project, title, description, status, priority, dueDate } =
        req.body;

    if (!project) {
        return res.status(400).json({
            success: false,
            message: "Please select a project",
        });
    }

    await validateProject(project, req.user._id);

    if (!title || !title.trim()) {
        return res.status(400).json({
            success: false,
            message: "Task title is required",
        });
    }

    const task = await Task.create({
        user: req.user._id,
        project,
        title: title.trim(),
        description: description || "",
        status: status || "todo",
        priority: priority || "medium",
        dueDate: dueDate || null,
        completedAt: status === "completed" ? new Date() : null,
    });

    const populatedTask = await populateTask(
        Task.findById(task._id)
    );
    await createNotification(req.user._id, "Task created", `${task.title} was added to your task list.`, "task", "/tasks");

    res.status(201).json({
        success: true,
        message: "Task created successfully",
        data: populatedTask,
    });
});

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid task ID",
        });
    }

    const task = await Task.findOne({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!task) {
        return res.status(404).json({
            success: false,
            message: "Task not found",
        });
    }

    validateTaskData(req.body);

    const allowedFields = [
        "project",
        "title",
        "description",
        "status",
        "priority",
        "dueDate",
    ];

    const updates = {};

    for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
            updates[field] = req.body[field];
        }
    }

    if (updates.project) {
        await validateProject(updates.project, req.user._id);
    }

    if (updates.title !== undefined) {
        if (!updates.title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Task title is required",
            });
        }

        updates.title = updates.title.trim();
    }

    if (updates.dueDate === "") {
        updates.dueDate = null;
    }

    if (updates.status === "completed" && task.status !== "completed") {
        updates.completedAt = new Date();
    } else if (
        updates.status &&
        updates.status !== "completed"
    ) {
        updates.completedAt = null;
    }

    Object.assign(task, updates);
    await task.save();

    const populatedTask = await populateTask(
        Task.findById(task._id)
    );

    res.status(200).json({
        success: true,
        message: "Task updated successfully",
        data: populatedTask,
    });
});

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
export const deleteTask = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid task ID",
        });
    }

    const task = await Task.findOneAndDelete({
        _id: req.params.id,
        user: req.user._id,
    });

    if (!task) {
        return res.status(404).json({
            success: false,
            message: "Task not found",
        });
    }

    res.status(200).json({
        success: true,
        message: "Task deleted successfully",
    });
});
