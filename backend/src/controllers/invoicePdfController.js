
import PDFDocument from "pdfkit";
import Invoice from "../models/Invoice.js";
import asyncHandler from "../utils/asyncHandler.js";

export const downloadInvoicePDF = asyncHandler(async (req, res) => {
    // PDF invoicing is available only on Pro plan
    if (req.user.plan !== "pro") {
        return res.status(403).json({
            success: false,
            message: "PDF invoicing is available on the Pro plan. Please upgrade your plan.",
        });
    }

    const invoice = await Invoice.findOne({
        _id: req.params.id,
        user: req.user._id,
    })
        .populate("client", "name email company phone")
        .populate("project", "name");

    if (!invoice) {
        return res.status(404).json({
            success: false,
            message: "Invoice not found.",
        });
    }

    const doc = new PDFDocument({
        size: "A4",
        margin: 50,
    });

    const filename = `${invoice.invoiceNumber}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
    );

    doc.pipe(res);

    const formatCurrency = (amount) =>
        `INR ${Number(amount || 0).toFixed(2)}`;

    // Header
    doc
        .fontSize(25)
        .fillColor("#0891b2")
        .font("Helvetica-Bold")
        .text("FREELANCEFLOW", 50, 50);

    doc
        .fontSize(10)
        .fillColor("#64748b")
        .font("Helvetica")
        .text("Professional Invoice", 50, 82);

    doc
        .fontSize(22)
        .fillColor("#102a36")
        .font("Helvetica-Bold")
        .text("INVOICE", 380, 50, { align: "right" });

    doc
        .fontSize(10)
        .fillColor("#334155")
        .font("Helvetica")
        .text(`Invoice No: ${invoice.invoiceNumber}`, 300, 85, {
            align: "right",
        });

    doc.text(
        `Issue Date: ${new Date(invoice.issueDate).toLocaleDateString("en-IN")}`,
        300,
        102,
        { align: "right" }
    );

    doc.text(
        `Due Date: ${new Date(invoice.dueDate).toLocaleDateString("en-IN")}`,
        300,
        119,
        { align: "right" }
    );

    // Divider
    doc
        .moveTo(50, 155)
        .lineTo(545, 155)
        .strokeColor("#cbd5e1")
        .stroke();

    // Client details
    doc
        .fontSize(11)
        .fillColor("#0891b2")
        .font("Helvetica-Bold")
        .text("BILL TO", 50, 180);

    doc
        .fontSize(11)
        .fillColor("#102a36")
        .font("Helvetica-Bold")
        .text(invoice.client?.name || "Client", 50, 202);

    doc
        .fontSize(10)
        .fillColor("#475569")
        .font("Helvetica")
        .text(invoice.client?.company || "", 50, 218);

    doc.text(invoice.client?.email || "", 50, 234);
    doc.text(invoice.client?.phone || "", 50, 250);

    if (invoice.project?.name) {
        doc
            .fontSize(10)
            .fillColor("#475569")
            .text(`Project: ${invoice.project.name}`, 50, 275);
    }

    // Items table
    const tableTop = 320;
    const descriptionX = 55;
    const quantityX = 340;
    const rateX = 405;
    const amountX = 490;

    doc
        .rect(50, tableTop, 495, 30)
        .fill("#102a36");

    doc
        .fontSize(9)
        .fillColor("#ffffff")
        .font("Helvetica-Bold");

    doc.text("DESCRIPTION", descriptionX, tableTop + 10);
    doc.text("QTY", quantityX, tableTop + 10);
    doc.text("RATE", rateX, tableTop + 10);
    doc.text("AMOUNT", amountX, tableTop + 10);

    let rowY = tableTop + 40;

    invoice.items.forEach((item, index) => {
        if (rowY > 680) {
            doc.addPage();
            rowY = 60;
        }

        if (index % 2 === 0) {
            doc
                .rect(50, rowY - 7, 495, 28)
                .fill("#f1f5f9");
        }

        doc
            .fontSize(9)
            .fillColor("#334155")
            .font("Helvetica");

        doc.text(item.description, descriptionX, rowY, {
            width: 270,
            height: 24,
            ellipsis: true,
        });

        doc.text(Number(item.quantity).toFixed(2), quantityX, rowY);
        doc.text(formatCurrency(item.rate), rateX, rowY);
        doc.text(formatCurrency(item.amount), amountX, rowY);

        rowY += 30;
    });

    // Totals
    rowY += 20;

    if (rowY > 650) {
        doc.addPage();
        rowY = 60;
    }

    doc
        .fontSize(10)
        .fillColor("#475569")
        .font("Helvetica");

    doc.text("Subtotal:", 350, rowY);
    doc.text(formatCurrency(invoice.subtotal), 450, rowY, {
        align: "right",
    });

    rowY += 22;

    doc.text(`Tax (${invoice.taxRate}%):`, 350, rowY);
    doc.text(formatCurrency(invoice.taxAmount), 450, rowY, {
        align: "right",
    });

    rowY += 12;

    doc
        .moveTo(350, rowY + 10)
        .lineTo(545, rowY + 10)
        .strokeColor("#94a3b8")
        .stroke();

    rowY += 25;

    doc
        .fontSize(13)
        .fillColor("#0891b2")
        .font("Helvetica-Bold");

    doc.text("TOTAL:", 350, rowY);
    doc.text(formatCurrency(invoice.total), 450, rowY, {
        align: "right",
    });

    // Payment status
    rowY += 30;

    doc
        .fontSize(10)
        .fillColor("#334155")
        .font("Helvetica-Bold")
        .text(`Status: ${invoice.status.toUpperCase()}`, 350, rowY);

    if (invoice.notes) {
        doc
            .fontSize(10)
            .fillColor("#475569")
            .font("Helvetica-Bold")
            .text("Notes", 50, rowY + 30);

        doc
            .font("Helvetica")
            .text(invoice.notes, 50, rowY + 48, {
                width: 480,
            });
    }

    if (invoice.terms) {
        doc
            .fontSize(10)
            .fillColor("#475569")
            .font("Helvetica-Bold")
            .text("Terms & Conditions", 50, doc.y + 15);

        doc
            .font("Helvetica")
            .text(invoice.terms, 50, doc.y + 8, {
                width: 480,
            });
    }

    // Footer
    doc
        .fontSize(9)
        .fillColor("#94a3b8")
        .text(
            "Generated using FreelanceFlow",
            50,
            770,
            { align: "center", width: 495 }
        );

    doc.end();
});
