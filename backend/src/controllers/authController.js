
import { validationResult } from "express-validator";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

const generateToken = (userId, tokenVersion = 0) => {
    return jwt.sign(
        { id: userId, tokenVersion },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
};

const safeUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    createdAt: user.createdAt,
});

export const register = asyncHandler(async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array(),
        });
    }

    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        return res.status(409).json({
            success: false,
            message: "An account with this email already exists.",
        });
    }

    const user = await User.create({
        name,
        email,
        password,
    });

    const token = generateToken(user._id, user.tokenVersion);

    return res.status(201).json({
        success: true,
        message: "Account created successfully.",
        token,
        user: safeUser(user),
    });
});

export const login = asyncHandler(async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array(),
        });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password.",
        });
    }

    if (!user.isActive) {
        return res.status(403).json({
            success: false,
            message: "This account is inactive.",
        });
    }

    const token = generateToken(user._id, user.tokenVersion);

    return res.status(200).json({
        success: true,
        message: "Login successful.",
        token,
        user: safeUser(user),
    });
});

export const getMe = asyncHandler(async (req, res) => {
    return res.status(200).json({
        success: true,
        user: safeUser(req.user),
    });
});

// Update authenticated user's profile.
export const updateProfile = asyncHandler(async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array(),
        });
    }

    const { name, email } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: req.user._id },
    });

    if (existingUser) {
        return res.status(409).json({
            success: false,
            message: "This email is already registered.",
        });
    }

    req.user.name = name.trim();
    req.user.email = normalizedEmail;

    await req.user.save();

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        user: safeUser(req.user),
    });
});

// Change authenticated user's password.
export const changePassword = asyncHandler(async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array(),
        });
    }

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    const isPasswordCorrect = await user.comparePassword(currentPassword);

    if (!isPasswordCorrect) {
        return res.status(400).json({
            success: false,
            message: "Current password is incorrect.",
        });
    }

    user.password = newPassword;
    user.tokenVersion += 1;

    await user.save();

    return res.status(200).json({
        success: true,
        message: "Password changed successfully. Please log in again.",
    });
});

// Academic/demo plan activation. This is not a payment transaction.
export const activateDemoPro = asyncHandler(async (req, res) => {
    req.user.plan = "pro";
    await req.user.save();
    return res.status(200).json({ success: true, message: "Demo Pro access activated.", user: safeUser(req.user) });
});
