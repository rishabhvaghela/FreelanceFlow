
import mongoose from "mongoose";

const clientSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        name: {
            type: String,
            required: [true, "Client name is required"],
            trim: true,
            maxlength: 100,
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
        },

        company: {
            type: String,
            trim: true,
            default: "",
        },

        phone: {
            type: String,
            trim: true,
            default: "",
        },

        status: {
            type: String,
            enum: ["active", "inactive"],
            default: "active",
        },

        hourlyRate: {
            type: Number,
            min: 0,
            default: 0,
        },

        notes: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000,
        },
    },
    {
        timestamps: true,
    }
);

clientSchema.index({ user: 1, createdAt: -1 });

const Client = mongoose.model("Client", clientSchema);

export default Client;
