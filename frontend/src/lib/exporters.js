// Client-side exporters: PDF (jsPDF) + Word .docx (docx).
import jsPDF from "jspdf";
import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  TextRun,
  AlignmentType,
} from "docx";

const safeFilename = (title) =>
  (title || "meeting-notes")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60) || "meeting-notes";

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const exportPdf = (session) => {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 56;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const writeParagraph = (text, opts = {}) => {
    const {
      size = 11,
      style = "normal",
      color = [30, 41, 59],
      leading = 16,
      bulletIndent = 0,
    } = opts;
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth - bulletIndent);
    for (const ln of lines) {
      ensureSpace(leading);
      doc.text(ln, margin + bulletIndent, y);
      y += leading;
    }
  };

  const writeHeading = (text, level = 1) => {
    y += level === 1 ? 8 : 6;
    ensureSpace(28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(level === 1 ? 22 : 14);
    doc.setTextColor(level === 1 ? 15 : 37, level === 1 ? 23 : 99, level === 1 ? 42 : 235);
    doc.text(text, margin, y);
    y += level === 1 ? 20 : 18;
    // subtle underline for h2
    if (level === 2) {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(margin, y - 10, margin + maxWidth, y - 10);
    }
  };

  const writeBullets = (items) => {
    if (!items || items.length === 0) {
      writeParagraph("— None captured.", {
        style: "italic",
        color: [100, 116, 139],
      });
      return;
    }
    items.forEach((it) => {
      ensureSpace(16);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(37, 99, 235);
      doc.text("•", margin, y);
      writeParagraph(it, { bulletIndent: 14 });
    });
  };

  // === Header ===
  writeHeading(session.title || "Meeting Notes", 1);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  const meta = [
    `Date: ${session.date || "—"}`,
    `Duration: ${session.durationLabel || "—"}`,
    `Mode: ${session.mode === "video" ? "Audio + Video" : "Audio only"}`,
  ].join("   •   ");
  doc.text(meta, margin, y);
  y += 14;
  doc.text(`Participants: ${session.participants || "—"}`, margin, y);
  y += 20;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, margin + maxWidth, y);
  y += 12;

  writeHeading("Key Requirements / Discussion Points", 2);
  writeBullets(session.notes?.requirements);

  writeHeading("Action Items", 2);
  writeBullets(session.notes?.actionItems);

  writeHeading("Full Transcript", 2);
  writeParagraph(session.transcript || "— No transcript captured.", {
    size: 10,
    color: [51, 65, 85],
    leading: 14,
  });

  // Footer
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `MeetNotes  •  Generated ${new Date().toLocaleString()}  •  Page ${i} of ${pages}`,
      margin,
      pageHeight - 24,
    );
  }

  doc.save(`${safeFilename(session.title)}.pdf`);
};

export const exportDocx = async (session) => {
  const heading = (text, level = HeadingLevel.HEADING_1) =>
    new Paragraph({
      text,
      heading: level,
      spacing: { before: 240, after: 120 },
    });

  const meta = new Paragraph({
    spacing: { after: 200 },
    children: [
      new TextRun({ text: "Date: ", bold: true }),
      new TextRun(session.date || "—"),
      new TextRun({ text: "     Duration: ", bold: true }),
      new TextRun(session.durationLabel || "—"),
      new TextRun({ text: "     Mode: ", bold: true }),
      new TextRun(session.mode === "video" ? "Audio + Video" : "Audio only"),
    ],
  });

  const participants = new Paragraph({
    spacing: { after: 200 },
    children: [
      new TextRun({ text: "Participants: ", bold: true }),
      new TextRun(session.participants || "—"),
    ],
  });

  const bullets = (items) =>
    items && items.length > 0
      ? items.map(
          (i) =>
            new Paragraph({
              text: i,
              bullet: { level: 0 },
              spacing: { after: 80 },
            }),
        )
      : [
          new Paragraph({
            children: [
              new TextRun({
                text: "— None captured.",
                italics: true,
                color: "64748B",
              }),
            ],
          }),
        ];

  const transcriptParas = (session.transcript || "— No transcript captured.")
    .split(/\n+/)
    .map(
      (p) =>
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: p, size: 22 })],
        }),
    );

  const doc = new Document({
    creator: "MeetNotes",
    title: session.title || "Meeting Notes",
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22 },
        },
      },
    },
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: session.title || "Meeting Notes",
                bold: true,
              }),
            ],
          }),
          meta,
          participants,
          heading("Key Requirements / Discussion Points", HeadingLevel.HEADING_2),
          ...bullets(session.notes?.requirements),
          heading("Action Items", HeadingLevel.HEADING_2),
          ...bullets(session.notes?.actionItems),
          heading("Full Transcript", HeadingLevel.HEADING_2),
          ...transcriptParas,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${safeFilename(session.title)}.docx`);
};
