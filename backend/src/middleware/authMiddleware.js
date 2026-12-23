
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer ")
    ) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Authentication required. Please log in.",
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token.",
        });
    }

    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
        return res.status(401).json({
            success: false,
            message: "User not found or account inactive.",
        });
    }

    // Reject tokens issued before the latest password change.
    if ((decoded.tokenVersion ?? 0) !== user.tokenVersion) {
        return res.status(401).json({
            success: false,
            message: "Your session has expired. Please log in again.",
        });
    }

    req.user = user;

    next();
});

export default protect;
