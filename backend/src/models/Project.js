
import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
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
            required: [true, "Please select a client"],
        },

        name: {
            type: String,
            required: [true, "Project name is required"],
            trim: true,
            maxlength: 150,
        },

        description: {
            type: String,
            trim: true,
            default: "",
            maxlength: 3000,
        },

        status: {
            type: String,
            enum: ["planning", "in-progress", "on-hold", "completed"],
            default: "planning",
        },

        startDate: {
            type: Date,
            default: null,
        },

        dueDate: {
            type: Date,
            default: null,
        },

        budget: {
            type: Number,
            min: 0,
            default: 0,
        },

        billingType: {
            type: String,
            enum: ["fixed", "hourly"],
            default: "fixed",
        },

        hourlyRate: {
            type: Number,
            min: 0,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

projectSchema.index({ user: 1, createdAt: -1 });
projectSchema.index({ user: 1, status: 1 });

const Project = mongoose.model("Project", projectSchema);

export default Project;
