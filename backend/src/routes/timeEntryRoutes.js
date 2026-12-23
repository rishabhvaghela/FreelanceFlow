
import express from "express";

import {
    getTimeEntries,
    getRunningTimer,
    startTimer,
    stopTimer,
    createManualEntry,
    deleteTimeEntry,
} from "../controllers/timeEntryController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// GET all time entries
router.get("/", getTimeEntries);

// GET currently running timer
router.get("/running", getRunningTimer);

// POST start timer
router.post("/start", startTimer);

// POST stop timer
router.post("/stop/:id", stopTimer);

// POST manual time entry
router.post("/manual", createManualEntry);

// DELETE time entry
router.delete("/:id", deleteTimeEntry);

export default router;
