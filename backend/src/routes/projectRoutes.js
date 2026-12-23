
import express from "express";

import {
    getProjects,
    getProject,
    createProject,
    updateProject,
    deleteProject,
} from "../controllers/projectController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// All project routes require authentication.
router.use(protect);

// Project collection routes.
router.route("/")
    .get(getProjects)
    .post(createProject);

// Individual project routes.
router.route("/:id")
    .get(getProject)
    .put(updateProject)
    .delete(deleteProject);

export default router;
