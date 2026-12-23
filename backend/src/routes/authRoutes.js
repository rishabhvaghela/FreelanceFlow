
import express from "express";
import { body } from "express-validator";

import {
    register,
    login,
    getMe,
    updateProfile,
    changePassword,
    activateDemoPro,
} from "../controllers/authController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

const registerValidation = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Name is required.")
        .isLength({ max: 80 })
        .withMessage("Name cannot exceed 80 characters."),

    body("email")
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address.")
        .normalizeEmail(),

    body("password")
        .isLength({ min: 8 })
        .withMessage("Password must contain at least 8 characters."),
];

const loginValidation = [
    body("email")
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address.")
        .normalizeEmail(),

    body("password")
        .notEmpty()
        .withMessage("Password is required."),
];

const profileValidation = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Name is required.")
        .isLength({ max: 80 })
        .withMessage("Name cannot exceed 80 characters."),

    body("email")
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address.")
        .normalizeEmail(),
];

const passwordValidation = [
    body("currentPassword")
        .notEmpty()
        .withMessage("Current password is required."),

    body("newPassword")
        .isLength({ min: 8 })
        .withMessage("New password must contain at least 8 characters.")
        .custom((value, { req }) => {
            if (value === req.body.currentPassword) {
                throw new Error("New password must be different from current password.");
            }
            return true;
        }),
];

router.post("/register", registerValidation, register);
router.post("/login", loginValidation, login);

router.get("/me", protect, getMe);

router.patch("/profile", protect, profileValidation, updateProfile);
router.patch("/change-password", protect, passwordValidation, changePassword);
router.post("/demo-upgrade", protect, activateDemoPro);

export default router;
