
import mongoose from "mongoose";

const timeEntrySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
        },

        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },

        startTime: {
            type: Date,
            required: true,
        },

        endTime: {
            type: Date,
            default: null,
        },

        duration: {
            type: Number,
            default: 0,
            min: 0,
        },

        hourlyRate: {
            type: Number,
            default: 0,
            min: 0,
        },

        billable: {
            type: Boolean,
            default: true,
        },

        status: {
            type: String,
            enum: ["running", "stopped"],
            default: "running",
        },

        entryType: {
            type: String,
            enum: ["timer", "manual"],
            default: "timer",
        },
    },
    {
        timestamps: true,
    }
);

timeEntrySchema.index({ user: 1, startTime: -1 });
timeEntrySchema.index({ user: 1, project: 1 });
timeEntrySchema.index({ user: 1, status: 1 });

// A user can have only one running timer at a time.
timeEntrySchema.index(
    { user: 1 },
    {
        unique: true,
        partialFilterExpression: { status: "running" },
    }
);

const TimeEntry = mongoose.model("TimeEntry", timeEntrySchema);

export default TimeEntry;
