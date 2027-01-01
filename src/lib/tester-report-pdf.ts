import PDFDocument from "pdfkit";
import { INVOICE_LOGO_PNG_BASE64 } from "@/lib/invoice-logo";
import type { TesterReport } from "@/lib/tester-analytics";

const NAVY = "#0d2650";
const BRAND = "#52b1e8";
const MUTED = "#5b6675";
const LINE = "#e2e8f0";
const ICE = "#f1f5f9";

function formatDate(value: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function money(cents: number): string {
  return `EUR ${(cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function percent(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

export interface TesterReportPdfInput {
  brandName: string;
  groupLabel: string;
  filtersLabel: string;
  report: TesterReport;
}

export function renderTesterReportPdf(input: TesterReportPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 46,
      bufferPages: true,
      info: {
        Title: "Tester performance report",
        Author: input.brandName || "Pickleball Demo Tour",
        Subject: "Tester performance",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 92;

    const header = () => {
      doc.rect(0, 0, pageWidth, 3).fill(BRAND);
      doc.image(Buffer.from(INVOICE_LOGO_PNG_BASE64, "base64"), 46, 32, { height: 48 });
      doc.font("Helvetica-Bold").fontSize(24).fillColor(NAVY).text("TESTER REPORT", pageWidth - 260, 32, { width: 214, align: "right" });
      doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(input.groupLabel, pageWidth - 260, 68, { width: 214, align: "right" });
      doc.moveTo(46, 104).lineTo(pageWidth - 46, 104).strokeColor(LINE).lineWidth(0.8).stroke();
      doc.fillColor(NAVY);
    };

    const footer = () => {
      const range = doc.bufferedPageRange();
      if (range.count <= 1) return;
      for (let index = 0; index < range.count; index += 1) {
        doc.switchToPage(index);
        const oldBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        const bottom = doc.page.height - 30;
        doc.fillColor(MUTED).font("Helvetica").fontSize(7.5).text(`Page ${index + 1} of ${range.count}`, pageWidth - 130, bottom, { width: 84, align: "right", lineBreak: false });
        doc.page.margins.bottom = oldBottomMargin;
      }
    };

    header();
    let y = 132;

    // Meta bar (invoice style)
    doc.roundedRect(46, y, contentWidth, 50, 8).fill(ICE);
    const metaCols = [
      ["Brand", input.brandName],
      ["Report", input.groupLabel],
      ["Generated", formatDate()],
    ];
    metaCols.forEach(([label, value], index) => {
      const x = 58 + index * (contentWidth / 3);
      doc.fillColor(MUTED).font("Helvetica-Bold").fontSize(7.5).text(label.toUpperCase(), x, y + 14, { width: contentWidth / 3 - 12 });
      doc.fillColor(NAVY).font("Helvetica").fontSize(9.5).text(value, x, y + 28, { width: contentWidth / 3 - 12, ellipsis: true });
    });
    y += 64;

    if (input.filtersLabel) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(8.5).text(`Filters: ${input.filtersLabel}`, 46, y, { width: contentWidth });
      y += 18;
    }

    // KPI cards
    const metrics = input.report.metrics;
    const cards: [string, string][] = [
      ["UNIQUE TESTERS", String(metrics.uniqueTesters)],
      ["PADDLE TESTS", String(metrics.totalTests)],
      ["BUYERS", `${metrics.buyers} (${percent(metrics.conversionRate)})`],
      ["INVESTMENT", metrics.hasInvestment ? money(metrics.investmentCents) : "No paid invoice"],
      ["PER TESTER", metrics.investmentPerTesterCents !== null ? money(metrics.investmentPerTesterCents) : "—"],
    ];
    const cardGap = 8;
    const cardWidth = (contentWidth - cardGap * (cards.length - 1)) / cards.length;
    const cardHeight = 50;
    if (y + cardHeight > doc.page.height - 70) {
      doc.addPage();
      header();
      y = 140;
    }
    cards.forEach(([label, value], index) => {
      const x = 46 + index * (cardWidth + cardGap);
      doc.roundedRect(x, y, cardWidth, cardHeight, 6).fillAndStroke(ICE, LINE);
      doc.fillColor(MUTED).font("Helvetica-Bold").fontSize(5.8).text(label, x + 7, y + 10, { width: cardWidth - 14 });
      doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(9).text(value, x + 7, y + 25, { width: cardWidth - 14, ellipsis: true });
    });
    y += cardHeight + 20;

    const displayTable = (headers: string[], widths: number[], rows: string[][], aligns: ("left" | "right")[]) => {
      const drawHead = () => {
        if (y + 26 > doc.page.height - 60) {
          doc.addPage();
          header();
          y = 140;
        }
        doc.rect(46, y, contentWidth, 24).fill(NAVY);
        let x = 46;
        headers.forEach((label, index) => {
          doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(7.5).text(
            label.toUpperCase(),
            x + (aligns[index] === "right" ? 0 : 7),
            y + 8,
            { width: widths[index] - (aligns[index] === "right" ? 8 : 14), align: aligns[index] },
          );
          x += widths[index];
        });
        y += 24;
      };
      drawHead();
      for (const row of rows) {
        const rowHeight = 22;
        if (y + rowHeight > doc.page.height - 60) {
          doc.addPage();
          header();
          y = 140;
          drawHead();
        }
        let x = 46;
        row.forEach((cell, index) => {
          doc.fillColor(index === 0 ? NAVY : MUTED).font(index === 0 ? "Helvetica-Bold" : "Helvetica").fontSize(8).text(
            cell,
            x + (aligns[index] === "right" ? 0 : 7),
            y + 6,
            { width: widths[index] - (aligns[index] === "right" ? 8 : 14), align: aligns[index], ellipsis: true },
          );
          x += widths[index];
        });
        y += rowHeight;
        doc.moveTo(46, y).lineTo(pageWidth - 46, y).strokeColor(LINE).lineWidth(0.6).stroke();
      }
      y += 16;
    };

    // Group table
    const groupWidths = [120, 72, 50, 50, 72, 88, 88];
    const sumWidths = groupWidths.reduce((a, b) => a + b, 0);
    const scaledWidths = groupWidths.map((width) => (width / sumWidths) * contentWidth);
    displayTable(
      ["Group", "Unique testers", "Tests", "Buyers", "Conversion", "Investment", "Per tester"],
      scaledWidths,
      input.report.groups.map((group) => [
        group.label,
        String(group.uniqueTesters),
        String(group.totalTests),
        String(group.buyers),
        percent(group.conversionRate),
        group.hasInvestment ? money(group.investmentCents) : "—",
        group.investmentPerTesterCents !== null ? money(group.investmentPerTesterCents) : "—",
      ]),
      ["left", "right", "right", "right", "right", "right", "right"],
    );

    // Model breakdown
    if (input.report.modelBreakdown.length > 0) {
      if (y + 40 > doc.page.height - 60) {
        doc.addPage();
        header();
        y = 140;
      }
      doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(11).text("Tests by model", 46, y, { width: contentWidth });
      y += 16;
      const modelWidths = [contentWidth - 100, 100];
      displayTable(
        ["Model", "Tests"],
        modelWidths,
        input.report.modelBreakdown.map((model) => [model.name, String(model.tests)]),
        ["left", "right"],
      );
    }

    // Footer note
    if (y + 30 > doc.page.height - 60) {
      doc.addPage();
      header();
      y = 140;
    }
    doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(
      "Brand Investment per Player Reached uses event participation invoices paid by the brand, net of refunds, divided by unique testers. Purchase status is set by the brand.",
      46,
      y,
      { width: contentWidth, align: "center", lineGap: 2 },
    );

    footer();
    doc.end();
  });
}
