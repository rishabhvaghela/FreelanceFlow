import express from "express";
import protect from "../middleware/authMiddleware.js";
import { loadSampleData } from "../controllers/sampleDataController.js";
const router = express.Router();
router.use(protect);
router.post("/load", loadSampleData);
export default router;
