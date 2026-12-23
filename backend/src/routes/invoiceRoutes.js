
import express from "express";
import { downloadInvoicePDF } from "../controllers/invoicePdfController.js";

import {
    getInvoices,
    getInvoice,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    markInvoicePaid,
    getUnbilledTimeEntries,
} from "../controllers/invoiceController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.route("/")
    .get(getInvoices)
    .post(createInvoice);

router.get("/unbilled-time", getUnbilledTimeEntries);
router.get("/:id/pdf", downloadInvoicePDF);

router.route("/:id")
    .get(getInvoice)
    .put(updateInvoice)
    .delete(deleteInvoice);

router.patch("/:id/paid", markInvoicePaid);

export default router;
