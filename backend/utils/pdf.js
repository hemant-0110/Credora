const path = require("path");
const PDFDocument = require(path.resolve(
  __dirname,
  "../node_modules/pdfkit/js/pdfkit.standalone.js"
));

const formatMoney = (amount, currency = "USD") => {
  const num = Number(amount || 0);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency || "USD"} ${num.toFixed(2)}`;
  }
};

const formatDate = (dateValue) => {
  if (!dateValue) return "—";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const generateInvoicePdfBuffer = (invoice, businessProfile = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 48 });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const brandColor = businessProfile?.brandColor || "#3157D5";
      const currency = invoice.currency || businessProfile?.defaultCurrency || "USD";

      // Header bar
      doc.rect(0, 0, doc.page.width, 8).fill(brandColor);

      // Title & Branding
      doc
        .fillColor("#111827")
        .font("Helvetica-Bold")
        .fontSize(22)
        .text("INVOICE", 48, 36);

      doc
        .fillColor("#64748B")
        .font("Helvetica")
        .fontSize(10)
        .text(`#${invoice.invoiceNumber}`, 48, 64);

      doc
        .fillColor(brandColor)
        .font("Helvetica-Bold")
        .fontSize(13)
        .text("Credora", 400, 36, { align: "right", width: 147 });

      doc
        .fillColor("#64748B")
        .font("Helvetica")
        .fontSize(9)
        .text(`Status: ${invoice.status}`, 400, 56, { align: "right", width: 147 });

      // Divider
      doc
        .moveTo(48, 90)
        .lineTo(547, 90)
        .strokeColor("#E2E8F0")
        .lineWidth(1)
        .stroke();

      // Bill From & Bill To
      const topY = 108;
      doc
        .fillColor("#64748B")
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("BILL FROM", 48, topY);

      doc
        .fillColor("#111827")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(
          invoice.billFrom?.businessName ||
            businessProfile?.businessName ||
            "Your Business",
          48,
          topY + 16,
          { width: 230 }
        );

      doc.fillColor("#475569").font("Helvetica").fontSize(9.5);
      let fromY = doc.y + 4;
      if (invoice.billFrom?.address) {
        doc.text(invoice.billFrom.address, 48, fromY, { width: 230 });
        fromY = doc.y + 2;
      }
      if (invoice.billFrom?.email) {
        doc.text(invoice.billFrom.email, 48, fromY, { width: 230 });
        fromY = doc.y + 2;
      }
      if (invoice.billFrom?.phone) {
        doc.text(invoice.billFrom.phone, 48, fromY, { width: 230 });
        fromY = doc.y + 2;
      }
      if (invoice.billFrom?.taxId || businessProfile?.taxId) {
        doc.text(
          `Tax ID: ${invoice.billFrom?.taxId || businessProfile?.taxId}`,
          48,
          fromY,
          { width: 230 }
        );
        fromY = doc.y + 2;
      }

      doc
        .fillColor("#64748B")
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("BILL TO", 310, topY);

      doc
        .fillColor("#111827")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(invoice.billTo?.clientName || "Client", 310, topY + 16, {
          width: 237,
        });

      doc.fillColor("#475569").font("Helvetica").fontSize(9.5);
      let toY = doc.y + 4;
      if (invoice.billTo?.businessName) {
        doc.text(invoice.billTo.businessName, 310, toY, { width: 237 });
        toY = doc.y + 2;
      }
      if (invoice.billTo?.address) {
        doc.text(invoice.billTo.address, 310, toY, { width: 237 });
        toY = doc.y + 2;
      }
      if (invoice.billTo?.email) {
        doc.text(invoice.billTo.email, 310, toY, { width: 237 });
        toY = doc.y + 2;
      }
      if (invoice.billTo?.phone) {
        doc.text(invoice.billTo.phone, 310, toY, { width: 237 });
        toY = doc.y + 2;
      }

      const metaY = Math.max(fromY, toY, 195) + 18;
      doc
        .roundedRect(48, metaY, 499, 46, 6)
        .fillAndStroke("#F8FAFC", "#E2E8F0");

      doc.fillColor("#64748B").font("Helvetica-Bold").fontSize(8.5);
      doc.text("INVOICE DATE", 64, metaY + 10);
      doc.text("DUE DATE", 205, metaY + 10);
      doc.text("PAYMENT TERMS", 345, metaY + 10);
      doc.text("CURRENCY", 470, metaY + 10);

      doc.fillColor("#111827").font("Helvetica-Bold").fontSize(10);
      doc.text(formatDate(invoice.invoiceDate), 64, metaY + 24);
      doc.text(formatDate(invoice.dueDate), 205, metaY + 24);
      doc.text(invoice.paymentTerms || "Net 15", 345, metaY + 24);
      doc.text(currency, 470, metaY + 24);

      // Items table header
      let tableY = metaY + 66;
      doc.rect(48, tableY, 499, 24).fill("#F1F5F9");
      doc.fillColor("#475569").font("Helvetica-Bold").fontSize(8.5);
      doc.text("ITEM / DESCRIPTION", 58, tableY + 8, { width: 220 });
      doc.text("QTY", 285, tableY + 8, { width: 45, align: "right" });
      doc.text("UNIT PRICE", 340, tableY + 8, { width: 70, align: "right" });
      doc.text("TAX %", 418, tableY + 8, { width: 45, align: "right" });
      doc.text("TOTAL", 470, tableY + 8, { width: 68, align: "right" });

      tableY += 28;
      for (const item of invoice.items || []) {
        if (tableY > 690) {
          doc.addPage();
          tableY = 48;
        }
        doc.fillColor("#111827").font("Helvetica-Bold").fontSize(9.5);
        doc.text(item.name || "Item", 58, tableY, { width: 220 });
        const itemBottom = item.description
          ? (() => {
              doc
                .fillColor("#64748B")
                .font("Helvetica")
                .fontSize(8.5)
                .text(item.description, 58, doc.y + 2, { width: 220 });
              return doc.y;
            })()
          : doc.y;

        doc.fillColor("#334155").font("Helvetica").fontSize(9.5);
        doc.text(String(item.quantity ?? 0), 285, tableY, {
          width: 45,
          align: "right",
        });
        doc.text(formatMoney(item.unitPrice, currency), 340, tableY, {
          width: 70,
          align: "right",
        });
        doc.text(`${Number(item.taxPercent || 0)}%`, 418, tableY, {
          width: 45,
          align: "right",
        });
        doc.fillColor("#111827").font("Helvetica-Bold");
        doc.text(formatMoney(item.total, currency), 470, tableY, {
          width: 68,
          align: "right",
        });

        tableY = Math.max(itemBottom, tableY + 14) + 10;
        doc
          .moveTo(48, tableY - 4)
          .lineTo(547, tableY - 4)
          .strokeColor("#E2E8F0")
          .lineWidth(0.5)
          .stroke();
      }

      // Totals summary
      if (tableY > 620) {
        doc.addPage();
        tableY = 48;
      }
      let summaryY = tableY + 14;
      const summaryLeft = 335;
      const valueWidth = 100;

      const drawTotalRow = (label, value, bold = false, color = "#334155") => {
        doc
          .fillColor(color)
          .font(bold ? "Helvetica-Bold" : "Helvetica")
          .fontSize(bold ? 11 : 9.5);
        doc.text(label, summaryLeft, summaryY, { width: 105 });
        doc.text(value, 440, summaryY, { width: valueWidth, align: "right" });
        summaryY += bold ? 20 : 16;
      };

      drawTotalRow("Subtotal", formatMoney(invoice.subtotal, currency));
      if (Number(invoice.discountAmount || 0) > 0) {
        drawTotalRow(
          "Discount",
          `-${formatMoney(invoice.discountAmount, currency)}`,
          false,
          "#16A34A"
        );
      }
      drawTotalRow("Tax", formatMoney(invoice.taxTotal, currency));
      doc
        .moveTo(summaryLeft, summaryY)
        .lineTo(540, summaryY)
        .strokeColor("#CBD5E1")
        .lineWidth(1)
        .stroke();
      summaryY += 8;
      drawTotalRow("Total", formatMoney(invoice.total, currency), true, "#111827");

      if (Number(invoice.amountPaid || 0) > 0) {
        drawTotalRow(
          "Amount Paid",
          formatMoney(invoice.amountPaid, currency),
          false,
          "#16A34A"
        );
        drawTotalRow(
          "Balance Due",
          formatMoney(invoice.balanceDue, currency),
          true,
          brandColor
        );
      }

      // Notes & Footer
      let notesY = summaryY + 18;
      if (invoice.notes) {
        doc.fillColor("#64748B").font("Helvetica-Bold").fontSize(9).text("NOTES", 48, notesY);
        doc
          .fillColor("#475569")
          .font("Helvetica")
          .fontSize(9.5)
          .text(invoice.notes, 48, notesY + 14, { width: 499 });
        notesY = doc.y + 18;
      }

      const footerText =
        businessProfile?.invoiceFooter ||
        "Generated by Credora — Your business finances, intelligently managed.";
      doc
        .fillColor("#94A3B8")
        .font("Helvetica")
        .fontSize(8.5)
        .text(footerText, 48, 765, { align: "center", width: 499 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

const generateReportPdfBuffer = ({ title, subtitle, columns, rows, summaryRows = [] }) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 42 });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.rect(0, 0, doc.page.width, 6).fill("#3157D5");
      doc.fillColor("#111827").font("Helvetica-Bold").fontSize(18).text(title, 42, 30);
      doc
        .fillColor("#64748B")
        .font("Helvetica")
        .fontSize(10)
        .text(subtitle || "Credora Financial Report", 42, 54);

      let y = 84;
      if (summaryRows.length > 0) {
        doc.roundedRect(42, y, 511, 20 + summaryRows.length * 16, 6).fillAndStroke("#F8FAFC", "#E2E8F0");
        let sy = y + 10;
        summaryRows.forEach((s) => {
          doc.fillColor("#475569").font("Helvetica").fontSize(9.5).text(s.label, 56, sy);
          doc.fillColor("#111827").font("Helvetica-Bold").fontSize(9.5).text(String(s.value), 350, sy, { width: 188, align: "right" });
          sy += 16;
        });
        y = sy + 18;
      }

      if (columns.length > 0) {
        const colWidth = 511 / columns.length;
        doc.rect(42, y, 511, 22).fill("#F1F5F9");
        doc.fillColor("#475569").font("Helvetica-Bold").fontSize(8.5);
        columns.forEach((col, i) => {
          doc.text(col.label, 48 + i * colWidth, y + 7, { width: colWidth - 8 });
        });
        y += 26;

        rows.forEach((row) => {
          if (y > 740) {
            doc.addPage();
            y = 42;
          }
          doc.fillColor("#111827").font("Helvetica").fontSize(8.5);
          columns.forEach((col, i) => {
            doc.text(String(row[col.key] ?? ""), 48 + i * colWidth, y, {
              width: colWidth - 8,
            });
          });
          y += 18;
          doc.moveTo(42, y - 4).lineTo(553, y - 4).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
        });
      }

      doc
        .fillColor("#94A3B8")
        .font("Helvetica")
        .fontSize(8)
        .text(`Generated by Credora on ${new Date().toISOString().split("T")[0]}`, 42, 772, {
          align: "center",
          width: 511,
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = {
  generateInvoicePdfBuffer,
  generateReportPdfBuffer,
};
